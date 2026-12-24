"""方舟逐张生成。先 --job FILE --dry-run，核准后传 --approve PLAN --max-cost 元。"""
import hashlib
import re
import tempfile
from decimal import Decimal
from pathlib import Path
import argparse
import base64
import io
import json
import os
import sys
import uuid
import urllib.request


try:
    from PIL import Image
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
    pin, pout = PRICES[model]
    return round(pin * n_refs + pout, 2)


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


def build_payload(shot, args, base_dir):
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
            raise FileNotFoundError(f"{shot['id']} 缺少参考图 {p}")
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


def http_post(payload, key, timeout=240):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT, data=body, method="POST",
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + key, "Connection": "close"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True).encode()


def atomic(path, raw):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            tmp.write(raw)
            tmp.close()
            os.replace(tmp.name, path)
        finally:
            tmp.close()
            Path(tmp.name).unlink(missing_ok=True)


def decode(raw, fmt, size):
    with Image.open(io.BytesIO(raw)) as im:
        im.load()
        if im.format != fmt.upper() or f"{im.width}x{im.height}" != size:
            raise ValueError(f"返回规格不符 {im.format} {im.size}")
        return im.convert("RGB")


def make_plan(args):
    base = args.job.resolve().parent
    job = json.loads(args.job.read_text(encoding="utf-8"))
    if isinstance(job, list):
        job = {"shots": job}
    folder = (Path(args.out_dir) if args.out_dir else base / job.get("out_dir", ".")).resolve()
    shots = job["shots"]
    ids = [s["id"] for s in shots]
    if len(set(ids)) != len(ids) or not ids or (args.only and set(args.only) - set(ids)):
        raise ValueError("镜号重复、为空或不存在")
    if args.count < 1 or args.max_side < 1 or not 1 <= args.quality <= 100:
        raise ValueError("count、max-side 须为正，quality 取 1–100")
    plan, used = [], set()
    for shot in shots:
        sid = shot["id"]
        if args.only and sid not in args.only:
            continue
        if not re.fullmatch(r"[\w.-]+", sid) or sid in (".", ".."):
            raise ValueError(f"镜号不可作文件名 {sid}")
        shot = dict(shot, model=args.model or shot.get("model") or job.get("model") or DEFAULT_MODEL,
                    size=args.size or shot.get("size") or job.get("size") or DEFAULT_SIZE)
        payload, count, infos, prompt = build_payload(shot, args, base)
        fmt, size, model = payload["output_format"], payload["size"], payload["model"]
        if model not in PRICES or fmt not in ("png", "jpeg") or payload["response_format"] != "b64_json":
            raise ValueError(f"{sid} 未知报价或不支持的格式")
        if not re.fullmatch("[1-9][0-9]*x[1-9][0-9]*", size):
            raise ValueError(size)
        w, h = map(int, size.split("x"))
        body = encode(payload)
        if w * 9 != h * 16 or not prompt.strip() or len(prompt) > 300 or len(body) > 2 * 1024**2:
            raise ValueError(f"{sid} 检查横幅16:9、提示词1–300字、请求体≤2MiB")
        if any(not 1 <= int(i) <= count for i in re.findall(r"图\s*([0-9]+)", prompt)):
            raise ValueError(f"{sid} 参考图编号越界")
        for i in range(args.count):
            name = sid if args.count == 1 else f"{sid}_v{i+1}"
            out = folder / (name + (".png" if fmt == "png" else ".jpg"))
            preview = folder / f"preview_{name}.jpg"
            for path in (out, preview):
                if str(path).casefold() in used:
                    raise ValueError(f"路径重复 {path}")
                used.add(str(path).casefold())
            meta = Path(str(out) + ".receipt.json")
            state = "planned"
            if meta.exists():
                receipt = json.loads(meta.read_text(encoding="utf-8"))
                if receipt.get("status") == "pending":
                    raise ValueError(f"上次提交待核账，核实后另存回执再继续 {meta}")
            if out.exists() and not args.force:
                raw = out.read_bytes()
                decode(raw, fmt, size)
                if not meta.exists() or any(receipt.get(k) != v for k, v in dict(status="saved", request=digest(body), image=digest(raw)).items()):
                    raise ValueError(f"旧图或请求已变，请改镜号或核对后显式 --force {out}")
                state = "cached"
            plan.append((dict(id=name, out=str(out), status=state, request=digest(body),
                              previous=digest(meta.read_bytes()) if meta.exists() else None,
                              cost=0 if state == "cached" else price_of(model, count),
                              model=model, size=size, refs=infos, chars=len(prompt), bytes=len(body)),
                         payload, meta, preview))
    return plan


