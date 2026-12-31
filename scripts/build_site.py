#!/usr/bin/env python3
"""
Static Site & Technical SEO Builder for abdulrhmanpromax.github.io
Generates:
  - /index.html (Arabic, with literal Google Search Console verification tag)
  - /en/index.html (English)
  - /about/ & /en/about/
  - /projects/, /apps/, /websites/, /contact/, /privacy/, /blog/
  - /apps/<id>/ for all 12 projects in projects.json
  - /404.html
  - /robots.txt
  - /sitemap.xml
  - /llms.txt

Zero external dependencies. Preserves all existing APK release URLs and sub-apps.
"""
import html
import json
import pathlib
from datetime import datetime

REPO = pathlib.Path(__file__).resolve().parent.parent
BASE_URL = "https://abdulrhmanpromax.github.io"
PERSON_ID = f"{BASE_URL}/#person"
WEBSITE_ID = f"{BASE_URL}/#website"
GOOGLE_VERIFICATION_META = (
    '<meta name="google-site-verification" '
    'content="YQFPMIRPt-_kMCszNCPYUT1iYQPeNmMzkVzXWX-HSXY" />'
)
TODAY = "2027-01-01"

projects = json.loads((REPO / "projects.json").read_text(encoding="utf-8"))

# Track every indexable canonical URL for sitemap.xml
sitemap_entries = []


def esc(s):
    return html.escape(str(s or ""), quote=True)


def webp_if_exists(rel_path):
    """Return relative webp path if generated alongside original png/jpg."""
    p = pathlib.Path(rel_path)
    if p.suffix.lower() in {".png", ".jpg", ".jpeg"}:
        cand = REPO / p.with_suffix(".webp")
        if cand.exists():
            return str(p.with_suffix(".webp"))
    return None


def img_tag(src, alt, root_prefix="", cls="", w=None, h=None, loading="lazy", fetchpriority=None):
    full_src = f"{root_prefix}{src}"
    webp = webp_if_exists(src)
    attrs = [f'alt="{esc(alt)}"']
    if cls:
        attrs.append(f'class="{esc(cls)}"')
    if w:
        attrs.append(f'width="{w}"')
    if h:
        attrs.append(f'height="{h}"')
    if loading:
        attrs.append(f'loading="{loading}"')
    if fetchpriority:
        attrs.append(f'fetchpriority="{fetchpriority}"')
    attrs.append('decoding="async"' if loading == "lazy" else 'decoding="sync"')
    attr_str = " ".join(attrs)
    if webp:
        return (
            f'<picture>'
            f'<source srcset="{esc(root_prefix + webp)}" type="image/webp" />'
            f'<img src="{esc(full_src)}" {attr_str} />'
            f'</picture>'
        )
    return f'<img src="{esc(full_src)}" {attr_str} />'


def json_ld_script(data):
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    # Escape closing script tags defensively
    payload = payload.replace("</", "<\\/")
    return f'<script type="application/ld+json">{payload}</script>'


def person_schema(lang="ar"):
    if lang == "en":
        return {
            "@type": "Person",
            "@id": PERSON_ID,
            "name": "Abdulrahman Al-Dharhani",
            "alternateName": [
                "عبدالرحمن الذرحاني",
                "عبد الرحمن الذرحاني",
                "Abdulrahman Al Dharhani",
                "Abdulrahman Aldharhani",
                "abdulrhmanpromax",
            ],
            "url": f"{BASE_URL}/",
            "image": {
                "@type": "ImageObject",
                "url": f"{BASE_URL}/brand/portrait.jpg",
                "width": 512,
                "height": 512,
            },
            "jobTitle": "Android & Web Developer",
            "description": (
                "Developer specializing in fast, offline-first Android applications, "
                "responsive Arabic and English web platforms, and open-source software."
            ),
            "knowsAbout": [
                "Android App Development",
                "Web Development",
                "Kotlin",
                "TypeScript",
                "React",
                "Progressive Web Apps",
                "Offline-First Software",
                "Open Source Software",
                "3D Web Applications",
                "RTL Arabic UI/UX",
            ],
            "sameAs": [
                "https://github.com/abdulrhmanpromax",
                "https://t.me/TTT_TRR",
            ],
        }
    return {
        "@type": "Person",
        "@id": PERSON_ID,
        "name": "عبدالرحمن الذرحاني",
        "alternateName": [
            "عبد الرحمن الذرحاني",
            "Abdulrahman Al-Dharhani",
            "Abdulrahman Al Dharhani",
            "Abdulrahman Aldharhani",
            "abdulrhmanpromax",
        ],
        "url": f"{BASE_URL}/",
        "image": {
            "@type": "ImageObject",
            "url": f"{BASE_URL}/brand/portrait.jpg",
            "width": 512,
            "height": 512,
        },
        "jobTitle": "مطوّر تطبيقات أندرويد ومواقع ويب",
        "description": (
            "مطوّر تطبيقات جوال ومواقع ويب متخصص في بناء تطبيقات أندرويد خفيفة "
            "تعمل بدون إنترنت، ومنصات ويب متجاوبة، ومشاريع مفتوحة المصدر."
        ),
        "knowsAbout": [
            "تطوير تطبيقات أندرويد",
            "تطوير مواقع الإنترنت",
            "تطبيقات الويب",
            "Kotlin",
            "TypeScript",
            "React",
            "تطبيقات بدون إنترنت",
            "البرمجيات مفتوحة المصدر",
            "واجهات عربية RTL",
        ],
        "sameAs": [
            "https://github.com/abdulrhmanpromax",
            "https://t.me/TTT_TRR",
        ],
    }


def website_schema():
    return {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        "url": f"{BASE_URL}/",
        "name": "عبدالرحمن الذرحاني | Abdulrahman Al-Dharhani",
        "inLanguage": ["ar", "en"],
        "publisher": {"@id": PERSON_ID},
        "author": {"@id": PERSON_ID},
    }


def breadcrumb_schema(items):
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": i + 1,
                "name": name,
                "item": url,
            }
            for i, (name, url) in enumerate(items)
        ],
    }


def app_schema(p):
    is_android = bool(p.get("androidUrl"))
    schema_type = "MobileApplication" if is_android else "WebApplication"
    obj = {
        "@type": schema_type,
        "@id": f"{BASE_URL}/apps/{p['id']}/#software",
        "name": p["name"],
        "alternateName": p.get("enName", ""),
        "url": f"{BASE_URL}/apps/{p['id']}/",
        "image": f"{BASE_URL}/{p['icon']}",
        "description": p["description"],
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": p["platform"],
        "softwareVersion": p.get("version", "1.0"),
        "author": {"@id": PERSON_ID},
        "creator": {"@id": PERSON_ID},
        "inLanguage": ["ar", "en"],
    }
    if p.get("apkSize"):
        obj["fileSize"] = p["apkSize"]
    if p.get("androidUrl"):
        obj["downloadUrl"] = p["androidUrl"]
    elif p.get("liveUrl"):
        obj["installUrl"] = p["liveUrl"]
    if p.get("repoVisibility") == "public" and p.get("githubUrl"):
        obj["codeRepository"] = p["githubUrl"]
    if p.get("screenshots"):
        obj["screenshot"] = [f"{BASE_URL}/{s['src']}" for s in p["screenshots"]]
    obj["offers"] = {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
    }
    return obj


def common_head(
    *,
    title,
    description,
    canonical_url,
    lang="ar",
    og_image=None,
    hreflang_pairs=None,
    robots="index, follow, max-image-preview:large",
    include_verification=False,
    root_prefix="",
    schemas=None,
    extra_preload="",
):
    dir_attr = "rtl" if lang == "ar" else "ltr"
    og_img = og_image or (f"{BASE_URL}/brand/og-image.jpg" if lang == "ar" else f"{BASE_URL}/brand/og-image-en.jpg")
    og_locale = "ar_SA" if lang == "ar" else "en_US"
    site_name = "عبدالرحمن الذرحاني" if lang == "ar" else "Abdulrahman Al-Dharhani"

    hreflangs = []
    if hreflang_pairs:
        for hlang, hurl in hreflang_pairs:
            hreflangs.append(f'  <link rel="alternate" hreflang="{hlang}" href="{esc(hurl)}" />')

    ver_line = f"  {GOOGLE_VERIFICATION_META}\n" if include_verification else ""
    ld_line = f"  {json_ld_script({'@context': 'https://schema.org', '@graph': schemas})}\n" if schemas else ""

    return f"""<!doctype html>
<html lang="{lang}" dir="{dir_attr}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
{ver_line}  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#f4f6fa" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#080a0f" media="(prefers-color-scheme: dark)" />
  <meta name="robots" content="{esc(robots)}" />
  <meta name="author" content="Abdulrahman Al-Dharhani | عبدالرحمن الذرحاني" />
  <meta name="description" content="{esc(description)}" />
  <title>{esc(title)}</title>
  <link rel="canonical" href="{esc(canonical_url)}" />
{chr(10).join(hreflangs)}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="{esc(site_name)}" />
  <meta property="og:locale" content="{og_locale}" />
  <meta property="og:title" content="{esc(title)}" />
  <meta property="og:description" content="{esc(description)}" />
  <meta property="og:url" content="{esc(canonical_url)}" />
  <meta property="og:image" content="{esc(og_img)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{esc(title)}" />
  <meta name="twitter:description" content="{esc(description)}" />
  <meta name="twitter:image" content="{esc(og_img)}" />
  <link rel="icon" type="image/png" href="{root_prefix}brand/favicon.png" />
  <link rel="apple-touch-icon" href="{root_prefix}brand/portrait.jpg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet" />
{extra_preload}  <link rel="stylesheet" href="{root_prefix}styles.css" />
{ld_line}</head>"""


