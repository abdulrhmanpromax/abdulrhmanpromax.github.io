(() => {
  const featuredSection = document.getElementById("featured-section");
  const featuredGrid = document.getElementById("featured-grid");
  const platformsSection = document.getElementById("platforms-section");
  const platformsList = document.getElementById("platforms-list");
  const appsList = document.getElementById("apps-list");
  const emptyState = document.getElementById("empty-state");
  const listTitle = document.getElementById("list-title");
  const resultsCount = document.getElementById("results-count");
  const searchInput = document.getElementById("search-input");
  const resetBtn = document.getElementById("reset-filters");
  const pills = Array.from(document.querySelectorAll(".pill"));
  const sheet = document.getElementById("app-sheet");
  const sheetBody = document.getElementById("sheet-body");
  const toast = document.getElementById("toast");
  const themeToggle = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Theme toggle (honors OS default, persists manual override)
  const root = document.documentElement;
  function applyThemeIcons() {
    const manual = root.getAttribute("data-theme");
    const isDark = manual
      ? manual === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    sunIcon.hidden = !isDark;
    moonIcon.hidden = isDark;
  }
  const savedTheme = localStorage.getItem("store-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }
  applyThemeIcons();
  themeToggle.addEventListener("click", () => {
    const manual = root.getAttribute("data-theme");
    const isDark = manual
      ? manual === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("store-theme", next);
    applyThemeIcons();
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyThemeIcons);

  let projects = [];
  let activeFilter = "all";
  let searchQuery = "";
  let toastTimer = null;

  const FILTER_LABELS = {
    all: "جميع التطبيقات والمشاريع",
    apk: "تطبيقات أندرويد (APK)",
    web: "مواقع ومنصات مباشرة",
    vr: "ألعاب درون و VR",
    islamic: "إسلامية وتعليمية",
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
    const hay = `${p.id} ${p.name} ${(p.tags || []).join(" ")}`.toLowerCase();
    return hay.includes("vr") || hay.includes("drone") || hay.includes("درون");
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
      const hay = [p.name, p.shortName, p.tagline, p.description, p.platform, ...(p.tags || [])]
        .join(" ")
        .toLowerCase();
      return hay.includes(searchQuery);
    }
    return true;
  }

  function renderFeatured() {
    const showFeatured = activeFilter === "all" && !searchQuery;
    featuredSection.hidden = !showFeatured;
    if (!showFeatured) return;

    const picks = ["quran-karim", "masareefak-ai"]
      .map((id) => projects.find((p) => p.id === id))
      .filter(Boolean);

    featuredGrid.innerHTML = picks.map((p) => {
      const actionUrl = p.androidUrl || p.liveUrl;
      const actionLabel = p.androidUrl ? "تحميل" : "فتح";
      return `
        <article class="feature-card" data-open="${esc(p.id)}" role="button" tabindex="0">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="eager" />
          <div class="feature-scrim">
            <div class="feature-info">
              <img src="${esc(p.icon || p.image)}" alt="" />
              <div class="feature-text">
                <span class="feature-kicker">مختارات اليوم</span>
                <h3>${esc(p.shortName || p.name)}</h3>
                <p>${esc(p.tagline || "")}</p>
              </div>
            </div>
            ${actionUrl ? `<a class="btn-get btn-get-white" href="${esc(actionUrl)}" ${p.androidUrl ? "download" : 'target="_blank" rel="noopener noreferrer"'} data-stop>${actionLabel}</a>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  function renderRow(p, preferWeb = false) {
    const hasApk = Boolean(p.androidUrl);
    const hasWeb = Boolean(p.liveUrl);
    const sizeText = p.apkSize ? p.apkSize : (hasWeb ? "ويب" : "");

    let buttonsHtml = "";
    if (hasApk && hasWeb) {
      if (preferWeb) {
        buttonsHtml = `
          <div class="app-action-row">
            <a class="btn-get btn-get-sm btn-get-solid" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>فتح</a>
            <a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.androidUrl)}" download data-stop>APK</a>
          </div>`;
      } else {
        buttonsHtml = `
          <div class="app-action-row">
            <a class="btn-get btn-get-sm" href="${esc(p.androidUrl)}" download data-stop>تحميل</a>
            <a class="btn-get btn-get-sm btn-get-ghost" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>الموقع</a>
          </div>`;
      }
    } else if (hasApk) {
      buttonsHtml = `<a class="btn-get" href="${esc(p.androidUrl)}" download data-stop>تحميل</a>`;
    } else if (hasWeb) {
      buttonsHtml = `<a class="btn-get" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>فتح</a>`;
    } else if (p.githubUrl) {
      buttonsHtml = `<a class="btn-get" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer" data-stop>عرض</a>`;
    } else {
      buttonsHtml = `<button type="button" class="btn-get" data-open="${esc(p.id)}">تفاصيل</button>`;
    }

    return `
      <article class="app-row" ${preferWeb ? "" : `id="${esc(p.id)}"`} data-open="${esc(p.id)}" role="button" tabindex="0">
        <img class="app-icon" src="${esc(p.icon || p.image)}" alt="أيقونة ${esc(p.shortName || p.name)}" loading="lazy" width="64" height="64" />
        <div class="app-info">
          <h3>${esc(p.shortName || p.name)}</h3>
          <p class="app-sub">${esc(p.tagline || p.description)}</p>
          <div class="app-meta">
            <span class="meta-tag">${esc((p.tags && p.tags[0]) || p.platform)}</span>
            ${p.repoVisibility === "public" ? `<span class="meta-tag">مفتوح المصدر</span>` : ""}
          </div>
        </div>
        <div class="app-action">
          ${buttonsHtml}
          ${sizeText ? `<span class="size-hint">${esc(sizeText)}</span>` : ""}
        </div>
      </article>
    `;
  }

  function renderPlatforms() {
    const show = activeFilter === "all" && !searchQuery;
    platformsSection.hidden = !show;
    if (!show) return;
    const order = ["raheeb-tv", "foon-store", "fdf-yemen", "masareefak-ai", "rafiqak", "aero-strike-vr", "space-drone-mobile"];
    const webProjects = order
      .map((id) => projects.find((p) => p.id === id))
      .filter((p) => p && p.liveUrl);
    platformsList.innerHTML = webProjects.map((p) => renderRow(p, true)).join("");
  }

  function render() {
    renderFeatured();
    const filtered = projects.filter(matchesFilter);
    listTitle.textContent = FILTER_LABELS[activeFilter] || "النتائج";
    resultsCount.textContent = `${filtered.length} عنصر`;
    appsList.innerHTML = filtered.map((p) => renderRow(p, activeFilter === "web")).join("");
    emptyState.hidden = filtered.length > 0;
    renderPlatforms();
  }

  function openSheet(id) {
    const p = projects.find((x) => x.id === id);
    if (!p) return;

    const actions = [];
    if (p.androidUrl) {
      actions.push(`<a class="btn-get btn-get-solid" href="${esc(p.androidUrl)}" download>تحميل APK${p.apkSize ? ` (${esc(p.apkSize)})` : ""}</a>`);
    }
    if (p.liveUrl) {
      actions.push(`<a class="btn-get ${p.androidUrl ? "btn-get-ghost" : "btn-get-solid"}" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer">فتح الموقع</a>`);
    }
    if (p.githubUrl && p.repoVisibility === "public") {
      actions.push(`<a class="btn-get btn-get-ghost" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer">الكود على GitHub</a>`);
    }
    const shareUrl = p.androidUrl || p.liveUrl || `${window.location.origin}${window.location.pathname}#${p.id}`;
    actions.push(`<button type="button" class="btn-get btn-get-ghost" data-copy="${esc(shareUrl)}">نسخ الرابط</button>`);

    sheetBody.innerHTML = `
      <div class="sheet-head">
        <img class="sheet-icon" src="${esc(p.icon || p.image)}" alt="أيقونة ${esc(p.name)}" />
        <div class="sheet-head-info">
          <h2 id="sheet-title">${esc(p.name)}</h2>
          <p>${esc(p.tagline || "")}</p>
          <div class="sheet-btns">${actions.join("")}</div>
        </div>
      </div>

      <div class="sheet-specs">
        <div class="spec-cell">
          <span>الحجم</span>
          <strong>${esc(p.apkSize || "Web")}</strong>
        </div>
        <div class="spec-cell">
          <span>الإصدار</span>
          <strong>${esc(p.version || "1.0")}</strong>
        </div>
        <div class="spec-cell">
          <span>المنصة</span>
          <strong>${esc(p.androidUrl ? "Android" : "Web")}</strong>
        </div>
      </div>

      <img class="sheet-preview" src="${esc(p.image)}" alt="صورة توضيحية لمشروع ${esc(p.name)}" />

      <div class="sheet-section">
        <h3>عن التطبيق</h3>
        <p>${esc(p.description)}</p>
        ${(p.features && p.features.length) ? `
          <ul class="sheet-features">
            ${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}
          </ul>
        ` : ""}
      </div>

      ${p.installNote ? `
        <div class="sheet-install">
          <strong>طريقة التثبيت</strong>
          <p>${esc(p.installNote)}</p>
        </div>
      ` : ""}

      ${p.sha256 ? `<p class="sheet-hash">SHA-256: ${esc(p.sha256)}…</p>` : ""}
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
      navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => showToast("تم نسخ الرابط"));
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

  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) sheet.close();
  });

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
      appsList.innerHTML = `<p class="section-note">تعذّر تحميل قائمة التطبيقات.</p>`;
    });
})();
