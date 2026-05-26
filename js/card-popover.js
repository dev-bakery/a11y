/**
 * 비모달 팝오버 — 단독: HTML(.box__a11y-toggle/.box__popover) + 이 파일 + css/card-popover.css + css/00-base.css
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

  function createPopoverController(popover, toggleBtn) {
    function isOpen() {
      return !popover.hasAttribute('hidden');
    }

    function setExpanded(expanded) {
      toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }

    function open() {
      setHidden(popover, false);
      setExpanded(true);

      const focusables = getFocusableElements(popover);
      (focusables[0] || popover).focus?.();
      document.addEventListener('mousedown', onOutsideMouseDown, true);
      document.addEventListener('keydown', onDocKeyDown, true);
    }

    function close({ returnFocus = true } = {}) {
      setHidden(popover, true);
      setExpanded(false);

      document.removeEventListener('mousedown', onOutsideMouseDown, true);
      document.removeEventListener('keydown', onDocKeyDown, true);

      if (returnFocus) toggleBtn.focus();
    }

    function toggle() {
      if (isOpen()) close();
      else open();
    }

    function onOutsideMouseDown(e) {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (popover.contains(target) || toggleBtn.contains(target)) return;
      close({ returnFocus: false });
    }

    function onDocKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    }

    return { open, close, toggle, isOpen };
  }

  const popoverToggles = Array.from(document.querySelectorAll('.js-popover-toggle[aria-controls]'));
  const popoverControllers = new Map();

  for (const btn of popoverToggles) {
    const popoverId = btn.getAttribute('aria-controls');
    const popover = popoverId ? document.getElementById(popoverId) : null;
    if (!popover) continue;

    if (!popover.hasAttribute('tabindex')) popover.setAttribute('tabindex', '-1');

    const controller = createPopoverController(popover, btn);
    popoverControllers.set(popover, controller);

    btn.addEventListener('click', () => controller.toggle());

    popover.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('.js-popover-close')) controller.close();
    });
  }

  const mo = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type !== 'attributes' || m.attributeName !== 'hidden') continue;
      const el = m.target;
      if (!(el instanceof HTMLElement)) continue;
      const controller = popoverControllers.get(el);
      if (!controller) continue;
      if (el.hasAttribute('hidden') && controller.isOpen()) controller.close({ returnFocus: false });
    }
  });
  for (const popover of popoverControllers.keys()) {
    mo.observe(popover, { attributes: true });
  }
})();
