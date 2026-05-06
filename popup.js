function getFocusableElements(container) {
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ];
  return Array.from(container.querySelectorAll(selectors.join(','))).filter((el) => {
    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  });
}

function setHidden(el, hidden) {
  if (hidden) el.setAttribute('hidden', '');
  else el.removeAttribute('hidden');
}

// ----------------------------
// Modal (dimmed, aria-modal=true)
// ----------------------------
function createModalController(modal) {
  let lastFocused = null;
  let trigger = null;

  function focusFirst() {
    const focusables = getFocusableElements(modal);
    (focusables[0] || modal).focus();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }

    if (e.key !== 'Tab') return;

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

  function open(triggerEl) {
    lastFocused = triggerEl || document.activeElement;
    trigger = triggerEl || null;
    if (trigger && trigger.getAttribute('aria-expanded') !== null) {
      trigger.setAttribute('aria-expanded', 'true');
    }

    setHidden(modal, false);
    document.body.style.overflow = 'hidden';

    modal.addEventListener('keydown', onKeyDown);

    // 다음 프레임에서 포커스 이동(렌더 보장)
    requestAnimationFrame(() => {
      focusFirst();
    });
  }

  function close() {
    modal.removeEventListener('keydown', onKeyDown);

    setHidden(modal, true);
    document.body.style.overflow = '';

    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    if (trigger && trigger.getAttribute('aria-expanded') !== null) {
      trigger.setAttribute('aria-expanded', 'false');
    }
    lastFocused = null;
    trigger = null;
  }

  return { open, close };
}

// ----------------------------
// Popover (non-modal, aria-expanded)
// ----------------------------
function createPopoverController(popover, toggleBtn) {
  function isOpen() {
    return !popover.hasAttribute('hidden');
  }

  function setExpanded(expanded) {
    toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }

  function open() {
    setHidden(popover, false);
    setExpanded(true);

    const focusables = getFocusableElements(popover);
    (focusables[0] || popover).focus?.();
    document.addEventListener('mousedown', onOutsideMouseDown, true);
    document.addEventListener('keydown', onDocKeyDown, true);
  }

  function close({ returnFocus = true } = {}) {
    setHidden(popover, true);
    setExpanded(false);

    document.removeEventListener('mousedown', onOutsideMouseDown, true);
    document.removeEventListener('keydown', onDocKeyDown, true);

    if (returnFocus) toggleBtn.focus();
  }

  function toggle() {
    if (isOpen()) close();
    else open();
  }

  function onOutsideMouseDown(e) {
    const target = e.target;
    if (!(target instanceof Node)) return;
    if (popover.contains(target) || toggleBtn.contains(target)) return;
    close({ returnFocus: false });
  }

  function onDocKeyDown(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  }

  return { open, close, toggle, isOpen };
}

// ----------------------------
// Wire up
// ----------------------------
document.addEventListener('click', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;

  // Modal open
  const openBtn = target.closest('.js-modal-open');
  if (openBtn) {
    const modalId = openBtn.getAttribute('aria-controls');
    const modal = modalId ? document.getElementById(modalId) : null;
    if (modal) {
      const controller = createModalController(modal);
      // 컨트롤러를 DOM에 캐시(간단한 예제용)
      modal.__controller = controller;
      controller.open(openBtn);
    }
    return;
  }

  // Modal close
  const closeBtn = target.closest('.js-modal-close');
  if (closeBtn) {
    const modal = closeBtn.closest('.modal');
    modal?.__controller?.close?.();
    return;
  }

  // Modal backdrop close
  const backdrop = target.closest('.js-modal-backdrop');
  if (backdrop) {
    const modal = backdrop.closest('.modal');
    modal?.__controller?.close?.();
    return;
  }
});

// Initialize popovers
const popoverToggles = Array.from(document.querySelectorAll('.js-popover-toggle[aria-controls]'));
const popoverControllers = new Map();

