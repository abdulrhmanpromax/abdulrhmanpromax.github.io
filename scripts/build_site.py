#!/usr/bin/env python3
"""
Static Site & Technical SEO Builder for Abdulrahman Al-Dharhani's
Non-Commercial Personal Developer Portfolio.

Centralized SITE_CONFIG makes switching to a custom domain (e.g., aldharhani.is-a.dev)
a single-line change once approved. Do NOT change BASE_URL or add a CNAME before approval.
"""
import html
import json
import pathlib

REPO = pathlib.Path(__file__).resolve().parent.parent

# ============================================================
# CENTRALIZED SITE CONFIGURATION (single source of truth)
# Future approved custom domain: "https://aldharhani.is-a.dev"
# ============================================================
SITE_CONFIG = {
    "base_url": "https://abdulrhmanpromax.github.io",
    "future_domain": "https://aldharhani.is-a.dev",
    "github_user": "abdulrhmanpromax",
    "github_url": "https://github.com/abdulrhmanpromax",
    "email": "aldharhani.dev@gmail.com",
    "telegram_handle": "@TTT_TRR",
    "telegram_url": "https://t.me/TTT_TRR",
    "whatsapp_display": "+1 (773) 466-7132",
    "whatsapp_url": "https://wa.me/17734667132",
    "gsc_verification_meta": (
        '<meta name="google-site-verification" '
        'content="YQFPMIRPt-_kMCszNCPYUT1iYQPeNmMzkVzXWX-HSXY" />'
    ),
    "last_updated": "2027-01-01",
}

BASE_URL = SITE_CONFIG["base_url"]
PERSON_ID = f"{BASE_URL}/#person"
WEBSITE_ID = f"{BASE_URL}/#website"
TODAY = SITE_CONFIG["last_updated"]

projects = json.loads((REPO / "projects.json").read_text(encoding="utf-8"))

# Dynamic counts derived strictly from projects.json (zero hardcoded stale stats)
TOTAL_PROJECTS = len(projects)
OPEN_SOURCE_COUNT = sum(1 for p in projects if p.get("repoVisibility") == "public")
APK_COUNT = sum(1 for p in projects if p.get("androidUrl"))
WEB_COUNT = sum(1 for p in projects if p.get("liveUrl"))

sitemap_entries = []


def esc(s):
    return html.escape(str(s or ""), quote=True)


def webp_if_exists(rel_path):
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
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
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
                "Independent Android and web developer sharing personal apps, "
                "browser extensions, 3D experiments, and open-source software."
            ),
            "knowsAbout": [
                "Android App Development",
                "Web Development",
                "Browser Extensions",
                "Kotlin",
                "TypeScript",
                "React",
                "Three.js",
                "Offline-First Software",
                "Open Source Software",
                "Arabic RTL UI Design",
            ],
            "sameAs": [
                SITE_CONFIG["github_url"],
                SITE_CONFIG["telegram_url"],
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
            "مطوّر تطبيقات أندرويد ومواقع ويب يشارك تطبيقاته المجانية، "
            "إضافات المتصفح، التجارب ثلاثية الأبعاد، والمشاريع مفتوحة المصدر."
        ),
        "knowsAbout": [
            "تطوير تطبيقات أندرويد",
            "تطوير مواقع الإنترنت",
            "إضافات المتصفحات",
            "Kotlin",
            "TypeScript",
            "React",
            "Three.js",
            "تطبيقات بدون إنترنت",
            "البرمجيات مفتوحة المصدر",
            "واجهات عربية RTL",
        ],
        "sameAs": [
            SITE_CONFIG["github_url"],
            SITE_CONFIG["telegram_url"],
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
            {"@type": "ListItem", "position": i + 1, "name": name, "item": url}
            for i, (name, url) in enumerate(items)
        ],
    }