def header_html(lang="ar", root_prefix="", active="", alt_lang_href=None):
    if lang == "en":
        home_href = f"{root_prefix}en/"
        alt_href = alt_lang_href or f"{root_prefix}"
        nav_items = [
            ("about", f"{root_prefix}en/about/", "About"),
            ("apps", f"{root_prefix}apps/", "Apps"),
            ("websites", f"{root_prefix}websites/", "Websites"),
            ("projects", f"{root_prefix}projects/", "Projects"),
            ("contact", f"{root_prefix}contact/", "Contact"),
        ]
        brand_name = "Abdulrahman Al-Dharhani"
        alt_label = "عربي"
        alt_aria = "التبديل إلى العربية"
        hire_text = "Hire Me"
        skip_text = "Skip to main content"
        theme_aria = "Toggle dark and light mode"
    else:
        home_href = f"{root_prefix}" or "./"
        alt_href = alt_lang_href or f"{root_prefix}en/"
        nav_items = [
            ("about", f"{root_prefix}about/", "نبذة عني"),
            ("apps", f"{root_prefix}apps/", "التطبيقات"),
            ("websites", f"{root_prefix}websites/", "المواقع"),
            ("projects", f"{root_prefix}projects/", "المشاريع"),
            ("contact", f"{root_prefix}contact/", "تواصل معي"),
        ]
        brand_name = "عبدالرحمن الذرحاني"
        alt_label = "EN"
        alt_aria = "Switch to English"
        hire_text = "اطلب مشروعك"
        skip_text = "انتقل إلى المحتوى الرئيسي"
        theme_aria = "تبديل الوضع الليلي والنهاري"

    nav_links = "\n        ".join(
        f'<a href="{esc(href)}"{" aria-current=\"page\"" if key == active else ""}>{esc(label)}</a>'
        for key, href, label in nav_items
    )

    return f"""  <a href="#main-content" class="skip-link">{esc(skip_text)}</a>
  <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="{esc(home_href)}" class="brand-lockup" aria-label="{esc(brand_name)}">
        <img class="brand-portrait" src="{root_prefix}brand/portrait.jpg" alt="{esc(brand_name)}" width="38" height="38" />
        <div class="brand-titles">
          <strong>{esc(brand_name)}</strong>
          <span>AL-DHARHANI</span>
        </div>
      </a>

      <nav class="topbar-links" aria-label="{'Primary navigation' if lang == 'en' else 'التنقل الرئيسي'}">
        {nav_links}
      </nav>

      <div class="topbar-actions">
        <a href="{esc(alt_href)}" class="lang-btn" aria-label="{esc(alt_aria)}">{esc(alt_label)}</a>
        <button type="button" id="theme-toggle" class="circle-btn" aria-label="{esc(theme_aria)}" title="{esc(theme_aria)}">
          <svg id="theme-icon-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          <svg id="theme-icon-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <a href="{root_prefix}contact/" class="hire-pill">{esc(hire_text)}</a>
      </div>
    </div>
  </header>"""


def footer_html(lang="ar", root_prefix=""):
    if lang == "en":
        brand = "Abdulrahman Al-Dharhani"
        links = [
            (f"{root_prefix}en/about/", "About"),
            (f"{root_prefix}projects/", "Projects"),
            (f"{root_prefix}blog/", "Guides"),
            (f"{root_prefix}privacy/", "Privacy"),
            (f"{root_prefix}contact/", "Contact"),
            ("https://github.com/abdulrhmanpromax", "GitHub"),
        ]
    else:
        brand = "عبدالرحمن الذرحاني"
        links = [
            (f"{root_prefix}about/", "نبذة عني"),
            (f"{root_prefix}projects/", "المشاريع"),
            (f"{root_prefix}blog/", "الشروحات"),
            (f"{root_prefix}privacy/", "الخصوصية"),
            (f"{root_prefix}contact/", "تواصل"),
            ("https://github.com/abdulrhmanpromax", "GitHub"),
        ]
    links_html = "\n        ".join(
        f'<a href="{esc(u)}"{" target=\"_blank\" rel=\"noopener noreferrer\"" if u.startswith("http") else ""}>{esc(lbl)}</a>'
        for u, lbl in links
    )
    return f"""  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">
        <img class="emblem-light" src="{root_prefix}brand/emblem.png" alt="شعار الذرحاني" width="26" height="26" />
        <img class="emblem-dark" src="{root_prefix}brand/emblem-dark.png" alt="شعار الذرحاني" width="26" height="26" />
        <span>© <span id="year">2027</span> {esc(brand)}</span>
      </div>
      <div class="footer-links">
        {links_html}
      </div>
    </div>
  </footer>"""


def render_static_card(p, lang="ar", root_prefix="", prefer_web=False, use_modal=False):
    en_data = p.get("en", {})
    name = en_data.get("shortName") or en_data.get("name") or p["shortName"] if lang == "en" else p["shortName"]
    full_name = en_data.get("name") or p["name"] if lang == "en" else p["name"]
    tagline = en_data.get("tagline") or p["tagline"] if lang == "en" else p["tagline"]
    tags = en_data.get("tags") or p.get("tags", []) if lang == "en" else p.get("tags", [])
    has_apk = bool(p.get("androidUrl"))
    has_web = bool(p.get("liveUrl"))
    size_text = p.get("apkSize") or (("Web" if lang == "en" else "ويب") if has_web else "")
    detail_url = f"{root_prefix}apps/{p['id']}/"

    dl_lbl = "Get" if lang == "en" else "تحميل"
    open_lbl = "Open" if lang == "en" else "فتح"
    web_lbl = "Site" if lang == "en" else "الموقع"
    os_lbl = "Open Source" if lang == "en" else "مفتوح المصدر"

    if has_apk and has_web:
        if prefer_web:
            action_html = (
                f'<div class="btn-stack">'
                f'<a class="btn-get btn-get-sm btn-get-solid" href="{esc(p["liveUrl"])}" target="_blank" rel="noopener noreferrer" data-stop>{open_lbl}</a>'
                f'<a class="btn-get btn-get-sm btn-get-ghost" href="{esc(p["androidUrl"])}" download data-stop>APK</a>'
                f'</div>'
            )
        else:
            action_html = (
                f'<div class="btn-stack">'
                f'<a class="btn-get btn-get-sm" href="{esc(p["androidUrl"])}" download data-stop>{dl_lbl}</a>'
                f'<a class="btn-get btn-get-sm btn-get-ghost" href="{esc(p["liveUrl"])}" target="_blank" rel="noopener noreferrer" data-stop>{web_lbl}</a>'
                f'</div>'
            )
    elif has_apk:
        action_html = f'<a class="btn-get" href="{esc(p["androidUrl"])}" download data-stop>{dl_lbl}</a>'
    elif has_web:
        action_html = f'<a class="btn-get" href="{esc(p["liveUrl"])}" target="_blank" rel="noopener noreferrer" data-stop>{open_lbl}</a>'
    else:
        action_html = f'<a class="btn-get btn-get-ghost" href="{esc(detail_url)}">{open_lbl}</a>'

    icon_markup = img_tag(p["icon"], full_name, root_prefix=root_prefix, cls="app-icon", w=62, h=62, loading="lazy")
    os_badge = f'<span class="tag">{os_lbl}</span>' if p.get("repoVisibility") == "public" else ""
    first_tag = tags[0] if tags else p["platform"]
    id_attr = f' id="{esc(p["id"])}"' if not prefer_web else ""
    modal_attr = f' data-open="{esc(p["id"])}"' if use_modal else ""

    return f"""      <article class="app-row interactive-surface"{id_attr}{modal_attr}>
        <a href="{esc(detail_url)}" class="app-icon-link" aria-label="{esc(full_name)}">{icon_markup}</a>
        <div class="app-info">
          <h3><a href="{esc(detail_url)}" class="app-title-link">{esc(name)}</a></h3>
          <p class="app-sub">{esc(tagline)}</p>
          <div class="app-tags">
            <span class="tag">{esc(first_tag)}</span>
            {os_badge}
          </div>
        </div>
        <div class="app-actions">
          {action_html}
          {f'<span class="size-hint">{esc(size_text)}</span>' if size_text else ''}
        </div>
      </article>"""


def write_page(rel_out, content, canonical_url=None, priority="0.8", changefreq="monthly"):
    out = REPO / rel_out
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(content, encoding="utf-8")
    if canonical_url:
        sitemap_entries.append((canonical_url, TODAY, changefreq, priority))


