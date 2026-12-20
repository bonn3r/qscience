/*
  Criado em: 19/12/2026
  Atualizado em: 19/12/2026
  Autor: Jimi
  Arquivo: ui.js – Tema (escuro/claro), dropdown de idiomas, voltar ao topo (20%), índice (TOC) e alternância Lista/Grade
  Versão: 3.1
*/

(function () {
  'use strict';

  // ============================================================
  // 1. TROCA DE TEMA (Principal: escuro | Alternativo: claro)
  // ============================================================
  function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    const LIGHT_CLASS = 'light-mode';
    const STORAGE_KEY = 'theme';

    function getSavedTheme() {
      try {
        return localStorage.getItem(STORAGE_KEY);
      } catch (e) {
        return null;
      }
    }

    function saveTheme(value) {
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch (e) {
        // Ignora erros de storage
      }
    }

    function applyTheme(isLight) {
      document.body.classList.toggle(LIGHT_CLASS, isLight);
      document.querySelectorAll('img[data-light-src][data-dark-src]').forEach(img => {
        const newSrc = isLight
          ? img.getAttribute('data-light-src')
          : img.getAttribute('data-dark-src');
        if (newSrc) img.src = newSrc;
      });
    }

    // Inicia sempre no escuro, a menos que o usuário tenha escolhido 'light' antes
    const isLight = getSavedTheme() === 'light';
    applyTheme(isLight);

    toggle.addEventListener('click', () => {
      const nowLight = !document.body.classList.contains(LIGHT_CLASS);
      applyTheme(nowLight);
      saveTheme(nowLight ? 'light' : 'dark');
    });

    // Reaplica os ícones assim que a sidebar terminar de carregar via fetch
    document.addEventListener('sidebar:initialized', () => {
      applyTheme(document.body.classList.contains(LIGHT_CLASS));
    });
  }

  // ============================================================
  // 2. DROPDOWN DE IDIOMAS
  // ============================================================
  function initLangDropdown() {
    const btn = document.getElementById('langDropdownBtn');
    const menu = document.getElementById('langDropdownMenu');
    if (!btn || !menu) return;

    const arrow = btn.querySelector('.arrow');

    function closeMenu() {
      menu.classList.remove('show');
      if (arrow) arrow.classList.remove('open');
    }

    btn.addEventListener('click', e => {
      e.stopPropagation();
      const isOpening = !menu.classList.contains('show');
      menu.classList.toggle('show', isOpening);
      if (arrow) arrow.classList.toggle('open', isOpening);

      if (isOpening) {
        const tocPanel = document.getElementById('toc-panel');
        if (tocPanel) tocPanel.classList.remove('open');
      }
    });

    document.addEventListener('click', closeMenu);

    menu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', e => {
        const href = link.getAttribute('href');
        if (
          link.classList.contains('active-lang') ||
          href === window.location.pathname ||
          href === window.location.href
        ) {
          e.preventDefault();
          closeMenu();
        }
      });
    });
  }

  // ============================================================
  // 3. BOTÃO "VOLTAR AO TOPO" (aparece aos 20% da página)
  // ============================================================
  function initTopButton() {
    const btn = document.getElementById('topbtn');
    if (!btn) return;

    let ticking = false;
    const THRESHOLD = 0.2; // 20% da área rolável

    function checkScrollPosition() {
      const scrollY = window.scrollY || window.pageYOffset;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;

      if (scrollable <= 0) {
        btn.classList.remove('visivel');
        return;
      }

      const isPastThreshold = scrollY >= scrollable * THRESHOLD;
      btn.classList.toggle('visivel', isPastThreshold);
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          checkScrollPosition();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    btn.addEventListener('click', e => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('load', checkScrollPosition);
    window.addEventListener('resize', checkScrollPosition);
    checkScrollPosition();
  }

  // ============================================================
  // 4. ÍNDICE (TOC) – Painel e destaque automático no scroll
  // ============================================================
  function initToc() {
    const toggleBtn = document.getElementById('toc-toggle');
    const panel = document.getElementById('toc-panel');
    if (!panel) return;

    if (toggleBtn) {
      toggleBtn.addEventListener('click', e => {
        e.stopPropagation();
        const isOpening = !panel.classList.contains('open');
        panel.classList.toggle('open', isOpening);

        if (isOpening) {
          const langMenu = document.getElementById('langDropdownMenu');
          if (langMenu) langMenu.classList.remove('show');
        }
      });

      document.addEventListener('click', e => {
        if (!panel.contains(e.target) && !toggleBtn.contains(e.target)) {
          panel.classList.remove('open');
        }
      });
    }

    const navLinks = Array.from(panel.querySelectorAll('a[href^="#"]'));
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        panel.classList.remove('open');
      });
    });

    const targets = navLinks
      .map(link => {
        const id = link.getAttribute('href').slice(1);
        const el = id ? document.getElementById(id) : null;
        return el ? { id, el, link } : null;
      })
      .filter(Boolean);

    if (!targets.length) return;

    function updateActiveLink() {
      let currentId = '';
      targets.forEach(({ id, el }) => {
        if (el.getBoundingClientRect().top <= 120) {
          currentId = id;
        }
      });

      targets.forEach(({ id, link }) => {
        const isActive = id === currentId;
        link.classList.toggle('active', isActive);
        if (isActive) {
          link.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateActiveLink();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    updateActiveLink();
  }

  // ============================================================
  // 5. ALTERNÂNCIA ENTRE LISTA E GRADE
  // ============================================================
  function initViewToggle() {
    const container = document.querySelector('.posts-container');
    const toggleSlider = document.getElementById('viewToggle');
    if (!container || !toggleSlider) return;

    const labels = toggleSlider.querySelectorAll('.toggle-label');
    const STORAGE_KEY = 'qscience_view_mode';

    function setViewMode(mode) {
      container.classList.remove('list-view', 'grid-view');
      container.classList.add(`${mode}-view`);

      toggleSlider.classList.remove('list-active', 'grid-active');
      toggleSlider.classList.add(`${mode}-active`);

      labels.forEach(label => {
        label.classList.toggle('active', label.dataset.view === mode);
      });

      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch (e) {
        // Ignora erros de storage
      }
    }

    let savedMode = 'list';
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'list' || stored === 'grid') {
        savedMode = stored;
      }
    } catch (e) {
      // Ignora erros de storage
    }

    setViewMode(savedMode);

    labels.forEach(label => {
      label.addEventListener('click', () => {
        const mode = label.dataset.view;
        if (!mode || label.classList.contains('active')) return;
        setViewMode(mode);
      });
    });
  }

  // ============================================================
  // INICIALIZAÇÃO GERAL
  // ============================================================
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initLangDropdown();
    initTopButton();
    initToc();
    initViewToggle();
  });
})();