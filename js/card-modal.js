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

  /** hidden 속성으로 표시/숨김 */
  function setHidden(el, hidden) {
    if (hidden) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }

  /** 모달 하나당 열기·닫기·포커스 트랩·ESC 처리 */
  function createModalController(modal) {
    let lastFocused = null;

    /** 첫 포커스 가능 요소(없으면 모달 루트)로 포커스 */
    function focusFirst() {
      const focusables = getFocusableElements(modal);
      (focusables[0] || modal).focus();
    }

    /** ESC 닫기, Tab/Shift+Tab 포커스 순환 */
    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        return;
      }

      if (e.key !== "Tab") return;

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

    /** 모달 표시, 스크롤 잠금, 포커스 진입 */
    function open(triggerEl) {
      lastFocused = triggerEl || document.activeElement;

      setHidden(modal, false);
      document.body.style.overflow = "hidden";
      modal.addEventListener("keydown", onKeyDown);

      requestAnimationFrame(() => {
        focusFirst();
      });
    }

    /** 모달 숨김, 스크롤 복구, 열기 전 포커스 복원 */
    function close() {
      modal.removeEventListener("keydown", onKeyDown);

      setHidden(modal, true);
      document.body.style.overflow = "";

      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
      lastFocused = null;
    }

    return { open, close };
  }

  /** 페이지의 모달마다 컨트롤러를 한 번만 붙임 */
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

  /** 열기·닫기 버튼·딤(패널 밖) 클릭 위임 */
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
