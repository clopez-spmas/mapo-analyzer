"""Prepare a versioned, cache-safe GitHub Pages build without modifying source files."""
import json
import re
import sys
from pathlib import Path

site = Path(sys.argv[1])
version = sys.argv[2]
if not re.fullmatch(r"[a-f0-9]{40}", version):
    raise ValueError("Invalid build version")
index = site / "index.html"
html = index.read_text(encoding="utf-8")
if html.count("__MAPO_BUILD_VERSION__") != 1:
    raise ValueError("Missing or repeated version marker")
html = html.replace("__MAPO_BUILD_VERSION__", version)
# Version each local JS, stylesheet and instruction PDF; leave third-party URLs unchanged.
def version_asset(match):
    prefix, path, suffix = match.groups()
    if not (site / path).is_file():
        raise FileNotFoundError(path)
    return f"{prefix}{path}?v={version}{suffix}"

html = re.sub(r'((?:src|href)=")((?:js|css|instrucciones)/[^"?#]+)(")', version_asset, html)
index.write_text(html, encoding="utf-8")
(site / "version.json").write_text(json.dumps({"version": version}) + "\n", encoding="utf-8")
