#!/usr/bin/env python3
"""Render the 1200 x 630 link preview picture for each tool and each guide in items.json.
Run from the repository's top folder:  python3 -I scripts/share-images/build.py [slug ...]
A plain slug is a tool ("time-method-picker"); a guide is written "guides/<slug>" ("guides/skill-and-will").
With no slugs it makes everything.
Output: assets/img/share/tools/<slug>.png and assets/img/share/guides/<slug>.png. Needs Google Chrome (google-chrome on the path)."""
import json, html, pathlib, subprocess, sys, tempfile, shutil
root = pathlib.Path(__file__).resolve().parents[2]
here = root / "scripts" / "share-images"
data = json.loads((here / "items.json").read_text(encoding="utf-8"))
KINDS = {"tools": "Free leadership tool", "guides": "Free visual guide"}
tpl = (here / "template.html").read_text(encoding="utf-8")
jobs = [(g, s) for g in KINDS for s in data.get(g, {})]
if sys.argv[1:]:
    jobs = [(a.split("/")[0], a.split("/")[1]) if "/" in a else ("tools", a) for a in sys.argv[1:]]
for group, slug in jobs:
    name, promise = data[group][slug]
    out = root / "assets" / "img" / "share" / group
    out.mkdir(parents=True, exist_ok=True)
    page = (tpl.replace("{{KIND}}", KINDS[group]).replace("{{NAME}}", html.escape(name)).replace("{{PROMISE}}", html.escape(promise).replace("to-do", '<span style="white-space:nowrap">to-do</span>')))
    tmp = here / f"_tmp-{group}-{slug}.html"
    tmp.write_text(page, encoding="utf-8")
    try:
        subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
            "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=4000",
            f"--screenshot={out / (slug + '.png')}", tmp.as_uri()], check=True, capture_output=True)
    finally:
        tmp.unlink(missing_ok=True)
    print("made", group, slug)