def build_subpage_scripts(root_prefix=""):
    return f"""  <script>
  (() => {{
    const root = document.documentElement;
    const toggle = document.getElementById("theme-toggle");
    const sun = document.getElementById("theme-icon-sun");
    const moon = document.getElementById("theme-icon-moon");
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
    function sync() {{
      const m = root.getAttribute("data-theme");
      const dark = m ? m === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      if (sun) sun.hidden = !dark;
      if (moon) moon.hidden = dark;
    }}
    const saved = localStorage.getItem("aldharhani-theme");
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
    sync();
    if (toggle) toggle.addEventListener("click", () => {{
      const m = root.getAttribute("data-theme");
      const dark = m ? m === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      const next = dark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("aldharhani-theme", next);
      sync();
    }});
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", sync);
    document.querySelectorAll("[data-copy]").forEach((btn) => {{
      btn.addEventListener("click", () => {{
        navigator.clipboard?.writeText(btn.dataset.copy).then(() => {{
          const orig = btn.textContent;
          btn.textContent = "✓";
          setTimeout(() => (btn.textContent = orig), 1400);
        }});
      }});
    }});
    const lb = document.getElementById("lightbox");
    const lbi = document.getElementById("lightbox-img");
    if (lb && lbi) {{
      document.addEventListener("click", (e) => {{
        const z = e.target.closest("[data-zoom]");
        if (z) {{
          lbi.src = z.dataset.zoom;
          lbi.alt = z.dataset.zoomAlt || "";
          lb.showModal();
        }}
      }});
      lb.addEventListener("click", (e) => {{ if (e.target === lb) lb.close(); }});
    }}
  }})();
  </script>"""


