/*
  Criado em: 28/07/2026
  Atualizado em: 19/12/2026
  Autor: Jimi
  Arquivo: gaveta.js – Controle de gavetas (Resumo / LaTeX) e cópia de BibTeX
  Versão: 2.0
*/

(function () {
  'use strict';

  const isEnglish = window.location.pathname.includes('/en/');
  const MSG = {
    copied: isEnglish ? 'Copied!' : 'Copiado!',
    error: isEnglish
      ? 'Could not copy. Please copy manually.'
      : 'Não foi possível copiar. Tente manualmente.'
  };

  function toggleDrawer(drawerId) {
    const drawer = document.getElementById(drawerId);
    if (drawer) drawer.classList.toggle('open');
  }

  function closeDrawer(drawerId) {
    const drawer = document.getElementById(drawerId);
    if (drawer) drawer.classList.remove('open');
  }

  function closeAllDrawers() {
    document.querySelectorAll('.drawer.open').forEach(drawer => {
      drawer.classList.remove('open');
    });
  }

  function showCopyFeedback(btn) {
    if (!btn) return;
    if (!btn.dataset.originalText) {
      btn.dataset.originalText = btn.textContent;
    }
    if (btn._copyTimeout) {
      clearTimeout(btn._copyTimeout);
    }

    btn.textContent = MSG.copied;
    btn._copyTimeout = setTimeout(() => {
      btn.textContent = btn.dataset.originalText;
      btn._copyTimeout = null;
    }, 2000);
  }

  function copyBibtex(drawer, btn) {
    if (!drawer) return;

    const codeElement = drawer.querySelector('.bibtex-content');
    if (!codeElement) {
      console.warn('Elemento .bibtex-content não encontrado em', drawer.id);
      return;
    }

    const text = codeElement.textContent.trim();

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showCopyFeedback(btn))
        .catch(err => {
          console.error('Falha ao copiar:', err);
          alert(MSG.error);
        });
      return;
    }

    // Fallback para navegadores sem Clipboard API
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();

    try {
      document.execCommand('copy');
      showCopyFeedback(btn);
    } catch (e) {
      alert(MSG.error);
    } finally {
      document.body.removeChild(textarea);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Botões "Resumo" e "LaTeX" (abrem/fecham)
    document.querySelectorAll('.drawer-toggle').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        const target = btn.getAttribute('data-target');
        if (target) toggleDrawer('drawer-' + target);
      });
    });

    // Botões "Fechar" dentro das gavetas
    document.querySelectorAll('.drawer-close').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        const target = btn.getAttribute('data-target');
        if (target) {
          closeDrawer('drawer-' + target);
        } else {
          const parentDrawer = btn.closest('.drawer');
          if (parentDrawer) parentDrawer.classList.remove('open');
        }
      });
    });

    // Botões "Copiar" BibTeX dentro das gavetas
    document.querySelectorAll('.drawer-copy').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        const target = btn.getAttribute('data-target');
        const drawer = target
          ? document.getElementById('drawer-' + target)
          : btn.closest('.drawer');
        copyBibtex(drawer, btn);
      });
    });

    // Fecha ao clicar fora
    document.addEventListener('click', event => {
      if (
        event.target.closest('#langDropdown') ||
        event.target.closest('.drawer-toggle') ||
        event.target.closest('.drawer.open')
      ) {
        return;
      }
      closeAllDrawers();
    });

    // Fecha ao pressionar Esc
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeAllDrawers();
      }
    });
  });
})();