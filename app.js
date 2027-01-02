(() => {
  const hero = document.getElementById("studio-hero");
  const parallaxItems = Array.from(document.querySelectorAll("[data-depth]"));
  const scrollBar = document.getElementById("scroll-progress");
  const showcaseTabs = document.getElementById("showcase-tabs");
  const showcaseStage = document.getElementById("showcase-stage");
  const scIcon = document.getElementById("sc-icon");
  const scTitle = document.getElementById("sc-title");
  const scTagline = document.getElementById("sc-tagline");
  const scDesc = document.getElementById("sc-desc");
  const scActions = document.getElementById("sc-actions");
  const scScreen = document.getElementById("sc-screen");
  const deviceFrame = document.getElementById("device-frame");

  const appsList = document.getElementById("apps-list");
  const platformsSection = document.getElementById("platforms");
  const platformsList = document.getElementById("platforms-list");
  const emptyState = document.getElementById("empty-state");
  const listTitle = document.getElementById("list-title");
  const searchInput = document.getElementById("search-input");
  const resetBtn = document.getElementById("reset-filters");
  const pills = Array.from(document.querySelectorAll(".cat-pill"));
  const sheet = document.getElementById("app-sheet");
  const sheetBody = document.getElementById("sheet-body");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const toast = document.getElementById("toast");
  const themeToggle = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const pageLang = window.__SITE_LANG__ || root.lang || "ar";
  const rootPrefix = window.__ROOT_PREFIX__ || "";
  const currentLang = pageLang === "en" ? "en" : "ar";

  const I18N = {
    ar: {
      searchPlaceholder: "ابحث عن تطبيق أو إضافة أو مشروع...",
      filterTitles: {
        all: "جميع التطبيقات والمشاريع",
        apk: "تطبيقات الأندرويد (APK)",
        extensions: "إضافات المتصفحات مفتوحة المصدر",
        web: "مشاريع الويب وتجارب 3D",
        islamic: "التطبيقات الإسلامية والتعليمية",
        opensource: "المشاريع مفتوحة المصدر (GitHub)",
      },
      btnDownload: "تحميل",
      btnDownloadApk: "تحميل APK",
      btnDownloadZip: "تحميل ZIP",
      btnOpen: "فتح",
      btnWebsite: "الموقع",
      btnOpenWebsite: "فتح الرابط",
      btnGithub: "الكود على GitHub",
      btnShare: "مشاركة",
      btnDetails: "عرض التفاصيل",
      tagOpenSource: "مفتوح المصدر",
      sizeWeb: "ويب",
      specSize: "الحجم",
      specVersion: "الإصدار",
      specPlatform: "المنصة",
      previewTitle: "معاينة من داخل المشروع",
      aboutTitle: "عن المشروع",
      installTitle: "طريقة التشغيل والتجربة",
      privacyTitle: "الحساب والخصوصية",
      copiedToast: "تم النسخ بنجاح",
      loadError: "تعذّر تحميل قائمة المشاريع.",
    },
    en: {
      searchPlaceholder: "Search apps, extensions, or repos...",
      filterTitles: {
        all: "All Apps & Open-Source Projects",
        apk: "Android Apps (APK)",
        extensions: "Open-Source Browser Extensions",
        web: "Web Projects & 3D Experiments",
        islamic: "Islamic & Learning Apps",
        opensource: "Open-Source Repositories (GitHub)",
      },
      btnDownload: "Get",
      btnDownloadApk: "Download APK",
      btnDownloadZip: "Download ZIP",
      btnOpen: "Open",
      btnWebsite: "Site",
      btnOpenWebsite: "Open Link",
      btnGithub: "View on GitHub",
      btnShare: "Share",
      btnDetails: "View Details",
      tagOpenSource: "Open Source",
      sizeWeb: "Web",
      specSize: "Size",
      specVersion: "Version",
      specPlatform: "Platform",
      previewTitle: "Project Preview",
      aboutTitle: "About",
      installTitle: "How to Try It",
      privacyTitle: "Account & Privacy",
      copiedToast: "Copied to clipboard",
      loadError: "Unable to load projects right now.",
    },
  };

  let projects = [];
  let activeFilter = "all";
  let searchQuery = "";
  let activeShowcaseId = "masareefak-ai";
  let openSheetId = null;
  let toastTimer = null;

  const t = (key) => I18N[currentLang][key] ?? I18N.ar[key] ?? "";

  function asset(rel) {
    if (!rel) return "";
    if (/^(https?:|data:|\/)/.test(rel)) return rel;
    return `${rootPrefix}${rel}`;
  }

  function iconWebp(iconPath) {
    return iconPath && iconPath.endsWith(".png") ? iconPath.replace(/\.png$/, ".webp") : iconPath;
  }

  function loc(p) {
    if (currentLang === "en" && p.en) {
      return {
        ...p,
        name: p.en.name || p.enName || p.name,
        shortName: p.en.shortName || p.en.name || p.shortName,
        tagline: p.en.tagline || p.tagline,
        tags: p.en.tags || p.tags,
        description: p.en.description || p.description,
        features: p.en.features || p.features,
        installNote: p.en.installNote || p.installNote,
        needsAccount: p.en.needsAccount || p.needsAccount,
      };
    }
    return p;
  }

  // Theme Toggle
  function syncThemeIcons() {
    const manual = root.getAttribute("data-theme");
    const isDark = manual
      ? manual === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (sunIcon) sunIcon.hidden = !isDark;
    if (moonIcon) moonIcon.hidden = isDark;
  }
  const urlTheme = new URLSearchParams(window.location.search).get("theme");
  const savedTheme =
    urlTheme === "light" || urlTheme === "dark"
      ? urlTheme
      : localStorage.getItem("aldharhani-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }
  syncThemeIcons();
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const manual = root.getAttribute("data-theme");
      const isDark = manual
        ? manual === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;
      const next = isDark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("aldharhani-theme", next);
      syncThemeIcons();
    });
  }
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncThemeIcons);

  // Scroll Progress Fallback
  if (scrollBar && !prefersReducedMotion && !(window.CSS?.supports?.("(animation-timeline: scroll()) and (animation-range: 0% 100%)"))) {
    const updateScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      scrollBar.style.transform = `scaleX(${pct})`;
    };
    window.addEventListener("scroll", updateScroll, { passive: true });
    updateScroll();
  }

  // Hero Parallax & Glasses Optical Glint
  if (hero && !prefersReducedMotion) {
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const pctX = Math.max(0, Math.min(100, (x / rect.width) * 100));
      hero.style.setProperty("--mx", `${x}px`);
      hero.style.setProperty("--my", `${y}px`);
      hero.style.setProperty("--gx", `${(22 + pctX * 0.56).toFixed(1)}%`);

      const nx = (x / rect.width - 0.5) * 2;
      const ny = (y / rect.height - 0.5) * 2;
      parallaxItems.forEach((el) => {
        const depth = Number(el.dataset.depth || 0);
        const tx = (nx * depth).toFixed(1);
        const ty = (ny * depth * 0.55).toFixed(1);
        if (el.classList.contains("stage-word-layer")) {
          el.style.transform = `translate3d(${tx}px, calc(-50% + ${ty}px), 0)`;
        } else if (el.classList.contains("silhouette-halo")) {
          el.style.transform = `translate3d(calc(-50% + ${tx}px), ${ty}px, 0)`;
        } else {
          el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        }
      });
    });

    hero.addEventListener("pointerleave", () => {
      hero.style.setProperty("--gx", "50%");
      parallaxItems.forEach((el) => {
        if (el.classList.contains("stage-word-layer")) el.style.transform = "translateY(-50%)";
        else if (el.classList.contains("silhouette-halo")) el.style.transform = "translateX(-50%)";
        else el.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  // Interactive 3D Tilt on Showcase Frame
  if (showcaseStage && deviceFrame && !prefersReducedMotion) {
    showcaseStage.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = deviceFrame.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      deviceFrame.style.transform = `rotateY(${(nx * 8).toFixed(1)}deg) rotateX(${(-ny * 6).toFixed(1)}deg) translateY(-2px)`;
    });
    showcaseStage.addEventListener("pointerleave", () => {
      deviceFrame.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  }

  if (deviceFrame && lightbox && lightboxImg) {
    deviceFrame.addEventListener("click", () => {
      if (!scScreen?.src) return;
      lightboxImg.src = scScreen.src;
      lightboxImg.alt = scScreen.alt || "";
      lightbox.showModal();
    });
  }

  if (!prefersReducedMotion) {
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const surface = e.target.closest(".interactive-surface, .app-row");
      if (!surface) return;
      const rect = surface.getBoundingClientRect();
      surface.style.setProperty("--px", `${(e.clientX - rect.left).toFixed(0)}px`);
      surface.style.setProperty("--py", `${(e.clientY - rect.top).toFixed(0)}px`);
    });
  }

  // Scroll Reveal & Counters
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  const counters = document.querySelectorAll(".counter");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.target || 0);
        const suffix = el.dataset.suffix || "";
        const duration = 800;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased).toLocaleString("en-US") + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        cio.unobserve(el);
      });
    }, { threshold: 0.3 });
    counters.forEach((c) => cio.observe(c));
  }

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  }

  const esc = (str = "") =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Interactive Showcase (Strictly non-commercial projects)
  const SHOWCASE_IDS = [
    { id: "haram-3d", shot: "screenshots/taybah-cover.jpg", mode: "landscape" },
    { id: "sanaa-open-world", shot: "screenshots/sanaa-city-cover.jpg", mode: "landscape" },
    { id: "masareefak-ai", shot: "screenshots/masareefak-mob.webp", mode: "phone" },
    { id: "yawmiyat-alqudwat", shot: "screenshots/yawmiyat-mob.webp", mode: "phone" },
    { id: "noirflow", shot: "images/noirflow.webp", mode: "landscape" },
    { id: "raheeb-tv", shot: "screenshots/raheeb-tv-web.webp", mode: "landscape" },
    { id: "fdf-yemen", shot: "screenshots/fdf-yemen-web.webp", mode: "landscape" },
    { id: "space-drone-mobile", shot: "screenshots/space-drone-mob.webp", mode: "landscape" },
    { id: "rafiqak", shot: "screenshots/rafiqak-web.webp", mode: "landscape" },
  ];

  function setShowcaseCredit(p) {
    const el = document.getElementById("sc-credit");
    if (!el) return;
    const cr = p && p.imageCredit;
    if (!cr) {
      el.hidden = true;
      el.removeAttribute("href");
      el.textContent = "";
      return;
    }
    el.textContent = (currentLang === "en" ? cr.en : cr.ar) || cr.ar || "";
    if (cr.url) el.href = cr.url;
    else el.removeAttribute("href");
    el.hidden = false;
  }

  function selectShowcase(id, instant = false) {
    if (!showcaseTabs || !scIcon || !scTitle || !scTagline || !scDesc || !scActions || !scScreen || !deviceFrame) return;
    const cfg = SHOWCASE_IDS.find((x) => x.id === id) || SHOWCASE_IDS[0];
    const raw = projects.find((x) => x.id === cfg.id);
    if (!raw) return;
    const p = loc(raw);
    activeShowcaseId = cfg.id;

    showcaseTabs.querySelectorAll(".sc-tab").forEach((btn) => {
      const active = btn.dataset.sc === cfg.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    scIcon.src = asset(iconWebp(p.icon));
    scIcon.alt = p.name;
    scTitle.textContent = p.name;
    scTagline.textContent = p.tagline;
    scDesc.textContent = p.description;

    const btns = [];
    if (p.androidUrl) {
      btns.push(`<a class="btn-get btn-get-solid" href="${esc(p.androidUrl)}" download>${esc(t("btnDownloadApk"))}${p.apkSize ? ` (${esc(p.apkSize)})` : ""}</a>`);
    }
    if (p.liveUrl) {
      btns.push(`<a class="btn-get ${p.androidUrl ? "btn-get-ghost" : "btn-get-solid"}" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("btnOpenWebsite"))}</a>`);
    }
    btns.push(`<a class="btn-get btn-get-ghost" href="${esc(rootPrefix)}apps/${esc(p.id)}/">${esc(t("btnDetails"))}</a>`);
    scActions.innerHTML = btns.join("");

    setShowcaseCredit(p);

    if (instant) {
      deviceFrame.className = `device-frame ${cfg.mode === "phone" ? "is-phone" : "is-landscape"}`;
      scScreen.src = asset(cfg.shot);
      scScreen.alt = p.name;
      scScreen.style.opacity = "1";
      return;
    }

    scScreen.style.opacity = "0";
    setTimeout(() => {
      deviceFrame.className = `device-frame ${cfg.mode === "phone" ? "is-phone" : "is-landscape"}`;
      scScreen.src = asset(cfg.shot);
      scScreen.alt = p.name;
      scScreen.style.opacity = "1";
    }, 120);
  }

  function initShowcase() {
    if (!showcaseTabs) return;
    showcaseTabs.innerHTML = SHOWCASE_IDS.map((cfg) => {
      const raw = projects.find((x) => x.id === cfg.id);
      if (!raw) return "";
      const p = loc(raw);
      const isActive = cfg.id === activeShowcaseId;
      return `
        <button type="button" class="sc-tab ${isActive ? "is-active" : ""}" role="tab" aria-selected="${isActive}" data-sc="${esc(p.id)}">
          <img src="${esc(asset(iconWebp(p.icon)))}" alt="" width="22" height="22" />
          <span>${esc(p.shortName || p.name)}</span>
        </button>
      `;
    }).join("");
    selectShowcase(activeShowcaseId, true);
  }

  const isIslamic = (p) => ["quran-karim", "zhakkir", "alqaida-almadaniyah", "yawmiyat-alqudwat", "haram-3d"].includes(p.id);

  function matchesFilter(p) {
    if (activeFilter === "apk" && !p.androidUrl) return false;
    if (activeFilter === "extensions" && p.category !== "extensions") return false;
    if (activeFilter === "web" && !(p.liveUrl || p.category === "web")) return false;
    if (activeFilter === "islamic" && !isIslamic(p)) return false;
    if (activeFilter === "opensource" && p.repoVisibility !== "public") return false;

    if (searchQuery) {
      const en = p.en || {};
      const hay = [
        p.name, p.enName, p.shortName, p.tagline, p.description, p.platform, ...(p.tags || []),
        en.name || "", en.tagline || "", en.description || "", ...(en.tags || []),
      ].join(" ").toLowerCase();
      return hay.includes(searchQuery);
    }
    return true;
  }

  function renderRow(raw, preferWeb = false) {
    const p = loc(raw);
    const hasApk = Boolean(p.androidUrl);
    const hasZip = Boolean(p.downloadUrl);
    const hasWeb = Boolean(p.liveUrl);
    const hasGh = p.repoVisibility === "public" && Boolean(p.githubUrl);
    const sizeText = p.apkSize ? p.apkSize : (p.downloadSize ? p.downloadSize : (hasWeb ? t("sizeWeb") : (hasGh ? "GitHub" : "")));

    let actionHtml = "";
    if (hasApk && hasWeb) {
      if (preferWeb) {
        actionHtml = `
          <div class="btn-stack">
            <a class="btn-get btn-get-sm btn-get-solid" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>${esc(t("btnOpen"))}</a>
            <a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.androidUrl)}" download data-stop>APK</a>
          </div>`;
      } else {
        actionHtml = `
          <div class="btn-stack">
            <a class="btn-get btn-get-sm" href="${esc(p.androidUrl)}" download data-stop>${esc(t("btnDownload"))}</a>
            <a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>${esc(t("btnWebsite"))}</a>
          </div>`;
      }
    } else if (hasApk) {
      actionHtml = `<a class="btn-get" href="${esc(p.androidUrl)}" download data-stop>${esc(t("btnDownload"))}</a>`;
    } else if (hasZip) {
      actionHtml = hasGh
        ? `<div class="btn-stack"><a class="btn-get btn-get-sm" href="${esc(asset(p.downloadUrl))}" download data-stop>${esc(t("btnDownloadZip"))}</a><a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer" data-stop>GitHub</a></div>`
        : `<a class="btn-get" href="${esc(asset(p.downloadUrl))}" download data-stop>${esc(t("btnDownloadZip"))}</a>`;
    } else if (hasWeb) {
      actionHtml = `<a class="btn-get" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>${esc(t("btnOpen"))}</a>`;
    } else if (hasGh) {
      actionHtml = `<a class="btn-get btn-get-ghost" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer" data-stop>GitHub</a>`;
    }

    const detailUrl = `${rootPrefix}apps/${esc(p.id)}/`;
    const iw = p.icon.endsWith(".png") ? p.icon.replace(/\.png$/, ".webp") : "";
    const iconEl = iw
      ? `<picture><source srcset="${esc(asset(iw))}" type="image/webp" /><img class="app-icon" src="${esc(asset(p.icon))}" alt="${esc(p.name)}" loading="lazy" width="62" height="62" /></picture>`
      : `<img class="app-icon" src="${esc(asset(p.icon))}" alt="${esc(p.name)}" loading="lazy" width="62" height="62" />`;

    return `
      <article class="app-row interactive-surface" ${preferWeb ? "" : `id="${esc(p.id)}"`} ${hasWeb ? `data-live="${esc(p.liveUrl)}"` : `data-open="${esc(p.id)}"`}>
        <a href="${hasWeb ? esc(p.liveUrl) : detailUrl}" ${hasWeb ? 'target="_blank" rel="noopener noreferrer"' : ""} class="app-icon-link" data-stop aria-label="${esc(p.name)}">${iconEl}</a>
        <div class="app-info">
          <h3><a href="${hasWeb ? esc(p.liveUrl) : detailUrl}" ${hasWeb ? 'target="_blank" rel="noopener noreferrer"' : ""} class="app-title-link" data-stop>${esc(p.shortName || p.name)}</a></h3>
          <p class="app-sub">${esc(p.tagline)}</p>
          <div class="app-tags">
            <span class="tag">${esc((p.tags && p.tags[0]) || p.platform)}</span>
            ${hasGh ? `<span class="tag">${esc(t("tagOpenSource"))}</span>` : ""}
          </div>
        </div>
        <div class="app-actions">
          ${actionHtml}
          ${sizeText ? `<span class="size-hint">${esc(sizeText)}</span>` : ""}
        </div>
      </article>
    `;
  }

  function renderPlatforms() {
    if (!platformsSection || !platformsList) return;
    const show = activeFilter === "all" && !searchQuery;
    platformsSection.hidden = !show;
    if (!show) return;
    const items = projects.filter((p) => p.liveUrl || p.category === "web" || p.category === "extensions");
    platformsList.innerHTML = items.map((p) => renderRow(p, true)).join("");
  }

  function render() {
    if (!appsList || !listTitle || !emptyState) return;
    const filtered = projects.filter(matchesFilter);
    listTitle.textContent = I18N[currentLang].filterTitles[activeFilter] || I18N[currentLang].filterTitles.all;
    appsList.innerHTML = filtered.map((p) => renderRow(p, activeFilter === "web")).join("");
    emptyState.hidden = filtered.length > 0;
    renderPlatforms();
  }

  function openSheet(id, keepOpen = false) {
    if (!sheet || !sheetBody) return;
    const raw = projects.find((x) => x.id === id);
    if (!raw) return;
    const p = loc(raw);
    openSheetId = id;

    const btns = [];
    if (p.androidUrl) {
      btns.push(`<a class="btn-get btn-get-solid" href="${esc(p.androidUrl)}" download>${esc(t("btnDownloadApk"))}${p.apkSize ? ` (${esc(p.apkSize)})` : ""}</a>`);
    }
    if (p.downloadUrl) {
      btns.push(`<a class="btn-get btn-get-solid" href="${esc(asset(p.downloadUrl))}" download>${esc(t("btnDownloadZip"))}${p.downloadSize ? ` (${esc(p.downloadSize)})` : ""}</a>`);
    }
    if (p.liveUrl) {
      btns.push(`<a class="btn-get ${p.androidUrl ? "btn-get-ghost" : "btn-get-solid"}" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("btnOpenWebsite"))}</a>`);
    }
    if (p.githubUrl && p.repoVisibility === "public") {
      btns.push(`<a class="btn-get btn-get-ghost" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("btnGithub"))}</a>`);
    }
    const shareUrl = `${window.location.origin}/apps/${p.id}/`;
    btns.push(`<button type="button" class="btn-get btn-get-ghost" data-copy="${esc(shareUrl)}">${esc(t("btnShare"))}</button>`);

    const shots = p.screenshots && p.screenshots.length ? p.screenshots : [];
    const secondaryTitle = currentLang === "ar" ? p.enName : raw.name;
    const previewHtml = shots.length
      ? `<div class="screenshots-block"><h3>${esc(t("previewTitle"))}</h3><div class="screenshots-strip">${shots.map((s) => `<button type="button" class="shot-frame ${s.type === "landscape" ? "is-landscape" : ""}" data-zoom="${esc(asset(s.src))}" data-zoom-alt="${esc(s.alt || p.name)}"><img src="${esc(asset(s.src))}" alt="${esc(s.alt || p.name)}" /></button>`).join("")}</div>${p.imageCredit ? `<p class="shot-credit">${esc((currentLang === "en" ? p.imageCredit.en : p.imageCredit.ar) || p.imageCredit.ar || "")}${p.imageCredit.url ? ` · <a href="${esc(p.imageCredit.url)}" target="_blank" rel="noopener noreferrer">${currentLang === "en" ? "Source" : "المصدر"}</a>` : ""}</p>` : ""}</div>`
      : "";

    sheetBody.innerHTML = `
      <div class="sheet-head">
        <img class="sheet-icon" src="${esc(asset(p.icon))}" alt="${esc(p.name)}" />
        <div class="sheet-head-info">
          <h2 id="sheet-title">${esc(p.name)}</h2>
          ${secondaryTitle && secondaryTitle !== p.name ? `<span class="sheet-en">${esc(secondaryTitle)}</span>` : ""}
          <p class="sheet-tagline">${esc(p.tagline)}</p>
          <div class="sheet-btns">${btns.join("")}</div>
        </div>
      </div>

      <div class="sheet-specs">
        <div class="spec-cell"><span>${esc(t("specSize"))}</span><strong>${esc(p.apkSize || t("sizeWeb"))}</strong></div>
        <div class="spec-cell"><span>${esc(t("specVersion"))}</span><strong>${esc(p.version || "1.0")}</strong></div>
        <div class="spec-cell"><span>${esc(t("specPlatform"))}</span><strong>${esc(p.platform)}</strong></div>
      </div>

      ${previewHtml}

      <div class="sheet-section">
        <h3>${esc(t("aboutTitle"))}</h3>
        <p>${esc(p.description)}</p>
        ${p.features && p.features.length ? `<ul class="sheet-features">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      </div>

      <div class="sheet-info-grid">
        ${p.installNote ? `<div class="sheet-callout"><strong>${esc(t("installTitle"))}</strong><p>${esc(p.installNote)}</p></div>` : ""}
        ${p.needsAccount ? `<div class="sheet-callout"><strong>${esc(t("privacyTitle"))}</strong><p>${esc(p.needsAccount)}</p></div>` : ""}
      </div>
    `;

    if (!keepOpen && !sheet.open) sheet.showModal();
  }

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.dataset.filter;
      pills.forEach((x) => {
        const active = x === pill;
        x.classList.toggle("is-active", active);
        x.setAttribute("aria-selected", String(active));
      });
      render();
    });
  });

  if (searchInput) {
    searchInput.placeholder = t("searchPlaceholder");
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      activeFilter = "all";
      searchQuery = "";
      if (searchInput) searchInput.value = "";
      pills.forEach((x) => {
        const active = x.dataset.filter === "all";
        x.classList.toggle("is-active", active);
        x.setAttribute("aria-selected", String(active));
      });
      render();
    });
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-stop]")) return;

    const scTab = e.target.closest("[data-sc]");
    if (scTab) {
      selectShowcase(scTab.dataset.sc);
      return;
    }
    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => showToast(t("copiedToast")));
      return;
    }
    const zoomBtn = e.target.closest("[data-zoom]");
    if (zoomBtn && lightbox && lightboxImg) {
      lightboxImg.src = zoomBtn.dataset.zoom;
      lightboxImg.alt = zoomBtn.dataset.zoomAlt || "";
      lightbox.showModal();
      return;
    }
    const liveEl = e.target.closest("[data-live]");
    if (liveEl && liveEl.dataset.live) { window.open(liveEl.dataset.live, "_blank", "noopener"); return; }
    const openEl = e.target.closest("[data-open]");
    if (openEl) openSheet(openEl.dataset.open);
  });

  if (sheet) {
    sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
    sheet.addEventListener("close", () => { openSheetId = null; });
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
  }

  fetch(`${rootPrefix}projects.json`)
    .then((r) => {
      if (!r.ok) throw new Error("Failed to load projects.json");
      return r.json();
    })
    .then((data) => {
      projects = data;
      initShowcase();
      render();
      const hashId = window.location.hash.slice(1);
      if (hashId && projects.some((p) => p.id === hashId)) openSheet(hashId);
    })
    .catch((err) => {
      console.error(err);
      if (appsList) appsList.innerHTML = `<p class="sec-note">${esc(t("loadError"))}</p>`;
    });
})();
