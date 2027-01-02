#!/usr/bin/env python3
"""Weekly wine refresh: everything except the judgement calls. See RUNBOOK.md.

find        list posts not in any review log; download info, subtitles, HD video
transcribe  local Whisper for videos without Dutch subtitles (no API key)
frames      contact sheet of one video, or one full-size frame with --at
publish     turn picks.json into wines.json entries, images and review logs
check       validate wines.json and every local image
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "temp" / "weekly-refresh"
WINES = ROOT / "docs" / "wines.json"
CONTENT = ROOT / "content"
IMAGE_ROOTS = [ROOT / "docs", ROOT / "frontend" / "public"]
PROFILE = "https://www.tiktok.com/@pepijn.wijn"
SOURCE = "pepijn.wijn_tiktok"
# Posts up to here were covered by the 2026-10-09 refresh, whose log lists only its candidates.
COVERED_UNTIL = datetime(2026, 10, 9, tzinfo=timezone.utc).timestamp()
STORES = {"Albert Heijn", "Jumbo", "LIDL", "ALDI", "HEMA", "Dirk", "Plus", "Sligro", "Gall & Gall"}
TYPES = {"red", "white", "rose", "sparkling"}
STATUSES = {"added", "excluded", "duplicate", "not_reviewed", "pending"}
# TikTok serves videos from several hosts; this one is on the environment's allowlist.
FORMAT = "b[url*=v19-webapp][height>=1900]/b[url*=v19-webapp]"


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write(path, data):
    Path(path).write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def post_url(post_id):
    return f"{PROFILE}/video/{post_id}"


def iso(ts):
    return datetime.fromtimestamp(ts, timezone.utc).isoformat()


def ytdlp(*args, timeout=150):
    return subprocess.run([sys.executable, "-m", "yt_dlp", "--no-warnings", *args],
                          capture_output=True, text=True, timeout=timeout)


def handled_posts():
    """Posts already decided on. 'pending' ones are deliberately retried."""
    done = set()
    for log in CONTENT.glob("tiktok-refresh-*.json"):
        for item in read(log).get("review", []):
            if item["status"] != "pending":
                done.add(item["post_url"].rsplit("/", 1)[-1])
    return done


def download(post):
    post_id = post["id"]
    out = ["-o", str(WORK / "%(id)s.%(ext)s"), post_url(post_id)]
    try:
        info = ytdlp("-q", "--skip-download", "--write-info-json", "--write-subs",
                     "--sub-langs", "nld-NL", *out)
        # TikTok sometimes refuses a link once; a second attempt gets a fresh one.
        for attempt in range(3):
            time.sleep(5 * attempt)
            video = ytdlp("-q", "--retries", "2", "-f", FORMAT, *out)
            if video.returncode == 0 or "format is not available" in video.stderr:
                break
    except subprocess.TimeoutExpired:
        return {**post, "video": False, "subtitles": False, "error": "timed out"}
    errors = [l for l in (info.stderr + video.stderr).splitlines() if l.startswith("ERROR")]
    has_video = (WORK / f"{post_id}.mp4").exists()
    return {**post, "video": has_video, "subtitles": (WORK / f"{post_id}.nld-NL.vtt").exists(),
            "error": "; ".join(errors)[:400] or None}


def cmd_find(args):
    shutil.rmtree(WORK, ignore_errors=True)
    WORK.mkdir(parents=True)
    listing = ytdlp("--flat-playlist", "--playlist-end", str(args.limit),
                    "--print", "%(id)s|%(timestamp)s|%(title)s", PROFILE)
    posts = []
    for line in listing.stdout.splitlines():
        post_id, ts, title = line.split("|", 2)
        if post_id.isdigit() and ts.isdigit():
            posts.append({"id": post_id, "timestamp": int(ts), "title": title})
    if not posts:
        sys.exit(f"Could not list the profile. This is a failure, not 'no new posts'.\n{listing.stderr[-1500:]}")
    done = handled_posts()
    new = [p for p in posts if p["timestamp"] > COVERED_UNTIL and p["id"] not in done]
    if len(new) == len(posts):
        sys.exit(f"All {len(posts)} listed posts are new; rerun with a higher --limit.")
    with ThreadPoolExecutor(4) as pool:
        new = list(pool.map(download, new))
    write(WORK / "posts.json", new)
    print(f"{len(posts)} posts listed, {len(new)} new")
    for p in new:
        print(iso(p["timestamp"])[:10], p["id"], "video" if p["video"] else "NO VIDEO",
              "subtitles" if p["subtitles"] else "-", p["title"][:80], p["error"] or "")


def vtt_lines(path):
    start = ""
    for line in path.read_text(encoding="utf-8").splitlines():
        if "-->" in line:
            start = line.split(".")[0]
        elif line.strip() and not line.startswith("WEBVTT"):
            yield f"{start} {line.strip()}"


def cmd_transcribe(args):
    posts = [p for p in read(WORK / "posts.json") if p["video"]]
    todo = [p for p in posts if args.all or not p["subtitles"]]
    model = None
    for p in posts:
        out = WORK / f"{p['id']}.txt"
        if p not in todo:
            out.write_text("\n".join(vtt_lines(WORK / f"{p['id']}.nld-NL.vtt")), encoding="utf-8")
        elif not out.exists():
            if model is None:
                os.environ["HF_HUB_DISABLE_XET"] = "1"
                from faster_whisper import WhisperModel
                model = WhisperModel("mobiuslabsgmbh/faster-whisper-large-v3-turbo",
                                     device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 4)
            import numpy as np
            raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(WORK / f"{p['id']}.mp4"),
                                  "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                                 capture_output=True, check=True).stdout
            segments, _ = model.transcribe(
                np.frombuffer(raw, np.float32), language="nl", beam_size=5,
                initial_prompt="Nederlandse wijntest uit de supermarkt: Albert Heijn, Jumbo, Lidl, Aldi, "
                               "Plus, Dirk, HEMA, Sligro, Gall & Gall.")
            out.write_text("\n".join(f"{s.start:.1f}-{s.end:.1f} {s.text.strip()}" for s in segments),
                           encoding="utf-8")
        print(f"\n== {p['id']} {p['title'][:80]}\n{out.read_text(encoding='utf-8')}", flush=True)


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args], check=True)


def cmd_frames(args):
    video = str(WORK / f"{args.id}.mp4")
    if args.at is not None:
        out = WORK / f"{args.id}-at-{args.at}.png"
        ffmpeg("-ss", str(args.at), "-i", video, "-frames:v", "1", str(out))
    else:
        out = WORK / f"{args.id}-sheet.jpg"
        ffmpeg("-i", video, "-vf", "fps=1/5,scale=300:-1,tile=7x5", "-frames:v", "1", str(out))
    print(out)


def bottle_bounds(path):
    from PIL import Image, ImageChops
    image = Image.open(path).convert("RGBA")
    flat = Image.new("RGBA", image.size, "white")
    flat.alpha_composite(image)
    gray = flat.convert("L")
    diff = ImageChops.difference(gray, Image.new("L", image.size, 255)).point(lambda v: 255 if v > 24 else 0)
    x0, y0, x1, y1 = diff.getbbox()
    return list(image.size), [x0, y0, x1 - x0, y1 - y0]


def log_path(prefix, day):
    path, n = CONTENT / f"{prefix}-{day}.json", 2
    while path.exists():
        path, n = CONTENT / f"{prefix}-{day}-{n}.json", n + 1
    return path


def cmd_publish(args):
    picks = read(args.picks)
    posts = {p["id"]: p for p in read(WORK / "posts.json")}
    decisions, picked = picks["posts"], picks.get("wines", [])
    wines = read(WINES)
    problems = []
    if set(decisions) != set(posts):
        problems.append(f"every found post needs a decision; differs for {sorted(set(decisions) ^ set(posts))}")
    for post_id, d in decisions.items():
        if d.get("status") not in STATUSES or not d.get("reason"):
            problems.append(f"{post_id}: needs a valid status and a reason")
    added_ids = {i for i, d in decisions.items() if d.get("status") == "added"}
    if added_ids != {w.get("post_id") for w in picked}:
        problems.append("posts marked 'added' must match the posts the wines come from")
    existing = {(w["name"].casefold().strip(), w["supermarket"]) for w in wines}
    for w in picked:
        name = w.get("name", "?")
        missing = [k for k in ("name", "supermarket", "wine_type", "rating", "description", "post_id",
                               "position", "frame_seconds", "evidence") if w.get(k) in (None, "")]
        if missing:
            problems.append(f"{name}: missing {missing}")
            continue
        if w["supermarket"] not in STORES or w["wine_type"] not in TYPES:
            problems.append(f"{name}: unknown store or wine type")
        key = (name.casefold().strip(), w["supermarket"])
        if key in existing:
            problems.append(f"{name}: already listed at {w['supermarket']}")
        existing.add(key)
        photo = w.get("bottle_photo")
        if not photo and not w.get("crop"):
            problems.append(f"{name}: needs bottle_photo or crop")
        if photo and not (Path(photo["file"]).is_file() and photo.get("source_page") and photo.get("source_image")):
            problems.append(f"{name}: bottle_photo needs an existing file, source_page and source_image")
        if not (WORK / f"{w['post_id']}.mp4").exists():
            problems.append(f"{name}: source video is missing")
    if problems:
        sys.exit("Nothing was written:\n- " + "\n- ".join(problems))

    now = datetime.now(timezone.utc)
    day, added, photos = now.date().isoformat(), [], []

    def save(relative, source):
        for root in IMAGE_ROOTS:
            (root / relative).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(source, root / relative)

    for w in picked:
        wine_id, post_id = uuid.uuid4().hex[:24], w["post_id"]
        stem = f"images/tiktok/{post_id}-{w['position']}"
        video, frame = str(WORK / f"{post_id}.mp4"), WORK / "frame.jpg"
        ffmpeg("-ss", str(w["frame_seconds"]), "-i", video, "-frames:v", "1",
               "-vf", "scale=720:1280", "-q:v", "3", str(frame))
        save(f"{stem}.jpg", frame)
        entry = {
            "id": wine_id, "name": w["name"].strip(), "supermarket": w["supermarket"],
            "wine_type": w["wine_type"], "price": None, "rating": w["rating"],
            "description": w["description"], "image_urls": [f"{stem}.jpg"],
            "post_url": post_url(post_id), "influencer_source": SOURCE,
            "date_found": iso(posts[post_id]["timestamp"]), "source_type": "tiktok",
            "added_at": now.isoformat(),
        }
        photo = w.get("bottle_photo")
        if photo:
            size, bounds = bottle_bounds(photo["file"])
            asset = f"images/bottles/{wine_id}{Path(photo['file']).suffix.lower()}"
            save(asset, photo["file"])
            entry["image_urls"].insert(0, asset)
            entry.update(bottle_image_url=asset, bottle_image_source=photo["source_page"],
                         bottle_image_presentation={"width": size[0], "height": size[1], "bounds": bounds})
            photos.append({"wine_id": wine_id, "wine_name": w["name"], "source_page": photo["source_page"],
                           "source_image": photo["source_image"], "asset": asset,
                           "sha256": hashlib.sha256(Path(photo["file"]).read_bytes()).hexdigest(),
                           "dimensions": size, "display_bounds": bounds,
                           "notes": "Label checked against the source video. Packshot may show another vintage."})
        else:
            x, y, cw, ch = w["crop"]
            ffmpeg("-ss", str(w["frame_seconds"]), "-i", video, "-frames:v", "1",
                   "-vf", f"crop={cw}:{ch}:{x}:{y},scale=800:-2:flags=lanczos", "-q:v", "3", str(frame))
            save(f"{stem}-fles.jpg", frame)
            entry["image_urls"].insert(0, f"{stem}-fles.jpg")
        wines.append(entry)
        added.append({"name": w["name"], "id": wine_id, "post_url": post_url(post_id),
                      "identity_reference": w.get("identity_reference"),
                      "image_frame_seconds": w["frame_seconds"], "evidence": w["evidence"],
                      "uncertain": w.get("uncertain")})

    review = [{"post_url": post_url(i), "post_date": iso(p["timestamp"]), **decisions[i]}
              for i, p in posts.items()]
    write(log_path("tiktok-refresh", day), {
        "reviewed_at": now.isoformat(), "profile": PROFILE, "newer_posts_discovered": len(review),
        "candidate_videos_reviewed": sum(r["status"] not in ("not_reviewed", "pending") for r in review),
        "wines_added": len(added), "verification": "Automated weekly refresh; see scripts/weekly-refresh/RUNBOOK.md.",
        "added": added, "review": review})
    if picked:
        wines.sort(key=lambda w: w.get("date_found") or "", reverse=True)
        write(WINES, wines)
    if photos:
        write(log_path("bottle-photos", day), {"checked_at": day, "wine_count": len(wines), "product_photos": photos})
    print(f"Added {len(added)} wine(s); {len(wines)} total")
    cmd_check(args)


def cmd_check(_args):
    wines, problems = read(WINES), []
    ids = [w["id"] for w in wines]
    if len(ids) != len(set(ids)):
        problems.append("duplicate ids")
    for w in wines:
        if w["supermarket"] not in STORES or w["wine_type"] not in TYPES:
            problems.append(f"{w['name']}: unknown store or wine type")
        if not w.get("image_urls"):
            problems.append(f"{w['name']}: no images")
        for url in filter(None, [*w.get("image_urls", []), w.get("bottle_image_url")]):
            if not re.match(r"https?://", url):
                problems += [f"{w['name']}: missing {r.name}/{url}" for r in IMAGE_ROOTS if not (r / url).is_file()]
    if problems:
        sys.exit("Check failed:\n- " + "\n- ".join(problems))
    print(f"Check passed: {len(wines)} wines")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(required=True)
    p = sub.add_parser("find"); p.add_argument("--limit", type=int, default=60); p.set_defaults(fn=cmd_find)
    p = sub.add_parser("transcribe"); p.add_argument("--all", action="store_true", help="also videos with subtitles"); p.set_defaults(fn=cmd_transcribe)
    p = sub.add_parser("frames"); p.add_argument("id"); p.add_argument("--at", type=float); p.set_defaults(fn=cmd_frames)
    p = sub.add_parser("publish"); p.add_argument("picks"); p.set_defaults(fn=cmd_publish)
    p = sub.add_parser("check"); p.set_defaults(fn=cmd_check)
    args = parser.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
