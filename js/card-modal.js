(function () {
  "use strict";

  /** 모달 안에서 Tab으로 이동 가능한 요소 목록(숨김·비표시 제외) */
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

  /** 모달을 제외한 body 직계 자식(스크립트 제외) — 열릴 때 inert 대상 */
  function getInertRoots(modal) {
    return Array.from(document.body.children).filter((el) => el !== modal && !(el instanceof HTMLScriptElement));
  }

  function setPageInert(modal, inert) {
    for (const el of getInertRoots(modal)) {
      if (inert) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    }
  }

  /** 모달 하나당 열기·닫기·inert·포커스 트랩·ESC 처리 */
  function createModalController(modal) {
    let lastFocused = null;

    /** 첫 포커스 가능 요소로 포커스 */
    function focusFirst() {
      getFocusableElements(modal)[0]?.focus();
    }

    /** ESC 닫기, Tab/Shift+Tab 모달 안 순환 */
    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        return;
      }

      if (e.key !== "Tab") return;

      const focusables = getFocusableElements(modal);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first) {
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

      setHidden(modal, false);
      setPageInert(modal, true);
      document.body.style.overflow = "hidden";
      modal.addEventListener("keydown", onKeyDown);

      requestAnimationFrame(() => {
        focusFirst();
      });
    }

    function close() {
      modal.removeEventListener("keydown", onKeyDown);

      setHidden(modal, true);
      setPageInert(modal, false);
      document.body.style.overflow = "";

      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
      lastFocused = null;
    }

    return { open, close };
  }

  function bindModals() {
    for (const openBtn of document.querySelectorAll(".js-modal-open[aria-controls]")) {
      const modalId = openBtn.getAttribute("aria-controls");
      const modal = modalId ? document.getElementById(modalId) : null;
      if (modal && !modal.__controller) {
        modal.__controller = createModalController(modal);
      }
    }
  }

  bindModals();

  document.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const openBtn = target.closest(".js-modal-open");
    if (openBtn) {
      const modalId = openBtn.getAttribute("aria-controls");
      const modal = modalId ? document.getElementById(modalId) : null;
      modal?.__controller?.open(openBtn);
      return;
    }

    const closeBtn = target.closest(".js-modal-close");
    if (closeBtn) {
      closeBtn.closest(".box__a11y-modal")?.__controller?.close();
      return;
    }

    const modal = target.closest(".box__a11y-modal");
    if (modal && !target.closest(".box__modal-panel")) {
      modal.__controller?.close();
    }
  });
})();