def app_schema(p):
    is_android = bool(p.get("androidUrl"))
    schema_type = "MobileApplication" if is_android else "WebApplication"
    if p.get("category") == "extensions":
        schema_type = "SoftwareApplication"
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
        "isAccessibleForFree": True,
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

    ver_line = f"  {SITE_CONFIG['gsc_verification_meta']}\n" if include_verification else ""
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
            ("websites", f"{root_prefix}websites/", "Web & 3D"),
            ("projects", f"{root_prefix}projects/", "Projects"),
            ("contact", f"{root_prefix}contact/", "Feedback"),
        ]
        brand_name = "Abdulrahman Al-Dharhani"
        alt_label = "عربي"
        alt_aria = "التبديل إلى العربية"
        cta_text = "Explore My Work"
        cta_href = f"{root_prefix}projects/"
        skip_text = "Skip to main content"
        theme_aria = "Toggle dark and light mode"
    else:
        home_href = f"{root_prefix}" or "./"
        alt_href = alt_lang_href or f"{root_prefix}en/"
        nav_items = [
            ("about", f"{root_prefix}about/", "نبذة عني"),
            ("apps", f"{root_prefix}apps/", "التطبيقات"),
            ("websites", f"{root_prefix}websites/", "الويب و 3D"),
            ("projects", f"{root_prefix}projects/", "المشاريع"),
            ("contact", f"{root_prefix}contact/", "الملاحظات"),
        ]
        brand_name = "عبدالرحمن الذرحاني"
        alt_label = "EN"
        alt_aria = "Switch to English"
        cta_text = "استكشف أعمالي"
        cta_href = f"{root_prefix}projects/"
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
        <a href="{esc(cta_href)}" class="hire-pill">{esc(cta_text)}</a>
      </div>
    </div>
  </header>"""


def footer_html(lang="ar", root_prefix=""):
    if lang == "en":
        brand = "Abdulrahman Al-Dharhani"
        links = [
            (f"{root_prefix}en/about/", "About"),
            (f"{root_prefix}projects/", "Projects"),
            (f"{root_prefix}blog/", "Notes"),
            (f"{root_prefix}privacy/", "Privacy"),
            (f"{root_prefix}contact/", "Feedback"),
            (SITE_CONFIG["github_url"], "GitHub"),
        ]
    else:
        brand = "عبدالرحمن الذرحاني"
        links = [
            (f"{root_prefix}about/", "نبذة عني"),
            (f"{root_prefix}projects/", "المشاريع"),
            (f"{root_prefix}blog/", "الملاحظات"),
            (f"{root_prefix}privacy/", "الخصوصية"),
            (f"{root_prefix}contact/", "ملاحظات واقتراحات"),
            (SITE_CONFIG["github_url"], "GitHub"),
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
    has_gh = p.get("repoVisibility") == "public" and bool(p.get("githubUrl"))
    size_text = p.get("apkSize") or (("Web" if lang == "en" else "ويب") if has_web else ("GitHub" if has_gh else ""))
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
    elif has_gh:
        action_html = f'<a class="btn-get btn-get-ghost" href="{esc(p["githubUrl"])}" target="_blank" rel="noopener noreferrer" data-stop>GitHub</a>'
    else:
        action_html = f'<a class="btn-get btn-get-ghost" href="{esc(detail_url)}">{open_lbl}</a>'

    icon_markup = img_tag(p["icon"], full_name, root_prefix=root_prefix, cls="app-icon", w=62, h=62, loading="lazy")
    os_badge = f'<span class="tag">{os_lbl}</span>' if has_gh else ""
    first_tag = tags[0] if tags else p["platform"]
    id_attr = f' id="{esc(p["id"])}"' if not prefer_web else ""
    modal_attr = f' data-open="{esc(p["id"])}"' if use_modal else ""

    return f"""      <article class="app-row interactive-surface"{id_attr}{modal_attr}>
        <a href="{esc(detail_url)}" class="app-icon-link" data-stop aria-label="{esc(full_name)}">{icon_markup}</a>
        <div class="app-info">
          <h3><a href="{esc(detail_url)}" class="app-title-link" data-stop>{esc(name)}</a></h3>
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
    return """  <script>
  (() => {
    const root = document.documentElement;
    const toggle = document.getElementById("theme-toggle");
    const sun = document.getElementById("theme-icon-sun");
    const moon = document.getElementById("theme-icon-moon");
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
    function sync() {
      const m = root.getAttribute("data-theme");
      const dark = m ? m === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      if (sun) sun.hidden = !dark;
      if (moon) moon.hidden = dark;
    }
    const saved = localStorage.getItem("aldharhani-theme");
    if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
    sync();
    if (toggle) toggle.addEventListener("click", () => {
      const m = root.getAttribute("data-theme");
      const dark = m ? m === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      const next = dark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("aldharhani-theme", next);
      sync();
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", sync);
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.copy).then(() => {
          const orig = btn.textContent;
          btn.textContent = "✓";
          setTimeout(() => (btn.textContent = orig), 1400);
        });
      });
    });
    const lb = document.getElementById("lightbox");
    const lbi = document.getElementById("lightbox-img");
    if (lb && lbi) {
      document.addEventListener("click", (e) => {
        const z = e.target.closest("[data-zoom]");
        if (z) {
          lbi.src = z.dataset.zoom;
          lbi.alt = z.dataset.zoomAlt || "";
          lb.showModal();
        }
      });
      lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
    }
  })();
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
        "Explore Abdulrahman Al-Dharhani's personal developer portfolio, Android applications, web projects, open-source software, and programming experiments."
        if is_en
        else "الموقع الشخصي لعبدالرحمن الذرحاني، مطوّر تطبيقات أندرويد ومواقع ويب. استكشف تطبيقاتي ومشاريعي البرمجية والأدوات الرقمية وتجربتي في تطوير البرمجيات."
    )
    hreflang_pairs = [
        ("ar", f"{BASE_URL}/"),
        ("en", f"{BASE_URL}/en/"),
        ("x-default", f"{BASE_URL}/"),
    ]
    web_items = [p for p in projects if p.get("liveUrl") or p.get("category") in {"web", "extensions"}]

    all_cards_html = "\n".join(render_static_card(p, lang=lang, root_prefix=root_prefix, prefer_web=False, use_modal=True) for p in projects)
    web_cards_html = "\n".join(render_static_card(p, lang=lang, root_prefix=root_prefix, prefer_web=True, use_modal=True) for p in web_items)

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
            "name": "Published Apps & Open-Source Projects" if is_en else "التطبيقات والمشاريع مفتوحة المصدر",
            "numberOfItems": TOTAL_PROJECTS,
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
        'I build <span class="gold-underline">Arabic apps</span> and share my development journey.'
        if is_en
        else 'أطوّر تطبيقات عربية <span class="gold-underline">خفيفة وعملية</span> وأشارك تجربتي البرمجية.'
    )
    hero_bio = (
        "I'm <strong>Abdulrahman Al-Dharhani</strong>, an Android and web developer passionate about building practical digital tools, exploring technology, and sharing my projects and development journey with the community."
        if is_en
        else "أنا <strong>عبدالرحمن الذرحاني</strong>، مطوّر تطبيقات أندرويد ومواقع ويب. أستمتع ببناء أدوات رقمية بسيطة وسريعة، واستكشاف التقنيات الحديثة ومشاركة مشاريعي وتجربتي البرمجية مع المجتمع التقني."
    )
    status_pill = "Building Apps and Exploring Technology" if is_en else "مطوّر تطبيقات ومواقع ويب"

    marquee_items = (
        ["Android Apps", "100% Offline-First", "Browser Extensions", "Clean & Zero Ads", "3D & WebGL Experiments", "Open-Source Repositories"]
        if is_en
        else ["تطبيقات أندرويد", "عمل 100% بدون إنترنت", "إضافات متصفح مفتوحة المصدر", "تجربة نظيفة بدون إعلانات", "تجارب 3D وواقع افتراضي", "أدوات برمجية مجانية"]
    )
    mq_spans = "\n          ".join(f'<span>{esc(m)}</span><i aria-hidden="true">◆</i>' for m in marquee_items)

    skills = (
        [
            ("01", "Android Development", "Building lightweight, responsive apps that run smoothly across devices."),
            ("02", "Web Development", "Exploring modern web standards and crafting fast interactive interfaces."),
            ("03", "UI & UX Design", "Prioritizing clarity, simplicity, and native Arabic RTL usability."),
            ("04", "Performance Optimization", "Reducing resource usage and keeping apps snappy and lean."),
            ("05", "Offline-First Tools", "Designing utilities that rely on local storage wherever possible."),
            ("06", "Open Source & Extensions", "Sharing browser extensions, code, and experiments openly on GitHub."),
        ]
        if is_en
        else [
            ("01", "تطوير تطبيقات Android", "بناء تطبيقات خفيفة وسريعة تعمل بكفاءة على أجهزة مختلفة."),
            ("02", "تطوير الويب", "استكشاف تقنيات الويب الحديثة وبناء واجهات تفاعلية وسريعة."),
            ("03", "تصميم واجهات المستخدم", "الاهتمام بالبساطة والوضوح ودعم اللغة العربية وتنسيق RTL."),
            ("04", "تحسين الأداء", "تقليل استهلاك الموارد وتحسين سرعة فتح وتشغيل التطبيقات."),
            ("05", "تطبيقات تعمل دون إنترنت", "تطوير أدوات تعتمد على التخزين المحلي والخصوصية قدر الإمكان."),
            ("06", "المشاريع مفتوحة المصدر", "مشاركة الإضافات البرمجية والتجارب والأفكار المتاحة للعامة على GitHub."),
        ]
    )
    skills_html = "\n".join(
        f'              <div class="stat-item"><strong style="font-size:0.95rem;margin-bottom:0.25rem;">{num} · {esc(st)}</strong><span>{esc(sd)}</span></div>'
        for num, st, sd in skills
    )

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
            <span class="studio-coords" aria-hidden="true">CODE · APPS · OPEN SOURCE</span>
            <span class="avail-pill">
              <span class="avail-dot" aria-hidden="true"></span>
              <span>{esc(status_pill)}</span>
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
            <span class="ft-num">{APK_COUNT}</span>
            <span>{'Android Apps (APK)' if is_en else 'تطبيقات أندرويد'}</span>
          </a>

          <a href="{root_prefix}projects/" class="float-tag ft-left" data-depth="28">
            <span class="ft-num">{OPEN_SOURCE_COUNT}</span>
            <span>{'Open-Source Repos' if is_en else 'مشاريع مفتوحة المصدر'}</span>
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
            <a href="{root_prefix}projects/" class="btn-solid">{'Explore My Work' if is_en else 'استكشف أعمالي'}</a>
            <a href="{root_prefix}apps/" class="btn-ghost">{'Browse Apps' if is_en else 'تصفح التطبيقات'}</a>
            <a href="{SITE_CONFIG['github_url']}" target="_blank" rel="noopener noreferrer" class="btn-ghost">{'GitHub Projects' if is_en else 'مشاريعي على GitHub'}</a>
          </div>
        </div>
      </div>
    </section>

    <div class="craft-marquee" aria-label="{'Core capabilities' if is_en else 'مجالات التطوير'}">
      <div class="marquee-track" id="marquee-track">
        <div class="marquee-group">{mq_spans}</div>
        <div class="marquee-group" aria-hidden="true">{mq_spans}</div>
      </div>
    </div>

    <div class="container page-sections">
      <section id="showcase" class="sec reveal" aria-label="{'Interactive app preview' if is_en else 'معاينة تفاعلية للتطبيقات'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'Interactive Preview' if is_en else 'معاينة حية'}</span>
            <h2>{'Preview Interfaces &amp; Experiments' if is_en else 'معاينة واجهات المشاريع والتطبيقات'}</h2>
          </div>
          <p class="sec-note">{'Pick any project to preview its interface and view details' if is_en else 'اختر أي مشروع لتشاهد لقطته الحقيقية وتفاصيله مباشرة'}</p>
        </div>

        <div class="showcase-card interactive-surface">
          <div class="showcase-controls">
            <div id="showcase-tabs" class="showcase-tabs" role="tablist" aria-label="{'Choose a project to preview' if is_en else 'اختر مشروعاً للمعاينة'}"></div>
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

      <section class="sec reveal" aria-label="{'Stats and technical skills' if is_en else 'أرقام والمهارات التقنية'}">
        <div class="bento-grid">
          <div class="bento-card bento-stats interactive-surface">
            <div class="stat-item"><strong class="counter" data-target="{TOTAL_PROJECTS}">{TOTAL_PROJECTS}</strong><span>{'Personal Projects' if is_en else 'مشروع شخصي منشور'}</span></div>
            <div class="stat-item"><strong class="counter" data-target="{OPEN_SOURCE_COUNT}">{OPEN_SOURCE_COUNT}</strong><span>{'Open-Source Repos' if is_en else 'مستودع مفتوح المصدر'}</span></div>
            <div class="stat-item"><strong class="counter" data-target="{APK_COUNT}">{APK_COUNT}</strong><span>{'Android APKs' if is_en else 'تطبيق أندرويد APK'}</span></div>
            <div class="stat-item"><strong class="counter" data-target="{WEB_COUNT}">{WEB_COUNT}</strong><span>{'Live Web &amp; Extensions' if is_en else 'منصة وإضافة مباشرة'}</span></div>
          </div>

          <div class="bento-card bento-services interactive-surface">
            <span class="sec-kicker">{'What I Build' if is_en else 'ماذا أطور؟'}</span>
            <h3>{'Areas of Expertise' if is_en else 'مجالات التطوير والمهارات التقنية'}</h3>
            <div class="bento-stats" style="gap:0.65rem;margin-top:0.5rem;">
{skills_html}
            </div>
          </div>
        </div>
      </section>

      <section id="apps" class="sec reveal" aria-label="{'App library and open-source projects' if is_en else 'مكتبة التطبيقات والمشاريع'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'App Library' if is_en else 'مكتبة التطبيقات'}</span>
            <h2 id="list-title">{'All Apps &amp; Open-Source Projects' if is_en else 'جميع التطبيقات والمشاريع'}</h2>
          </div>

          <label class="search-box" aria-label="{'Search projects' if is_en else 'بحث في المشاريع'}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
            <input type="search" id="search-input" placeholder="{'Search apps, extensions, or repos...' if is_en else 'ابحث عن تطبيق أو إضافة أو مشروع...'}" autocomplete="off" />
          </label>
        </div>

        <div class="cat-bar" role="tablist" aria-label="{'Filter projects' if is_en else 'تصفية المشاريع'}">
          <button type="button" class="cat-pill is-active" role="tab" aria-selected="true" data-filter="all">{'All' if is_en else 'الكل'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="apk">{'Android Apps' if is_en else 'تطبيقات الأندرويد'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="extensions">{'Browser Extensions' if is_en else 'إضافات المتصفح'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="web">{'Web &amp; 3D' if is_en else 'الويب و 3D'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="islamic">{'Islamic &amp; Learning' if is_en else 'إسلامية وتعليمية'}</button>
          <button type="button" class="cat-pill" role="tab" aria-selected="false" data-filter="opensource">{'Open Source' if is_en else 'مفتوح المصدر'}</button>
        </div>

        <div id="apps-list" class="store-grid" aria-live="polite">
{all_cards_html}
        </div>

        <div id="empty-state" class="empty-box" hidden>
          <p>{'No projects match your search.' if is_en else 'لا توجد نتائج مطابقة لبحثك.'}</p>
          <button type="button" id="reset-filters" class="btn-get btn-get-solid">{'Show All' if is_en else 'عرض الكل'}</button>
        </div>
      </section>

      <section id="platforms" class="sec reveal" aria-label="{'Web apps, 3D experiments & browser extensions' if is_en else 'تطبيقات الويب وتجارب 3D والإضافات'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'Browser &amp; Open Source' if is_en else 'في المتصفح ومفتوح المصدر'}</span>
            <h2>{'Web Projects, 3D &amp; Extensions' if is_en else 'مشاريع الويب و3D وإضافات المتصفح'}</h2>
          </div>
          <span class="sec-note">{'Personal experiments, utilities, and open-source repositories' if is_en else 'تجارب برمجية وأدوات شخصية متاحة للمجتمع'}</span>
        </div>
        <div id="platforms-list" class="store-grid">
{web_cards_html}
        </div>
      </section>

      <section id="guide" class="sec reveal" aria-label="{'Usage guide' if is_en else 'دليل الاستخدام والمعلومات'}">
        <div class="sec-head">
          <div>
            <span class="sec-kicker">{'Clear &amp; Simple' if is_en else 'كل شيء بوضوح'}</span>
            <h2>{'How to Try These Projects' if is_en else 'دليل تحميل وتشغيل المشاريع'}</h2>
          </div>
          <span class="sec-note">{'Tap any question for details' if is_en else 'اضغط على أي سؤال للتفاصيل'}</span>
        </div>

        <div class="faq-list">
          <details class="faq-item" open>
            <summary>{'How do I install an Android APK from this site?' if is_en else 'كيف أثبّت أي تطبيق أندرويد من المكتبة؟'}</summary>
            <p>{'Tap <strong>Get</strong> next to an app to download the APK directly from GitHub Releases without ads or redirect pages, then open the file on Android to install it.' if is_en else 'اضغط زر <strong>«تحميل»</strong> بجانب التطبيق ليبدأ تنزيل ملف APK مباشرة من GitHub Releases بدون أي إعلانات أو روابط وسيطة، ثم افتحه لتثبيته.'}</p>
          </details>
          <details class="faq-item">
            <summary>{'Do these apps require accounts or send personal data?' if is_en else 'هل تحتاج التطبيقات إلى حساب أو ترسل بياناتي؟'}</summary>
            <p>{'Most projects (<strong>Quran Karim, Zhakkir, Masareefak, Yawmiyat Al-Qudwat, NoirFlow, ClipFlow, MediaFlow, Space Drone VR</strong>) work locally without accounts, ads, or telemetry servers.' if is_en else 'معظم المشاريع (<strong>القرآن الكريم، ذكّر، مصاريفك، يوميات القدوات، NoirFlow، ClipFlow، MediaFlow، درون الفضاء VR</strong>) تعمل محلياً بدون حسابات وبدون إعلانات أو تتبع.'}</p>
          </details>
          <details class="faq-item">
            <summary>{'How can I report a bug or suggest an improvement?' if is_en else 'كيف أبلغ عن خطأ تقني أو أقترح ميزة جديدة؟'}</summary>
            <p>{'You can open an Issue directly on the project repository on <strong>GitHub</strong>, or send your feedback through the contact page.' if is_en else 'يمكنك فتح Issue مباشرة في مستودع المشروع على <strong>GitHub</strong>، أو إرسال ملاحظتك عبر صفحة الملاحظات والاقتراحات.'}</p>
          </details>
        </div>
      </section>

      <section id="contact" class="sec reveal" aria-label="{'Feedback and technical discussion' if is_en else 'الملاحظات والاقتراحات التقنية'}">
        <div class="contact-studio interactive-surface">
          <div class="contact-hero-row">
            <div class="contact-person">
              <img class="contact-avatar" src="{root_prefix}brand/portrait.jpg" alt="{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}" width="76" height="76" loading="lazy" />
              <div>
                <span class="sec-kicker">{'Feedback and Suggestions' if is_en else 'الملاحظات والاقتراحات'}</span>
                <h2>{'Have Feedback or an Idea?' if is_en else 'هل لديك فكرة أو ملاحظة؟'}</h2>
                <p>{'Tried one of my apps or repositories? I welcome bug reports, feature suggestions, and open-source collaboration.' if is_en else 'جرّبت أحد تطبيقاتي أو مشاريعي مفتوحة المصدر؟ يسعدني استقبال ملاحظاتك، اقتراحات التحسين، أو الإبلاغ عن أي مشكلة تقنية.'}</p>
              </div>
            </div>
            <img class="contact-wordmark wordmark-light" src="{root_prefix}brand/wordmark.png" alt="ABDULRAHMAN AL-DHARHANI" loading="lazy" />
            <img class="contact-wordmark wordmark-dark" src="{root_prefix}brand/wordmark-dark.png" alt="ABDULRAHMAN AL-DHARHANI" loading="lazy" />
          </div>

          <div class="contact-grid">
            <a href="{SITE_CONFIG['github_url']}" target="_blank" rel="noopener noreferrer" class="c-tile interactive-surface">
              <span>{'GitHub Issues &amp; Discussions (Primary)' if is_en else 'GitHub — الملاحظات والمشاريع (الأساسي)'}</span>
              <strong dir="ltr">github.com/abdulrhmanpromax</strong>
            </a>
            <div class="c-tile c-tile-email interactive-surface">
              <a href="mailto:{SITE_CONFIG['email']}?subject=Feedback%20on%20your%20projects">
                <span>{'Email for Technical Feedback' if is_en else 'البريد الإلكتروني للملاحظات التقنية'}</span>
                <strong dir="ltr">{SITE_CONFIG['email']}</strong>
              </a>
              <button type="button" class="copy-btn" data-copy="{SITE_CONFIG['email']}">{'Copy' if is_en else 'نسخ'}</button>
            </div>
            <a href="{SITE_CONFIG['telegram_url']}" target="_blank" rel="noopener noreferrer" class="c-tile interactive-surface">
              <span>{'Telegram' if is_en else 'تليجرام'}</span>
              <strong dir="ltr">{SITE_CONFIG['telegram_handle']}</strong>
            </a>
            <a href="{SITE_CONFIG['whatsapp_url']}" target="_blank" rel="noopener noreferrer" class="c-tile interactive-surface">
              <span>{'WhatsApp' if is_en else 'واتساب'}</span>
              <strong dir="ltr">{SITE_CONFIG['whatsapp_display']}</strong>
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
            ("مكتبة التطبيقات", f"{BASE_URL}/apps/"),
            (p["shortName"], canonical),
        ]),
    ]

    og_src = f"{BASE_URL}/{p['image']}" if p.get("image") and not p["image"].endswith(".svg") else f"{BASE_URL}/brand/og-image.jpg"
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", og_image=og_src, root_prefix=rp, schemas=schemas)

    shots = p.get("screenshots") or []
    if shots:
        shots_html = "\n".join(
            f'<button type="button" class="shot-frame {"is-landscape" if s["type"] == "landscape" else ""}" data-zoom="{rp}{esc(s["src"])}" data-zoom-alt="{esc(s["alt"])}">'
            f'{img_tag(s["src"], s["alt"], root_prefix=rp, loading="lazy")}'
            f'</button>'
            for s in shots
        )
        preview_section = f"""      <section class="screenshots-block">
        <h2>معاينة من داخل المشروع</h2>
        <div class="screenshots-strip">
          {shots_html}
        </div>
      </section>"""
    else:
        preview_section = ""

    feats_html = "\n          ".join(f"<li>{esc(f)}</li>" for f in p.get("features", []))
    btns = []
    if p.get("androidUrl"):
        size_part = f" ({p['apkSize']})" if p.get("apkSize") else ""
        btns.append(f'<a class="btn-solid" href="{esc(p["androidUrl"])}" download>تحميل APK{esc(size_part)}</a>')
    if p.get("liveUrl"):
        cls = "btn-ghost" if p.get("androidUrl") else "btn-solid"
        btns.append(f'<a class="{cls}" href="{esc(p["liveUrl"])}" target="_blank" rel="noopener noreferrer">فتح الرابط المباشر</a>')
    if p.get("repoVisibility") == "public" and p.get("githubUrl"):
        cls = "btn-ghost" if btns else "btn-solid"
        btns.append(f'<a class="{cls}" href="{esc(p["githubUrl"])}" target="_blank" rel="noopener noreferrer">الكود على GitHub</a>')

    related = [x for x in projects if x["id"] != pid][:4]
    related_html = "\n".join(render_static_card(x, lang="ar", root_prefix=rp, prefer_web=not bool(x.get("androidUrl"))) for x in related)

    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="apps", alt_lang_href=f"{rp}en/")}

  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <a href="{rp}apps/">مكتبة التطبيقات والمشاريع</a> <span aria-hidden="true">/</span>
      <span aria-current="page">{esc(p["shortName"])}</span>
    </nav>

    <article class="app-detail-card">
      <div class="detail-hero">
        {img_tag(p["icon"], p["name"], root_prefix=rp, cls="sheet-icon", w=88, h=88, loading="eager")}
        <div class="detail-hero-info">
          <span class="sec-kicker">{esc(p["platform"])} · {'مفتوح المصدر (MIT)' if p.get('repoVisibility') == 'public' else 'مشروع شخصي'}</span>
          <h1>{esc(p["name"])}</h1>
          <p class="sheet-en" style="text-align:start;direction:rtl;">{esc(p["enName"])}</p>
          <p class="detail-tagline">{esc(p["tagline"])}</p>
          <div class="dock-actions">
            {" ".join(btns)}
          </div>
        </div>
      </div>

      <div class="sheet-specs">
        <div class="spec-cell"><span>الحجم</span><strong>{esc(p.get("apkSize") or ("ويب / مصدر" if not p.get("androidUrl") else "—"))}</strong></div>
        <div class="spec-cell"><span>الإصدار</span><strong>{esc(p.get("version") or "1.0")}</strong></div>
        <div class="spec-cell"><span>المنصة</span><strong>{esc(p["platform"])}</strong></div>
      </div>

{preview_section}

      <section class="sheet-section">
        <h2>عن {esc(p["shortName"])}</h2>
        <p>{esc(p["description"])}</p>
        <ul class="sheet-features">
          {feats_html}
        </ul>
      </section>

      <div class="sheet-info-grid">
        {f'<div class="sheet-callout"><strong>طريقة التشغيل والتجربة</strong><p>{esc(p["installNote"])}</p></div>' if p.get("installNote") else ''}
        {f'<div class="sheet-callout"><strong>الحساب والخصوصية</strong><p>{esc(p["needsAccount"])}</p></div>' if p.get("needsAccount") else ''}
        <div class="sheet-callout">
          <strong>المطوّر والملاحظات التقنية</strong>
          <p>تم التطوير بواسطة <a href="{rp}about/">عبدالرحمن الذرحاني (Abdulrahman Al-Dharhani)</a> — يمكنك استكشاف <a href="{rp}projects/">جميع المشاريع</a> أو مشاركة ملاحظاتك عبر <a href="{rp}contact/">صفحة الملاحظات</a>.</p>
        </div>
      </div>
    </article>

    <section class="sec" aria-label="مشاريع ذات صلة">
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
        "Learn more about Abdulrahman Al-Dharhani (abdulrhmanpromax), an Android and web developer sharing open-source apps, extensions, and 3D browser experiments."
        if is_en
        else "تعرّف على عبدالرحمن الذرحاني (abdulrhmanpromax)، مطوّر تطبيقات أندرويد ومواقع ويب يشارك مشاريعه مفتوحة المصدر وإضافات المتصفحات وتجاربه البرمجية."
    )
    hreflang_pairs = [
        ("ar", f"{BASE_URL}/about/"),
        ("en", f"{BASE_URL}/en/about/"),
        ("x-default", f"{BASE_URL}/about/"),
    ]
    schemas = [
        person_schema(lang),
        website_schema(),
        {"@type": "AboutPage", "url": canonical, "name": title, "description": desc, "inLanguage": lang, "mainEntity": {"@id": PERSON_ID}},
        breadcrumb_schema([
            ("Home" if is_en else "الرئيسية", f"{BASE_URL}/en/" if is_en else f"{BASE_URL}/"),
            ("About" if is_en else "نبذة عني", canonical),
        ]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang=lang, hreflang_pairs=hreflang_pairs, root_prefix=rp, schemas=schemas)
    page = f"""{head}
