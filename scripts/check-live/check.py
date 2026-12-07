#!/usr/bin/env python3
"""Check that the live site serves the same files as the code.

Usage: python3 -I scripts/check-live/check.py [base-url]

Every file tracked by git is downloaded from the live site and compared byte for
byte. Files GitHub Pages does not serve (names starting with a dot, and CNAME)
are skipped. A file that differs is tried again for a few minutes, because a
publish can take a moment to reach everyone. Exits 1 if anything still differs.

A file deleted from the code but still on the site is not detected.
"""
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://pivotlabsleadership.com").rstrip("/")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TRIES = int(os.environ.get("CHECK_TRIES", "11"))
WAIT = int(os.environ.get("CHECK_WAIT", "60"))
SKIP = {"CNAME"}


def git(*args):
    return subprocess.check_output(["git", "-C", ROOT, *args]).decode("utf-8")


def published_files():
    names = [n for n in git("ls-files", "-z").split("\0") if n]
    return [n for n in names
            if n not in SKIP and not any(p.startswith(".") for p in n.split("/"))]


def problem(name, stamp):
    """Return None if the live copy matches, or a short reason if it doesn't."""
    url = f"{BASE}/{urllib.parse.quote(name)}?check={stamp}"
    request = urllib.request.Request(url, headers={"Cache-Control": "no-cache",
                                                   "User-Agent": "pivot-labs-live-check"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            live = response.read()
    except urllib.error.HTTPError as error:
        if not (name == "404.html" and error.code == 404):
            return f"the site answered {error.code}"
        live = error.read()
    except Exception as error:  # network trouble: report it and try again
        return f"could not be downloaded ({error.__class__.__name__})"
    with open(os.path.join(ROOT, name), "rb") as handle:
        return None if handle.read() == live else "is different from the code"


def main():
    commit = git("rev-parse", "--short", "HEAD").strip()
    files = published_files()
    print(f"Comparing {len(files)} files at {BASE} with commit {commit}")
    waiting = files
    for attempt in range(1, TRIES + 1):
        found = {n: problem(n, f"{commit}-{attempt}") for n in waiting}
        found = {n: why for n, why in found.items() if why}
        waiting = list(found)
        if not waiting:
            print(f"MATCH: all {len(files)} files on the live site are the same as the code.")
            return 0
        print(f"Try {attempt} of {TRIES}: {len(waiting)} not matching yet.")
        if attempt < TRIES:
            time.sleep(WAIT)
    print(f"\nNO MATCH: {len(waiting)} file(s) on the live site do not match commit {commit}:")
    for name, why in found.items():
        print(f"  {name}: {why}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
