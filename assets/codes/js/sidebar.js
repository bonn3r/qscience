/*
  Criado em: 28/07/2026
  Atualizado em: 19/12/2026
  Autor: Jimi
  Arquivo: sidebar.js – Carregamento bilíngue, controle da sidebar, menu ativo e cópia de e-mail (Vanilla JS)
  Versão: 2.0
*/

(function () {
  'use strict';

  const isEnglish = window.location.pathname.includes('/en/');
  const SIDEBAR_URL = isEnglish
    ? '/qscience/assets/scr/ensidebar.html'
    : '/qscience/assets/scr/sidebar.html';
  const EMAIL = 'willianbonnermelo@gmail.com';

  // ============================================================
  // 1. ESTADOS GLOBAIS DA PÁGINA (preload e resize)
  // ============================================================
  window.addEventListener('load', () => {
    window.setTimeout(() => {
      document.body.classList.remove('is-preload');
    }, 100);
  });

  let resizeTimeout = null;
  window.addEventListener('resize', () => {
    document.body.classList.add('is-resizing');
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      document.body.classList.remove('is-resizing');
    }, 100);
  });

  // ============================================================
  // 2. FUNÇÕES AUXILIARES DA SIDEBAR
  // ============================================================
  function closeAllSubmenus(sidebar) {
    sidebar.querySelectorAll('.opener.active').forEach(el => {
      el.classList.remove('active');
    });
  }

  function highlightCurrentMenuItem(sidebar) {
    const menu = sidebar.querySelector('#menu');
    if (!menu) return;

    const currentPath = window.location.pathname.replace(/\/$/, '');

    menu
      .querySelectorAll('.active-link, .active-menu-item, .active-parent')
      .forEach(el => el.classList.remove('active-link', 'active-menu-item', 'active-parent'));

    closeAllSubmenus(sidebar);

    menu.querySelectorAll('a').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;

      const linkPath = new URL(href, window.location.origin).pathname.replace(/\/$/, '');
      if (linkPath !== currentPath) return;

      link.classList.add('active-link');

      const li = link.closest('li');
      if (li) {
        li.classList.add('active-menu-item');

        const parentLi = li.parentElement ? li.parentElement.closest('li') : null;
        if (parentLi) {
          parentLi.classList.add('active-parent');
          const opener = parentLi.querySelector(':scope > .opener');
          if (opener) opener.classList.add('active');
        }
      }

      if (link.classList.contains('opener')) {
        link.classList.add('active');
      }
    });
  }

  // ============================================================
  // 3. INICIALIZAÇÃO DA SIDEBAR
  // ============================================================
  function initSidebar(sidebar) {
    const wrapper = document.getElementById('wrapper');

    function syncWrapper() {
      if (!wrapper) return;
      wrapper.classList.toggle('menu-closed', sidebar.classList.contains('inactive'));
    }

    function closeSidebar() {
      sidebar.classList.add('inactive');
      syncWrapper();
      closeAllSubmenus(sidebar);
    }

    // Começa fechada em qualquer tela
    closeSidebar();

    // Botão Toggle com imagem (cria apenas se ainda não existir)
    let toggleBtn = sidebar.querySelector(':scope > .toggle');
    if (!toggleBtn) {
      toggleBtn = document.createElement('a');
      toggleBtn.href = '#sidebar';
      toggleBtn.className = 'toggle';
      toggleBtn.setAttribute('aria-label', 'Abrir ou fechar menu');

      const img = document.createElement('img');
      const isLight = document.body.classList.contains('light-mode');
      const lightSrc = '/qscience/assets/images/logos/main.svg'; // ajuste o caminho
      const darkSrc = '/qscience/assets/images/logos/main_dark.svg';   // ajuste o caminho

      img.src = isLight ? lightSrc : darkSrc;
      img.setAttribute('data-light-src', lightSrc);
      img.setAttribute('data-dark-src', darkSrc);
      img.alt = 'Menu';

      toggleBtn.appendChild(img);
      sidebar.appendChild(toggleBtn);
    }

    toggleBtn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      sidebar.classList.toggle('inactive');
      syncWrapper();
      if (sidebar.classList.contains('inactive')) {
        closeAllSubmenus(sidebar);
      }
    });

    // Submenus (.opener)
    sidebar.querySelectorAll('#menu .opener').forEach(opener => {
      opener.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        opener.classList.toggle('active');

        const currentLi = opener.closest('li');
        if (currentLi && currentLi.parentElement) {
          Array.from(currentLi.parentElement.children).forEach(sibling => {
            if (sibling !== currentLi) {
              sibling.querySelectorAll('.opener.active').forEach(el => {
                el.classList.remove('active');
              });
            }
          });
        }
      });
    });

    // Clique em links da sidebar (fecha com transição antes de navegar)
    sidebar.addEventListener('click', e => {
      const link = e.target.closest('a');
      if (!link || link.classList.contains('toggle') || link.classList.contains('opener')) return;

      const href = link.getAttribute('href');
      if (!href || href === '#') return;

      e.preventDefault();
      e.stopPropagation();

      const target = link.getAttribute('target');
      closeSidebar();

      window.setTimeout(() => {
        if (target === '_blank') {
          window.open(href, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = href;
        }
      }, 500);
    });

    // Evita que cliques/toques dentro da sidebar fechem o menu
    ['click', 'touchend', 'touchstart', 'touchmove'].forEach(evt => {
      sidebar.addEventListener(evt, e => e.stopPropagation(), { passive: evt !== 'click' });
    });

    // Clique fora da sidebar fecha o menu
    ['click', 'touchend'].forEach(evt => {
      document.addEventListener(evt, () => {
        if (!sidebar.classList.contains('inactive')) {
          closeSidebar();
        }
      });
    });

    // Cópia de e-mail com animação (#emailIcon)
    const emailIcon = sidebar.querySelector('#emailIcon');
    const feedback = sidebar.querySelector('#feedbackCopiar');
    let feedbackTimeout = null;

    if (emailIcon && feedback) {
      emailIcon.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();

        if (feedbackTimeout) clearTimeout(feedbackTimeout);

        const showFeedback = (text, color, filter) => {
          emailIcon.style.filter = filter;
          feedback.textContent = text;
          feedback.style.color = color;
          feedback.style.display = 'block';
          feedback.style.opacity = '1';

          feedbackTimeout = setTimeout(() => {
            emailIcon.style.filter = '';
            feedback.style.opacity = '0';
            setTimeout(() => {
              feedback.style.display = 'none';
            }, 200);
          }, 3000);
        };

        navigator.clipboard.writeText(EMAIL)
          .then(() => {
            showFeedback(
              isEnglish ? 'Copied!' : 'Copiado!',
              'var(--color-primary)',
              'brightness(0) saturate(100%) invert(76%) sepia(36%) saturate(495%) hue-rotate(68deg) brightness(96%) contrast(88%)'
            );
          })
          .catch(() => {
            showFeedback(
              isEnglish ? 'Error!' : 'Erro!',
              'var(--color-red)',
              'brightness(0) saturate(100%) invert(20%) sepia(100%) saturate(5000%) hue-rotate(0deg) brightness(80%) contrast(110%)'
            );
          });
      });
    }

    // Destaca item da página atual
    highlightCurrentMenuItem(sidebar);

    // Evento personalizado para outros scripts, se necessário
    document.dispatchEvent(new CustomEvent('sidebar:initialized'));
  }

  // ============================================================
  // 4. CARREGAMENTO DO PARTIAL + CÓPIA DE E-MAIL
  // ============================================================
  document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.getElementById('sidebar');

    if (sidebar) {
      fetch(SIDEBAR_URL)
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.text();
        })
        .then(html => {
          sidebar.innerHTML = html;
          initSidebar(sidebar);

          if (window.MathJax && typeof MathJax.typesetPromise === 'function') {
            MathJax.typesetPromise([sidebar]).catch(err => {
              console.warn('Erro ao renderizar equações com MathJax:', err);
            });
          }
        })
        .catch(err => {
          console.error('Erro ao carregar a sidebar:', err);
        });
    }

    // Delegação de clique para copiar e-mail (#emailIcon)
    let feedbackTimeout = null;

    document.addEventListener('click', e => {
      const icon = e.target.closest('#emailIcon');
      if (!icon) return;

      e.preventDefault();

      const feedback = document.getElementById('feedbackCopiar');
      if (!feedback) return;

      if (feedbackTimeout) clearTimeout(feedbackTimeout);

      const showFeedback = (text, color, filter) => {
        icon.style.filter = filter;
        feedback.textContent = text;
        feedback.style.color = color;
        feedback.style.display = 'block';
        feedback.style.opacity = '1';

        feedbackTimeout = setTimeout(() => {
          icon.style.filter = '';
          feedback.style.opacity = '0';
          setTimeout(() => {
            feedback.style.display = 'none';
          }, 200);
        }, 3000);
      };

      navigator.clipboard.writeText(EMAIL)
        .then(() => {
          showFeedback(
            isEnglish ? 'Copy!' : 'Copiado!',
            '#0d7a3e',
            'brightness(0) saturate(100%) invert(40%) sepia(100%) saturate(1000%) hue-rotate(90deg) brightness(100%) contrast(120%)'
          );
        })
        .catch(() => {
          showFeedback(
            isEnglish ? 'Error!' : 'Erro!',
            '#b00020',
            'brightness(0) saturate(100%) invert(20%) sepia(100%) saturate(5000%) hue-rotate(0deg) brightness(80%) contrast(110%)'
          );
        });
    });
  });
})();