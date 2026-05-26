/**
 * 라디오 탭 — 단독: HTML(.box__a11y-tab + .box__tabs-radio) + 이 파일 + css/card-tabs.css + css/card-tabs-radio.css + css/00-base.css
 * @see MODULES.md
 */
(function () {
  'use strict';

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function initRadioTabs(root) {
    const inputs = Array.from(root.querySelectorAll('input[type="radio"][aria-controls]'));
    if (inputs.length === 0) return;

    function getPanelForInput(input) {
      const id = input.getAttribute('aria-controls');
      return id ? document.getElementById(id) : null;
    }

    function syncPanels() {
      for (const input of inputs) {
        const panel = getPanelForInput(input);
        if (!panel) continue;
        setHidden(panel, !input.checked);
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

    function activateInput(input) {
      if (!input.checked) input.checked = true;
      setRovingTabindex(input);
      input.focus();
      syncPanels();
    }

    const dirKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

    root.addEventListener(
      'keydown',
      (e) => {
        const t = e.target;
        if (!(t instanceof HTMLInputElement)) return;
        if (t.type !== 'radio') return;
        if (!inputs.includes(t)) return;

        const idx = inputs.indexOf(t);
        if (idx === -1) return;

        if (dirKeys.has(e.key)) {
          e.preventDefault();
          let nextIdx = idx;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % inputs.length;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + inputs.length) % inputs.length;
          if (e.key === 'Home') nextIdx = 0;
          if (e.key === 'End') nextIdx = inputs.length - 1;
          moveFocus(inputs[nextIdx]);
          return;
        }

        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateInput(t);
        }
      },
      true
    );

    root.addEventListener('change', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.type !== 'radio') return;
      if (!root.contains(t)) return;
      syncPanels();
      setRovingTabindex(t);
    });

    const initiallyChecked = inputs.find((i) => i.checked) || inputs[0];
    setRovingTabindex(initiallyChecked);
    syncPanels();
  }

  const radioTabsRoots = [
    ...new Set(
      Array.from(document.querySelectorAll('.box__tabs-radio'))
        .map((el) => el.closest('.box__a11y-tab'))
        .filter(Boolean)
    ),
  ];
  for (const root of radioTabsRoots) initRadioTabs(root);
})();
