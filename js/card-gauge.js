/**
 * 게이지·진행률 — 단독: HTML([data-gauge-progress], [data-gauge-custom]) + 이 파일 + css/card-gauge.css + css/00-base.css
 * @see MODULES.md
 */
(function () {
  'use strict';

  function initGaugeProgress(root) {
    const progress = root.querySelector('progress');
    const live = root.querySelector('[data-gauge-live]');
    if (!(progress instanceof HTMLProgressElement) || !(live instanceof HTMLElement)) return;

    function announce() {
      const max = progress.max || 100;
      const v = Math.min(max, Math.max(0, progress.value));
      const pct = Math.round((v / max) * 100);
      live.textContent = `현재 ${pct}%`;
    }

    root.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-gauge-set]') : null;
      if (!btn || !root.contains(btn)) return;
      const raw = btn.getAttribute('data-gauge-set');
      const n = raw === null || raw === '' ? NaN : Number(raw);
      if (!Number.isFinite(n)) return;
      const max = progress.max || 100;
      progress.value = Math.min(max, Math.max(0, n));
      announce();
    });

    announce();
  }

  function initGaugeCustom(root) {
    const bar = root.querySelector('.image__value[role="progressbar"]');
    const live = root.querySelector('[data-gauge-custom-live]');
    if (!(bar instanceof HTMLElement) || !(live instanceof HTMLElement)) return;

    const max = Number(bar.getAttribute('aria-valuemax')) || 100;
    const min = Number(bar.getAttribute('aria-valuemin')) || 0;

    function formatCount(n) {
      return Math.round(n).toLocaleString('ko-KR');
    }

    function applyValue(raw) {
      const v = Math.min(max, Math.max(min, raw));
      const span = max - min;
      const pct = span <= 0 ? 0 : ((v - min) / span) * 100;
      const pctRounded = Math.round(pct);
      bar.style.width = `${pct}%`;
      bar.setAttribute('aria-valuenow', String(Math.round(v)));
      bar.setAttribute(
        'aria-valuetext',
        `약 ${pctRounded}퍼센트, ${formatCount(v)}바이트 사용, 전체 ${formatCount(max)}바이트 중`
      );
      live.textContent = `${formatCount(v)} / ${formatCount(max)}바이트 (약 ${pctRounded}%)`;
    }

    root.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-gauge-custom-set]') : null;
      if (!btn || !root.contains(btn)) return;
      const raw = btn.getAttribute('data-gauge-custom-set');
      const n = raw === null || raw === '' ? NaN : Number(raw);
      if (!Number.isFinite(n)) return;
      applyValue(n);
    });

    const initial = Number(bar.getAttribute('aria-valuenow'));
    applyValue(Number.isFinite(initial) ? initial : min);
  }

  for (const root of document.querySelectorAll('[data-gauge-progress]')) {
    initGaugeProgress(root);
  }
  for (const root of document.querySelectorAll('[data-gauge-custom]')) {
    initGaugeCustom(root);
  }
})();
