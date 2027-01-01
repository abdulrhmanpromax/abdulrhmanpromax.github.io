#!/usr/bin/env python3
"""
Automated Technical SEO, Integrity & Non-Commercial Compliance Checker
for abdulrhmanpromax.github.io. Exits non-zero on any failure.
"""
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

REPO = pathlib.Path(__file__).resolve().parent.parent
EXPECTED_GSC = '<meta name="google-site-verification" content="YQFPMIRPt-_kMCszNCPYUT1iYQPeNmMzkVzXWX-HSXY" />'

FORBIDDEN_COMMERCIAL = [
    # Arabic commercial CTAs / freelance / sales
    "اطلب مشروعك", "متاح للتعاقد", "خدمات التطوير المتاحة للتعاقد",
    "استأجرني", "للتعاقد", "اطلب عرض سعر", "عروض الأسعار",
    "بوابة دفع", "أضف للسلة", "اشتر الآن", "احجز الآن",
    "استشارة مدفوعة", "متجر التطبيقات", "عملائي", "عملاؤنا",
    "foonstore.store", "foon-store", "Foon Store",
    # English commercial CTAs / freelance / sales
    "Hire Me", "Available for freelance", "Available for Hire",
    "Development Services Available for Hire", "Buy Now", "Order Now",
    "Request a Quote", "Get a Quote", "Paid Services", "Book Now",
    "Business Inquiry", "Add to Cart", "Checkout", "Payment gateway",
    "MerchantReturnPolicy", "ShoppingCart", "BuyAction",
]

errors = []

# 1. Verify exact Google Search Console verification tag in /index.html
home_html = (REPO / "index.html").read_text(encoding="utf-8")
gsc_count = home_html.count(EXPECTED_GSC)
if gsc_count != 1:
    errors.append(f"Expected exact Google verification tag once in index.html, found {gsc_count}")

# 2. Verify robots.txt
robots = REPO / "robots.txt"
if not robots.exists():
    errors.append("Missing robots.txt")
elif "Sitemap: https://abdulrhmanpromax.github.io/sitemap.xml" not in robots.read_text(encoding="utf-8"):
    errors.append("robots.txt missing Sitemap directive")

# 3. Verify sitemap.xml (valid XML, HTTPS, no duplicates, no APK, no 404, no foon-store)
sitemap = REPO / "sitemap.xml"
sitemap_locs = []
if not sitemap.exists():
    errors.append("Missing sitemap.xml")
else:
    try:
        root = ET.parse(sitemap).getroot()
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        for loc in root.findall(".//sm:loc", ns):
            u = (loc.text or "").strip()
            if not u.startswith("https://abdulrhmanpromax.github.io/"):
                errors.append(f"Invalid sitemap URL host/scheme: {u}")
            if u.endswith(".apk") or "404" in u or "foon-store" in u:
                errors.append(f"Disallowed URL in sitemap: {u}")
            if u in sitemap_locs:
                errors.append(f"Duplicate URL in sitemap: {u}")
            sitemap_locs.append(u)
    except ET.ParseError as e:
        errors.append(f"Invalid sitemap.xml: {e}")

# 4. Inspect all portfolio HTML pages
html_files = []
for f in sorted(REPO.rglob("*.html")):
    rel = f.relative_to(REPO)
    if rel.parts[0] in {".git", "drone", "masareefak", "rafiqak", "space-drone-mobile", "haram-3d", "sanaa-open-world"}:
        continue
    html_files.append(f)

titles = {}
descs = {}
for f in html_files:
    rel = str(f.relative_to(REPO))
    content = f.read_text(encoding="utf-8")
    is_404 = rel == "404.html"

    # Commercial phrase scan
    lower_c = content.lower()
    for term in FORBIDDEN_COMMERCIAL:
        if term.lower() in lower_c:
            errors.append(f"[{rel}] Forbidden commercial phrase found: '{term}'")

    m_title = re.search(r"<title>(.*?)</title>", content, re.S)
    if not m_title or not m_title.group(1).strip():
        errors.append(f"[{rel}] Missing <title>")
    else:
        t = m_title.group(1).strip()
        if t in titles and not is_404:
            errors.append(f"[{rel}] Duplicate <title> also in {titles[t]}: {t}")
        titles[t] = rel

    m_desc = re.search(r'<meta name="description" content="([^"]*)"', content)
    if not m_desc or not m_desc.group(1).strip():
        errors.append(f"[{rel}] Missing meta description")
    else:
        d = m_desc.group(1).strip()
        if d in descs and not is_404:
            errors.append(f"[{rel}] Duplicate meta description also in {descs[d]}")
        descs[d] = rel

    if 'rel="canonical"' not in content:
        errors.append(f"[{rel}] Missing canonical link")

    if len(re.findall(r"<h1[\s>]", content)) != 1:
        errors.append(f"[{rel}] Expected exactly 1 <h1>")

    ld_blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', content, re.S)
    if not ld_blocks:
        errors.append(f"[{rel}] Missing JSON-LD structured data")
    for idx, blk in enumerate(ld_blocks):
        try:
            json.loads(blk)
        except json.JSONDecodeError as e:
            errors.append(f"[{rel}] Invalid JSON-LD block #{idx + 1}: {e}")

    for src in re.findall(r'(?:src|srcset)="([^"]+)"', content):
        if src.startswith(("http://", "https://", "data:", "#")):
            continue
        clean = src.split("#")[0].split("?")[0]
        if not clean:
            continue
        target = REPO / clean.lstrip("/") if clean.startswith("/") else (f.parent / clean).resolve()
        if not target.exists():
            errors.append(f"[{rel}] Missing local asset: {src}")

# 5. Also scan app.js, projects.json, llms.txt, README.md for commercial phrases
for extra in ["app.js", "projects.json", "llms.txt", "README.md"]:
    txt = (REPO / extra).read_text(encoding="utf-8").lower()
    for term in FORBIDDEN_COMMERCIAL:
        if term.lower() in txt:
            errors.append(f"[{extra}] Forbidden commercial phrase found: '{term}'")

# 6. Ensure no CNAME is active prematurely
if (REPO / "CNAME").exists():
    errors.append("CNAME file must not be created before is-a.dev PR approval")

print(f"Checked {len(html_files)} HTML pages, {len(sitemap_locs)} sitemap URLs, plus non-commercial compliance.")
if errors:
    print("FAILURES:")
    for err in errors:
        print(f"  - {err}")
    sys.exit(1)
print("ALL SEO, INTEGRITY & NON-COMMERCIAL CHECKS PASSED.")