def build_home(lang="ar"):
    is_en = lang == "en"
    root_prefix = "../" if is_en else ""
    canonical = f"{BASE_URL}/en/" if is_en else f"{BASE_URL}/"
    title = (
        "Abdulrahman Al-Dharhani | Android & Web Developer"
        if is_en
        else "عبدالرحمن الذرحاني | مطوّر تطبيقات أندرويد ومواقع ويب"
    )
    desc = (
        "Official website of Abdulrahman Al-Dharhani (abdulrhmanpromax), Android and web developer. "
        "Explore offline-first mobile apps, live web platforms, and open-source projects."
        if is_en
        else "الموقع الرسمي لعبدالرحمن الذرحاني، مطوّر تطبيقات أندرويد ومواقع ويب. استكشف مشاريعي البرمجية وتطبيقاتي العربية وأعمالي مفتوحة المصدر وتواصل معي لتنفيذ مشروعك."
    )
    hreflang_pairs = [
        ("ar", f"{BASE_URL}/"),
        ("en", f"{BASE_URL}/en/"),
        ("x-default", f"{BASE_URL}/"),
    ]
    platform_order = ["raheeb-tv", "foon-store", "fdf-yemen", "masareefak-ai", "rafiqak", "space-drone-mobile", "aero-strike-vr"]
    plat_items = [next(p for p in projects if p["id"] == pid) for pid in platform_order if any(p["id"] == pid for p in projects)]

    all_cards_html = "\n".join(render_static_card(p, lang=lang, root_prefix=root_prefix, prefer_web=False, use_modal=True) for p in projects)
    plat_cards_html = "\n".join(render_static_card(p, lang=lang, root_prefix=root_prefix, prefer_web=True, use_modal=True) for p in plat_items)

    item_list_elements = [
        {
            "@type": "ListItem",
            "position": idx + 1,
            "name": p["en"]["name"] if is_en else p["name"],
            "url": f"{BASE_URL}/apps/{p['id']}/",
        }
        for idx, p in enumerate(projects)
    ]

    schemas = [
        person_schema(lang),
        website_schema(),
        {
            "@type": "ProfilePage",
            "@id": f"{canonical}#profilepage",
            "url": canonical,
            "name": title,
            "description": desc,
            "inLanguage": lang,
            "isPartOf": {"@id": WEBSITE_ID},
            "mainEntity": {"@id": PERSON_ID},
            "dateModified": TODAY,
        },
        {
            "@type": "ItemList",
            "name": "Published Apps & Projects" if is_en else "التطبيقات والمشاريع المنشورة",
            "numberOfItems": len(projects),
            "itemListElement": item_list_elements,
        },
    ]

    preload_cutout = f'  <link rel="preload" as="image" href="{root_prefix}brand/portrait-cutout.webp" type="image/webp" />\n'
    head = common_head(
        title=title,
        description=desc,
        canonical_url=canonical,
        lang=lang,
        hreflang_pairs=hreflang_pairs,
        include_verification=not is_en,
        root_prefix=root_prefix,
        schemas=schemas,
        extra_preload=preload_cutout,
    )

    h1_html = (
        'I am <strong>Abdulrahman Al-Dharhani</strong> — I build <span class="gold-underline">fast, practical</span> Android apps &amp; websites.'
        if is_en
        else 'أنا <strong>عبدالرحمن الذرحاني</strong> — أبني تطبيقات عربية <span class="gold-underline">خفيفة وعملية</span> ومواقع ويب.'
    )
    hero_bio = (
        "Android &amp; web developer (<strong>abdulrhmanpromax</strong>) focused on speed, simplicity, and clean user experiences with zero clutter or ads. Explore my open-source apps, live websites, and direct APK releases below."
        if is_en
        else "مطوّر تطبيقات جوال وأندرويد ومواقع ويب (<strong>abdulrhmanpromax</strong>). أركّز على السرعة، البساطة، والواجهة النظيفة بدون تعقيد أو إعلانات. استكشف أعمالي ومشاريعي مفتوحة المصدر أدناه أو تواصل معي مباشرة."
    )
    avail = "Available for freelance & new projects" if is_en else "متاح للتعاقد والمشاريع الجديدة"
    cta_browse = "Browse & Download Apps" if is_en else "تصفّح وحمّل التطبيقات"
    cta_wa = "WhatsApp" if is_en else "تواصل واتساب"
    cta_tg = "Telegram" if is_en else "تليجرام"

    marquee_items = (
        ["Native Android Apps", "100% Offline-First", "E-Commerce & Web Platforms", "Clean & Zero Ads", "3D & VR Experiences", "Open-Source Releases"]
        if is_en
        else ["تطبيقات أندرويد أصلية", "عمل 100% بدون إنترنت", "متاجر إلكترونية ومنصات ويب", "تجربة نظيفة بدون إعلانات", "تجارب 3D وواقع افتراضي VR", "مشاريع مفتوحة المصدر"]
    )
    mq_spans = "\n          ".join(f'<span>{esc(m)}</span><i aria-hidden="true">◆</i>' for m in marquee_items)

    page = f"""{head}
<body>
{header_html(lang=lang, root_prefix=root_prefix, active="home", alt_lang_href=(f"{root_prefix}" if is_en else f"{root_prefix}en/"))}

  <main id="main-content">
    <section id="studio-hero" class="studio-hero" aria-label="{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}">
      <div class="hero-grid-bg" aria-hidden="true"></div>
      <div class="hero-spotlight" aria-hidden="true"></div>
      <div class="hero-arch-crosshairs" aria-hidden="true">
        <span class="crosshair ch-tl">+</span>
        <span class="crosshair ch-tr">+</span>
        <span class="crosshair ch-bl">+</span>
        <span class="crosshair ch-br">+</span>
      </div>

      <div class="container hero-stage-wrap">
        <div class="stage-top-bar">
          <div class="stage-signature">
            <img class="emblem-light" src="{root_prefix}brand/emblem.png" alt="Al-Dharhani Emblem" width="40" height="40" />
            <img class="emblem-dark" src="{root_prefix}brand/emblem-dark.png" alt="Al-Dharhani Emblem" width="40" height="40" />
            <div class="stage-wordmark">
              <span class="wm-top">ABDULRAHMAN</span>
              <span class="wm-bot">AL-DHARHANI</span>
            </div>
          </div>

          <div class="stage-status-group">
            <span class="studio-coords" aria-hidden="true">APPS · WEB · SYSTEMS</span>
            <span class="avail-pill">
              <span class="avail-dot" aria-hidden="true"></span>
              <span>{esc(avail)}</span>
            </span>
          </div>
        </div>

        <div class="stage-visual" id="parallax-stage">
          <div class="silhouette-halo" data-depth="-8" aria-hidden="true">
            <span class="halo-ring"></span>
          </div>

          <div class="stage-word-layer" data-depth="-18" aria-hidden="true">
            <span class="giant-word">AL-DHARHANI</span>
            <span class="giant-word giant-reflect">AL-DHARHANI</span>
          </div>

          <div class="silhouette-rig" data-depth="14">
            <picture>
              <source srcset="{root_prefix}brand/portrait-cutout.webp" type="image/webp" />
              <img class="stage-cutout" src="{root_prefix}brand/portrait-cutout.png" alt="{'Abdulrahman Al-Dharhani — Android & Web Developer silhouette portrait' if is_en else 'عبدالرحمن الذرحاني — مطوّر تطبيقات أندرويد ومواقع ويب'}" width="1252" height="1100" loading="eager" fetchpriority="high" decoding="sync" />
            </picture>
            <img class="glasses-luminous" src="{root_prefix}brand/glasses-mask.png" alt="" aria-hidden="true" width="1252" height="1100" />
            <span class="glasses-glint" aria-hidden="true"></span>
          </div>

          <a href="{root_prefix}apps/" class="float-tag ft-right" data-depth="24">
            <span class="ft-num">10</span>
            <span>{'Ready Android Apps' if is_en else 'تطبيقات أندرويد جاهزة'}</span>
          </a>

          <a href="{root_prefix}websites/" class="float-tag ft-left" data-depth="28">
            <span class="ft-num">7</span>
            <span>{'Live Web Platforms' if is_en else 'منصات ومواقع مباشرة'}</span>
          </a>

          <a href="#showcase" class="float-tag ft-top-left" data-depth="20">
            <span class="ft-pulse" aria-hidden="true"></span>
            <span>{'Live UI Showcase' if is_en else 'معاينة حية للواجهات'}</span>
          </a>
        </div>

        <div class="stage-dock">
          <div class="dock-copy">
            <h1>{h1_html}</h1>
            <p>{hero_bio}</p>
          </div>

          <div class="dock-actions">
            <a href="#apps" class="btn-solid">{esc(cta_browse)}</a>
            <a href="https://wa.me/17734667132" target="_blank" rel="noopener noreferrer" class="btn-ghost">{esc(cta_wa)}</a>
            <a href="https://t.me/TTT_TRR" target="_blank" rel="noopener noreferrer" class="btn-ghost">{esc(cta_tg)}</a>
          </div>
        </div>
      </div>
    </section>

    <div class="craft-marquee" aria-label="{'Core capabilities' if is_en else 'التخصصات والمهارات'}">
      <div class="marquee-track" id="marquee-track">
        <div class="marquee-group">{mq_spans}</div>
        <div class="marquee-group" aria-hidden="true">{mq_spans}</div>
      </div>
    </div>

    <div class="container page-sections">
      <section id="showcase" class="sec reveal" aria-label="{'Interactive app preview' if is_en else 'معاينة تفاعلية لتطبيقاتي'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'Interactive Preview' if is_en else 'معاينة حية'}</span>
            <h2>{'Preview App Interfaces Before Downloading' if is_en else 'جرّب واجهات التطبيقات قبل التحميل'}</h2>
          </div>
          <p class="sec-note">{'Pick any app to view real in-app screenshots and launch or download it directly' if is_en else 'اختر أي تطبيق لتشاهد لقطته الحقيقية وتفاصيله مباشرة داخل الإطار'}</p>
        </div>

        <div class="showcase-card interactive-surface">
          <div class="showcase-controls">
            <div id="showcase-tabs" class="showcase-tabs" role="tablist" aria-label="{'Choose an app to preview' if is_en else 'اختر تطبيقاً للمعاينة'}"></div>
            <div id="showcase-info" class="showcase-info">
              <div class="sc-head">
                <img id="sc-icon" src="{root_prefix}icons/masareefak.webp" alt="مصاريفك" width="56" height="56" />
                <div>
                  <h3 id="sc-title">{'Masareefak Lite' if is_en else 'مصاريفك — النسخة الخفيفة'}</h3>
                  <p id="sc-tagline">{'Ultra-lightweight (177 KB) 100% offline expense tracker' if is_en else 'تطبيق خفيف (177 KB) يعمل 100% بدون إنترنت'}</p>
                </div>
              </div>
              <p id="sc-desc" class="sc-desc"></p>
              <div id="sc-actions" class="sc-actions"></div>
            </div>
          </div>

          <div class="showcase-stage" id="showcase-stage">
            <button type="button" id="device-frame" class="device-frame is-phone" aria-label="{'Expand screenshot' if is_en else 'تكبير لقطة التطبيق'}">
              <span class="device-notch" aria-hidden="true"></span>
              <span class="device-glare" aria-hidden="true"></span>
              <img id="sc-screen" src="{root_prefix}screenshots/masareefak-mob.webp" alt="{'Masareefak app screenshot' if is_en else 'لقطة حقيقية من تطبيق مصاريفك'}" loading="lazy" width="224" height="478" />
              <span class="device-zoom-hint">{'Click to expand' if is_en else 'اضغط للتكبير'}</span>
            </button>
          </div>
        </div>
      </section>

      <section class="sec reveal" aria-label="{'Stats and services' if is_en else 'أرقام وتخصصات'}">
        <div class="bento-grid">
          <div class="bento-card bento-stats interactive-surface">
            <div class="stat-item"><strong class="counter" data-target="12">12</strong><span>{'Published Projects' if is_en else 'مشروع منشور'}</span></div>
            <div class="stat-item"><strong class="counter" data-target="10">10</strong><span>{'Direct Android APKs' if is_en else 'تطبيق APK مباشر'}</span></div>
            <div class="stat-item"><strong class="counter" data-target="25500" data-suffix="+">25,500+</strong><span>{'Titles on Raheeb TV' if is_en else 'عمل في رهيب TV'}</span></div>
            <div class="stat-item"><strong class="counter" data-target="6300" data-suffix="+">6,300+</strong><span>{'Products on Foon Store' if is_en else 'منتج في Foon Store'}</span></div>
          </div>

          <div class="bento-card bento-services interactive-surface">
            <span class="sec-kicker">{'What I Offer' if is_en else 'ماذا أقدّم لك؟'}</span>
            <h3>{'Development Services Available for Hire' if is_en else 'خدمات التطوير المتاحة للتعاقد'}</h3>
            <ul class="service-list">
              <li>{'<strong>Fast, Lightweight Android Apps</strong> — offline-first or cloud-connected without bloat.' if is_en else '<strong>تطبيقات أندرويد خفيفة وسريعة</strong> — تعمل أوفلاين أو مرتبطة بخدماتك بدون بطء.'}</li>
              <li>{'<strong>E-Commerce Stores &amp; Web Platforms</strong> — payment gateways, dashboards, and full brand identity.' if is_en else '<strong>متاجر إلكترونية ومنصات ويب</strong> — بوابات دفع، لوحات تحكم، وهوية بصرية كاملة.'}</li>
              <li>{'<strong>Turn Your Website into a Lite APK</strong> — under 50 KB with your exact storefront interface.' if is_en else '<strong>تحويل موقعك إلى تطبيق APK</strong> — بأحجام صغيرة جداً (أقل من 50 KB) وبنفس واجهة موقعك.'}</li>
              <li>{'<strong>Responsive Bilingual UI Design</strong> — crisp Arabic &amp; English experiences across mobile and desktop.' if is_en else '<strong>تصميم واجهات عربية متجاوبة</strong> — تجربة نظيفة ومريحة على الجوال واللابتوب.'}</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="apps" class="sec reveal" aria-label="{'All apps and projects' if is_en else 'جميع التطبيقات والمشاريع'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'App Store' if is_en else 'متجر التطبيقات'}</span>
            <h2 id="list-title">{'All Apps &amp; Projects' if is_en else 'جميع التطبيقات والمشاريع'}</h2>
          </div>

          <label class="search-box" aria-label="{'Search apps' if is_en else 'بحث في التطبيقات'}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
            <input type="search" id="search-input" placeholder="{'Search apps or websites...' if is_en else 'ابحث عن تطبيق أو موقع...'}" autocomplete="off" />
          </label>
        </div>

        <div class="cat-bar" role="tablist" aria-label="{'Filter projects' if is_en else 'تصفية المشاريع'}">
          <button type="button" class="cat-pill is-active" role="tab" aria-selected="true" data-filter="all">{'All' if is_en else 'الكل'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="apk">{'Android APKs' if is_en else 'تطبيقات الأندرويد'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="web">{'Web &amp; Platforms' if is_en else 'المواقع والمنصات'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="islamic">{'Islamic &amp; Education' if is_en else 'إسلامية وتعليمية'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="vr">{'Games &amp; VR' if is_en else 'الألعاب و VR'}</button>
        </div>

        <div id="apps-list" class="store-grid" aria-live="polite">
{all_cards_html}
        </div>

        <div id="empty-state" class="empty-box" hidden>
          <p>{'No projects match your search.' if is_en else 'لا توجد نتائج مطابقة لبحثك.'}</p>
          <button type="button" id="reset-filters" class="btn-get btn-get-solid">{'Show All' if is_en else 'عرض الكل'}</button>
        </div>
      </section>

      <section id="platforms" class="sec reveal" aria-label="{'Live websites and platforms' if is_en else 'المنصات والمواقع المباشرة'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'Live on the Web' if is_en else 'على الويب مباشرة'}</span>
            <h2>{'Live Websites &amp; Platforms' if is_en else 'المنصات والمواقع المباشرة'}</h2>
          </div>
          <span class="sec-note">{'Open instantly in your browser or install as ultra-light Android apps' if is_en else 'تعمل فوراً في المتصفح وتتوفر كتطبيقات أندرويد خفيفة'}</span>
        </div>
        <div id="platforms-list" class="store-grid">
{plat_cards_html}
        </div>
      </section>

      <section id="guide" class="sec reveal" aria-label="{'Download and usage guide' if is_en else 'دليل التحميل والاستخدام'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'Clear &amp; Simple' if is_en else 'كل شيء بوضوح'}</span>
            <h2>{'Download &amp; Usage Guide' if is_en else 'دليل التحميل والاستخدام'}</h2>
          </div>
          <span class="sec-note">{'Tap any question for details' if is_en else 'اضغط على أي سؤال للتفاصيل'}</span>
        </div>

        <div class="faq-list">
          <details class="faq-item" open>
            <summary>{'How do I download and install an Android app from this site?' if is_en else 'كيف أحمّل وأثبّت أي تطبيق أندرويد من الموقع؟'}</summary>
            <p>{'Tap <strong>Download</strong> next to any app to start a direct APK download with zero ads or redirect pages. Once finished, open the file to install it.' if is_en else 'اضغط على زر <strong>«تحميل»</strong> بجانب التطبيق المطلوب ليبدأ تنزيل ملف APK مباشرة على جوالك بدون أي إعلانات أو روابط وسيطة. بعد اكتمال التحميل اضغط على الملف لتثبيته.'}</p>
          </details>
          <details class="faq-item">
            <summary>{'What happens after downloading on first install?' if is_en else 'ماذا يحدث بعد التحميل عند أول تثبيت؟'}</summary>
            <p>{'The first time only, Android will ask you to allow <strong>Install from this source</strong> for your browser. Enable it once, tap <strong>Install</strong>, and the app opens right away.' if is_en else 'في المرة الأولى فقط سيظهر تنبيه من نظام أندرويد يطلب السماح لمتصفحك بخيار <strong>«تثبيت التطبيقات من هذا المصدر»</strong>. فعّل الخيار لمرة واحدة ثم اضغط <strong>تثبيت</strong> وسيفتح التطبيق فوراً.'}</p>
          </details>
          <details class="faq-item">
            <summary>{'Do I need an account to use these apps?' if is_en else 'هل أحتاج إلى إنشاء حساب لاستخدام التطبيقات؟'}</summary>
            <p>{'<strong>Quran Karim, Zhakkir, Al-Qaida Al-Madaniyah, Masareefak, Role Model Habits, and Space Drone VR</strong> work immediately with no account and no internet. Stores like <strong>Foon Store</strong> let you create a free account to keep your orders and wallet balance.' if is_en else 'تطبيقات <strong>القرآن الكريم، ذكّر، القاعدة المدنية، مصاريفك، يوميات القدوات، ودرون الفضاء</strong> تعمل فوراً بدون حساب وبدون إنترنت. أما المتاجر مثل <strong>Foon Store</strong> فيمكنك فيها إنشاء حساب مجاني لحفظ مشترياتك ورصيد المحفظة.'}</p>
          </details>
          <details class="faq-item">
            <summary>{'How is my data stored, and how do I update or uninstall?' if is_en else 'كيف تُحفظ بياناتي، وكيف أحدّث أو أحذف التطبيق؟'}</summary>
            <p>{'Offline apps store all data strictly on your own device and never send it anywhere. Whenever a newer release is published, simply download it here to update, and you can uninstall anytime like any regular Android app.' if is_en else 'في التطبيقات الأوفلاين تُحفظ جميع بياناتك محلياً على جهازك فقط ولا تُرسل لأي جهة. وعند توفر نسخة أحدث حمّلها من نفس الصفحة لتحديث التطبيق، كما يمكنك إلغاء تثبيته في أي وقت بشكل طبيعي من هاتفك.'}</p>
          </details>
        </div>
      </section>

      <section id="contact" class="sec reveal" aria-label="{'Contact Abdulrahman Al-Dharhani' if is_en else 'تواصل مع عبدالرحمن الذرحاني'}">
        <div class="contact-studio interactive-surface">
          <div class="contact-hero-row">
            <div class="contact-person">
              <img class="contact-avatar" src="{root_prefix}brand/portrait.jpg" alt="{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}" width="76" height="76" loading="lazy" />
              <div>
                <span class="sec-kicker">{'Direct Contact' if is_en else 'تواصل مباشر للتعاقد'}</span>
                <h2>{'Ready to Build Your Next Project?' if is_en else 'جاهز نبني مشروعك القادم؟'}</h2>
                <p>{'Whether you need a native Android app, an online store, or a fast custom website — message me directly and I will reply promptly.' if is_en else 'سواء كنت تحتاج تطبيق أندرويد، متجراً إلكترونياً، أو موقعاً تعريفياً سريعاً — راسلني مباشرة وسأرد عليك في أقرب وقت.'}</p>
              </div>
            </div>
            <img class="contact-wordmark wordmark-light" src="{root_prefix}brand/wordmark.png" alt="ABDULRAHMAN AL-DHARHANI" loading="lazy" />
            <img class="contact-wordmark wordmark-dark" src="{root_prefix}brand/wordmark-dark.png" alt="ABDULRAHMAN AL-DHARHANI" loading="lazy" />
          </div>

          <div class="contact-grid">
            <a href="https://wa.me/17734667132" target="_blank" rel="noopener noreferrer" class="c-tile interactive-surface">
              <span>{'Direct WhatsApp' if is_en else 'واتساب مباشر'}</span>
              <strong dir="ltr">+1 (773) 466-7132</strong>
            </a>
            <a href="https://t.me/TTT_TRR" target="_blank" rel="noopener noreferrer" class="c-tile interactive-surface">
              <span>{'Telegram' if is_en else 'تليجرام'}</span>
              <strong dir="ltr">@TTT_TRR</strong>
            </a>
            <div class="c-tile c-tile-email interactive-surface">
              <a href="mailto:aldharhani.dev@gmail.com">
                <span>{'Email' if is_en else 'البريد الإلكتروني'}</span>
                <strong dir="ltr">aldharhani.dev@gmail.com</strong>
              </a>
              <button type="button" class="copy-btn" data-copy="aldharhani.dev@gmail.com">{'Copy' if is_en else 'نسخ'}</button>
            </div>
            <a href="https://github.com/abdulrhmanpromax" target="_blank" rel="noopener noreferrer" class="c-tile interactive-surface">
              <span>{'GitHub Profile' if is_en else 'حساب GitHub'}</span>
              <strong dir="ltr">github.com/abdulrhmanpromax</strong>
            </a>
          </div>
        </div>
      </section>
    </div>
  </main>

{footer_html(lang=lang, root_prefix=root_prefix)}

  <dialog id="app-sheet" class="app-sheet" aria-labelledby="sheet-title">
    <div class="sheet-top">
      <form method="dialog">
        <button type="submit" class="sheet-close" aria-label="{'Close' if is_en else 'إغلاق'}">×</button>
      </form>
    </div>
    <div id="sheet-body" class="sheet-body"></div>
  </dialog>

  <dialog id="lightbox" class="lightbox" aria-label="{'Image preview' if is_en else 'معاينة الصورة'}">
    <form method="dialog">
      <button type="submit" class="lightbox-close" aria-label="{'Close' if is_en else 'إغلاق'}">×</button>
    </form>
    <img id="lightbox-img" src="" alt="" />
  </dialog>

  <div id="toast" class="toast" role="status" aria-live="polite" hidden></div>

  <script>window.__SITE_LANG__ = "{lang}"; window.__ROOT_PREFIX__ = "{root_prefix}";</script>
  <script src="{root_prefix}app.js" defer></script>
</body>
</html>
"""
    write_page("en/index.html" if is_en else "index.html", page, canonical_url=canonical, priority="1.0", changefreq="weekly")


