#!/usr/bin/env python3
"""Check data/invitation.json and write the link-preview tags into index.html.

Usage:  python3 tools/build.py https://USERNAME.github.io/REPOSITORY/
Chat apps (Telegram, WhatsApp, Facebook) do not run JavaScript, so the preview
title and image have to be written into the HTML itself.
"""
import html, json, re, sys
from datetime import datetime
from pathlib import Path

root = Path(__file__).resolve().parent.parent
cfg = json.loads((root / "data/invitation.json").read_text(encoding="utf-8"))
base = (sys.argv[1].rstrip("/") + "/") if len(sys.argv) > 1 else ""
problems = []

def check(path):
    if path and not path.startswith(("http://", "https://")):
        f = root / path
        if not f.is_file():
            problems.append(f"Missing file (names are case-sensitive): {path}")
        elif f.stat().st_size > 50 * 1024 * 1024:
            problems.append(f"Too large for GitHub, use a YouTube link: {path}")
        elif f.suffix.lower() in (".jpg", ".jpeg", ".png") and f.stat().st_size > 800 * 1024:
            problems.append(f"Large photo, compress it: {path}")

hero = cfg.get("hero", {}).get("image", "")
check(hero)
check(cfg.get("music", {}).get("src"))
for p in cfg.get("gallery", []):
    check(p.get("src"))
for v in cfg.get("videos", []):
    check(v.get("src") or v.get("url"))
    check(v.get("poster"))
try:
    if datetime.fromisoformat(cfg["event"]["start"]).tzinfo is None:
        problems.append('event.start needs a time zone offset, e.g. "+03:00"')
except (KeyError, ValueError):
    problems.append('event.start must look like "2027-01-23T14:00:00+03:00"')

e = lambda s: html.escape(str(s), quote=True)
title = f"{cfg['names']} · {cfg['event'].get('title', '')}"
desc = cfg.get("cover", {}).get("subtitle", "You are invited")
image = hero if hero.startswith("http") else base + hero
block = f"""<!-- META:START (rewritten by tools/build.py) -->
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{e(image)}">
<!-- META:END -->"""
index = root / "index.html"
index.write_text(re.sub(r"<!-- META:START.*?META:END -->", lambda _: block,
                        index.read_text(encoding="utf-8"), flags=re.S), encoding="utf-8")
print("Updated link preview in index.html")
if not base:
    print("Note: pass your site address so the preview image gets a full URL.")
for p in problems:
    print("WARNING:", p)
sys.exit(1 if problems else 0)