<body>
{header_html(lang=lang, root_prefix=rp, active="about", alt_lang_href=(f"{rp}about/" if is_en else f"{rp}en/about/"))}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="{'Breadcrumb' if is_en else 'مسار التنقل'}">
      <a href="{rp}{'en/' if is_en else ''}">{'Home' if is_en else 'الرئيسية'}</a> <span aria-hidden="true">/</span>
      <span aria-current="page">{'About' if is_en else 'نبذة عني'}</span>
    </nav>
    <section class="app-detail-card">
      <div class="detail-hero">
        <img class="contact-avatar" src="{rp}brand/portrait.jpg" alt="{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}" width="96" height="96" />
        <div>
          <span class="sec-kicker">{'Personal Profile' if is_en else 'النبذة الشخصية'}</span>
          <h1>{'Abdulrahman Al-Dharhani' if is_en else 'عبدالرحمن الذرحاني'}</h1>
          <p class="detail-tagline">{'Android &amp; Web Developer · Open-Source Builder · abdulrhmanpromax' if is_en else 'مطوّر تطبيقات أندرويد ومواقع ويب · مشاريع مفتوحة المصدر · abdulrhmanpromax'}</p>
        </div>
      </div>

      <div class="sheet-section">
        <h2>{'Who I Am' if is_en else 'من أنا؟'}</h2>
        <p>{'I am <strong>Abdulrahman Al-Dharhani</strong>, an Android and web developer passionate about building practical, lightweight digital tools, exploring modern web technologies, and sharing my open-source projects and development journey with the community.' if is_en else 'أنا <strong>عبدالرحمن الذرحاني</strong> (Abdulrahman Al-Dharhani)، مطوّر تطبيقات أندرويد ومواقع ويب. أستمتع ببناء أدوات رقمية بسيطة وسريعة، واستكشاف التقنيات الحديثة ومشاركة مشاريعي مفتوحة المصدر وتجربتي البرمجية مع المجتمع التقني.'}</p>
      </div>

      <div class="sheet-section">
        <h2>{'Areas of Exploration &amp; Technologies' if is_en else 'مجالات التطوير والتقنيات'}</h2>
        <ul class="sheet-features">
          <li>{'<strong>Android Development:</strong> Native Kotlin &amp; Jetpack Compose apps (Quran Karim, Zhakkir, Masarifak Pro) and compact offline web wrappers.' if is_en else '<strong>تطوير تطبيقات Android:</strong> تطبيقات أصلية بـ Kotlin وJetpack Compose (القرآن الكريم، ذكّر، مصاريفك برو)، وتطبيقات ويب خفيفة.'}</li>
          <li>{'<strong>Browser Extensions:</strong> Privacy-first, zero-telemetry Manifest V3 extensions (NoirFlow, ClipFlow, MediaFlow).' if is_en else '<strong>إضافات المتصفحات:</strong> إضافات مفتوحة المصدر بدون تتبع وفق معيار Manifest V3 (NoirFlow، ClipFlow، MediaFlow).'}</li>
          <li>{'<strong>3D &amp; WebGL Experiments:</strong> Interactive browser worlds using Three.js and open map data (Taybah — Al-Masjid an-Nabawi 3D, Sanaa City, Space Drone VR).' if is_en else '<strong>تجارب 3D و WebGL:</strong> عوالم تفاعلية في المتصفح باستخدام Three.js وبيانات الخرائط المفتوحة (طيبة — المسجد النبوي 3D، صنعاء سيتي، درون الفضاء VR).'}</li>
          <li>{'<strong>Offline-First Utilities:</strong> Tools designed to work without accounts or remote servers whenever possible.' if is_en else '<strong>أدوات تعمل دون إنترنت:</strong> تطبيقات مصممة للعمل محلياً دون حسابات أو خوادم خارجية قدر الإمكان.'}</li>
        </ul>
      </div>

      <div class="sheet-section">
        <h2>{'Official Links' if is_en else 'الروابط الرسمية'}</h2>
        <div class="contact-grid">
          <a href="{SITE_CONFIG['github_url']}" target="_blank" rel="noopener noreferrer" class="c-tile"><span>GitHub</span><strong dir="ltr">github.com/abdulrhmanpromax</strong></a>
          <a href="{SITE_CONFIG['telegram_url']}" target="_blank" rel="noopener noreferrer" class="c-tile"><span>{'Telegram' if is_en else 'تليجرام'}</span><strong dir="ltr">{SITE_CONFIG['telegram_handle']}</strong></a>
          <a href="mailto:{SITE_CONFIG['email']}?subject=Feedback%20on%20your%20projects" class="c-tile"><span>{'Email' if is_en else 'البريد الإلكتروني'}</span><strong dir="ltr">{SITE_CONFIG['email']}</strong></a>
          <a href="{SITE_CONFIG['whatsapp_url']}" target="_blank" rel="noopener noreferrer" class="c-tile"><span>{'WhatsApp' if is_en else 'واتساب'}</span><strong dir="ltr">{SITE_CONFIG['whatsapp_display']}</strong></a>
        </div>
      </div>
    </section>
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
        {"@type": "CollectionPage", "url": canonical, "name": title, "description": desc, "inLanguage": "ar", "author": {"@id": PERSON_ID}},
        breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), (h1, canonical)]),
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
    title = "شارك ملاحظاتك وأفكارك | عبدالرحمن الذرحاني"
    desc = "صفحة الملاحظات والاقتراحات والتعاون البرمجي غير التجاري حول تطبيقات ومشاريع عبدالرحمن الذرحاني مفتوحة المصدر."
    schemas = [
        person_schema("ar"),
        website_schema(),
        {"@type": "ContactPage", "url": canonical, "name": title, "description": desc, "mainEntity": {"@id": PERSON_ID}},
        breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), ("الملاحظات والاقتراحات", canonical)]),
    ]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", root_prefix=rp, schemas=schemas)
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="contact", alt_lang_href=f"{rp}en/#contact")}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <span aria-current="page">الملاحظات والاقتراحات</span>
    </nav>
    <section class="contact-studio">
      <div class="contact-hero-row">
        <div class="contact-person">
          <img class="contact-avatar" src="{rp}brand/portrait.jpg" alt="عبدالرحمن الذرحاني" width="76" height="76" />
          <div>
            <span class="sec-kicker">التواصل التقني والمجتمعي</span>
            <h1>شارك ملاحظاتك وأفكارك</h1>
            <p>جرّبت أحد تطبيقاتي؟ يسعدني معرفة تجربتك أو استقبال اقتراحاتك لتحسين المشاريع والإبلاغ عن أي مشكلة تقنية.</p>
          </div>
        </div>
        <img class="contact-wordmark wordmark-light" src="{rp}brand/wordmark.png" alt="ABDULRAHMAN AL-DHARHANI" />
        <img class="contact-wordmark wordmark-dark" src="{rp}brand/wordmark-dark.png" alt="ABDULRAHMAN AL-DHARHANI" />
      </div>
      <div class="contact-grid">
        <a href="{SITE_CONFIG['github_url']}" target="_blank" rel="noopener noreferrer" class="c-tile"><span>GitHub — الإبلاغ عن الأخطاء والنقاش التقني (الأساسي)</span><strong dir="ltr">github.com/abdulrhmanpromax</strong></a>
        <div class="c-tile c-tile-email">
          <a href="mailto:{SITE_CONFIG['email']}?subject=Feedback%20on%20your%20projects"><span>البريد الإلكتروني للملاحظات</span><strong dir="ltr">{SITE_CONFIG['email']}</strong></a>
          <button type="button" class="copy-btn" data-copy="{SITE_CONFIG['email']}">نسخ</button>
        </div>
        <a href="{SITE_CONFIG['telegram_url']}" target="_blank" rel="noopener noreferrer" class="c-tile"><span>تليجرام</span><strong dir="ltr">{SITE_CONFIG['telegram_handle']}</strong></a>
        <a href="{SITE_CONFIG['whatsapp_url']}" target="_blank" rel="noopener noreferrer" class="c-tile"><span>واتساب</span><strong dir="ltr">{SITE_CONFIG['whatsapp_display']}</strong></a>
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
    desc = "سياسة الخصوصية للموقع الشخصي ومشاريع عبدالرحمن الذرحاني مفتوحة المصدر — بدون إعلانات أو أدوات تتبع."
    schemas = [person_schema("ar"), website_schema(), breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), ("سياسة الخصوصية", canonical)])]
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
        <p>هذا الموقع الشخصي غير التجاري لا يستخدم ملفات تعريف ارتباط إعلانية ولا أدوات تتبع سلوكية ولا تحليلات خارجية. يتم حفظ تفضيلك للمظهر (الوضع الفاتح أو الداكن) محلياً داخل متصفحك عبر <code>localStorage</code> فقط.</p>
      </div>
      <div class="sheet-section">
        <h2>التطبيقات والإضافات المحلية</h2>
        <p>معظم مشاريعي مثل <strong>القرآن الكريم</strong>، <strong>ذكّر</strong>، <strong>مصاريفك</strong>، <strong>يوميات القدوات</strong>، <strong>NoirFlow</strong>، <strong>ClipFlow</strong>، و<strong>MediaFlow</strong> تعمل محلياً على جهازك فقط دون إعلانات أو خوادم تتبع.</p>
      </div>
      <div class="sheet-section">
        <h2>التواصل</h2>
        <p>لأي استفسار تقني أو متعلق بالخصوصية: <a href="mailto:{SITE_CONFIG['email']}" dir="ltr">{SITE_CONFIG['email']}</a>.</p>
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
    title = "الملاحظات والشروحات التقنية | عبدالرحمن الذرحاني"
    desc = "ملاحظات تقنية موثقة من عبدالرحمن الذرحاني حول تطوير تطبيقات أندرويد بدون إنترنت، إضافات المتصفح، وتجارب الويب ثلاثية الأبعاد."
    schemas = [person_schema("ar"), website_schema(), breadcrumb_schema([("الرئيسية", f"{BASE_URL}/"), ("الملاحظات", canonical)])]
    head = common_head(title=title, description=desc, canonical_url=canonical, lang="ar", root_prefix=rp, schemas=schemas)
    page = f"""{head}
<body>
{header_html(lang="ar", root_prefix=rp, active="blog", alt_lang_href=f"{rp}en/")}
  <main id="main-content" class="container page-sections subpage-main">
    <nav class="breadcrumbs" aria-label="مسار التنقل">
      <a href="{rp}">الرئيسية</a> <span aria-hidden="true">/</span>
      <span aria-current="page">الملاحظات التقنية</span>
    </nav>
    <div class="sec-head">
      <div>
        <span class="sec-kicker">مشاركة المعرفة</span>
        <h1>الملاحظات والشروحات التقنية</h1>
        <p class="sec-note">توثيق عملي ومختصر مستند إلى مشاريعي المنشورة ومستودعاتي مفتوحة المصدر.</p>
      </div>
    </div>
    <div class="faq-list">
      <article class="app-detail-card">
        <span class="sec-kicker">أندرويد · بدون إنترنت</span>
        <h2><a href="{rp}apps/masareefak-ai/" class="app-title-link">كيف بُني تطبيق مصاريفك بحجم 177 كيلوبايت فقط؟</a></h2>
        <p>نسخة مصاريفك الخفيفة تعتمد على تخزين محلي كامل دون طلب صلاحية الإنترنت أصلاً، مع واجهة عربية متجاوبة تعمل كتطبيق أندرويد أو تطبيق ويب ثابت.</p>
      </article>
      <article class="app-detail-card">
        <span class="sec-kicker">إضافات المتصفح · خصوصية</span>
        <h2><a href="{rp}apps/noirflow/" class="app-title-link">بناء إضافة وضع ليلي بدون وميض لكل المتصفحات (NoirFlow)</a></h2>
        <p>تجربة تطوير إضافة مفتوحة المصدر برخصة MIT تعمل على Firefox (منشورة على addons.mozilla.org) وChrome وEdge وBrave وSafari دون أي تتبع.</p>
      </article>
      <article class="app-detail-card">
        <span class="sec-kicker">3D · خرائط مفتوحة</span>
        <h2><a href="{rp}apps/sanaa-open-world/" class="app-title-link">تجربة عالم مفتوح لمدينة صنعاء في المتصفح ببيانات 219 KB فقط</a></h2>
        <p>استخدام بيانات OpenStreetMap المفتوحة لتمثيل 455 طريقاً و3,800 مبنى حقيقياً داخل Three.js وWebGL 2 بدون خوادم خلفية.</p>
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
    <p class="sec-note" style="max-width:480px; margin:0.5rem auto 1.5rem;">ربما تم نقل الرابط أو حذفه. يمكنك العودة إلى الصفحة الرئيسية أو استكشاف مكتبة التطبيقات والمشاريع مباشرة.</p>
    <div class="dock-actions" style="justify-content:center;">
      <a href="/" class="btn-solid">العودة للرئيسية</a>
      <a href="/apps/" class="btn-ghost">مكتبة التطبيقات</a>
      <a href="/en/" class="btn-ghost">English Home</a>
    </div>
  </main>
{footer_html(lang="ar", root_prefix="/")}
{build_subpage_scripts("/")}
</body>
</html>
"""
    (REPO / "404.html").write_text(page, encoding="utf-8")


