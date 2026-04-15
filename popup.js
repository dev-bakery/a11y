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
// Accordion (ARIA + keyboard navigation)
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

  // Keyboard navigation on triggers
  root.addEventListener('keydown', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const current = t.closest('.accordion__trigger');
    if (!current || !root.contains(current)) return;

    const idx = triggers.indexOf(current);
    if (idx === -1) return;

    const moveFocus = (nextIdx) => {
      const el = triggers[nextIdx];
      if (el) el.focus();
    };

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        moveFocus((idx + 1) % triggers.length);
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        moveFocus((idx - 1 + triggers.length) % triggers.length);
        break;
      }
      case 'Home': {
        e.preventDefault();
        moveFocus(0);
        break;
      }
      case 'End': {
        e.preventDefault();
        moveFocus(triggers.length - 1);
        break;
      }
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
// Tabs (ARIA + keyboard navigation)
// ----------------------------
function initTabs(root) {
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  if (tabs.length === 0) return;

  function getPanelForTab(tab) {
    const id = tab.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  function setActiveTab(nextTab, { focus = true } = {}) {
    for (const tab of tabs) {
      const selected = tab === nextTab;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;

      const panel = getPanelForTab(tab);
      if (panel) setHidden(panel, !selected);
    }

    if (focus) nextTab.focus();
  }

  // Click activation
  root.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const tab = t.closest('[role="tab"]');
    if (!tab || !root.contains(tab)) return;
    setActiveTab(tab);
  });

  // Keyboard navigation on tablist
  root.addEventListener('keydown', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const current = t.closest('[role="tab"]');
    if (!current || !root.contains(current)) return;

    const idx = tabs.indexOf(current);
    if (idx === -1) return;

    const dirKeys = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);
    if (!dirKeys.has(e.key)) return;

    e.preventDefault();

    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = tabs.length - 1;

    // 이 예제는 "자동 활성화(automatic activation)" 방식: 이동과 동시에 선택/패널 전환
    setActiveTab(tabs[nextIdx]);
  });

  // Defensive: sync initial state (aria-selected 기준)
  const initiallySelected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
  setActiveTab(initiallySelected, { focus: false });
}

const tabsRoots = Array.from(document.querySelectorAll('.tabs')).filter((el) => el.querySelector('[role="tablist"]'));
for (const root of tabsRoots) initTabs(root);

// ----------------------------
// "Radio tabs" (radiogroup + panels)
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

  root.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    if (t.type !== 'radio') return;
    if (!root.contains(t)) return;
    syncPanels();
  });

  // 초기 상태 반영
  syncPanels();
}

const radioTabsRoots = Array.from(document.querySelectorAll('.radio-tabs'));
for (const root of radioTabsRoots) initRadioTabs(root);