def build_app_page(p):
    pid = p["id"]
    rp = "../../"
    canonical = f"{BASE_URL}/apps/{pid}/"
    title = f"{p['name']} ({p['enName']}) | عبدالرحمن الذرحاني"
    desc = f"{p['tagline']} — طوّره عبدالرحمن الذرحاني ({p['platform']}). {p['description'][:110]}"
    if len(desc) > 165:
        desc = desc[:162].rstrip() + "..."

    schemas = [
        person_schema("ar"),
        website_schema(),
        app_schema(p),
        breadcrumb_schema([
            ("الرئيسية", f"{BASE_URL}/"),
            ("التطبيقات", f"{BASE_URL}/apps/"),
            (p["shortName"], canonical),
        ]),
    ]

    head = common_head(
        title=title,
        description=desc,
        canonical_url=canonical,
        lang="ar",
        og_image=f"{BASE_URL}/{p['image']}",
        root_prefix=rp,
        schemas=schemas,
    )

    shots_html = "\n".join(
        f'<button type="button" class="shot-frame {"is-landscape" if s["type"] == "landscape" else ""}" data-zoom="{rp}{esc(s["src"])}" data-zoom-alt="{esc(s["alt"])}">'
        f'{img_tag(s["src"], s["alt"], root_prefix=rp, loading="lazy")}'
        f'</button>'
        for s in (p.get("screenshots") or [{"src": p["image"], "type": "landscape", "alt": p["name"]}])
    )

    feats_html = "\n          ".join(f"<li>{esc(f)}</li>" for f in p.get("features", []))
    btns = []
    if p.get("androidUrl"):
        size_part = f" ({p['apkSize']})" if p.get("apkSize") else ""
        btns.append(f'<a class="btn-solid" href="{esc(p["androidUrl"])}" download>تحميل APK{esc(size_part)}</a>')
    if p.get("liveUrl"):
        cls = "btn-ghost" if p.get("androidUrl") else "btn-solid"
        btns.append(f'<a class="{cls}" href="{esc(p["liveUrl"])}" target="_blank" rel="noopener noreferrer">فتح الموقع المباشر</a>')
    if p.get("repoVisibility") == "public" and p.get("githubUrl"):
        btns.append(f'<a class="btn-ghost" href="{esc(p["githubUrl"])}" target="_blank" rel="noopener noreferrer">الكود على GitHub</a>')

    related = [x for x in projects if x["id"] != pid][:4]
    related_html = "\n".join(render_static_card(x, lang="ar", root_prefix=rp, prefer_web=not bool(x.get("androidUrl"))) for x in related)

    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="apps", alt_lang_href=f"{rp}en/")}

  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <a href="{rp}apps/">التطبيقات والمشاريع</a> <span aria-hidden="true">/</span>
      <span aria-current="page">{esc(p["shortName"])}</span>
    </nav>

    <article class="app-detail-card">
      <div class="detail-hero">
        {img_tag(p["icon"], p["name"], root_prefix=rp, cls="sheet-icon", w=88, h=88, loading="eager")}
        <div class="detail-hero-info">
          <span class="sec-kicker">{esc(p["platform"])} · {'مفتوح المصدر' if p.get('repoVisibility') == 'public' else 'إصدار رسمي'}</span>
          <h1>{esc(p["name"])}</h1>
          <p class="sheet-en" style="text-align:start;direction:rtl;">{esc(p["enName"])}</p>
          <p class="detail-tagline">{esc(p["tagline"])}</p>
          <div class="dock-actions">
            {" ".join(btns)}
          </div>
        </div>
      </div>

      <div class="sheet-specs">
        <div class="spec-cell"><span>الحجم</span><strong>{esc(p.get("apkSize") or "ويب")}</strong></div>
        <div class="spec-cell"><span>الإصدار</span><strong>{esc(p.get("version") or "1.0")}</strong></div>
        <div class="spec-cell"><span>المنصة</span><strong>{esc(p["platform"])}</strong></div>
      </div>

      <section class="screenshots-block">
        <h2>معاينة حقيقية من داخل التطبيق</h2>
        <div class="screenshots-strip">
          {shots_html}
        </div>
      </section>

      <section class="sheet-section">
        <h2>عن {esc(p["shortName"])}</h2>
        <p>{esc(p["description"])}</p>
        <ul class="sheet-features">
          {feats_html}
        </ul>
      </section>

      <div class="sheet-info-grid">
        {f'<div class="sheet-callout"><strong>طريقة التحميل والتشغيل</strong><p>{esc(p["installNote"])}</p></div>' if p.get("installNote") else ''}
        {f'<div class="sheet-callout"><strong>الحساب والخصوصية</strong><p>{esc(p["needsAccount"])}</p></div>' if p.get("needsAccount") else ''}
        <div class="sheet-callout">
          <strong>المطوّر</strong>
          <p>تم التطوير بواسطة <a href="{rp}about/">عبدالرحمن الذرحاني (Abdulrahman Al-Dharhani)</a> — يمكنك استكشاف <a href="{rp}projects/">جميع المشاريع</a> أو <a href="{rp}contact/">التواصل للتعاقد</a>.</p>
        </div>
      </div>
    </article>

    <section class="sec" aria-label="تطبيقات ومشاريع ذات صلة">
      <div class="sec-head">
        <div>
          <span class="sec-kicker">استكشف المزيد</span>
          <h2>تطبيقات ومشاريع مرتبطة</h2>
        </div>
        <a href="{rp}" class="btn-ghost">العودة للرئيسية</a>
      </div>
      <div class="store-grid">
{related_html}
      </div>
    </section>
  </main>

