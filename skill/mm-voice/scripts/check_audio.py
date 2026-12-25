"""Read-only decode and loudness check for one audio stream."""
import argparse
import json
from pathlib import Path
import subprocess


def run(*command):
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode:
        raise ValueError(result.stderr.strip() or "媒体处理失败")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--track", type=int, default=0)
    args = parser.parse_args()
    if not args.file.is_file() or args.track < 0:
        parser.error("需要本地文件及非负音轨序号")
    path = str(args.file.resolve())
    stream = f"a:{args.track}"
    try:
        info = run("ffprobe", "-v", "error", "-select_streams", stream,
                   "-show_entries", "stream=index,codec_name,sample_rate,channels,duration",
                   "-of", "json", path)
        tracks = json.loads(info.stdout)["streams"]
        if not tracks:
            parser.error("找不到指定音轨")
        scan = run("ffmpeg", "-nostdin", "-hide_banner", "-xerror", "-i", path,
                   "-map", "0:" + stream, "-af", "loudnorm=print_format=json",
                   "-f", "null", "-")
        stats, _ = json.JSONDecoder().raw_decode(scan.stderr[scan.stderr.rfind("{"):])
        print(json.dumps(dict(tracks[0], integrated_LUFS=stats["input_i"],
                              true_peak_dBTP=stats["input_tp"]), indent=2))
    except (OSError, ValueError, KeyError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
