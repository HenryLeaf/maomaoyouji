# -*- coding: utf-8 -*-
"""mm-dashi · 批量出图脚本（火山方舟 Seedream 5.5 / 5.0）

用法：
  python generate.py --job shots.json                    # 跑全部
  python generate.py --job shots.json --only 镜3 镜4     # 只跑匹配 id/前缀的镜头
  python generate.py --job shots.json --only 镜3 --dry-run   # 只预估：字数/体积/花费，不花钱
  python generate.py --job shots.json --size 1920x1080 --count 1 --force

job JSON 结构（见 assets/job_template.json）：
{
  "model": "doubao-seedream-5-5-261028",
  "size": "1920x1080",
  "out_dir": ".",
  "shots": [
    {"id": "镜3_xxx", "prompt": "【风格】...", "refs": ["a.png", "b.jpg"], "size": "1920x1080"}
  ]
}

成本：5.5 = 0.13 输出 + 0.05×参考图张数；Flash = 0.12；Pro = 0.30（估算，以账单为准）。
"""
import argparse
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

try:
    from PIL import Image, ImageOps
except Exception as e:  # pragma: no cover
    print("需要 Pillow：pip install pillow", e)
    sys.exit(2)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ENDPOINT = "https://ark.cn-beijing.volces.com/api/v3/images/generations"
PRICES = {  # (输入元/张参考图, 输出元/张)
    "doubao-seedream-5-5-261028": (0.05, 0.13),
    "doubao-seedream-5-0-flash-260915": (0.0, 0.12),
    "doubao-seedream-5-0-pro-260628": (0.0, 0.30),
}
DEFAULT_MODEL = "doubao-seedream-5-5-261028"
DEFAULT_SIZE = "1920x1080"
DEFAULT_KEY_FILE = r"D:/ComfyUI/custom_nodes/comfyui_ark_seedream/config.json"


def price_of(model, n_refs):
    pin, pout = PRICES.get(model, (0.0, 0.18))
    return pin * n_refs + pout


def resolve_key(cli_key=None, key_file=None):
    if cli_key:
        return cli_key.strip()
    env = os.environ.get("ARK_API_KEY", "").strip()
    if env:
        return env
    for f in [key_file, DEFAULT_KEY_FILE]:
        if f and os.path.exists(f):
            try:
                k = (json.load(open(f, encoding="utf-8")).get("api_key") or "").strip()
                if k:
                    return k
            except Exception:
                pass
    raise SystemExit("未找到 Ark API Key：用 --key、环境变量 ARK_API_KEY，或 --key-file 指向 config.json")


def encode_ref(path, max_side=1536, quality=85, keep_alpha=False):
    """压缩参考图并返回 (data_uri, bytes, info)。无透明需求一律 JPEG q85。"""
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P") and keep_alpha:
        im2 = im.convert("RGBA")
        if max(im2.size) > max_side:
            im2.thumbnail((max_side, max_side), Image.LANCZOS)
        buf = io.BytesIO()
        im2.save(buf, format="PNG", optimize=True)
        raw = buf.getvalue()
        uri = "data:image/png;base64," + base64.b64encode(raw).decode()
        return uri, len(raw), f"{im2.width}x{im2.height} PNG"
    im2 = im.convert("RGB")
    if max(im2.size) > max_side:
        im2.thumbnail((max_side, max_side), Image.LANCZOS)
    buf = io.BytesIO()
    im2.save(buf, format="JPEG", quality=quality, optimize=True)
    raw = buf.getvalue()
    uri = "data:image/jpeg;base64," + base64.b64encode(raw).decode()
    return uri, len(raw), f"{im2.width}x{im2.height} JPEG q{quality}"


