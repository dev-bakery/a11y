/**
 * 아코디언 — 단독: HTML(.accordion) + 이 파일 + css/card-accordion.css + css/00-base.css
 * @see MODULES.md
 */
(function () {
  'use strict';

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function initAccordion(root) {
    const triggers = Array.from(root.querySelectorAll('.accordion__trigger[aria-controls]'));
    if (triggers.length === 0) return;

    function setItemExpanded(trigger, expanded) {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      trigger.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      if (panel) setHidden(panel, !expanded);
    }

    function toggle(trigger) {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      setItemExpanded(trigger, !expanded);
    }

    root.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const trigger = t.closest('.accordion__trigger');
      if (!trigger || !root.contains(trigger)) return;
      toggle(trigger);
    });

    root.addEventListener('keydown', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const current = t.closest('.accordion__trigger');
      if (!current || !root.contains(current)) return;

      switch (e.key) {
        case 'Enter':
        case ' ': {
          e.preventDefault();
          toggle(current);
          break;
        }
        default:
          break;
      }
    });

    for (const trigger of triggers) {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      setItemExpanded(trigger, expanded);
    }
  }

  const accordions = Array.from(document.querySelectorAll('.accordion'));
  for (const acc of accordions) initAccordion(acc);
})();
