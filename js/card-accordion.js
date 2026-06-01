(function () {
  "use strict";

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }

  /** .accordion 루트 하나 초기화 */
  function initAccordion(root) {
    const triggers = Array.from(root.querySelectorAll(".accordion__trigger[aria-controls]"));
    if (triggers.length === 0) return;

    /** 트리거·패널의 aria-expanded / hidden 동기화 */
    function setItemExpanded(trigger, expanded) {
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      trigger.setAttribute("aria-expanded", expanded ? "true" : "false");
      if (panel) setHidden(panel, !expanded);
    }

    function toggle(trigger) {
      const expanded = trigger.getAttribute("aria-expanded") === "true";
      setItemExpanded(trigger, !expanded);
    }

    root.addEventListener("click", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const trigger = t.closest(".accordion__trigger");
      if (!trigger || !root.contains(trigger)) return;
      toggle(trigger);
    });

    root.addEventListener("keydown", (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const current = t.closest(".accordion__trigger");
      if (!current || !root.contains(current)) return;

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle(current);
      }
    });

    /** 마크업의 초기 aria-expanded와 패널 표시 맞춤 */
    for (const trigger of triggers) {
      setItemExpanded(trigger, trigger.getAttribute("aria-expanded") === "true");
    }
  }

  for (const acc of document.querySelectorAll(".accordion")) {
    initAccordion(acc);
  }
})();
