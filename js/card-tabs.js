(function () {
  "use strict";

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }

  /** ARIA 탭 패턴: roving tabindex, 화살표는 포커스만, Enter/Space로 선택 */
  function initTabs(root) {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    if (tabs.length === 0) return;

    function getPanelForTab(tab) {
      const id = tab.getAttribute("aria-controls");
      return id ? document.getElementById(id) : null;
    }

    /** 선택된 탭만 tabindex="0", 나머지 -1 */
    function setRovingTabindex(focusedTab) {
      for (const tab of tabs) {
        tab.tabIndex = tab === focusedTab ? 0 : -1;
      }
    }

    /** aria-selected·패널 표시 전환, 필요 시 포커스 */
    function activateTab(nextTab, { focus = true } = {}) {
      for (const tab of tabs) {
        const selected = tab === nextTab;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        const panel = getPanelForTab(tab);
        if (panel) setHidden(panel, !selected);
      }
      setRovingTabindex(nextTab);
      if (focus) nextTab.focus();
    }

    /** 패널은 바꾸지 않고 탭 포커스만 이동(←→ Home End) */
    function moveTabFocus(nextTab) {
      setRovingTabindex(nextTab);
      nextTab.focus();
    }

    root.addEventListener("click", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const tab = t.closest('[role="tab"]');
      if (!tab || !root.contains(tab)) return;
      activateTab(tab);
    });

    root.addEventListener("keydown", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const current = t.closest('[role="tab"]');
      if (!current || !root.contains(current)) return;

      const idx = tabs.indexOf(current);
      if (idx === -1) return;

      if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") nextIdx = 0;
        if (e.key === "End") nextIdx = tabs.length - 1;
        moveTabFocus(tabs[nextIdx]);
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activateTab(current);
      }
    });

    const initiallySelected = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    activateTab(initiallySelected, { focus: false });
  }

  for (const root of document.querySelectorAll(".box__a11y-tab")) {
    if (root.querySelector('[role="tablist"]')) initTabs(root);
  }
})();
