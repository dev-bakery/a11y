/**
 * 딤드 모달 — 단독 사용: HTML(.box__a11y-modal) + 이 파일 + css/card-modal.css + css/00-base.css
 * @see MODULES.md
 */
(function () {
  'use strict';

  function getFocusableElements(container) {
    const selectors = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled]):not([type="hidden"])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ];
    return Array.from(container.querySelectorAll(selectors.join(','))).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });
  }

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function createModalController(modal) {
    let lastFocused = null;
    let trigger = null;

    function focusFirst() {
      const focusables = getFocusableElements(modal);
      (focusables[0] || modal).focus();
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
        return;
      }

      if (e.key !== 'Tab') return;

      const focusables = getFocusableElements(modal);
      if (focusables.length === 0) {
        e.preventDefault();
        modal.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || active === modal) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function open(triggerEl) {
      lastFocused = triggerEl || document.activeElement;
      trigger = triggerEl || null;
      if (trigger && trigger.getAttribute('aria-expanded') !== null) {
        trigger.setAttribute('aria-expanded', 'true');
      }

      setHidden(modal, false);
      document.body.style.overflow = 'hidden';

      modal.addEventListener('keydown', onKeyDown);

      requestAnimationFrame(() => {
        focusFirst();
      });
    }

    function close() {
      modal.removeEventListener('keydown', onKeyDown);

      setHidden(modal, true);
      document.body.style.overflow = '';

      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
      if (trigger && trigger.getAttribute('aria-expanded') !== null) {
        trigger.setAttribute('aria-expanded', 'false');
      }
      lastFocused = null;
      trigger = null;
    }

    return { open, close };
  }

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const openBtn = target.closest('.js-modal-open');
    if (openBtn) {
      const modalId = openBtn.getAttribute('aria-controls');
      const modal = modalId ? document.getElementById(modalId) : null;
      if (modal) {
        const controller = createModalController(modal);
        modal.__controller = controller;
        controller.open(openBtn);
      }
      return;
    }

    const closeBtn = target.closest('.js-modal-close');
    if (closeBtn) {
      const modal = closeBtn.closest('.box__a11y-modal');
      modal?.__controller?.close?.();
      return;
    }

    const backdrop = target.closest('.js-modal-backdrop');
    if (backdrop) {
      const modal = backdrop.closest('.box__a11y-modal');
      modal?.__controller?.close?.();
    }
  });
})();
