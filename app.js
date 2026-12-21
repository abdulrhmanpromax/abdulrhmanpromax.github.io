(() => {
  const featuredSection = document.getElementById("featured-section");
  const featuredGrid = document.getElementById("featured-grid");
  const platformsSection = document.getElementById("platforms");
  const platformsList = document.getElementById("platforms-list");
  const appsList = document.getElementById("apps-list");
  const emptyState = document.getElementById("empty-state");
  const listTitle = document.getElementById("list-title");
  const resultsCount = document.getElementById("results-count");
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

  // Adaptive Theme Toggle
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

  function renderFeatured() {
    const show = activeFilter === "all" && !searchQuery;
    featuredSection.hidden = !show;
    if (!show) return;

    // 3 true native 16:9 visuals (zero black sidebars!)
    const picks = ["foon-store", "raheeb-tv", "zhakkir"]
      .map((id) => projects.find((p) => p.id === id))
      .filter(Boolean);

    featuredGrid.innerHTML = picks.map((p) => {
      const url = p.androidUrl || p.liveUrl;
      const label = p.androidUrl ? "تحميل" : "فتح";
      return `
        <article class="spot-card" data-open="${esc(p.id)}" role="button" tabindex="0">
          <img class="spot-thumb" src="${esc(p.image)}" alt="لقطة من ${esc(p.name)}" loading="eager" />
          <div class="spot-footer">
            <div class="spot-left">
              <img src="${esc(p.icon)}" alt="" width="44" height="44" />
              <div>
                <h3>${esc(p.shortName || p.name)}</h3>
                <p>${esc(p.tagline)}</p>
              </div>
            </div>
            ${url ? `<a class="btn-get btn-get-sm" href="${esc(url)}" ${p.androidUrl ? "download" : 'target="_blank" rel="noopener noreferrer"'} data-stop>${label}</a>` : ""}
          </div>
        </article>
      `;
    }).join("");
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
    renderFeatured();
    const filtered = projects.filter(matchesFilter);
    listTitle.textContent = FILTER_LABELS[activeFilter] || "النتائج";
    resultsCount.textContent = `${filtered.length} مشروع`;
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
        <div class="spec-cell">
          <span>الحجم</span>
          <strong>${esc(p.apkSize || "ويب")}</strong>
        </div>
        <div class="spec-cell">
          <span>الإصدار</span>
          <strong>${esc(p.version || "1.0")}</strong>
        </div>
        <div class="spec-cell">
          <span>المنصة</span>
          <strong>${esc(p.platform)}</strong>
        </div>
      </div>

      <div class="screenshots-block">
        <h3>معاينة من داخل التطبيق</h3>
        <div class="screenshots-strip">
          ${shots.map((s) => `
            <button type="button" class="shot-frame ${s.type === "landscape" ? "is-landscape" : ""}" data-zoom="${esc(s.src)}" data-zoom-alt="${esc(s.alt || p.name)}">
              <img src="${esc(s.src)}" alt="${esc(s.alt || p.name)}" loading="lazy" />
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sheet-section">
        <h3>عن التطبيق</h3>
        <p>${esc(p.description)}</p>
        ${(p.features && p.features.length) ? `
          <ul class="sheet-features">
            ${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}
          </ul>
        ` : ""}
      </div>

      <div class="sheet-info-grid">
        ${p.installNote ? `
          <div class="sheet-callout">
            <strong>طريقة التحميل والتشغيل</strong>
            <p>${esc(p.installNote)}</p>
          </div>
        ` : ""}
        ${p.needsAccount ? `
          <div class="sheet-callout">
            <strong>الحساب والخصوصية</strong>
            <p>${esc(p.needsAccount)}</p>
          </div>
        ` : ""}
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
      document.getElementById("stat-total").textContent = String(projects.length);
      document.getElementById("stat-apk").textContent = String(projects.filter((p) => p.androidUrl).length);
      render();
      const hashId = window.location.hash.slice(1);
      if (hashId && projects.some((p) => p.id === hashId)) {
        openSheet(hashId);
      }
    })
    .catch((err) => {
      console.error(err);
      appsList.innerHTML = `<p class="section-sub">تعذّر تحميل قائمة التطبيقات.</p>`;
    });
})();