def build_payload(shot, args, base_dir, dry=False):
    model = shot.get("model") or args.model
    size = shot.get("size") or args.size
    fmt = shot.get("output_format") or args.output_format
    bg = shot.get("background") or args.background
    max_side = shot.get("ref_max_side") or args.max_side
    n_refs = 0
    uris = []
    infos = []
    for r in shot.get("refs", []):
        p = r if os.path.isabs(r) else os.path.join(base_dir, r)
        if not os.path.exists(p):
            print(f"  !! 缺少参考图 {p}（跳过该参考图）")
            continue
        keep_a = (bg == "transparent" and fmt == "png")
        uri, nbytes, info = encode_ref(p, max_side=max_side, quality=args.quality, keep_alpha=keep_a)
        uris.append(uri)
        n_refs += 1
        infos.append(f"{os.path.basename(p)} {nbytes/1024:.0f}KB[{info}]")
    prompt = shot.get("prompt", "")
    payload = {
        "model": model,
        "prompt": prompt,
        "size": size,
        "output_format": fmt,
        "background": bg,
        "response_format": shot.get("response_format", "b64_json"),
        "watermark": bool(shot.get("watermark", False)),
        "optimize_prompt_options": {"mode": shot.get("optimize_prompt_mode", "standard")},
    }
    if uris:
        payload["image"] = uris
    return payload, n_refs, infos, prompt


def http_post(payload, key, timeout=240, dry_shape=False):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT, data=body, method="POST",
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + key, "Connection": "close"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def explain_http(code, detail, model):
    if code == 401 or "AuthenticationError" in detail:
        return ("401 鉴权失败：Key 不完整/失效。Ark Key 应 46 位（ark-… 5 段）；"
                "若用 ComfyUI 节点，注意 api_key 输入框会覆盖 config.json，请留空。")
    if code == 404 and "ModelNotOpen" in detail:
        return (f"404 ModelNotOpen：账号未开通模型 {model}。到方舟开通管理开通，"
                "或临时换 doubao-seedream-5-0-flash-260915 验证 Key。")
    if code == 429 or "SetLimitExceeded" in detail:
        return "429 限额/限流：账号「安心体验」限额用尽或触发速率限制。降低并发、隔一会再试；不要反复重试。"
    if code == 400:
        return "400 参数/内容错误：" + detail[:300]
    return f"HTTP {code}：" + detail[:400]


