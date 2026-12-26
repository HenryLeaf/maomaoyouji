"""递归登记本地素材，检查技术规格，按内容标记重复项。"""
import argparse
from fractions import Fraction
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff",
              ".mp4", ".mov", ".mkv", ".webm", ".avi",
              ".wav", ".mp3", ".flac", ".m4a", ".ogg", ".aac", ".opus"}


def command(*args):
    proc = subprocess.run(args, capture_output=True, text=True)
    if proc.returncode:
        raise ValueError(proc.stderr.strip() or args[0])
    return proc.stdout, proc.stderr


def digest(path):
    result = sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            result.update(block)
    return result.hexdigest()


def inspect(path, args):
    output, _ = command("ffprobe", "-v", "error", "-show_streams", "-show_format",
                        "-of", "json", str(path))
    data = json.loads(output)
    streams = data.get("streams", [])
    visual = next((s for s in streams if s.get("codec_type") == "video"
                   and not s.get("disposition", {}).get("attached_pic")), None)
    audio = next((s for s in streams if s.get("codec_type") == "audio"), None)
    errors = []
    result = {"format": data["format"]["format_name"], "bytes": path.stat().st_size,
              "duration": data["format"].get("duration")}
    if not visual and not audio:
        errors.append("缺少可识别媒体轨")
    if visual:
        width, height = visual["width"], visual["height"]
        result.update(width=width, height=height, video_codec=visual["codec_name"])
        if args.aspect and Fraction(width, height) != args.aspect:
            errors.append("画面比例不匹配")
        if args.min_width and width < args.min_width:
            errors.append("宽度低于要求")
    if audio:
        result.update(audio_codec=audio["codec_name"], sample_rate=audio.get("sample_rate"),
                      channels=audio.get("channels"))
        if args.loudness or args.max_lufs is not None:
            _, log = command("ffmpeg", "-nostdin", "-hide_banner", "-i", str(path),
                             "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-")
            values = re.findall(r"I:\s*(-?[\d.]+)\s+LUFS", log)
            if not values:
                errors.append("无法测出响度")
            else:
                result["lufs"] = float(values[-1])
                if args.max_lufs is not None and result["lufs"] > args.max_lufs:
                    errors.append("综合响度超出要求")
    if args.max_duration is not None and result["duration"] not in (None, "N/A"):
        if float(result["duration"]) > args.max_duration:
            errors.append("时长超出要求")
    result["errors"] = errors
    if args.decode:
        command("ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path),
                "-map", "0:v?", "-map", "0:a?", "-f", "null", "-")
    return result


def copy_asset(source, destination, fingerprint):
    destination.parent.mkdir(parents=True, exist_ok=True)
    if not destination.exists():
        with tempfile.NamedTemporaryFile(dir=destination.parent) as temporary:
            with source.open("rb") as original:
                shutil.copyfileobj(original, temporary)
            temporary.flush()
            if digest(Path(temporary.name)) != fingerprint:
                raise ValueError("素材在复制期间发生了变化")
            try:
                os.link(temporary.name, destination)
            except FileExistsError:
                pass
    if digest(destination) != fingerprint:
        raise ValueError(f"归档路径已存在不同内容 {destination}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--aspect", type=Fraction)
    parser.add_argument("--min-width", type=int)
    parser.add_argument("--max-duration", type=float)
    parser.add_argument("--loudness", action="store_true")
    parser.add_argument("--decode", action="store_true", help="完整解码检测损坏")
    parser.add_argument("--copy-to", type=Path, help="按媒体类型将通过检查的文件复制到归档目录")
    parser.add_argument("--max-lufs", type=float)
    args = parser.parse_args()
    if not args.source.exists() or args.manifest.suffix != ".json":
        parser.error("需要现有素材路径和 .json 清单路径")
    source = args.source.resolve()
    if source.is_file() and source.suffix.lower() not in EXTENSIONS:
        parser.error("素材格式未登记")
    if args.copy_to and source.is_dir() and args.copy_to.resolve().is_relative_to(source):
        parser.error("归档目录应位于扫描目录之外")
    paths = [source] if source.is_file() else sorted(
        p for p in source.rglob("*") if p.is_file() and p.suffix.lower() in EXTENSIONS)
    if not paths:
        parser.error("未找到可登记素材")
    first = {}
    records = []
    for path in paths:
        name = path.name if source.is_file() else path.relative_to(source).as_posix()
        try:
            fingerprint = digest(path)
            details = inspect(path, args) if fingerprint not in first else first[fingerprint][1]
            previous = first.setdefault(fingerprint, (name, details))[0]
            record = dict(details, path=name, sha256=fingerprint,
                          duplicate_of=previous if previous != name else None)
            if args.copy_to and not details["errors"]:
                category = ("audio" if "width" not in details else "image"
                            if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".gif",
                                                      ".bmp", ".tif", ".tiff"} else "video")
                target = args.copy_to / category / (fingerprint + Path(previous).suffix.lower())
                copy_asset(path, target, fingerprint)
                record["archive"] = str(target)
            records.append(record)
        except (OSError, ValueError, KeyError) as error:
            records.append({"path": name, "errors": [str(error)]})
    destination = args.manifest
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        old_hash = digest(destination)
        copy_asset(destination, destination.with_name(f"{destination.name}.{old_hash}.bak"), old_hash)
    with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False, mode="w", encoding="utf-8") as handle:
        json.dump(records, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    os.replace(handle.name, destination)
    failures = sum(bool(record["errors"]) for record in records)
    print(f"失败 {failures} · {destination}" if failures else "OK")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