{footer_html(lang="ar", root_prefix=rp)}

  <dialog id="lightbox" class="lightbox" aria-label="معاينة الصورة">
    <form method="dialog"><button type="submit" class="lightbox-close" aria-label="إغلاق">×</button></form>
    <img id="lightbox-img" src="" alt="" />
  </dialog>
{build_subpage_scripts(rp)}
</body>
</html>
"""
    write_page(f"apps/{pid}/index.html", page, canonical_url=canonical, priority="0.8", changefreq="monthly")


def build_about_page(lang="ar"):
    is_en = lang == "en"
    rp = "../../" if is_en else "../"
    canonical = f"{BASE_URL}/en/about/" if is_en else f"{BASE_URL}/about/"
    title = (
        "About Abdulrahman Al-Dharhani | Android & Web Developer"
        if is_en
        else "عن عبدالرحمن الذرحاني | مطوّر تطبيقات أندرويد ومواقع ويب"
    )
    desc = (
        "Learn more about Abdulrahman Al-Dharhani (abdulrhmanpromax), an independent Android and web developer building fast offline-first apps and open-source software."
        if is_en
        else "تعرّف على عبدالرحمن الذرحاني (abdulrhmanpromax)، مطوّر تطبيقات أندرويد ومواقع ويب يبني منتجات رقمية خفيفة وتطبيقات تعمل بدون إنترنت ومشاريع مفتوحة المصدر."
    )
    hreflang_pairs = [
        ("ar", f"{BASE_URL}/about/"),
        ("en", f"{BASE_URL}/en/about/"),
        ("x-default", f"{BASE_URL}/about/"),
    ]
    schemas = [
        person_schema(lang),
        website_schema(),
        {
            "@type": "AboutPage",
            "url": canonical,
            "name": title,
            "description": desc,
            "inLanguage": lang,
            "mainEntity": {"@id": PERSON_ID},
        },
        breadcrumb_schema([
            ("Home" if is_en else "الرئيسية", f"{BASE_URL}/en/" if is_en else f"{BASE_URL}/"),
            ("About" if is_en else "نبذة عني", canonical),
        ]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang=lang, hreflang_pairs=hreflang_pairs, root_prefix=rp, schemas=schemas)

    body = f"""
    <section class="app-detail-card">
      <div class="detail-hero">
        <img class="contact-avatar" src="{rp}brand/portrait.jpg" alt="{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}" width="96" height="96" />
        <div>
          <span class="sec-kicker">{'Official Bio &amp; Digital Identity' if is_en else 'النبذة الرسمية والهوية الرقمية'}</span>
          <h1>{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}</h1>
          <p class="detail-tagline">{'Android &amp; Web Developer · Open-Source Builder · abdulrhmanpromax' if is_en else 'مطوّر تطبيقات أندرويد ومواقع ويب · مطوّر مشاريع مفتوحة المصدر · abdulrhmanpromax'}</p>
        </div>
      </div>

      <div class="sheet-section">
        <h2>{'Who I Am' if is_en else 'من أنا؟'}</h2>
        <p>{'I am <strong>Abdulrahman Al-Dharhani</strong>, an independent developer specializing in Android mobile applications, responsive web platforms, and lightweight offline-first software. My focus is building fast, distraction-free Arabic and English tools that run smoothly even on modest devices and without unnecessary ads or bloat.' if is_en else 'أنا <strong>عبدالرحمن الذرحاني</strong> (Abdulrahman Al-Dharhani)، مطوّر تطبيقات جوال ومواقع ويب. أركّز على بناء تطبيقات أندرويد خفيفة وسريعة تعمل بدون إنترنت، ومنصات ويب متجاوبة باللغتين العربية والإنجليزية، مع اهتمام واضح ببساطة الواجهة وخلو المنتجات من الإعلانات والتعقيد.'}</p>
      </div>

      <div class="sheet-section">
        <h2>{'Verified Focus Areas &amp; Technologies' if is_en else 'التخصصات والتقنيات المستخدمة في مشاريعي'}</h2>
        <ul class="sheet-features">
          <li>{'<strong>Android Development:</strong> Native Kotlin &amp; Jetpack Compose apps (e.g., Quran Karim, Zhakkir, Masarifak Pro) and ultra-light web wrappers.' if is_en else '<strong>تطوير تطبيقات أندرويد:</strong> تطبيقات أصلية بـ Kotlin وJetpack Compose (مثل القرآن الكريم وذكّر ومصاريفك برو)، وتطبيقات ويب خفيفة.'}</li>
          <li>{'<strong>Web Platforms:</strong> Modern HTML5, CSS3, JavaScript, TypeScript, and React (e.g., Masareefak Lite, Foon Store, Raheeb TV, Family Development Foundation).' if is_en else '<strong>تطوير مواقع ومنصات ويب:</strong> HTML5 وCSS3 وJavaScript وTypeScript وReact (مثل مصاريفك وFoon Store ورهيب TV ومؤسسة التنمية الأسرية).'}</li>
          <li>{'<strong>Offline-First Architecture:</strong> Self-contained apps requiring no account or internet connection (e.g., Quran Karim 3.7 MB, Masareefak Lite 177 KB, Space Drone VR 185 KB).' if is_en else '<strong>تطبيقات تعمل بدون إنترنت:</strong> برمجيات مستقلة لا تحتاج حساباً أو اتصالاً بالشبكة (مثل القرآن الكريم 3.7 MB، مصاريفك 177 KB، درون الفضاء 185 KB).'}</li>
          <li>{'<strong>3D &amp; Interactive Web:</strong> Browser-based 3D flight simulation and VR display (AERO-STRIKE VR &amp; Space Drone Mobile).' if is_en else '<strong>تجارب 3D وتفاعلية:</strong> محاكيات طيران ثلاثية الأبعاد ووضع نظارات VR في المتصفح والجوال.'}</li>
        </ul>
      </div>

      <div class="sheet-section">
        <h2>{'Official Links' if is_en else 'الروابط الرسمية المؤكدة'}</h2>
        <div class="contact-grid">
          <a href="https://github.com/abdulrhmanpromax" target="_blank" rel="noopener noreferrer" class="c-tile"><span>GitHub</span><strong dir="ltr">github.com/abdulrhmanpromax</strong></a>
          <a href="https://wa.me/17734667132" target="_blank" rel="noopener noreferrer" class="c-tile"><span>{'WhatsApp' if is_en else 'واتساب'}</span><strong dir="ltr">+1 (773) 466-7132</strong></a>
          <a href="https://t.me/TTT_TRR" target="_blank" rel="noopener noreferrer" class="c-tile"><span>{'Telegram' if is_en else 'تليجرام'}</span><strong dir="ltr">@TTT_TRR</strong></a>
          <a href="mailto:aldharhani.dev@gmail.com" class="c-tile"><span>{'Email' if is_en else 'البريد الإلكتروني'}</span><strong dir="ltr">aldharhani.dev@gmail.com</strong></a>
        </div>
      </div>
    </section>
    """
    page = f"""{head}
