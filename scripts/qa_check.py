#!/usr/bin/env python3
"""
Automated Technical SEO & Integrity Checker for abdulrhmanpromax.github.io.
Exits non-zero if any critical check fails.
"""
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

REPO = pathlib.Path(__file__).resolve().parent.parent
EXPECTED_GSC = '<meta name="google-site-verification" content="YQFPMIRPt-_kMCszNCPYUT1iYQPeNmMzkVzXWX-HSXY" />'
errors = []

# 1. Verify Google Search Console meta tag in /index.html (exact, literal, non-duplicated)
home_html = (REPO / "index.html").read_text(encoding="utf-8")
gsc_count = home_html.count(EXPECTED_GSC)
if gsc_count != 1:
    errors.append(f"Expected exact Google verification tag once in index.html, found {gsc_count}")

# 2. Verify robots.txt
robots = REPO / "robots.txt"
if not robots.exists():
    errors.append("Missing robots.txt")
else:
    txt = robots.read_text(encoding="utf-8")
    if "Sitemap: https://abdulrhmanpromax.github.io/sitemap.xml" not in txt:
        errors.append("robots.txt missing Sitemap directive")

# 3. Verify sitemap.xml (valid XML, HTTPS, no duplicates, no APK, no 404)
sitemap = REPO / "sitemap.xml"
sitemap_locs = []
if not sitemap.exists():
    errors.append("Missing sitemap.xml")
else:
    try:
        tree = ET.parse(sitemap)
        root = tree.getroot()
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        for loc in root.findall(".//sm:loc", ns):
            u = (loc.text or "").strip()
            if not u.startswith("https://abdulrhmanpromax.github.io/"):
                errors.append(f"Invalid sitemap URL host/scheme: {u}")
            if u.endswith(".apk"):
                errors.append(f"APK URL must not be in sitemap: {u}")
            if "404" in u:
                errors.append(f"404 URL must not be in sitemap: {u}")
            if u in sitemap_locs:
                errors.append(f"Duplicate URL in sitemap: {u}")
            sitemap_locs.append(u)
    except ET.ParseError as e:
        errors.append(f"Invalid sitemap.xml: {e}")

# 4. Inspect all generated portfolio HTML pages
html_files = []
for f in sorted(REPO.rglob("*.html")):
    rel = f.relative_to(REPO)
    top = rel.parts[0]
    if top in {".git", "drone", "masareefak", "rafiqak", "space-drone-mobile"}:
        continue
    html_files.append(f)

titles = {}
descs = {}
for f in html_files:
    rel = str(f.relative_to(REPO))
    content = f.read_text(encoding="utf-8")
    is_404 = rel == "404.html"

    # Title
    m_title = re.search(r"<title>(.*?)</title>", content, re.S)
    if not m_title or not m_title.group(1).strip():
        errors.append(f"[{rel}] Missing <title>")
    else:
        t = m_title.group(1).strip()
        if t in titles and not is_404:
            errors.append(f"[{rel}] Duplicate <title> also in {titles[t]}: {t}")
        titles[t] = rel

    # Meta description
    m_desc = re.search(r'<meta name="description" content="([^"]*)"', content)
    if not m_desc or not m_desc.group(1).strip():
        errors.append(f"[{rel}] Missing meta description")
    else:
        d = m_desc.group(1).strip()
        if d in descs and not is_404:
            errors.append(f"[{rel}] Duplicate meta description also in {descs[d]}")
        descs[d] = rel

    # Canonical
    if 'rel="canonical"' not in content:
        errors.append(f"[{rel}] Missing canonical link")

    # Exactly one H1
    h1_count = len(re.findall(r"<h1[\s>]", content))
    if h1_count != 1:
        errors.append(f"[{rel}] Expected 1 <h1>, found {h1_count}")

    # Valid JSON-LD
    ld_blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', content, re.S)
    if not ld_blocks:
        errors.append(f"[{rel}] Missing JSON-LD structured data")
    for idx, blk in enumerate(ld_blocks):
        try:
            json.loads(blk)
        except json.JSONDecodeError as e:
            errors.append(f"[{rel}] Invalid JSON-LD block #{idx + 1}: {e}")

    # Check local asset paths (img src & source srcset)
    for src in re.findall(r'(?:src|srcset)="([^"]+)"', content):
        if src.startswith(("http://", "https://", "data:", "#")):
            continue
        clean = src.split("#")[0].split("?")[0]
        if not clean:
            continue
        if clean.startswith("/"):
            target = REPO / clean.lstrip("/")
        else:
            target = (f.parent / clean).resolve()
        if not target.exists():
            errors.append(f"[{rel}] Missing local asset: {src}")

print(f"Checked {len(html_files)} HTML pages, {len(sitemap_locs)} sitemap URLs.")
if errors:
    print("FAILURES:")
    for err in errors:
        print(f"  - {err}")
    sys.exit(1)
print("ALL SEO & INTEGRITY CHECKS PASSED.")
