#!/usr/bin/env python3
"""Write the same footer on every page (December 23, 2026).

Run from anywhere:  python3 -I scripts/footer/build.py
Check only:         python3 -I scripts/footer/build.py --check

To add, rename or reorder a footer link, change LINKS and run it. The page you are on is marked
aria-current="page". A visual guide keeps its own line ("A visual guide to the ..."), because it is
also what prints. Tool pages keep the tool-page-footer class (screenshot view and print hide it).
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LINKS = [  # words, folder, address from the top folder
    ("Home", "", ""),
    ("Start Here", "start", "start/index.html"),
    ("All Tools", "tools", "tools/index.html"),
    ("Visual Guides", "guides", "guides/index.html"),
    ("About", "about", "about/index.html"),
]
LINE = "Free tools and guides for the everyday parts of leading."
FEEDBACK = ('<a href="https://forms.gle/YhxYQqcAtavATULi6" target="_blank" rel="noopener">Send feedback'
            '<span aria-hidden="true">&nbsp;↗︎</span><span class="visually-hidden"> (opens in a new tab)</span></a>')
EMAIL = '<a href="mailto:hello@pivotlabsleadership.com">hello@pivotlabsleadership.com</a>'
FOOTER = re.compile(r'<footer class="(site-footer[^"]*)">.*?</footer>', re.S)


def footer(cls, folder, old, is_404=False):
    up = "/" if is_404 else ("../" * len(folder.split("/")) if folder else "")
    items = []
    for words, where, href in LINKS:
        if is_404:  # served at any address, so every link starts with /
            url = "/" + (where + "/" if where else "")
        else:
            url = up + href or "./"
        here = ' aria-current="page"' if not is_404 and where == folder else ""
        items.append(f'<a href="{url}"{here}>{words}</a>')
    own = re.search(r"<span[^>]*>(A visual guide to [^<]*)</span>", old)
    return (f'<footer class="{cls}"><div><span>Pivot Labs · <em>Navigating Everyday Leadership</em></span>'
            f'<span class="footer-about">{own.group(1) if own else LINE}</span>'
            f'<nav class="footer-links" aria-label="Footer">{" ".join(items + [FEEDBACK, EMAIL])}</nav></div></footer>')


def main():
    check, changed, count = "--check" in sys.argv, [], 0
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d[0] != "." and not (base == ROOT and d in ("assets", "scripts")))
        for name in files:
            is_404 = base == ROOT and name == "404.html"
            if name != "index.html" and not is_404:
                continue
            path = os.path.join(base, name)
            rel = os.path.relpath(path, ROOT)
            with open(path, encoding="utf-8", newline="") as f:
                page = f.read()
            found = FOOTER.findall(page)
            if len(found) != 1:
                sys.exit(f"{rel}: expected one site footer, found {len(found)}")
            folder = "" if base == ROOT else os.path.relpath(base, ROOT).replace(os.sep, "/")
            new = FOOTER.sub(lambda m: footer(m.group(1), folder, m.group(0), is_404), page)
            count += 1
            if new != page:
                changed.append(rel)
                if not check:
                    with open(path, "w", encoding="utf-8", newline="") as f:
                        f.write(new)
    print(f"{count} pages, {len(changed)} {'out of date' if check else 'updated'}")
    if check and changed:
        sys.exit("\n".join(changed))


if __name__ == "__main__":
    main()