<body>
{header_html(lang=lang, root_prefix=rp, active="about", alt_lang_href=(f"{rp}about/" if is_en else f"{rp}en/about/"))}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="{'Breadcrumb' if is_en else 'مسار التنقل'}">
      <a href="{rp}{'en/' if is_en else ''}">{'Home' if is_en else 'الرئيسية'}</a> <span aria-hidden="true">/</span>
      <span aria-current="page">{'About' if is_en else 'نبذة عني'}</span>
    </nav>
{body}
  </main>
{footer_html(lang=lang, root_prefix=rp)}
{build_subpage_scripts(rp)}
</body>
</html>
"""
    write_page("en/about/index.html" if is_en else "about/index.html", page, canonical_url=canonical, priority="0.9", changefreq="monthly")


def build_collection_page(slug, title, h1, kicker, desc, items, prefer_web=False):
    rp = "../"
    canonical = f"{BASE_URL}/{slug}/"
    schemas = [
        person_schema("ar"),
        website_schema(),
        {
            "@type": "CollectionPage",
            "url": canonical,
            "name": title,
            "description": desc,
            "inLanguage": "ar",
            "author": {"@id": PERSON_ID},
        },
        breadcrumb_schema([
            ("الرئيسية", f"{BASE_URL}/"),
            (h1, canonical),
        ]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", root_prefix=rp, schemas=schemas)
    cards = "\n".join(render_static_card(p, lang="ar", root_prefix=rp, prefer_web=prefer_web) for p in items)
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active=slug, alt_lang_href=f"{rp}en/")}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <span aria-current="page">{esc(h1)}</span>
    </nav>
    <div class="sec-head">
      <div>
        <span class="sec-kicker">{esc(kicker)}</span>
        <h1>{esc(h1)}</h1>
        <p class="sec-note">{esc(desc)}</p>
      </div>
    </div>
    <div class="store-grid">
{cards}
    </div>
  </main>
{footer_html(lang="ar", root_prefix=rp)}
{build_subpage_scripts(rp)}
</body>
</html>
"""
    write_page(f"{slug}/index.html", page, canonical_url=canonical, priority="0.9", changefreq="weekly")


def build_contact_page():
    rp = "../"
    canonical = f"{BASE_URL}/contact/"
    title = "تواصل مع عبدالرحمن الذرحاني | اطلب تطبيقك أو موقعك"
    desc = "تواصل مباشرة مع عبدالرحمن الذرحاني عبر واتساب أو تليجرام أو البريد الإلكتروني لتنفيذ تطبيقات أندرويد، متاجر إلكترونية، أو مواقع ويب سريعة."
    schemas = [
        person_schema("ar"),
        website_schema(),
        {"@type": "ContactPage", "url": canonical, "name": title, "description": desc, "mainEntity": {"@id": PERSON_ID}},
        breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), ("تواصل معي", canonical)]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", root_prefix=rp, schemas=schemas)
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="contact", alt_lang_href=f"{rp}en/#contact")}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <span aria-current="page">تواصل معي</span>
    </nav>
    <section class="contact-studio">
      <div class="contact-hero-row">
        <div class="contact-person">
          <img class="contact-avatar" src="{rp}brand/portrait.jpg" alt="عبدالرحمن الذرحاني" width="76" height="76" />
          <div>
            <span class="sec-kicker">تواصل مباشر للتعاقد</span>
            <h1>تواصل مع عبدالرحمن الذرحاني</h1>
            <p>سواء كنت تحتاج تطبيق أندرويد خفيف، متجراً إلكترونياً، أو موقعاً تعريفياً سريعاً — راسلني مباشرة وسأرد عليك في أقرب وقت.</p>
          </div>
        </div>
        <img class="contact-wordmark wordmark-light" src="{rp}brand/wordmark.png" alt="ABDULRAHMAN AL-DHARHANI" />
        <img class="contact-wordmark wordmark-dark" src="{rp}brand/wordmark-dark.png" alt="ABDULRAHMAN AL-DHARHANI" />
      </div>
      <div class="contact-grid">
        <a href="https://wa.me/17734667132" target="_blank" rel="noopener noreferrer" class="c-tile"><span>واتساب مباشر</span><strong dir="ltr">+1 (773) 466-7132</strong></a>
        <a href="https://t.me/TTT_TRR" target="_blank" rel="noopener noreferrer" class="c-tile"><span>تليجرام</span><strong dir="ltr">@TTT_TRR</strong></a>
        <div class="c-tile c-tile-email">
          <a href="mailto:aldharhani.dev@gmail.com"><span>البريد الإلكتروني</span><strong dir="ltr">aldharhani.dev@gmail.com</strong></a>
          <button type="button" class="copy-btn" data-copy="aldharhani.dev@gmail.com">نسخ</button>
        </div>
        <a href="https://github.com/abdulrhmanpromax" target="_blank" rel="noopener noreferrer" class="c-tile"><span>حساب GitHub</span><strong dir="ltr">github.com/abdulrhmanpromax</strong></a>
      </div>
    </section>
  </main>
{footer_html(lang="ar", root_prefix=rp)}
{build_subpage_scripts(rp)}
</body>
</html>
"""
    write_page("contact/index.html", page, canonical_url=canonical, priority="0.8", changefreq="monthly")


def build_privacy_page():
    rp = "../"
    canonical = f"{BASE_URL}/privacy/"
    title = "سياسة الخصوصية | عبدالرحمن الذرحاني"
    desc = "سياسة الخصوصية للموقع الرسمي وتطبيقات عبدالرحمن الذرحاني — لا إعلانات، لا أدوات تتبع، وتطبيقات تعمل محلياً بدون إنترنت."
    schemas = [
        person_schema("ar"),
        website_schema(),
        breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), ("سياسة الخصوصية", canonical)]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", root_prefix=rp, schemas=schemas)
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="privacy", alt_lang_href=f"{rp}en/")}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <span aria-current="page">سياسة الخصوصية</span>
    </nav>
    <article class="app-detail-card">
      <span class="sec-kicker">شفافية كاملة</span>
      <h1>سياسة الخصوصية</h1>
      <p class="sec-note">آخر تحديث: {TODAY}</p>
      <div class="sheet-section">
        <h2>الموقع الشخصي</h2>
        <p>هذا الموقع لا يستخدم ملفات تعريف ارتباط إعلانية ولا أدوات تتبع سلوكية ولا خدمات تحليلات خارجية. يتم حفظ تفضيلك للمظهر (الوضع الفاتح أو الداكن) محلياً داخل متصفحك عبر <code>localStorage</code> فقط.</p>
      </div>
      <div class="sheet-section">
        <h2>التطبيقات التي تعمل بدون إنترنت</h2>
        <p>التطبيقات الأوفلاين مثل <strong>القرآن الكريم</strong>، <strong>ذكّر</strong>، <strong>القاعدة المدنية</strong>، <strong>مصاريفك</strong>، <strong>يوميات القدوات</strong>، و<strong>درون الفضاء VR</strong> تحفظ بياناتك محلياً على جهازك فقط ولا تطلب إنشاء حساب ولا ترسل بياناتك لأي خادم خارجي.</p>
      </div>
      <div class="sheet-section">
        <h2>الروابط الخارجية</h2>
        <p>عند فتح روابط منصات خارجية (مثل GitHub أو المتاجر والمواقع المعروضة) تخضع تلك الخدمات لسياسات الخصوصية الخاصة بها.</p>
      </div>
      <div class="sheet-section">
        <h2>التواصل</h2>
        <p>لأي استفسار حول الخصوصية يمكنك التواصل عبر البريد: <a href="mailto:aldharhani.dev@gmail.com" dir="ltr">aldharhani.dev@gmail.com</a>.</p>
      </div>
    </article>
  </main>
{footer_html(lang="ar", root_prefix=rp)}
{build_subpage_scripts(rp)}
</body>
</html>
"""
    write_page("privacy/index.html", page, canonical_url=canonical, priority="0.4", changefreq="yearly")


