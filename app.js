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
  const langToggle = document.getElementById("lang-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // ============================================================
  // BILINGUAL DICTIONARY (AR / EN)
  // ============================================================
  const I18N = {
    ar: {
      pageTitle: "عبدالرحمن الذرحاني | مطوّر تطبيقات ومواقع",
      brandName: "عبدالرحمن الذرحاني",
      navPreview: "معاينة حية",
      navApps: "التطبيقات",
      navWeb: "المواقع",
      navGuide: "دليل الاستخدام",
      navContact: "تواصل معي",
      navHire: "اطلب مشروعك",
      available: "متاح للتعاقد والمشاريع الجديدة",
      floatApps: "تطبيقات أندرويد جاهزة",
      floatWeb: "منصات ومواقع مباشرة",
      floatInteractive: "معاينة حية للواجهات",
      heroTitle: 'أبني تطبيقات عربية <span class="gold-underline">خفيفة وعملية</span> تخدم الناس فعلاً.',
      heroBio: "أنا <strong>عبدالرحمن الذرحاني</strong> — مطوّر تطبيقات جوال ومواقع ويب. أركّز على السرعة، البساطة، والواجهة النظيفة بدون تعقيد أو إعلانات. استكشف أعمالي أدناه أو تواصل معي مباشرة لتنفيذ مشروعك.",
      ctaBrowse: "تصفّح وحمّل التطبيقات",
      ctaWhatsapp: "تواصل واتساب",
      ctaTelegram: "تليجرام",
      mq1: "تطبيقات أندرويد أصلية",
      mq2: "عمل 100% بدون إنترنت",
      mq3: "متاجر إلكترونية ومنصات ويب",
      mq4: "تجربة نظيفة بدون إعلانات",
      mq5: "تجارب 3D وواقع افتراضي VR",
      mq6: "مشاريع مفتوحة المصدر",
      scKicker: "معاينة حية",
      scHeading: "جرّب واجهات التطبيقات قبل التحميل",
      scNote: "اختر أي تطبيق لتشاهد لقطته الحقيقية وتفاصيله مباشرة داخل الإطار",
      tapZoom: "اضغط للتكبير",
      statProjects: "مشروع منشور",
      statApks: "تطبيق APK مباشر",
      statRaheeb: "عمل في رهيب TV",
      statFoon: "منتج في Foon Store",
      srvKicker: "ماذا أقدّم لك؟",
      srvTitle: "خدمات التطوير المتاحة للتعاقد",
      srv1: "<strong>تطبيقات أندرويد خفيفة وسريعة</strong> — تعمل أوفلاين أو مرتبطة بخدماتك بدون بطء.",
      srv2: "<strong>متاجر إلكترونية ومنصات ويب</strong> — بوابات دفع، لوحات تحكم، وهوية بصرية كاملة.",
      srv3: "<strong>تحويل موقعك إلى تطبيق APK</strong> — بأحجام صغيرة جداً (أقل من 50 KB) وبنفس واجهة موقعك.",
      srv4: "<strong>تصميم واجهات عربية متجاوبة</strong> — تجربة نظيفة ومريحة على الجوال واللابتوب.",
      appsKicker: "متجر التطبيقات",
      searchPlaceholder: "ابحث عن تطبيق أو موقع...",
      catAll: "الكل",
      catApk: "تطبيقات الأندرويد",
      catWeb: "المواقع والمنصات",
      catIslamic: "إسلامية وتعليمية",
      catVr: "الألعاب و VR",
      emptyText: "لا توجد نتائج مطابقة لبحثك.",
      resetBtn: "عرض الكل",
      platKicker: "على الويب مباشرة",
      platHeading: "المنصات والمواقع المباشرة",
      platNote: "تعمل فوراً في المتصفح وتتوفر كتطبيقات أندرويد خفيفة",
      guideKicker: "كل شيء بوضوح",
      guideHeading: "دليل التحميل والاستخدام",
      guideNote: "اضغط على أي سؤال للتفاصيل",
      faq1q: "كيف أحمّل وأثبّت أي تطبيق أندرويد من الموقع؟",
      faq1a: "اضغط على زر <strong>«تحميل»</strong> بجانب التطبيق المطلوب ليبدأ تنزيل ملف APK مباشرة على جوالك بدون أي إعلانات أو روابط وسيطة. بعد اكتمال التحميل اضغط على الملف لتثبيته.",
      faq2q: "ماذا يحدث بعد التحميل عند أول تثبيت؟",
      faq2a: "في المرة الأولى فقط سيظهر تنبيه من نظام أندرويد يطلب السماح لمتصفحك بخيار <strong>«تثبيت التطبيقات من هذا المصدر»</strong>. فعّل الخيار لمرة واحدة ثم اضغط <strong>تثبيت</strong> وسيفتح التطبيق فوراً.",
      faq3q: "هل أحتاج إلى إنشاء حساب لاستخدام التطبيقات؟",
      faq3a: "تطبيقات <strong>القرآن الكريم، ذكّر، القاعدة المدنية، مصاريفك، يوميات القدوات، ودرون الفضاء</strong> تعمل فوراً بدون حساب وبدون إنترنت. أما المتاجر مثل <strong>Foon Store</strong> فيمكنك فيها إنشاء حساب مجاني لحفظ مشترياتك ورصيد المحفظة.",
      faq4q: "كيف تُحفظ بياناتي، وكيف أحدّث أو أحذف التطبيق؟",
      faq4a: "في التطبيقات الأوفلاين تُحفظ جميع بياناتك محلياً على جهازك فقط ولا تُرسل لأي جهة. وعند توفر نسخة أحدث حمّلها من نفس الصفحة لتحديث التطبيق، كما يمكنك إلغاء تثبيته في أي وقت بشكل طبيعي من هاتفك.",
      contactKicker: "تواصل مباشر للتعاقد",
      contactHeading: "جاهز نبني مشروعك القادم؟",
      contactBio: "سواء كنت تحتاج تطبيق أندرويد، متجراً إلكترونياً، أو موقعاً تعريفياً سريعاً — راسلني مباشرة وسأرد عليك في أقرب وقت.",
      labelWhatsapp: "واتساب مباشر",
      labelTelegram: "تليجرام",
      labelEmail: "البريد الإلكتروني",
      labelGithub: "حساب GitHub",
      copyBtn: "نسخ",
      footWhatsapp: "واتساب",
      footTelegram: "تليجرام",
      footEmail: "البريد",
      filterTitles: {
        all: "جميع التطبيقات والمشاريع",
        apk: "تطبيقات الأندرويد الجاهزة (APK)",
        web: "المنصات والمواقع المباشرة",
        islamic: "التطبيقات الإسلامية والتعليمية",
        vr: "ألعاب الدرون والواقع الافتراضي",
      },
      btnDownload: "تحميل",
      btnDownloadApk: "تحميل APK",
      btnOpen: "فتح",
      btnWebsite: "الموقع",
      btnOpenWebsite: "فتح الموقع",
      btnGithub: "الكود على GitHub",
      btnShare: "مشاركة",
      btnDetails: "كل الصور والتفاصيل",
      tagOpenSource: "مفتوح المصدر",
      sizeWeb: "ويب",
      specSize: "الحجم",
      specVersion: "الإصدار",
      specPlatform: "المنصة",
      previewTitle: "معاينة من داخل التطبيق",
      aboutTitle: "عن التطبيق",
      installTitle: "طريقة التحميل والتشغيل",
      privacyTitle: "الحساب والخصوصية",
      copiedToast: "تم النسخ بنجاح",
      loadError: "تعذّر تحميل قائمة التطبيقات.",
    },
    en: {
      pageTitle: "Abdulrahman Al-Dharhani | App & Web Developer",
      brandName: "Abdulrahman Al-Dharhani",
      navPreview: "Live Preview",
      navApps: "Apps",
      navWeb: "Websites",
      navGuide: "Guide",
      navContact: "Contact",
      navHire: "Hire Me",
      available: "Available for freelance & new projects",
      floatApps: "Ready Android Apps",
      floatWeb: "Live Web Platforms",
      floatInteractive: "Live UI Showcase",
      heroTitle: 'I build <span class="gold-underline">fast, practical</span> mobile apps and web platforms.',
      heroBio: "I'm <strong>Abdulrahman Al-Dharhani</strong> — a mobile app and web developer focused on speed, simplicity, and clean user experiences with zero clutter or ads. Explore my work below or reach out directly to build your next project.",
      ctaBrowse: "Browse & Download Apps",
      ctaWhatsapp: "WhatsApp",
      ctaTelegram: "Telegram",
      mq1: "Native Android Apps",
      mq2: "100% Offline-First",
      mq3: "E-Commerce & Web Platforms",
      mq4: "Clean & Zero Ads",
      mq5: "3D & VR Experiences",
      mq6: "Open-Source Releases",
      scKicker: "Interactive Preview",
      scHeading: "Preview App Interfaces Before Downloading",
      scNote: "Pick any app to view real in-app screenshots and launch or download it directly",
      tapZoom: "Click to expand",
      statProjects: "Published Projects",
      statApks: "Direct Android APKs",
      statRaheeb: "Titles on Raheeb TV",
      statFoon: "Products on Foon Store",
      srvKicker: "What I Offer",
      srvTitle: "Development Services Available for Hire",
      srv1: "<strong>Fast, Lightweight Android Apps</strong> — offline-first or cloud-connected without bloat.",
      srv2: "<strong>E-Commerce Stores & Web Platforms</strong> — payment gateways, dashboards, and full brand identity.",
      srv3: "<strong>Turn Your Website into a Lite APK</strong> — under 50 KB with your exact storefront interface.",
      srv4: "<strong>Responsive Bilingual UI Design</strong> — crisp Arabic & English experiences across mobile and desktop.",
      appsKicker: "App Store",
      searchPlaceholder: "Search apps or websites...",
      catAll: "All",
      catApk: "Android APKs",
      catWeb: "Web & Platforms",
      catIslamic: "Islamic & Education",
      catVr: "Games & VR",
      emptyText: "No projects match your search.",
      resetBtn: "Show All",
      platKicker: "Live on the Web",
      platHeading: "Live Websites & Platforms",
      platNote: "Open instantly in your browser or install as ultra-light Android apps",
      guideKicker: "Clear & Simple",
      guideHeading: "Download & Usage Guide",
      guideNote: "Tap any question for details",
      faq1q: "How do I download and install an Android app from this site?",
      faq1a: "Tap <strong>Download</strong> next to any app to start a direct APK download with zero ads or redirect pages. Once finished, open the file to install it.",
      faq2q: "What happens after downloading on first install?",
      faq2a: "The first time only, Android will ask you to allow <strong>Install from this source</strong> for your browser. Enable it once, tap <strong>Install</strong>, and the app opens right away.",
      faq3q: "Do I need an account to use these apps?",
      faq3a: "<strong>Quran Karim, Zhakkir, Al-Qaida Al-Madaniyah, Masareefak, Role Model Habits, and Space Drone VR</strong> work immediately with no account and no internet. Stores like <strong>Foon Store</strong> let you create a free account to keep your orders and wallet balance.",
      faq4q: "How is my data stored, and how do I update or uninstall?",
      faq4a: "Offline apps store all data strictly on your own device and never send it anywhere. Whenever a newer release is published, simply download it here to update, and you can uninstall anytime like any regular Android app.",
      contactKicker: "Direct Contact",
      contactHeading: "Ready to Build Your Next Project?",
      contactBio: "Whether you need a native Android app, an online store, or a fast custom website — message me directly and I'll reply promptly.",
      labelWhatsapp: "Direct WhatsApp",
      labelTelegram: "Telegram",
      labelEmail: "Email",
      labelGithub: "GitHub Profile",
      copyBtn: "Copy",
      footWhatsapp: "WhatsApp",
      footTelegram: "Telegram",
      footEmail: "Email",
      filterTitles: {
        all: "All Apps & Projects",
        apk: "Ready Android Apps (APK)",
        web: "Live Websites & Platforms",
        islamic: "Islamic & Educational Apps",
        vr: "Drone Games & VR",
      },
      btnDownload: "Get",
      btnDownloadApk: "Download APK",
      btnOpen: "Open",
      btnWebsite: "Site",
      btnOpenWebsite: "Open Website",
      btnGithub: "View on GitHub",
      btnShare: "Share",
      btnDetails: "Screenshots & Details",
      tagOpenSource: "Open Source",
      sizeWeb: "Web",
      specSize: "Size",
      specVersion: "Version",
      specPlatform: "Platform",
      previewTitle: "In-App Preview",
      aboutTitle: "About",
      installTitle: "How to Download & Run",
      privacyTitle: "Account & Privacy",
      copiedToast: "Copied to clipboard",
      loadError: "Unable to load projects right now.",
    },
  };

  // Determine initial language (?lang=en / localStorage / default ar)
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  let currentLang =
    urlLang === "en" || urlLang === "ar"
      ? urlLang
      : localStorage.getItem("aldharhani-lang") === "en"
        ? "en"
        : "ar";

  let projects = [];
  let activeFilter = "all";
  let searchQuery = "";
  let activeShowcaseId = "masareefak-ai";
  let openSheetId = null;
  let toastTimer = null;

  function t(key) {
    return I18N[currentLang][key] ?? I18N.ar[key] ?? "";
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

  function applyLanguage() {
    root.lang = currentLang;
    root.dir = currentLang === "ar" ? "rtl" : "ltr";
    document.title = t("pageTitle");
    if (langToggle) {
      langToggle.textContent = currentLang === "ar" ? "EN" : "عربي";
      langToggle.setAttribute("aria-label", currentLang === "ar" ? "Switch to English" : "التبديل للعربية");
    }
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = t(el.dataset.i18n);
      if (val) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const val = t(el.dataset.i18nHtml);
      if (val) el.innerHTML = val;
    });

    if (projects.length) {
      initShowcase();
      render();
      if (sheet.open && openSheetId) openSheet(openSheetId, true);
    }
  }

  if (langToggle) {
    langToggle.addEventListener("click", () => {
      currentLang = currentLang === "ar" ? "en" : "ar";
      localStorage.setItem("aldharhani-lang", currentLang);
      applyLanguage();
    });
  }

  // Theme Toggle
  function syncThemeIcons() {
    const manual = root.getAttribute("data-theme");
    const isDark = manual
      ? manual === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    sunIcon.hidden = !isDark;
    moonIcon.hidden = isDark;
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

  // Scroll Progress Fallback (for browsers without CSS animation-timeline: scroll())
  if (scrollBar && !prefersReducedMotion && !(window.CSS?.supports?.("(animation-timeline: scroll()) and (animation-range: 0% 100%)"))) {
    const updateScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      scrollBar.style.transform = `scaleX(${pct})`;
    };
    window.addEventListener("scroll", updateScroll, { passive: true });
    updateScroll();
  }

  // Interactive Pointer Spotlight, Glasses Glint & 3D Depth Parallax on Hero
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
        if (el.classList.contains("stage-word-layer")) {
          el.style.transform = "translateY(-50%)";
        } else if (el.classList.contains("silhouette-halo")) {
          el.style.transform = "translateX(-50%)";
        } else {
          el.style.transform = "translate3d(0, 0, 0)";
        }
      });
    });
  }

  // Interactive 3D Tilt on Showcase Device Frame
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

  // Click Showcase Device Frame -> Open Fullscreen Lightbox
  if (deviceFrame) {
    deviceFrame.addEventListener("click", () => {
      if (!scScreen?.src) return;
      lightboxImg.src = scScreen.src;
      lightboxImg.alt = scScreen.alt || "";
      lightbox.showModal();
    });
  }

  // Tactile Cursor-Tracking Glow on Interactive Surfaces & Cards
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

  function selectShowcase(id, instant = false) {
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

    scIcon.src = p.icon;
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
    btns.push(`<button type="button" class="btn-get btn-get-ghost" data-open="${esc(p.id)}">${esc(t("btnDetails"))}</button>`);
    scActions.innerHTML = btns.join("");

    if (instant) {
      deviceFrame.className = `device-frame ${cfg.mode === "phone" ? "is-phone" : "is-landscape"}`;
      scScreen.src = cfg.shot;
      scScreen.alt = p.name;
      scScreen.style.opacity = "1";
      return;
    }

    scScreen.style.opacity = "0";
    setTimeout(() => {
      deviceFrame.className = `device-frame ${cfg.mode === "phone" ? "is-phone" : "is-landscape"}`;
      scScreen.src = cfg.shot;
      scScreen.alt = p.name;
      scScreen.style.opacity = "1";
    }, 120);
  }

  function initShowcase() {
    showcaseTabs.innerHTML = SHOWCASE_IDS.map((cfg) => {
      const raw = projects.find((x) => x.id === cfg.id);
      if (!raw) return "";
      const p = loc(raw);
      const isActive = cfg.id === activeShowcaseId;
      return `
        <button type="button" class="sc-tab ${isActive ? "is-active" : ""}" role="tab" aria-selected="${isActive}" data-sc="${esc(p.id)}">
          <img src="${esc(p.icon)}" alt="" width="22" height="22" />
          <span>${esc(p.shortName || p.name)}</span>
        </button>
      `;
    }).join("");
    selectShowcase(activeShowcaseId, true);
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
    const hasWeb = Boolean(p.liveUrl);
    const sizeText = p.apkSize ? p.apkSize : (hasWeb ? t("sizeWeb") : "");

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
    } else if (hasWeb) {
      actionHtml = `<a class="btn-get" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" data-stop>${esc(t("btnOpen"))}</a>`;
    }

    return `
      <article class="app-row interactive-surface" ${preferWeb ? "" : `id="${esc(p.id)}"`} data-open="${esc(p.id)}" role="button" tabindex="0">
        <img class="app-icon" src="${esc(p.icon)}" alt="${esc(p.name)}" loading="lazy" width="62" height="62" />
        <div class="app-info">
          <h3>${esc(p.shortName || p.name)}</h3>
          <p class="app-sub">${esc(p.tagline)}</p>
          <div class="app-tags">
            <span class="tag">${esc((p.tags && p.tags[0]) || p.platform)}</span>
            ${p.repoVisibility === "public" ? `<span class="tag">${esc(t("tagOpenSource"))}</span>` : ""}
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
    listTitle.textContent = I18N[currentLang].filterTitles[activeFilter] || I18N[currentLang].filterTitles.all;
    appsList.innerHTML = filtered.map((p) => renderRow(p, activeFilter === "web")).join("");
    emptyState.hidden = filtered.length > 0;
    renderPlatforms();
  }

  function openSheet(id, keepOpen = false) {
    const raw = projects.find((x) => x.id === id);
    if (!raw) return;
    const p = loc(raw);
    openSheetId = id;

    const btns = [];
    if (p.androidUrl) {
      btns.push(`<a class="btn-get btn-get-solid" href="${esc(p.androidUrl)}" download>${esc(t("btnDownloadApk"))}${p.apkSize ? ` (${esc(p.apkSize)})` : ""}</a>`);
    }
    if (p.liveUrl) {
      btns.push(`<a class="btn-get ${p.androidUrl ? "btn-get-ghost" : "btn-get-solid"}" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("btnOpenWebsite"))}</a>`);
    }
    if (p.githubUrl && p.repoVisibility === "public") {
      btns.push(`<a class="btn-get btn-get-ghost" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("btnGithub"))}</a>`);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}${currentLang === "en" ? "?lang=en" : ""}#${p.id}`;
    btns.push(`<button type="button" class="btn-get btn-get-ghost" data-copy="${esc(shareUrl)}">${esc(t("btnShare"))}</button>`);

    const shots = (p.screenshots && p.screenshots.length) ? p.screenshots : [{ src: p.image, type: "landscape", alt: p.name }];
    const secondaryTitle = currentLang === "ar" ? p.enName : raw.name;

    sheetBody.innerHTML = `
      <div class="sheet-head">
        <img class="sheet-icon" src="${esc(p.icon)}" alt="${esc(p.name)}" />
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

      <div class="screenshots-block">
        <h3>${esc(t("previewTitle"))}</h3>
        <div class="screenshots-strip">
          ${shots.map((s) => `
            <button type="button" class="shot-frame ${s.type === "landscape" ? "is-landscape" : ""}" data-zoom="${esc(s.src)}" data-zoom-alt="${esc(s.alt || p.name)}">
              <img src="${esc(s.src)}" alt="${esc(s.alt || p.name)}" />
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sheet-section">
        <h3>${esc(t("aboutTitle"))}</h3>
        <p>${esc(p.description)}</p>
        ${(p.features && p.features.length) ? `<ul class="sheet-features">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
      </div>

      <div class="sheet-info-grid">
        ${p.installNote ? `<div class="sheet-callout"><strong>${esc(t("installTitle"))}</strong><p>${esc(p.installNote)}</p></div>` : ""}
        ${p.needsAccount ? `<div class="sheet-callout"><strong>${esc(t("privacyTitle"))}</strong><p>${esc(p.needsAccount)}</p></div>` : ""}
      </div>
    `;

    if (!keepOpen && !sheet.open) sheet.showModal();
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
      navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => showToast(t("copiedToast")));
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
  sheet.addEventListener("close", () => { openSheetId = null; });
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });

  // Apply initial language before fetch completes
  applyLanguage();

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
      appsList.innerHTML = `<p class="sec-note">${esc(t("loadError"))}</p>`;
    });
})();
