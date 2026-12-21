(() => {
  const grid = document.getElementById("projects-grid");
  const emptyState = document.getElementById("empty-state");
  const searchInput = document.getElementById("search-input");
  const resetBtn = document.getElementById("reset-filters");
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const modal = document.getElementById("project-modal");
  const modalBody = document.getElementById("modal-body");
  const toast = document.getElementById("toast");

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  let projects = [];
  let activeFilter = "all";
  let searchQuery = "";
  let toastTimer = null;

  const ICONS = {
    download: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    external: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
    github: `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49.99.11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .5Z"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    info: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  };

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function escapeHtml(str = "") {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  function getBadgeInfo(p) {
    if (p.androidUrl) return { cls: "badge-apk", label: "APK مباشر" };
    if (p.liveUrl) return { cls: "badge-live", label: "موقع مباشر" };
    return { cls: "badge-beta", label: p.status || "تجريبي" };
  }

  function matchesFilter(p) {
    if (activeFilter === "apk" && !p.androidUrl) return false;
    if (activeFilter === "mobile" && p.category !== "mobile") return false;
    if (activeFilter === "web" && p.category !== "web") return false;
    if (activeFilter === "ai" && p.category !== "ai" && p.statusType !== "beta") return false;

    if (searchQuery) {
      const hay = [
        p.name,
        p.shortName,
        p.tagline,
        p.description,
        p.platform,
        ...(p.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(searchQuery);
    }
    return true;
  }

  function renderCard(p) {
    const badge = getBadgeInfo(p);
    const sizePill = p.apkSize
      ? `<span class="size-overlay">${escapeHtml(p.apkSize)} • v${escapeHtml(p.version)}</span>`
      : "";

    const primaryAction = p.androidUrl
      ? `<a class="btn btn-primary btn-main" href="${escapeHtml(p.androidUrl)}" download>${ICONS.download} تحميل APK</a>`
      : p.liveUrl
        ? `<a class="btn btn-blue btn-main" href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.external} زيارة الموقع</a>`
        : p.githubUrl
          ? `<a class="btn btn-secondary btn-main" href="${escapeHtml(p.githubUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.github} عرض على GitHub</a>`
          : `<button type="button" class="btn btn-secondary btn-main" data-open="${escapeHtml(p.id)}">${ICONS.info} تفاصيل المشروع</button>`;

    const githubBtn = p.githubUrl && (p.androidUrl || p.liveUrl)
      ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(p.githubUrl)}" target="_blank" rel="noopener noreferrer" aria-label="عرض كود ${escapeHtml(p.shortName)} على GitHub">${ICONS.github}</a>`
      : "";

    return `
      <article class="card" id="${escapeHtml(p.id)}">
        <div class="card-media">
          <img src="${escapeHtml(p.image)}" alt="صورة توضيحية لمشروع ${escapeHtml(p.name)}" loading="lazy" width="640" height="360" />
          <span class="badge-overlay ${badge.cls}">${escapeHtml(badge.label)}</span>
          ${sizePill}
        </div>
        <header class="card-header">
          <div class="card-meta">
            <span class="chip chip-platform">${escapeHtml(p.platform)}</span>
            ${(p.tags || []).slice(0, 2).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("")}
          </div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="card-tagline">${escapeHtml(p.tagline || "")}</p>
        </header>
        <div class="card-content">
          <p>${escapeHtml(p.description)}</p>
        </div>
        <footer class="card-footer">
          ${primaryAction}
          <button type="button" class="btn btn-ghost btn-sm" data-open="${escapeHtml(p.id)}">${ICONS.info} التفاصيل</button>
          ${githubBtn}
        </footer>
      </article>
    `;
  }

  function render() {
    const filtered = projects.filter(matchesFilter);
    grid.innerHTML = filtered.map(renderCard).join("");
    emptyState.hidden = filtered.length > 0;
  }

  function openModal(id) {
    const p = projects.find((item) => item.id === id);
    if (!p) return;
    const badge = getBadgeInfo(p);

    const techRows = [];
    if (p.apkFileName) techRows.push(`<div class="tech-row"><span>اسم الملف</span><code>${escapeHtml(p.apkFileName)}</code></div>`);
    if (p.apkSize) techRows.push(`<div class="tech-row"><span>حجم الملف</span><code>${escapeHtml(p.apkSize)}</code></div>`);
    if (p.version) techRows.push(`<div class="tech-row"><span>الإصدار</span><code>${escapeHtml(p.version)}</code></div>`);
    if (p.sha256) techRows.push(`<div class="tech-row"><span>بصمة التحقق (SHA-256)</span><code>${escapeHtml(p.sha256)}...</code></div>`);
    if (p.repoVisibility === "private") {
      techRows.push(`<div class="tech-row"><span>حالة الكود المصدري</span><code>مستودع خاص (التحميل المباشر متاح)</code></div>`);
    }

    const actions = [];
    if (p.androidUrl) {
      actions.push(`<a class="btn btn-primary" href="${escapeHtml(p.androidUrl)}" download>${ICONS.download} تحميل APK مباشرة (${escapeHtml(p.apkSize)})</a>`);
    }
    if (p.liveUrl) {
      actions.push(`<a class="btn btn-blue" href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.external} فتح الموقع</a>`);
    }
    if (p.githubUrl) {
      actions.push(`<a class="btn btn-secondary" href="${escapeHtml(p.githubUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.github} المستودع على GitHub</a>`);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}#${p.id}`;
    actions.push(`<button type="button" class="btn btn-ghost" data-copy="${escapeHtml(p.androidUrl || p.liveUrl || shareUrl)}">${ICONS.copy} نسخ الرابط</button>`);

    modalBody.innerHTML = `
      <img class="modal-hero" src="${escapeHtml(p.image)}" alt="صورة توضيحية لمشروع ${escapeHtml(p.name)}" />
      <div class="modal-content">
        <div class="card-meta">
          <span class="badge-overlay ${badge.cls}" style="position:static">${escapeHtml(badge.label)}</span>
          <span class="chip chip-platform">${escapeHtml(p.platform)}</span>
        </div>
        <h2 id="modal-title">${escapeHtml(p.name)}</h2>
        <p class="card-tagline">${escapeHtml(p.tagline || "")}</p>
        <p class="muted" style="margin-top:0.8rem">${escapeHtml(p.description)}</p>
        ${(p.features && p.features.length) ? `
          <ul class="modal-features">
            ${p.features.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
          </ul>
        ` : ""}
        ${techRows.length ? `<div class="tech-box">${techRows.join("")}</div>` : ""}
        ${p.installNote ? `
          <div class="modal-guide">
            <strong>طريقة التحميل والتثبيت:</strong>
            <p>${escapeHtml(p.installNote)}</p>
          </div>
        ` : ""}
        <div class="modal-actions">${actions.join("")}</div>
      </div>
    `;

    modal.showModal();
  }

  function updateStats() {
    document.getElementById("stat-total").textContent = String(projects.length);
    document.getElementById("stat-apk").textContent = String(projects.filter((p) => p.androidUrl).length);
    document.getElementById("stat-web").textContent = String(projects.filter((p) => p.liveUrl).length);
  }

  // Events
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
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
    tabs.forEach((t) => {
      const active = t.dataset.filter === "all";
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    render();
  });

  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open]");
    if (openBtn) {
      openModal(openBtn.dataset.open);
      return;
    }
    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      const text = copyBtn.dataset.copy;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast("تم نسخ الرابط بنجاح ✓"));
      } else {
        showToast("انسخ الرابط من شريط العنوان");
      }
    }
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });

  // Load data
  fetch("projects.json")
    .then((r) => {
      if (!r.ok) throw new Error("Failed to load projects.json");
      return r.json();
    })
    .then((data) => {
      projects = data;
      updateStats();
      render();
      // Auto-open modal if hash matches a project id
      const hashId = window.location.hash.slice(1);
      if (hashId && projects.some((p) => p.id === hashId)) {
        const target = document.getElementById(hashId);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    })
    .catch((err) => {
      console.error(err);
      grid.innerHTML = `<p class="muted">تعذر تحميل قائمة المشاريع حالياً.</p>`;
    });
})();
