/* ==========================================================================
   HAEON LEE — Mechanical Engineering R&D Portfolio Controller
   Handles: Instant KR/EN Bilingual Switching (incl. Open Modal & Lightbox),
            localStorage Persistence, Featured 4 + Archive 8 Rendering,
            Case Study Modal, Gallery Slider, Lightbox & Clipboard Copy
   ========================================================================== */

(function () {
  'use strict';

  const { ui, projects } = window.PORTFOLIO_DATA;
  const featuredProjects = projects.filter((p) => p.featured);
  const archiveProjects = projects.filter((p) => !p.featured);

  const STORAGE_KEY = 'haeon_portfolio_lang';

  // State
  let currentLang = getInitialLang();
  let activeArchiveFilter = 'all';
  let currentProjectIndex = -1;
  let currentGalleryIndex = 0;
  let lightboxImages = [];
  let lightboxIndex = 0;
  let toastTimer = null;

  // DOM Elements
  const langBtns = document.querySelectorAll('.lang-btn');
  const featuredGrid = document.getElementById('featuredGrid');
  const archiveGrid = document.getElementById('archiveGrid');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const labBulletsList = document.getElementById('labBulletsList');
  const councilBulletsList = document.getElementById('councilBulletsList');

  // Case Study Modal Elements
  const modal = document.getElementById('projectModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalBodyScroll = document.getElementById('modalBodyScroll');
  const modalCode = document.getElementById('modalCode');
  const modalCategory = document.getElementById('modalCategory');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const modalKpis = document.getElementById('modalKpis');
  const caseHeroImg = document.getElementById('caseHeroImg');
  const caseHeroZoomBtn = document.getElementById('caseHeroZoomBtn');
  const modalPeriod = document.getElementById('modalPeriod');
  const modalRole = document.getElementById('modalRole');
  const modalTools = document.getElementById('modalTools');
  const stageBackground = document.getElementById('stageBackground');
  const stageProcess = document.getElementById('stageProcess');
  const stageResults = document.getElementById('stageResults');

  // Bottom Gallery Slider
  const galleryMainImg = document.getElementById('galleryMainImg');
  const galleryCaption = document.getElementById('galleryCaption');
  const galleryCounter = document.getElementById('galleryCounter');
  const galleryThumbs = document.getElementById('galleryThumbs');
  const galleryPrevBtn = document.getElementById('galleryPrevBtn');
  const galleryNextBtn = document.getElementById('galleryNextBtn');
  const galleryZoomBtn = document.getElementById('galleryZoomBtn');
  const prevProjectBtn = document.getElementById('prevProjectBtn');
  const nextProjectBtn = document.getElementById('nextProjectBtn');

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
  const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
  const lightboxNextBtn = document.getElementById('lightboxNextBtn');

  // Navigation & Toast
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');
  const navLinks = document.querySelectorAll('.nav-link');
  const toastEl = document.getElementById('toast');

  /* ------------------------------------------------------------------------
     Language State & Bilingual Sync Engine
     ------------------------------------------------------------------------ */
  function getInitialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'kr') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'kr';
  }

  function setLanguage(lang) {
    if (lang !== 'kr' && lang !== 'en') return;
    currentLang = lang;

    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage access errors
    }

    const dict = ui[lang];
    document.documentElement.lang = lang === 'en' ? 'en' : 'ko';
    document.title = dict.docTitle;

    // Update all [KR | EN] toggle buttons (header + modal topbar)
    langBtns.forEach((btn) => {
      const active = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Update static i18n text nodes
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    // Update experience bullet lists
    if (labBulletsList) {
      labBulletsList.innerHTML = dict.labBullets.map((b) => `<li>${b}</li>`).join('');
    }
    if (councilBulletsList) {
      councilBulletsList.innerHTML = dict.councilBullets.map((b) => `<li>${b}</li>`).join('');
    }

    // Re-render Featured & Archive project grids in active language
    renderFeatured();
    renderArchive(activeArchiveFilter);

    // Instantly re-render open Case Study modal without resetting scroll or slide
    if (!modal.hidden && currentProjectIndex >= 0) {
      populateCaseStudy(projects[currentProjectIndex], false);
    }

    // Instantly re-render open Lightbox caption if open
    if (!lightbox.hidden && lightboxImages.length) {
      updateLightbox();
    }
  }

  langBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setLanguage(btn.getAttribute('data-lang'));
    });
  });

  /* ------------------------------------------------------------------------
     Toast & Clipboard Copy
     ------------------------------------------------------------------------ */
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  async function copyToClipboard(text) {
    const dict = ui[currentLang];
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(`${dict.toastCopied}${text}`);
    } catch {
      showToast(`${dict.toastFallback}${text}`);
    }
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => copyToClipboard(btn.getAttribute('data-copy')));
  });

  /* ------------------------------------------------------------------------
     Render Featured 4 Large 16:9 Showcase Cards
     ------------------------------------------------------------------------ */
  function renderFeatured() {
    const dict = ui[currentLang];
    featuredGrid.innerHTML = featuredProjects
      .map((p) => {
        const loc = p[currentLang];
        const toolsHtml = p.tools
          .slice(0, 4)
          .map((t) => `<span class="tool-tag">${t}</span>`)
          .join('');

        return `
          <article class="featured-card" data-project-id="${p.id}" tabindex="0" role="button" aria-label="${loc.title}">
            <div class="featured-media">
              <img src="${p.cover}" alt="${loc.title}" loading="lazy" />
              <div class="featured-media-tag">
                <span class="idx">${p.code}</span>
                <span>${p.roleTag}</span>
              </div>
            </div>
            <div class="featured-body">
              <div class="featured-meta">
                <span>${loc.categoryLabel}</span>
                <span>${loc.period.split(' · ')[0]}</span>
              </div>
              <h3 class="featured-title">${loc.title}</h3>
              <p class="featured-excerpt">${loc.excerpt}</p>
              <div class="featured-foot">
                <div class="tool-tags">${toolsHtml}</div>
                <span class="view-case-link">${dict.caseStudyLink}</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    bindCardTriggers(featuredGrid.querySelectorAll('.featured-card'));
  }

  /* ------------------------------------------------------------------------
     Render Archive / Other Projects (3-Column Compact Cards)
     ------------------------------------------------------------------------ */
  function renderArchive(filter) {
    const items =
      filter === 'all'
        ? archiveProjects
        : archiveProjects.filter((p) => p.category === filter);

    archiveGrid.innerHTML = items
      .map((p) => {
        const loc = p[currentLang];
        const toolsStr = p.tools.slice(0, 3).join(' · ');
        return `
          <article class="archive-card" data-project-id="${p.id}" tabindex="0" role="button" aria-label="${loc.title}">
            <div class="archive-thumb">
              <img src="${p.cover}" alt="${loc.title}" loading="lazy" />
            </div>
            <div class="archive-body">
              <div class="archive-meta">
                <span>${p.code} · ${loc.categoryLabel}</span>
                <span>${p.images.length} IMG</span>
              </div>
              <h4 class="archive-card-title">${loc.title}</h4>
              <p class="archive-kpi">${loc.kpis[0]}</p>
              <div class="archive-foot">
                <span class="archive-tool">${toolsStr}</span>
                <span class="archive-arrow">→</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    bindCardTriggers(archiveGrid.querySelectorAll('.archive-card'));
  }

  function bindCardTriggers(nodeList) {
    nodeList.forEach((el) => {
      const id = el.getAttribute('data-project-id');
      el.addEventListener('click', () => openProjectById(id));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProjectById(id);
        }
      });
    });
  }

  // Archive Filter Tabs
  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeArchiveFilter = tab.getAttribute('data-filter');
      filterTabs.forEach((b) => {
        const active = b === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderArchive(activeArchiveFilter);
    });
  });

  // External triggers (Publications & Leadership button)
  document.querySelectorAll('[data-open-project]').forEach((el) => {
    const id = el.getAttribute('data-open-project');
    el.addEventListener('click', () => openProjectById(id));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProjectById(id);
      }
    });
  });

  /* ------------------------------------------------------------------------
     Case Study Modal
     ------------------------------------------------------------------------ */
  function openProjectById(id) {
    const idx = projects.findIndex((p) => p.id === id);
    if (idx !== -1) openProjectModal(idx);
  }

  function openProjectModal(index) {
    currentProjectIndex = index;
    currentGalleryIndex = 0;
    populateCaseStudy(projects[index], true);
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    modalCloseBtn.focus();
  }

  function populateCaseStudy(p, resetScroll) {
    const loc = p[currentLang];

    modalCode.textContent = `CASE ${p.code}`;
    modalCategory.textContent = loc.categoryLabel;
    modalTitle.textContent = loc.title;
    modalSubtitle.textContent = loc.subtitle;

    modalKpis.innerHTML = loc.kpis
      .map((k) => `<span class="case-kpi-tag">${k}</span>`)
      .join('');

    caseHeroImg.src = p.cover;
    caseHeroImg.alt = loc.title;

    modalPeriod.textContent = loc.period;
    modalRole.textContent = loc.role;
    modalTools.innerHTML = p.tools
      .map((t) => `<span class="tool-tag">${t}</span>`)
      .join('');

    stageBackground.textContent = loc.background;
    stageProcess.innerHTML = loc.process.map((item) => `<li>${item}</li>`).join('');
    stageResults.innerHTML = loc.results.map((item) => `<li>${item}</li>`).join('');

    renderGallerySlider(p);

    if (resetScroll) {
      modalBodyScroll.scrollTop = 0;
    }
  }

  function renderGallerySlider(project) {
    const imgs = project.images;
    const active = imgs[currentGalleryIndex] || imgs[0];
    const activeCaption = active[currentLang] || active.kr;

    galleryMainImg.src = active.src;
    galleryMainImg.alt = activeCaption;
    galleryCaption.textContent = activeCaption;
    galleryCounter.textContent = `${currentGalleryIndex + 1} / ${imgs.length}`;

    galleryThumbs.innerHTML = imgs
      .map((img, i) => {
        const cap = img[currentLang] || img.kr;
        return `
          <button type="button" class="gallery-thumb ${i === currentGalleryIndex ? 'active' : ''}" data-thumb-idx="${i}" aria-label="Photo ${i + 1}">
            <img src="${img.src}" alt="${cap}" loading="lazy" />
          </button>
        `;
      })
      .join('');

    galleryThumbs.querySelectorAll('.gallery-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentGalleryIndex = Number(btn.getAttribute('data-thumb-idx'));
        renderGallerySlider(project);
      });
    });
  }

  function stepGallery(delta) {
    if (currentProjectIndex < 0) return;
    const p = projects[currentProjectIndex];
    currentGalleryIndex = (currentGalleryIndex + delta + p.images.length) % p.images.length;
    renderGallerySlider(p);
  }

  function closeProjectModal() {
    modal.hidden = true;
    currentProjectIndex = -1;
    if (lightbox.hidden) document.body.classList.remove('no-scroll');
  }

  modalCloseBtn.addEventListener('click', closeProjectModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeProjectModal();
  });

  caseHeroImg.addEventListener('click', () => {
    if (currentProjectIndex >= 0) openLightbox(projects[currentProjectIndex].images, 0);
  });
  caseHeroZoomBtn.addEventListener('click', () => {
    if (currentProjectIndex >= 0) openLightbox(projects[currentProjectIndex].images, 0);
  });

  galleryPrevBtn.addEventListener('click', () => stepGallery(-1));
  galleryNextBtn.addEventListener('click', () => stepGallery(1));
  galleryMainImg.addEventListener('click', () => {
    if (currentProjectIndex >= 0) openLightbox(projects[currentProjectIndex].images, currentGalleryIndex);
  });
  galleryZoomBtn.addEventListener('click', () => {
    if (currentProjectIndex >= 0) openLightbox(projects[currentProjectIndex].images, currentGalleryIndex);
  });

  prevProjectBtn.addEventListener('click', () => {
    if (currentProjectIndex < 0) return;
    openProjectModal((currentProjectIndex - 1 + projects.length) % projects.length);
  });
  nextProjectBtn.addEventListener('click', () => {
    if (currentProjectIndex < 0) return;
    openProjectModal((currentProjectIndex + 1) % projects.length);
  });

  /* ------------------------------------------------------------------------
     Fullscreen Lightbox
     ------------------------------------------------------------------------ */
  function openLightbox(images, startIdx = 0) {
    lightboxImages = images;
    lightboxIndex = startIdx;
    updateLightbox();
    lightbox.hidden = false;
    document.body.classList.add('no-scroll');
    lightboxCloseBtn.focus();
  }

  function updateLightbox() {
    const item = lightboxImages[lightboxIndex];
    if (!item) return;
    const cap = item[currentLang] || item.kr || '';
    lightboxImg.src = item.src;
    lightboxImg.alt = cap;
    lightboxCaption.textContent = cap;
    lightboxCounter.textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
  }

  function stepLightbox(delta) {
    if (!lightboxImages.length) return;
    lightboxIndex = (lightboxIndex + delta + lightboxImages.length) % lightboxImages.length;
    updateLightbox();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    if (modal.hidden) document.body.classList.remove('no-scroll');
  }

  lightboxCloseBtn.addEventListener('click', closeLightbox);
  lightboxPrevBtn.addEventListener('click', () => stepLightbox(-1));
  lightboxNextBtn.addEventListener('click', () => stepLightbox(1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  /* ------------------------------------------------------------------------
     Keyboard Controls
     ------------------------------------------------------------------------ */
  document.addEventListener('keydown', (e) => {
    if (!lightbox.hidden) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }
    if (!modal.hidden) {
      if (e.key === 'Escape') closeProjectModal();
      else if (e.key === 'ArrowLeft') stepGallery(-1);
      else if (e.key === 'ArrowRight') stepGallery(1);
    }
  });

  /* ------------------------------------------------------------------------
     Mobile Nav & Scroll-Spy
     ------------------------------------------------------------------------ */
  mobileMenuBtn.addEventListener('click', () => {
    const nextOpen = mobileNav.hidden;
    mobileNav.hidden = !nextOpen;
    mobileMenuBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileNav.hidden = true;
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  const sections = ['hero', 'projects', 'experience', 'skills']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        }
      });
    },
    { rootMargin: '-32% 0px -56% 0px' }
  );

  sections.forEach((s) => observer.observe(s));

  // Initial Render in persisted or default (KR) language
  setLanguage(currentLang);
})();
