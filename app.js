(() => {
  const hero = document.getElementById("studio-hero");
  const parallaxItems = Array.from(document.querySelectorAll("[data-depth]"));
  const showcaseTabs = document.getElementById("showcase-tabs");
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

  // Theme Toggle
  const root = document.documentElement;
  function syncThemeIcons() {
    const manual = root.getAttribute("data-theme");
    const isDark = manual
      ? manual === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    sunIcon.hidden = !isDark;
    moonIcon.hidden = isDark;
  }
  const savedTheme = localStorage.getItem("aldharhani-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }
  syncThemeIcons();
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
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncThemeIcons);

  // Interactive Pointer Spotlight & Subtle 3D Depth Parallax on Hero
  if (hero && !prefersReducedMotion) {
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      hero.style.setProperty("--mx", `${x}px`);
      hero.style.setProperty("--my", `${y}px`);

      const nx = (x / rect.width - 0.5) * 2;
      const ny = (y / rect.height - 0.5) * 2;
      parallaxItems.forEach((el) => {
        const depth = Number(el.dataset.depth || 0);
        const tx = (nx * depth).toFixed(1);
        const ty = (ny * depth * 0.55).toFixed(1);
        if (el.classList.contains("stage-word-layer")) {
          el.style.transform = `translate3d(${tx}px, calc(-50% + ${ty}px), 0)`;
        } else {
          el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        }
      });
    });

    hero.addEventListener("pointerleave", () => {
      parallaxItems.forEach((el) => {
        el.style.transform = el.classList.contains("stage-word-layer")
          ? "translateY(-50%)"
          : "translate3d(0, 0, 0)";
      });
    });
  }

  // Scroll Reveal + Animated Counters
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
        const duration = 900;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = Math.round(target * eased);
          el.textContent = val.toLocaleString("en-US") + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        cio.unobserve(el);
      });
    }, { threshold: 0.3 });
    counters.forEach((c) => cio.observe(c));
  }

  let projects = [];
  let activeFilter = "all";
  let searchQuery = "";
  let toastTimer = null;

  const FILTER_LABELS = {
    all: "جميع التطبيقات والمشاريع",
    apk: "تطبيقات الأندرويد الجاهزة (APK)",
    web: "المنصات والمواقع المباشرة",
    islamic: "التطبيقات الإسلامية والتعليمية",
    vr: "ألعاب الدرون والواقع الافتراضي",
  };

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  }

  function esc(str = "") {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  // Interactive Live Phone Showcase
  const SHOWCASE_IDS = [
    { id: "masareefak-ai", shot: "screenshots/masareefak-mob.jpg", mode: "phone" },
    { id: "yawmiyat-alqudwat", shot: "screenshots/yawmiyat-mob.jpg", mode: "phone" },
    { id: "foon-store", shot: "screenshots/foon-store-web.jpg", mode: "landscape" },
    { id: "raheeb-tv", shot: "screenshots/raheeb-tv-web.jpg", mode: "landscape" },
    { id: "fdf-yemen", shot: "screenshots/fdf-yemen-web.jpg", mode: "landscape" },
    { id: "space-drone-mobile", shot: "screenshots/space-drone-mob.jpg", mode: "landscape" },
    { id: "rafiqak", shot: "screenshots/rafiqak-web.jpg", mode: "landscape" },
  ];

  function selectShowcase(id) {
    const cfg = SHOWCASE_IDS.find((x) => x.id === id) || SHOWCASE_IDS[0];
    const p = projects.find((x) => x.id === cfg.id);
    if (!p) return;

    showcaseTabs.querySelectorAll(".sc-tab").forEach((btn) => {
      const active = btn.dataset.sc === cfg.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    scIcon.src = p.icon;
    scIcon.alt = p.name;
    scTitle.textContent = p.name;
    scTagline.textContent = p.tagline;
    scDesc.textContent = p.description;

    const btns = [];
    if (p.androidUrl) {
      btns.push(`<a class="btn-get btn-get-solid" href="${esc(p.androidUrl)}" download>تحميل APK${p.apkSize ? ` (${esc(p.apkSize)})` : ""}</a>`);
    }
    if (p.liveUrl) {
      btns.push(`<a class="btn-get ${p.androidUrl ? "btn-get-ghost" : "btn-get-solid"}" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer">فتح الموقع</a>`);
    }
    btns.push(`<button type="button" class="btn-get btn-get-ghost" data-open="${esc(p.id)}">كل الصور والتفاصيل</button>`);
    scActions.innerHTML = btns.join("");

    scScreen.style.opacity = "0";
    setTimeout(() => {
      deviceFrame.className = `device-frame ${cfg.mode === "phone" ? "is-phone" : "is-landscape"}`;
      scScreen.src = cfg.shot;
      scScreen.alt = `لقطة حقيقية من ${p.name}`;
      scScreen.style.opacity = "1";
    }, 120);
  }

  function initShowcase() {
    showcaseTabs.innerHTML = SHOWCASE_IDS.map((cfg, idx) => {
      const p = projects.find((x) => x.id === cfg.id);
      if (!p) return "";
      return `
        <button type="button" class="sc-tab ${idx === 0 ? "is-active" : ""}" role="tab" aria-selected="${idx === 0}" data-sc="${esc(p.id)}">
          <img src="${esc(p.icon)}" alt="" width="22" height="22" />
          <span>${esc(p.shortName || p.name)}</span>
        </button>
      `;
    }).join("");
    selectShowcase(SHOWCASE_IDS[0].id);
  }

  function isVrProject(p) {
    return ["space-drone-mobile", "aero-strike-vr"].includes(p.id);
  }

  function isIslamicProject(p) {
    return ["quran-karim", "zhakkir", "alqaida-almadaniyah", "yawmiyat-alqudwat"].includes(p.id);
  }

  function matchesFilter(p) {
    if (activeFilter === "apk" && !p.androidUrl) return false;
    if (activeFilter === "web" && !p.liveUrl) return false;
    if (activeFilter === "vr" && !isVrProject(p)) return false;
    if (activeFilter === "islamic" && !isIslamicProject(p)) return false;

    if (searchQuery) {
      const hay = [p.name, p.enName, p.shortName, p.tagline, p.description, p.platform, ...(p.tags || [])]
        .join(" ")
        .toLowerCase();
      return hay.includes(searchQuery);
    }
    return true;
  }

  function renderRow(p, preferWeb = false) {
    const hasApk = Boolean(p.androidUrl);
    const hasWeb = Boolean(p.liveUrl);
    const sizeText = p.apkSize ? p.apkSize : (hasWeb ? "ويب" : "");

    let actionHtml = "";
    if (hasApk && hasWeb) {
      if (preferWeb) {
        actionHtml = `
          <div class="btn-stack">
            <a class="btn-get btn-get-sm btn-get-solid" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>فتح</a>
            <a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.androidUrl)}" download data-stop>APK</a>
          </div>`;
      } else {
        actionHtml = `
          <div class="btn-stack">
            <a class="btn-get btn-get-sm" href="${esc(p.androidUrl)}" download data-stop>تحميل</a>
            <a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>الموقع</a>
          </div>`;
      }
    } else if (hasApk) {
      actionHtml = `<a class="btn-get" href="${esc(p.androidUrl)}" download data-stop>تحميل</a>`;
    } else if (hasWeb) {
      actionHtml = `<a class="btn-get" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>فتح</a>`;
    }

    return `
      <article class="app-row" ${preferWeb ? "" : `id="${esc(p.id)}"`} data-open="${esc(p.id)}" role="button" tabindex="0">
        <img class="app-icon" src="${esc(p.icon)}" alt="أيقونة ${esc(p.name)}" loading="lazy" width="62" height="62" />
        <div class="app-info">
          <h3>${esc(p.shortName || p.name)}</h3>
          <p class="app-sub">${esc(p.tagline)}</p>
          <div class="app-tags">
            <span class="tag">${esc((p.tags && p.tags[0]) || p.platform)}</span>
            ${p.repoVisibility === "public" ? `<span class="tag">مفتوح المصدر</span>` : ""}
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
    const show = activeFilter === "all" && !searchQuery;
    platformsSection.hidden = !show;
    if (!show) return;
    const order = ["raheeb-tv", "foon-store", "fdf-yemen", "masareefak-ai", "rafiqak", "space-drone-mobile", "aero-strike-vr"];
    const items = order.map((id) => projects.find((p) => p.id === id)).filter((p) => p && p.liveUrl);
    platformsList.innerHTML = items.map((p) => renderRow(p, true)).join("");
  }

  function render() {
    const filtered = projects.filter(matchesFilter);
    listTitle.textContent = FILTER_LABELS[activeFilter] || "النتائج";
    appsList.innerHTML = filtered.map((p) => renderRow(p, activeFilter === "web")).join("");
    emptyState.hidden = filtered.length > 0;
    renderPlatforms();
  }

  function openSheet(id) {
    const p = projects.find((x) => x.id === id);
    if (!p) return;

    const btns = [];
    if (p.androidUrl) {
      btns.push(`<a class="btn-get btn-get-solid" href="${esc(p.androidUrl)}" download>تحميل APK${p.apkSize ? ` (${esc(p.apkSize)})` : ""}</a>`);
    }
    if (p.liveUrl) {
      btns.push(`<a class="btn-get ${p.androidUrl ? "btn-get-ghost" : "btn-get-solid"}" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer">فتح الموقع</a>`);
    }
    if (p.githubUrl && p.repoVisibility === "public") {
      btns.push(`<a class="btn-get btn-get-ghost" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer">الكود على GitHub</a>`);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}#${p.id}`;
    btns.push(`<button type="button" class="btn-get btn-get-ghost" data-copy="${esc(shareUrl)}">مشاركة</button>`);

    const shots = (p.screenshots && p.screenshots.length) ? p.screenshots : [{ src: p.image, type: "landscape", alt: p.name }];

    sheetBody.innerHTML = `
      <div class="sheet-head">
        <img class="sheet-icon" src="${esc(p.icon)}" alt="أيقونة ${esc(p.name)}" />
        <div class="sheet-head-info">
          <h2 id="sheet-title">${esc(p.name)}</h2>
          ${p.enName ? `<span class="sheet-en">${esc(p.enName)}</span>` : ""}
          <p class="sheet-tagline">${esc(p.tagline)}</p>
          <div class="sheet-btns">${btns.join("")}</div>
        </div>
      </div>

      <div class="sheet-specs">
        <div class="spec-cell"><span>الحجم</span><strong>${esc(p.apkSize || "ويب")}</strong></div>
        <div class="spec-cell"><span>الإصدار</span><strong>${esc(p.version || "1.0")}</strong></div>
        <div class="spec-cell"><span>المنصة</span><strong>${esc(p.platform)}</strong></div>
      </div>

      <div class="screenshots-block">
        <h3>معاينة من داخل التطبيق</h3>
        <div class="screenshots-strip">
          ${shots.map((s) => `
            <button type="button" class="shot-frame ${s.type === "landscape" ? "is-landscape" : ""}" data-zoom="${esc(s.src)}" data-zoom-alt="${esc(s.alt || p.name)}">
              <img src="${esc(s.src)}" alt="${esc(s.alt || p.name)}" />
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sheet-section">
        <h3>عن التطبيق</h3>
        <p>${esc(p.description)}</p>
        ${(p.features && p.features.length) ? `<ul class="sheet-features">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      </div>

      <div class="sheet-info-grid">
        ${p.installNote ? `<div class="sheet-callout"><strong>طريقة التحميل والتشغيل</strong><p>${esc(p.installNote)}</p></div>` : ""}
        ${p.needsAccount ? `<div class="sheet-callout"><strong>الحساب والخصوصية</strong><p>${esc(p.needsAccount)}</p></div>` : ""}
      </div>
    `;

    sheet.showModal();
  }

  // Events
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

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    render();
  });

  resetBtn.addEventListener("click", () => {
    activeFilter = "all";
    searchQuery = "";
    searchInput.value = "";
    pills.forEach((x) => {
      const active = x.dataset.filter === "all";
      x.classList.toggle("is-active", active);
      x.setAttribute("aria-selected", String(active));
    });
    render();
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-stop]")) return;

    const jumpBtn = e.target.closest("[data-jump]");
    if (jumpBtn) {
      document.querySelector(jumpBtn.dataset.jump)?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const scTab = e.target.closest("[data-sc]");
    if (scTab) {
      selectShowcase(scTab.dataset.sc);
      return;
    }

    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => showToast("تم النسخ بنجاح"));
      return;
    }

    const zoomBtn = e.target.closest("[data-zoom]");
    if (zoomBtn) {
      lightboxImg.src = zoomBtn.dataset.zoom;
      lightboxImg.alt = zoomBtn.dataset.zoomAlt || "";
      lightbox.showModal();
      return;
    }

    const openEl = e.target.closest("[data-open]");
    if (openEl) openSheet(openEl.dataset.open);
  });

  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-open]")) {
      e.preventDefault();
      openSheet(e.target.dataset.open);
    }
  });

  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });

  fetch("projects.json")
    .then((r) => {
      if (!r.ok) throw new Error("Failed to load projects.json");
      return r.json();
    })
    .then((data) => {
      projects = data;
      initShowcase();
      render();
      const hashId = window.location.hash.slice(1);
      if (hashId && projects.some((p) => p.id === hashId)) {
        openSheet(hashId);
      }
    })
    .catch((err) => {
      console.error(err);
      appsList.innerHTML = `<p class="sec-note">تعذّر تحميل قائمة التطبيقات.</p>`;
    });
})();