for (const btn of popoverToggles) {
  const popoverId = btn.getAttribute('aria-controls');
  const popover = popoverId ? document.getElementById(popoverId) : null;
  if (!popover) continue;

  // role=dialog면 포커스 받을 수 있게(닫기 버튼이 없을 수도 있는 경우 대비)
  if (!popover.hasAttribute('tabindex')) popover.setAttribute('tabindex', '-1');

  const controller = createPopoverController(popover, btn);
  popoverControllers.set(popover, controller);

  btn.addEventListener('click', () => controller.toggle());

  popover.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('.js-popover-close')) controller.close();
  });
}

// Optional: close popover when it becomes hidden via attribute changes (defensive)
const mo = new MutationObserver((mutations) => {
  for (const m of mutations) {
    if (m.type !== 'attributes' || m.attributeName !== 'hidden') continue;
    const el = m.target;
    if (!(el instanceof HTMLElement)) continue;
    const controller = popoverControllers.get(el);
    if (!controller) continue;
    if (el.hasAttribute('hidden') && controller.isOpen()) controller.close({ returnFocus: false });
  }
});
for (const popover of popoverControllers.keys()) {
  mo.observe(popover, { attributes: true });
}

// ----------------------------
// Accordion (ARIA + Enter/Space toggle)
// ----------------------------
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

  // Click toggle
  root.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const trigger = t.closest('.accordion__trigger');
    if (!trigger || !root.contains(trigger)) return;
    toggle(trigger);
  });

  // Keyboard: Enter/Space toggle only
  root.addEventListener('keydown', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const current = t.closest('.accordion__trigger');
    if (!current || !root.contains(current)) return;

    switch (e.key) {
      case 'Enter':
      case ' ': {
        // button은 Enter/Space로 click이 되지만, 스페이스 스크롤 방지 + 일관된 동작을 위해 처리
        e.preventDefault();
        toggle(current);
        break;
      }
      default:
        break;
    }
  });

  // Defensive: ensure panels match initial aria-expanded
  for (const trigger of triggers) {
    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    setItemExpanded(trigger, expanded);
  }
}

const accordions = Array.from(document.querySelectorAll('.accordion'));
for (const acc of accordions) initAccordion(acc);

// ----------------------------
// Tabs (ARIA + manual activation: arrows move focus, Enter/Space selects)
// ----------------------------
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

  /** 선택(패널) 반영 + 로빙 tabindex. 포커스만 옮길 때는 쓰지 않음. */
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

  /** ←/→/Home/End: 선택은 그대로, 포커스만 이동 */
  function moveTabFocus(nextTab) {
    setRovingTabindex(nextTab);
    nextTab.focus();
  }

  // Click activation
  root.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const tab = t.closest('[role="tab"]');
    if (!tab || !root.contains(tab)) return;
    activateTab(tab);
  });

  // Keyboard: 방향키는 포커스만, Enter/Space는 활성화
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

  // Defensive: sync initial state (aria-selected 기준)
  const initiallySelected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
  activateTab(initiallySelected, { focus: false });
}

const tabsRoots = Array.from(document.querySelectorAll('.tabs')).filter((el) => el.querySelector('[role="tablist"]'));
for (const root of tabsRoots) initTabs(root);

// ----------------------------
// "Radio tabs" (radiogroup + panels, manual activation like role="tab" 예제)
// ----------------------------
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

  // capture: 네이티브 라디오의 방향키 선택 변경보다 먼저 막음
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

const radioTabsRoots = Array.from(document.querySelectorAll('.radio-tabs'));
for (const root of radioTabsRoots) initRadioTabs(root);

// ----------------------------
// Dropdown (button + listbox, APG-style)
// ----------------------------
function initDropdown(root) {
  const btn = root.querySelector('.dropdown__btn');
  const list = root.querySelector('.dropdown__list');
  const valueEl = root.querySelector('.dropdown__value');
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