def build_blog_page():
    rp = "../"
    canonical = f"{BASE_URL}/blog/"
    title = "الشروحات والمقالات التقنية | عبدالرحمن الذرحاني"
    desc = "أدلة وملاحظات تقنية من عبدالرحمن الذرحاني حول تطوير تطبيقات أندرويد خفيفة بدون إنترنت، ومواقع الويب السريعة، والمشاريع مفتوحة المصدر."
    schemas = [
        person_schema("ar"),
        website_schema(),
        breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), ("الشروحات", canonical)]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", root_prefix=rp, schemas=schemas)
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="blog", alt_lang_href=f"{rp}en/")}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <span aria-current="page">الشروحات</span>
    </nav>
    <div class="sec-head">
      <div>
        <span class="sec-kicker">أدلة وملاحظات عملية</span>
        <h1>الشروحات والمقالات التقنية</h1>
        <p class="sec-note">توثيق عملي ومختصر مستند إلى مشاريعي المنشورة وتطبيقاتي مفتوحة المصدر.</p>
      </div>
    </div>
    <div class="faq-list">
      <article class="app-detail-card">
        <span class="sec-kicker">أندرويد · بدون إنترنت</span>
        <h2><a href="{rp}apps/masareefak-ai/" class="app-title-link">كيف بُني تطبيق مصاريفك بحجم 177 كيلوبايت فقط؟</a></h2>
        <p>نسخة مصاريفك الخفيفة تعتمد على تخزين محلي كامل دون طلب صلاحية الإنترنت أصلاً، مع واجهة عربية متجاوبة تعمل كتطبيق أندرويد أو تطبيق ويب مباشر عبر GitHub Pages.</p>
      </article>
      <article class="app-detail-card">
        <span class="sec-kicker">القرآن الكريم · أداء عالٍ</span>
        <h2><a href="{rp}apps/quran-karim/" class="app-title-link">القرآن الكريم: تجربة قراءة بدون إعلانات وبحجم 3.7 MB</a></h2>
        <p>استخدام خط مجمع الملك فهد العثماني مع قاعدة بيانات محلية بالكامل يوفّر قراءة متواصلة دون اتصال بالشبكة أو تحميل ملفات إضافية بعد التثبيت.</p>
      </article>
      <article class="app-detail-card">
        <span class="sec-kicker">الويب · تحويل المواقع</span>
        <h2><a href="{rp}websites/" class="app-title-link">توفير منصات الويب كتطبيقات APK خفيفة (أقل من 50 KB)</a></h2>
        <p>عرض مثال عملي على منصات رهيب TV وFoon Store ومؤسسة التنمية الأسرية التي تعمل مباشرة في المتصفح وتتوفر كذلك كتطبيقات أندرويد فائقة الخفة.</p>
      </article>
    </div>
  </main>
{footer_html(lang="ar", root_prefix=rp)}
{build_subpage_scripts(rp)}
</body>
</html>
"""
    write_page("blog/index.html", page, canonical_url=canonical, priority="0.7", changefreq="monthly")


def build_404():
    canonical = f"{BASE_URL}/404.html"
    head = common_head(
        title="الصفحة غير موجودة (404) | عبدالرحمن الذرحاني",
        description="الصفحة التي تبحث عنها غير موجودة. يمكنك العودة إلى الصفحة الرئيسية أو تصفّح التطبيقات والمشاريع.",
        canonical_url=canonical,
        lang="ar",
        robots="noindex, follow",
        root_prefix="/",
        schemas=[website_schema()],
    )
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix="/", active="", alt_lang_href="/en/")}
  <main id="main-content" class="container page-sections subpage-main" style="text-align:center; padding:4rem 0;">
    <span class="sec-kicker" dir="ltr">ERROR 404</span>
    <h1 style="font-size:clamp(1.8rem,4vw,2.6rem); margin:0.4rem 0;">الصفحة غير موجودة</h1>
    <p class="sec-note" style="max-width:480px; margin:0.5rem auto 1.5rem;">ربما تم نقل الرابط أو حذفه. يمكنك العودة إلى الصفحة الرئيسية أو استكشاف التطبيقات والمشاريع مباشرة.</p>
    <div class="dock-actions" style="justify-content:center;">
      <a href="/" class="btn-solid">العودة للرئيسية</a>
      <a href="/apps/" class="btn-ghost">تصفّح التطبيقات</a>
      <a href="/en/" class="btn-ghost">English Home</a>
    </div>
  </main>
{footer_html(lang="ar", root_prefix="/")}
{build_subpage_scripts("/")}
</body>
</html>
"""
    # Not added to sitemap.xml
    (REPO / "404.html").write_text(page, encoding="utf-8")


def build_robots_and_sitemap_and_llms():
    robots = f"""User-agent: *
Allow: /

Sitemap: {BASE_URL}/sitemap.xml
"""
    (REPO / "robots.txt").write_text(robots, encoding="utf-8")

    # Deduplicate sitemap entries preserving order
    seen = set()
    urls_xml = []
    for url, lastmod, changefreq, priority in sitemap_entries:
        if url in seen:
            continue
        seen.add(url)
        urls_xml.append(
            f"  <url>\n"
            f"    <loc>{esc(url)}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>{changefreq}</changefreq>\n"
            f"    <priority>{priority}</priority>\n"
            f"  </url>"
        )
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls_xml)
        + "\n</urlset>\n"
    )
    (REPO / "sitemap.xml").write_text(sitemap, encoding="utf-8")

    app_lines = "\n".join(
        f"- [{p['name']} ({p['enName']})]({BASE_URL}/apps/{p['id']}/): {p['tagline']}"
        for p in projects
    )
    llms = f"""# عبدالرحمن الذرحاني | Abdulrahman Al-Dharhani

> Official personal site and software directory for Abdulrahman Al-Dharhani (`abdulrhmanpromax`), an Android and web developer building fast offline-first mobile apps, responsive web platforms, and open-source software.

## Identity
- Arabic Name: عبدالرحمن الذرحاني
- English Name: Abdulrahman Al-Dharhani
- Username: abdulrhmanpromax
- Official Website (Arabic): {BASE_URL}/
- Official Website (English): {BASE_URL}/en/
- About: {BASE_URL}/about/ | {BASE_URL}/en/about/
- GitHub: https://github.com/abdulrhmanpromax
- Telegram: https://t.me/TTT_TRR

## Published Apps & Projects
{app_lines}

## Directory Pages
- [All Apps]({BASE_URL}/apps/)
- [Live Websites & Platforms]({BASE_URL}/websites/)
- [Projects & Open Source]({BASE_URL}/projects/)
- [Guides]({BASE_URL}/blog/)
- [Contact]({BASE_URL}/contact/)
- [Privacy Policy]({BASE_URL}/privacy/)
"""
    (REPO / "llms.txt").write_text(llms, encoding="utf-8")


if __name__ == "__main__":
    build_home("ar")
    build_home("en")
    build_about_page("ar")
    build_about_page("en")
    build_collection_page(
        "apps",
        "تطبيقات أندرويد من عبدالرحمن الذرحاني | تحميل APK مباشر",
        "تطبيقات الأندرويد",
        "تحميل مباشر بدون إعلانات",
        "تصفّح وحمّل جميع تطبيقات الأندرويد التي طوّرها عبدالرحمن الذرحاني بروابط APK مباشرة.",
        [p for p in projects if p.get("androidUrl")],
        prefer_web=False,
    )
    build_collection_page(
        "websites",
        "المواقع والمنصات المباشرة | عبدالرحمن الذرحاني",
        "المواقع والمنصات المباشرة",
        "تعمل مباشرة في المتصفح",
        "مجموعة المواقع الإلكترونية والمنصات المباشرة التي طوّرها عبدالرحمن الذرحاني.",
        [p for p in projects if p.get("liveUrl")],
        prefer_web=True,
    )
    build_collection_page(
        "projects",
        "جميع المشاريع والأعمال | عبدالرحمن الذرحاني",
        "جميع المشاريع والأعمال",
        "معرض الأعمال الكامل",
        "كل المشاريع التطبيقية ومنصات الويب والأعمال مفتوحة المصدر لعبدالرحمن الذرحاني.",
        projects,
        prefer_web=False,
    )
    build_contact_page()
    build_privacy_page()
    build_blog_page()
    for p in projects:
        build_app_page(p)
    build_404()
    build_robots_and_sitemap_and_llms()
    print(f"Built {len(sitemap_entries)} indexable pages + 404.html + robots.txt + sitemap.xml + llms.txt")
