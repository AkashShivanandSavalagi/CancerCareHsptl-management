#!/usr/bin/env python3
"""Package the CancerCare Analytics project into download/cancercare-analytics.zip."""
import os
import zipfile
from pathlib import Path

ROOT = Path("/home/z/my-project")
OUT = ROOT / "download" / "cancercare-analytics.zip"
TOP = "cancercare-analytics"

EXCLUDE_DIRS = {
    "node_modules",
    ".next",
    ".git",
    ".zscripts",
    "download",
    "upload",
    "dist",
    ".turbo",
    ".vercel",
    "node_modules.bak",
    "skills",
    "db",
}
EXCLUDE_FILES = {".env", ".env.local", "dev.log", "server.log", ".DS_Store"}
EXCLUDE_EXT = {".log"}

OUT.parent.mkdir(parents=True, exist_ok=True)
if OUT.exists():
    OUT.unlink()

count = 0
total_bytes = 0
FIXED_DATE = (2026, 1, 1, 0, 0, 0)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDE_DIRS)
        for filename in sorted(filenames):
            if filename in EXCLUDE_FILES or Path(filename).suffix in EXCLUDE_EXT:
                continue
            full = Path(dirpath) / filename
            rel = full.relative_to(ROOT)
            try:
                size = full.stat().st_size
            except OSError:
                continue
            info = zipfile.ZipInfo(str(Path(TOP) / rel), date_time=FIXED_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(full, "rb") as fh:
                data = fh.read()
            zf.writestr(info, data)
            count += 1
            total_bytes += size

print(f"files: {count}")
print(f"raw size: {total_bytes / 1024:.0f} KB")
print(f"zip size: {OUT.stat().st_size / 1024:.0f} KB")
print(f"out: {OUT}")