def build_robots_and_sitemap_and_llms():
    (REPO / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {BASE_URL}/sitemap.xml\n", encoding="utf-8"
    )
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
    (REPO / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls_xml)
        + "\n</urlset>\n",
        encoding="utf-8",
    )

    app_lines = "\n".join(
        f"- [{p['name']} ({p['enName']})]({BASE_URL}/apps/{p['id']}/): {p['tagline']}"
        for p in projects
    )
    llms = f"""# عبدالرحمن الذرحاني | Abdulrahman Al-Dharhani

> Non-commercial personal developer portfolio for Abdulrahman Al-Dharhani (`abdulrhmanpromax`), sharing Android apps, browser extensions, 3D web experiments, and open-source software.

## Identity
- Arabic Name: عبدالرحمن الذرحاني
- English Name: Abdulrahman Al-Dharhani
- Handle: abdulrhmanpromax
- Site (Arabic): {BASE_URL}/
- Site (English): {BASE_URL}/en/
- About: {BASE_URL}/about/ | {BASE_URL}/en/about/
- GitHub: {SITE_CONFIG['github_url']}

## Projects & Open-Source Repositories ({TOTAL_PROJECTS})
{app_lines}

## Directory Pages
- [App Library]({BASE_URL}/apps/)
- [Web, 3D & Extensions]({BASE_URL}/websites/)
- [All Projects]({BASE_URL}/projects/)
- [Technical Notes]({BASE_URL}/blog/)
- [Feedback & Suggestions]({BASE_URL}/contact/)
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
        "مكتبة تطبيقات أندرويد | عبدالرحمن الذرحاني",
        "مكتبة التطبيقات",
        "تطبيقات شخصية ومجانية",
        "تصفّح وحمّل تطبيقات الأندرويد الشخصية ومفتوحة المصدر التي طوّرها عبدالرحمن الذرحاني.",
        [p for p in projects if p.get("androidUrl")],
        prefer_web=False,
    )
    build_collection_page(
        "websites",
        "مشاريع الويب و3D وإضافات المتصفح | عبدالرحمن الذرحاني",
        "مشاريع الويب و 3D والإضافات",
        "في المتصفح ومفتوح المصدر",
        "مجموعة تجارب الويب ثلاثية الأبعاد وإضافات المتصفح والمنصات المجانية التي طوّرها عبدالرحمن الذرحاني.",
        [p for p in projects if p.get("liveUrl") or p.get("category") in {"web", "extensions"}],
        prefer_web=True,
    )
    build_collection_page(
        "projects",
        "جميع المشاريع البرمجية | عبدالرحمن الذرحاني",
        "جميع المشاريع البرمجية",
        "معرض الأعمال الشخصي",
        f"كل المشاريع التطبيقية وإضافات المتصفح وتجارب الويب والأعمال مفتوحة المصدر ({TOTAL_PROJECTS} مشروعاً).",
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
    print(
        f"Built {len(sitemap_entries)} indexable pages "
        f"(projects={TOTAL_PROJECTS}, open_source={OPEN_SOURCE_COUNT}, apks={APK_COUNT}, web={WEB_COUNT}) "
        "+ 404.html + robots.txt + sitemap.xml + llms.txt"
    )
