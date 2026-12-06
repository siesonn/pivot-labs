#!/usr/bin/env python3
"""Render the 1200 x 630 link preview picture for each tool in items.json.
Run from the repository's top folder:  python3 -I scripts/share-images/build.py [slug ...]
Output: assets/img/share/tools/<slug>.png. Needs Google Chrome (google-chrome on the path)."""
import json, html, pathlib, subprocess, sys, tempfile, shutil
root = pathlib.Path(__file__).resolve().parents[2]
here = root / "scripts" / "share-images"
items = json.loads((here / "items.json").read_text(encoding="utf-8"))["tools"]
tpl = (here / "template.html").read_text(encoding="utf-8")
out = root / "assets" / "img" / "share" / "tools"
out.mkdir(parents=True, exist_ok=True)
slugs = sys.argv[1:] or list(items)
for slug in slugs:
    name, promise = items[slug]
    page = (tpl.replace("{{KIND}}", "Free leadership tool").replace("{{NAME}}", html.escape(name)).replace("{{PROMISE}}", html.escape(promise).replace("to-do", '<span style="white-space:nowrap">to-do</span>')))
    tmp = here / f"_tmp-{slug}.html"
    tmp.write_text(page, encoding="utf-8")
    try:
        subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
            "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=4000",
            f"--screenshot={out / (slug + '.png')}", tmp.as_uri()], check=True, capture_output=True)
    finally:
        tmp.unlink(missing_ok=True)
    print("made", slug)
