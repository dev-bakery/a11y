(function () {
  "use strict";

  /** 팝오버 안 Tab 포커스 대상 */
  function getFocusableElements(container) {
    const selectors = ["a[href]", "button:not([disabled])", 'input:not([disabled]):not([type="hidden"])', "select:not([disabled])", "textarea:not([disabled])", '[tabindex]:not([tabindex="-1"])'];
    return Array.from(container.querySelectorAll(selectors.join(","))).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.visibility !== "hidden" && style.display !== "none";
    });
  }

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }

  /** 토글 버튼·팝오버 한 쌍의 열기/닫기·바깥 클릭·ESC */
  function createPopoverController(popover, toggleBtn) {
    function isOpen() {
      return !popover.hasAttribute("hidden");
    }

    function setExpanded(expanded) {
      toggleBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
    }

    function open() {
      setHidden(popover, false);
      setExpanded(true);

      const focusables = getFocusableElements(popover);
      (focusables[0] || popover).focus?.();
      document.addEventListener("mousedown", onOutsideMouseDown, true);
      document.addEventListener("keydown", onDocKeyDown, true);
    }

    function close({ returnFocus = true } = {}) {
      setHidden(popover, true);
      setExpanded(false);

      document.removeEventListener("mousedown", onOutsideMouseDown, true);
      document.removeEventListener("keydown", onDocKeyDown, true);

      if (returnFocus) toggleBtn.focus();
    }

    function toggle() {
      if (isOpen()) close();
      else open();
    }

    /** 토글·팝오버 밖 mousedown 시 닫기 */
    function onOutsideMouseDown(e) {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (popover.contains(target) || toggleBtn.contains(target)) return;
      close({ returnFocus: false });
    }

    function onDocKeyDown(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    }

    return { close, toggle, isOpen };
  }

  const popoverControllers = new Map();

  for (const btn of document.querySelectorAll(".js-popover-toggle[aria-controls]")) {
    const popoverId = btn.getAttribute("aria-controls");
    const popover = popoverId ? document.getElementById(popoverId) : null;
    if (!popover) continue;

    if (!popover.hasAttribute("tabindex")) popover.setAttribute("tabindex", "-1");

    const controller = createPopoverController(popover, btn);
    popoverControllers.set(popover, controller);

    btn.addEventListener("click", () => controller.toggle());

    popover.addEventListener("click", (e) => {
      const t = e.target;
      if (t instanceof Element && t.closest(".js-popover-close")) controller.close();
    });
  }

  /** hidden이 외부에서 바뀌면 aria-expanded·리스너 정리 */
  const mo = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type !== "attributes" || m.attributeName !== "hidden") continue;
      const el = m.target;
      if (!(el instanceof HTMLElement)) continue;
      const controller = popoverControllers.get(el);
      if (!controller) continue;
      if (el.hasAttribute("hidden") && controller.isOpen()) controller.close({ returnFocus: false });
    }
  });
  for (const popover of popoverControllers.keys()) {
    mo.observe(popover, { attributes: true });
  }
})();
