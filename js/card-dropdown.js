/**
 * 커스텀 드롭다운 — 단독: HTML([data-dropdown]) + 이 파일 + css/card-dropdown.css + css/00-base.css
 * @see MODULES.md
 */
(function () {
  'use strict';

  function setHidden(el, hidden) {
    if (hidden) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  }

  function initDropdown(root) {
    const btn = root.querySelector('.box__dropdown-control .button');
    const list = root.querySelector('.list__dropdown');
    const valueEl = root.querySelector('.text__value');
    const liveEl = root.querySelector('[data-dropdown-live]');
    if (!(btn instanceof HTMLButtonElement) || !(list instanceof HTMLElement)) return;

    const options = Array.from(list.querySelectorAll('[role="option"]'));
    if (options.length === 0) return;

    let isOpen = false;

    function getSelected() {
      return options.find((o) => o.getAttribute('aria-selected') === 'true') ?? null;
    }

    function syncLive(option) {
      if (!(liveEl instanceof HTMLElement)) return;
      const v = option?.getAttribute('data-value') ?? '';
      liveEl.textContent = v || '—';
    }

    function setSelected(option) {
      for (const o of options) {
        o.setAttribute('aria-selected', o === option ? 'true' : 'false');
      }
      if (valueEl && option) valueEl.textContent = option.textContent.trim();
      syncLive(option);
    }

    function open() {
      if (isOpen) return;
      isOpen = true;
      setHidden(list, false);
      btn.setAttribute('aria-expanded', 'true');
      const target = getSelected() ?? options[0];
      if (target) target.focus();
    }

    function openAndFocusLast() {
      if (isOpen) return;
      isOpen = true;
      setHidden(list, false);
      btn.setAttribute('aria-expanded', 'true');
      const last = options[options.length - 1];
      if (last) last.focus();
    }

    function close(returnFocusToButton) {
      if (!isOpen) return;
      isOpen = false;
      setHidden(list, true);
      btn.setAttribute('aria-expanded', 'false');
      if (returnFocusToButton) btn.focus();
    }

    function selectOption(option) {
      setSelected(option);
      close(true);
    }

    function onDocPointerDown(e) {
      if (!isOpen) return;
      const t = e.target;
      if (t instanceof Node && root.contains(t)) return;
      close(false);
    }

    btn.addEventListener('click', () => {
      if (isOpen) close(true);
      else open();
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!isOpen) open();
        else {
          const cur = options.indexOf(document.activeElement);
          if (cur === -1) (getSelected() ?? options[0])?.focus();
          else if (cur < options.length - 1) options[cur + 1].focus();
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) openAndFocusLast();
        else {
          const cur = options.indexOf(document.activeElement);
          if (cur === -1) (getSelected() ?? options[options.length - 1])?.focus();
          else if (cur > 0) options[cur - 1].focus();
        }
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!isOpen) open();
        else (getSelected() ?? options[0])?.focus();
      }
    });

    list.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        close(true);
        return;
      }
      const t = e.target;
      if (!(t instanceof Element)) return;
      const current = t.closest('[role="option"]');
      if (!current || !options.includes(current)) return;

      const idx = options.indexOf(current);
      if (idx === -1) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (idx < options.length - 1) options[idx + 1].focus();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (idx > 0) options[idx - 1].focus();
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        options[0].focus();
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        options[options.length - 1].focus();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        selectOption(current);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
      }
    });

    list.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const opt = t.closest('[role="option"]');
      if (!opt || !options.includes(opt)) return;
      selectOption(opt);
    });

    document.addEventListener('mousedown', onDocPointerDown);

    const initial = getSelected();
    if (initial) {
      if (valueEl) valueEl.textContent = initial.textContent.trim();
      syncLive(initial);
    }
  }

  const dropdownRoots = document.querySelectorAll('[data-dropdown]');
  for (const r of dropdownRoots) initDropdown(r);
})();