def execute(plan, args):
    rows = [item[0] for item in plan]
    token = digest(encode(rows))
    total = sum(Decimal(str(row["cost"])) for row in rows)
    print(f"PLAN {token} 内置参考价合计 ¥{total:.2f}，以平台账单为准")
    if args.dry_run:
        print("SUMMARY_JSON", encode(rows).decode())
        return
    if total and (args.approve != token or args.max_cost is None or
                  not args.max_cost.is_finite() or args.max_cost < total):
        raise ValueError("计划未核准、已变化或超预算，先 --dry-run")
    key = resolve_key(args.key, args.key_file) if total else None
    folder = Path(rows[0]["out"]).parent
    folder.mkdir(parents=True, exist_ok=True)
    manifest = folder / f"results-{token}.json"
    submitted = Decimal(0)
    failed = False
    for row, payload, meta, preview in plan:
        out = Path(row["out"])
        try:
            if row["status"] == "planned":
                atomic(meta, encode(dict(status="pending", request=row["request"], run=token)))
                row["status"] = "pending"
                submitted += Decimal(str(row["cost"]))
                response = http_post(payload, key)
                raw = base64.b64decode(response["data"][0]["b64_json"], validate=True)
                im = decode(raw, payload["output_format"], row["size"])
                atomic(out, raw)
                atomic(meta, encode(dict(status="saved", request=row["request"], image=digest(raw), run=uuid.uuid4().hex)))
                row["status"] = "saved"
                row["image"] = digest(raw)
            else:
                raw = out.read_bytes()
                im = decode(raw, payload["output_format"], row["size"])
                row["image"] = digest(raw)
            im.thumbnail((1100, 1100), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=86)
            atomic(preview, buf.getvalue())
        except Exception as exc:
            row["error"] = str(exc)
            failed = True
            break
    print(f"提交估值 ¥{submitted:.2f}，实扣待核。清单 {manifest}")
    print("SUMMARY_JSON", encode(rows).decode())
    atomic(manifest, encode(rows))
    if failed:
        raise SystemExit(1)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--job", required=True, type=Path)
    ap.add_argument("--only", nargs="+", help="精确镜号")
    for arg in ("model", "size", "out-dir", "key", "key-file", "approve"):
        ap.add_argument("--" + arg)
    ap.add_argument("--max-cost", type=Decimal)
    ap.add_argument("--count", type=int, default=1)
    ap.add_argument("--workers", type=int, default=1, choices=[1], help="按预算串行提交")
    ap.add_argument("--max-side", type=int, default=1536)
    ap.add_argument("--quality", type=int, default=85)
    ap.add_argument("--output-format", default="png", choices=["png", "jpeg"])
    ap.add_argument("--background", default="opaque", choices=["opaque", "auto", "transparent"])
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    try:
        if args.dry_run:
            return execute(make_plan(args), args)
        folder = Path(make_plan(args)[0][0]["out"]).parent
        folder.mkdir(parents=True, exist_ok=True)
        lock = folder / ".generating"
        lock.mkdir()
        try:
            execute(make_plan(args), args)
        finally:
            lock.rmdir()
    except (ValueError, OSError, KeyError, TypeError) as exc:
        ap.error(str(exc))


if __name__ == "__main__":
    main()