def run_one(task, args, key, base_dir):
    shot, idx = task
    sid = shot["id"]
    suffix = "" if args.count == 1 else f"_v{idx + 1}"
    fmt = shot.get("output_format") or args.output_format
    ext = "png" if fmt == "png" else "jpg"
    out_path = os.path.join(args.out_dir or base_dir, f"{sid}{suffix}.{ext}")
    prev_path = os.path.join(args.out_dir or base_dir, f"preview_{sid}{suffix}.jpg")

    payload, n_refs, ref_infos, prompt = build_payload(shot, args, base_dir)
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    preview_mode = args.dry_run
    if preview_mode:
        return {
            "id": sid + suffix, "ok": True, "dry": True, "chars": len(prompt),
            "body_mb": len(body) / 1024 / 1024, "refs": n_refs, "ref_info": ref_infos,
            "cost": price_of(payload["model"], n_refs), "out": out_path,
        }

    if os.path.exists(out_path) and not args.force:
        return {"id": sid + suffix, "ok": True, "skipped": True, "cost": 0.0, "out": out_path}

    t0 = time.time()
    last = ""
    attempts = 0
    for attempt in range(3):  # 仅网络类/5xx/429 才重试；4xx 直接失败
        attempts += 1
        try:
            j = http_post(payload, key)
            img = base64.b64decode(j["data"][0]["b64_json"])
            os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
            with open(out_path, "wb") as f:
                f.write(img)
            pim = Image.open(io.BytesIO(img))
            pv = pim.convert("RGB")
            if max(pv.size) > 1100:
                pv.thumbnail((1100, 1100), Image.LANCZOS)
            os.makedirs(os.path.dirname(os.path.abspath(prev_path)), exist_ok=True)
            pv.save(prev_path, quality=86)
            return {
                "id": sid + suffix, "ok": True, "skipped": False, "secs": round(time.time() - t0, 1),
                "size": f"{pim.width}x{pim.height}", "kb": len(img) // 1024,
                "chars": len(prompt), "body_mb": len(body) / 1024 / 1024, "refs": n_refs,
                "cost": price_of(payload["model"], n_refs), "attempts": attempts, "out": out_path,
            }
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="replace")[:800]
            last = explain_http(e.code, detail, payload["model"])
            if e.code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(3 * (attempt + 1))
                continue
            break
        except Exception as e:  # URLError/超时等
            last = f"网络/其他异常：{repr(e)[:200]}"
            if attempt < 2:
                time.sleep(3 * (attempt + 1))
                continue
            break
    return {"id": sid + suffix, "ok": False, "error": last, "attempts": attempts,
            "cost": price_of(payload["model"], n_refs) if attempts > 0 else 0.0}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--job", required=True, help="镜头 JSON")
    ap.add_argument("--only", nargs="*", default=[], help="只跑 id 匹配（全等或前缀）的镜头")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--size", default=DEFAULT_SIZE)
    ap.add_argument("--count", type=int, default=1, help="每镜出图张数（循环调用，花 N 倍钱）")
    ap.add_argument("--out-dir", default=None)
    ap.add_argument("--output-format", default="png", choices=["png", "jpeg"])
    ap.add_argument("--background", default="opaque", choices=["opaque", "auto", "transparent"])
    ap.add_argument("--max-side", type=int, default=1536)
    ap.add_argument("--quality", type=int, default=85)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--force", action="store_true", help="覆盖已存在成图（默认跳过已存在）")
    ap.add_argument("--dry-run", action="store_true", help="不调用 API，只输出预算与体积")
    ap.add_argument("--key", default=None)
    ap.add_argument("--key-file", default=None)
    args = ap.parse_args()

    job_path = os.path.abspath(args.job)
    base_dir = os.path.dirname(job_path)
    job = json.load(open(job_path, encoding="utf-8"))
    if isinstance(job, list):
        job = {"shots": job}
    args.model = job.get("model") or args.model
    args.size = job.get("size") or args.size
    if job.get("out_dir"):
        args.out_dir = job["out_dir"] if os.path.isabs(job["out_dir"]) else os.path.join(base_dir, job["out_dir"])
    shots = job.get("shots", [])
    if args.only:
        shots = [s for s in shots if any(s["id"] == w or s["id"].startswith(w) for w in args.only)]
    if not shots:
        raise SystemExit("没有匹配的镜头（检查 --only 或 job 里的 shots）")

    tasks = [(s, i) for s in shots for i in range(1 if args.dry_run else args.count)]

    key = None
    if not args.dry_run:
        key = resolve_key(args.key, args.key_file)

    if args.count > 1 and not args.dry_run:
        print(f"注意：count={args.count} 会每镜调用 {args.count} 次，费用约为 {args.count} 倍。")

    with ThreadPoolExecutor(max_workers=max(1, min(args.workers, len(tasks)))) as ex:
        results = list(ex.map(lambda t: run_one(t, args, key, base_dir), tasks))

    total = 0.0
    print("\n================ 结果 ================")
    for r in results:
        if r.get("dry"):
            print(f"[DRY] {r['id']}: {r['chars']}字 | body {r['body_mb']:.2f}MB | 参考图 {r['refs']}张 | 预估 ¥{r['cost']:.3f}")
            for info in r["ref_info"]:
                print("        ref:", info)
            total += r["cost"]
        elif r.get("ok") and r.get("skipped"):
            print(f"[SKIP] {r['id']} 已存在 {r['out']}（加 --force 覆盖）")
        elif r.get("ok"):
            print(f"[ OK ] {r['id']}: {r['secs']}s {r['size']} {r['kb']}KB | {r['chars']}字 | "
                  f"body {r['body_mb']:.2f}MB | 参考图 {r['refs']} | ¥{r['cost']:.2f} -> {r['out']}")
            total += r["cost"]
        else:
            print(f"[FAIL] {r['id']}: {r.get('error')}")
    if args.dry_run:
        print(f"合计预估：¥{total:.2f}（未调用 API）")
    else:
        ok = sum(1 for r in results if r.get("ok") and not r.get("skipped"))
        print(f"合计：成功 {ok} 张，估算花费 ¥{total:.2f}（以方舟账单为准）")
    # 机器可读汇总（单行）
    print("SUMMARY_JSON " + json.dumps(results, ensure_ascii=False))


if __name__ == "__main__":
    main()
