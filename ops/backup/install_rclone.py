#!/usr/bin/env python3
"""Install rclone into /usr/local/bin during the Docker build.

Why a script: downloads.rclone.org returns HTTP 403 for Python's default
User-Agent, so we send a normal one, and fall back to a pinned GitHub release.
"""
import io, os, shutil, stat, sys, urllib.request, zipfile

VERSION = "v1.68.2"  # pinned fallback
URLS = [
    "https://downloads.rclone.org/rclone-current-linux-amd64.zip",
    f"https://downloads.rclone.org/{VERSION}/rclone-{VERSION}-linux-amd64.zip",
    f"https://github.com/rclone/rclone/releases/download/{VERSION}/rclone-{VERSION}-linux-amd64.zip",
]
HEADERS = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) gameon-backup-build"}

def main():
    last = None
    for url in URLS:
        try:
            print(f"[rclone] trying {url}", flush=True)
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            if len(data) < 1_000_000:
                raise RuntimeError(f"download too small: {len(data)} bytes")
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                member = next(n for n in z.namelist() if n.endswith("/rclone"))
                with z.open(member) as src, open("/usr/local/bin/rclone", "wb") as dst:
                    shutil.copyfileobj(src, dst)
            os.chmod("/usr/local/bin/rclone", os.stat("/usr/local/bin/rclone").st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
            print("[rclone] installed OK", flush=True)
            return 0
        except Exception as e:  # try next URL
            last = e
            print(f"[rclone] failed: {e}", flush=True)
    print(f"[rclone] all sources failed, last error: {last}", file=sys.stderr)
    return 1

if __name__ == "__main__":
    sys.exit(main())
