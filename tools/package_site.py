"""Make a local review ZIP of exactly the site exposed by the launcher.

Run python tools/package_site.py [path-to.zip] [--extract new-directory].
The archive and optional verification tree belong outside this checkout.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = {".git", "node_modules", "src", "build", "tests", "tools",
           "work", "originals", "reference", "model", "__pycache__"}
LAUNCH = ("Start M3 Studio.cmd", "tools/serve.mjs", "tools/assets.mjs")
PACKED = {".webp", ".mp4", ".mp3", ".jpg", ".png", ".woff2", ".bin", ".blend"}

def candidates(folder):
    for entry in folder.iterdir():
        if entry.name in PRIVATE or entry.name.startswith("."):
            continue
        if entry.is_symlink() or entry.resolve() != entry:
            continue
        if entry.is_dir():
            yield from candidates(entry)
        elif entry.is_file():
            yield entry.relative_to(ROOT).as_posix()

def public_files():
    # Both the packaging tool and the in-memory browser use the launcher's
    # file checks. Source material cannot become public merely by being local.
    js = """
import {assetFor} from './tools/assets.mjs'
import {readFileSync} from 'node:fs'
const all=JSON.parse(readFileSync(0,'utf8')),files=[]
for(const path of all){
  const r=await assetFor('/'+path)
  if(r.status===200 && r.file && r.end>=0)files.push(path)
}
process.stdout.write(JSON.stringify(files))
"""
    result = subprocess.run(["node", "--input-type=module", "-e", js],
                            cwd=ROOT, input=json.dumps(sorted(candidates(ROOT))),
                            encoding="utf8", capture_output=True, check=True)
    files = sorted(set(json.loads(result.stdout)) | set(LAUNCH))
    required = {
        "index.html", "garage/road.js", "garage/vendor/codec.js", "garage/reel.js",
        "review/index.html", "review/collection.js", "review/credits.txt",
        "garage/comparison.js", "garage/takes.js", "garage/camera.js", "garage/engine-take.js",
        "e46/bay/frame.bin", "e46/bay/motor.bin", "e46/cabin/cabin.bin",
        "f80/bay/bay.bin", "f80/interior/detail.bin", "f80/interior/idrive.webp",
        "e46/s54-engine/S54_engine.blend", "e46/s54-engine/S54_parts.csv",
        "e46/s54-engine/assets/S54_realtime.glb", "e46/s54-engine/assets/S54_full.glb",
        "g80/car.glb", "g80/three-LICENSE.txt", "g80/meshoptimizer-LICENSE.md",
        "garage/vendor/Mediabunny-LICENSE.txt", "g80/fonts/OFL.txt",
        *[f"garage/audio/{car}.mp3" for car in ("e46", "f80", "g80")],
        *[f"{car}/index.html" for car in ("e46", "f80", "g80")],
    }
    if required.difference(files):
        raise ValueError("Missing required site files: "+repr(sorted(required.difference(files))))
    if any(name.lower().endswith((".dat",".pdf",".wav",".py",".ps1")) for name in files):
        raise ValueError("Private files in manifest")
    return files

def outside(path):
    p = path.resolve()
    if p == ROOT or ROOT in p.parents:
        raise ValueError("Choose an output outside the source tree")
    return p

def create(target, extract):
    files = public_files()
    target.parent.mkdir(exist_ok=True, parents=True)
    if extract and extract.exists():
        raise FileExistsError(extract)
    if target.suffix.lower() != ".zip":
        raise ValueError("Expected a .zip destination")
    with tempfile.TemporaryDirectory(prefix="m3-zip-", dir=target.parent) as tmp:
        out = Path(tmp)/target.name
        with ZipFile(out, "x", compression=ZIP_DEFLATED, compresslevel=6) as z:
            for name in files:
                source = ROOT/name
                if source.is_symlink() or source.resolve() != source:
                    raise ValueError(source)
                method = ZIP_STORED if source.suffix in PACKED else ZIP_DEFLATED
                z.write(source, "M3 Studio/"+name, compress_type=method)
        with ZipFile(out) as z:
            if z.namelist() != ["M3 Studio/"+f for f in files]:
                raise ValueError("Unexpected entries")
            bad = z.testzip()
            if bad:
                raise ValueError("CRC check failed on "+bad)
            if extract:
                z.extractall(extract)
                for f in files:
                    old = ROOT/f
                    copy = extract/"M3 Studio"/f
                    if copy.stat().st_size != old.stat().st_size:
                        raise ValueError("Unpacked size mismatch: "+f)
        out.replace(target)
    print(f"{target}: {len(files)} files, {target.stat().st_size/1e6:.1f} MB. CRC verified.")
    if extract:
        print("Unpacked for tests in", extract/"M3 Studio")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("file", type=Path, nargs="?", default=ROOT.parent/"M3-Studio-Launch.zip")
    parser.add_argument("--extract", type=Path)
    parser.add_argument("--list", action="store_true")
    args = parser.parse_args()
    if args.list:
        for name in public_files():
            print(name)
    else:
        create(outside(args.file), outside(args.extract) if args.extract else None)
