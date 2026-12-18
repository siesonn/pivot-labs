#!/usr/bin/env python3
"""Build the data for the "How it all connects" board (connections/index.html).

Run from anywhere, before every push:  python3 -I scripts/connections/build.py
It reads the pages themselves, so there is no separate list to keep:
  - tools/index.html: the topics (the All Tools groups) and the tools in each, in order
  - each tool page: its visual guide link and its hand-picked Related tools
  - each guide page: the guide's name (its <h1>)
  - scripts/latest/articles/*.html, when that folder exists: each article's META block
    (topic, tool, guide, also, related)
Output: assets/js/connections-data.js (a script file, because the site's security rules
don't let a page fetch data files). Prints what it found and stops if a link is broken."""
import html, json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parents[2]


def text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def fail(msg):
    sys.exit("connections: " + msg)


index = (root / "tools" / "index.html").read_text(encoding="utf-8")
topics, items = [], {}
for m in re.finditer(r'<section class="tool-group" aria-labelledby="cat-(\w+)">(.*?)</section>', index, re.S):
    key, body = m.group(1), m.group(2)
    name = text(re.search(r"<h2[^>]*>(.*?)</h2>", body, re.S).group(1))
    members = []
    for a in re.finditer(r'<a href="([\w-]+)/index.html">.*?<span class="tool-name">(.*?)</span><span class="tool-line">(.*?)</span>', body, re.S):
        slug = a.group(1)
        members.append(slug)
        items[slug] = {"kind": "tool", "name": text(a.group(2)), "line": text(a.group(3)), "topic": key,
                       "url": f"../tools/{slug}/index.html", "links": []}
    topics.append({"key": key, "name": name, "items": members})
if len(topics) < 2 or not items:
    fail("couldn't read the groups on tools/index.html")

for slug, it in list(items.items()):
    page = (root / "tools" / slug / "index.html").read_text(encoding="utf-8")
    g = re.search(r'class="small guide-link">.*?<a href="\.\./\.\./guides/([\w-]+)/index.html"', page, re.S)
    if g:
        gpage = root / "guides" / g.group(1) / "index.html"
        if not gpage.exists():
            fail(f"{slug} links a guide that doesn't exist: {g.group(1)}")
        it["guide"] = {"name": text(re.search(r"<h1[^>]*>(.*?)</h1>", gpage.read_text(encoding="utf-8"), re.S).group(1)),
                       "url": f"../guides/{g.group(1)}/index.html"}
    rel = re.search(r'<section class="related".*?</section>', page, re.S)
    for r in re.findall(r'<a href="\.\./([\w-]+)/index.html">', rel.group(0) if rel else ""):
        if r not in items:
            fail(f"{slug} lists a related tool that isn't on All Tools: {r}")
        if r != slug:
            it["links"].append(r)

# Articles (Latest in Leadership). Only articles in the repo, so banked ones show once they're released.
arts = root / "scripts" / "latest" / "articles"
for f in sorted(arts.glob("*.html")) if arts.exists() else []:
    meta = re.search(r"<!--META\s*(\{.*?\})\s*META-->", f.read_text(encoding="utf-8"), re.S)
    if not meta:
        continue
    m = json.loads(meta.group(1))
    aid = "article:" + f.stem
    links = [m["tool"]["slug"]] if m.get("tool") else []
    links += [a["slug"] for a in m.get("also", [])]
    links += ["article:" + r for r in m.get("related", [])]
    if m.get("topic") not in {t["key"] for t in topics}:
        fail(f"article {f.stem} has an unknown topic: {m.get('topic')}")
    items[aid] = {"kind": "article", "name": m["title"], "line": m.get("dek", ""), "topic": m["topic"],
                  "url": f"../latest/{f.stem}/index.html", "date": m.get("date", ""), "links": links}
    next(t for t in topics if t["key"] == m["topic"])["items"].append(aid)

# A string joins two cards either way, so make every link two-way and drop ones that point nowhere.
for iid, it in items.items():
    for other in list(it["links"]):
        if other not in items:
            fail(f"{iid} links to {other}, which isn't on the site")
        if iid not in items[other]["links"]:
            items[other]["links"].append(iid)
for it in items.values():
    it["links"] = list(dict.fromkeys(it["links"]))

out = root / "assets" / "js" / "connections-data.js"
data = {"topics": topics, "items": items}
out.write_text("/* Made by scripts/connections/build.py from the site's own pages. Don't edit by hand: run the script. */\n"
               "window.PL_CONNECTIONS = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
strings = sum(len(i["links"]) for i in items.values()) // 2
print(f"connections: {len(topics)} topics, {sum(i['kind'] == 'tool' for i in items.values())} tools, "
      f"{sum('guide' in i for i in items.values())} guides, {sum(i['kind'] == 'article' for i in items.values())} articles, {strings} strings")
for t in topics:
    print(f"  {t['name']}: {len(t['items'])}")
