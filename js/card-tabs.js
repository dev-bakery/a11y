/**
 * 탭(role=tab) — 단독: HTML(.box__a11y-tab + tablist) + 이 파일 + css/card-tabs.css + css/00-base.css
 * @see MODULES.md
 */
(function () {
  'use strict';

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function initTabs(root) {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    if (tabs.length === 0) return;

    function getPanelForTab(tab) {
      const id = tab.getAttribute('aria-controls');
      return id ? document.getElementById(id) : null;
    }

    function setRovingTabindex(focusedTab) {
      for (const tab of tabs) {
        tab.tabIndex = tab === focusedTab ? 0 : -1;
      }
    }

    function activateTab(nextTab, { focus = true } = {}) {
      for (const tab of tabs) {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        const panel = getPanelForTab(tab);
        if (panel) setHidden(panel, !selected);
      }
      setRovingTabindex(nextTab);
      if (focus) nextTab.focus();
    }

    function moveTabFocus(nextTab) {
      setRovingTabindex(nextTab);
      nextTab.focus();
    }

    root.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const tab = t.closest('[role="tab"]');
      if (!tab || !root.contains(tab)) return;
      activateTab(tab);
    });

    root.addEventListener('keydown', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const current = t.closest('[role="tab"]');
      if (!current || !root.contains(current)) return;

      const idx = tabs.indexOf(current);
      if (idx === -1) return;

      const dirKeys = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);
      if (dirKeys.has(e.key)) {
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') nextIdx = 0;
        if (e.key === 'End') nextIdx = tabs.length - 1;
        moveTabFocus(tabs[nextIdx]);
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateTab(current);
      }
    });

    const initiallySelected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    activateTab(initiallySelected, { focus: false });
  }

  const tabsRoots = Array.from(document.querySelectorAll('.box__a11y-tab')).filter((el) => el.querySelector('[role="tablist"]'));
  for (const root of tabsRoots) initTabs(root);
})();
