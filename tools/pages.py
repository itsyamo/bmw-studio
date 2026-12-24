"""Prepare a static Pages commit from HEAD. Does not push or switch checkouts.

Fetch origin before running this. The only allowed parent is the published
site, so the private source branch and its references never enter site history.
"""
from __future__ import annotations

import os
from pathlib import Path
import subprocess
import tempfile

from package_site import ROOT, LAUNCH, public_files

def git(*args, data=None, env=None):
    return subprocess.run(["git", *args], input=data, cwd=ROOT, env=env,
                          stdout=subprocess.PIPE, check=True).stdout.decode().strip()

def prepare():
    if git("status", "--porcelain", "--untracked-files=normal"):
        raise ValueError("Commit the intended source files or use a clean checkout")
    head = git("rev-parse", "HEAD")
    site = "refs/remotes/origin/gh-pages"
    parent = git("for-each-ref", "--format=%(objectname)", site)
    allowed = set(public_files()).difference(LAUNCH)
    if parent and not git("log", "-1", "--format=%s", parent).startswith("Publish M3 Studio from "):
        raise ValueError("Inspect the existing gh-pages branch before changing it")
    entries = {}
    for line in git("ls-tree", "-r", head).splitlines():
        info, path = line.split("\t", 1)
        if path not in allowed:
            continue
        if not info.startswith("100644 blob "):
            raise ValueError("Unexpected mode for " + path)
        entries[path] = info.split()[-1]
    if set(entries) != allowed:
        raise ValueError("Untracked runtime inputs: " + repr(allowed.difference(entries.keys())))
    entries[".nojekyll"] = git("hash-object", "-w", "--stdin", data=b"")
    with tempfile.TemporaryDirectory(prefix="m3-pages-") as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(tmp) / "index"))
        index = "".join(f"100644 {obj}\t{p}\0" for p, obj in sorted(entries.items()))
        git("update-index", "-z", "--index-info", data=index.encode(), env=env)
        tree = git("write-tree", env=env)
    if set(git("ls-tree", "-r", "--name-only", tree).splitlines()) != set(entries):
        raise ValueError("Site manifest mismatch")
    if parent and tree == git("rev-parse", parent + "^{tree}"):
        return parent
    parents = ["-p", parent] if parent else []
    return git("commit-tree", tree, *parents, "-m", "Publish M3 Studio from " + head[:12])

if __name__ == "__main__":
    print(prepare())
