(function () {
  "use strict";

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }

  /** 라디오 그룹 + 패널: roving tabindex, 방향키는 포커스만, Enter/Space로 선택 */
  function initRadioTabs(root) {
    const inputs = Array.from(root.querySelectorAll('input[type="radio"][aria-controls]'));
    if (inputs.length === 0) return;

    function getPanelForInput(input) {
      const id = input.getAttribute("aria-controls");
      return id ? document.getElementById(id) : null;
    }

    /** checked 상태에 맞춰 연결 패널 hidden 토글 */
    function syncPanels() {
      for (const input of inputs) {
        const panel = getPanelForInput(input);
        if (panel) setHidden(panel, !input.checked);
      }
    }

    function setRovingTabindex(focusedInput) {
      for (const input of inputs) {
        input.tabIndex = input === focusedInput ? 0 : -1;
      }
    }

    function moveFocus(nextInput) {
      setRovingTabindex(nextInput);
      nextInput.focus();
    }

    /** 라디오 선택 + 패널 갱신 */
    function activateInput(input) {
      if (!input.checked) input.checked = true;
      setRovingTabindex(input);
      input.focus();
      syncPanels();
    }

    root.addEventListener(
      "keydown",
      (e) => {
        const t = e.target;
        if (!(t instanceof HTMLInputElement) || t.type !== "radio" || !inputs.includes(t)) return;

        const idx = inputs.indexOf(t);
        if (idx === -1) return;

        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          moveFocus(inputs[(idx + 1) % inputs.length]);
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          moveFocus(inputs[(idx - 1 + inputs.length) % inputs.length]);
          return;
        }
        if (e.key === "Home") {
          e.preventDefault();
          moveFocus(inputs[0]);
          return;
        }
        if (e.key === "End") {
          e.preventDefault();
          moveFocus(inputs[inputs.length - 1]);
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activateInput(t);
        }
      },
      true,
    );

    root.addEventListener("change", (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement) || t.type !== "radio" || !root.contains(t)) return;
      syncPanels();
      setRovingTabindex(t);
    });

    const initiallyChecked = inputs.find((i) => i.checked) || inputs[0];
    setRovingTabindex(initiallyChecked);
    syncPanels();
  }

  for (const fieldset of document.querySelectorAll(".box__tabs-radio")) {
    const root = fieldset.closest(".box__a11y-tab");
    if (root) initRadioTabs(root);
  }
})();
