# 접근성 UI 모듈 (복사 가이드)

각 위젯은 **외부 JS 의존 없음**. 아래만 맞추면 동작합니다.

1. **`css/00-base.css`** — 변수, 레이아웃, `.button` / `.row` / `.card` 등 예제 마크업에 쓰인 공통 스타일 (한 번 포함)
2. **`css/card-*.css`** — 해당 위젯 전용
3. **`js/card-*.js`** — 해당 위젯 로직만 (파일 안에 `setHidden` 등 소형 유틸 포함)
4. **`index.html`에서 해당 블록 마크업** 복사 (클래스·`data-*`·`js-*` 훅 유지)

---

| 위젯 | HTML 앵커 | CSS | JS |
|------|------------|-----|-----|
| 딤드 모달 | `#modal-demo` … `.box__a11y-modal`, 트리거 `.js-modal-open` | `00-base.css` + `card-modal.css` | `card-modal.js` |
| 팝오버 | `.box__a11y-toggle` / `.box__popover`, `.js-popover-toggle` | `00-base.css` + `card-popover.css` | `card-popover.js` |
| 아코디언 | `.accordion` | `00-base.css` + `card-accordion.css` | `card-accordion.js` |
| 탭 | `.box__a11y-tab` + `[role="tablist"]` | `00-base.css` + `card-tabs.css` | `card-tabs.js` |
| 라디오 탭 | `.box__a11y-tab` + `.box__tabs-radio` | `00-base.css` + `card-tabs.css` + `card-tabs-radio.css` | `card-tabs-radio.js` |
| 드롭다운 | `[data-dropdown]` … `.box__a11y-dropdown` | `00-base.css` + `card-dropdown.css` | `card-dropdown.js` |
| 게이지 | `[data-gauge-progress]`, `[data-gauge-custom]` | `00-base.css` + `card-gauge.css` | `card-gauge.js` |

---

**이 레포에서 한 번에 보기:** 루트 `styles.css`(@import), `index.html` 하단 `script` 순서.

**다른 프로젝트로 옮길 때:** 위 표 한 줄 골라서 CSS 2~3개 + JS 1개 + HTML만 복사. `styles.css` / 전체 `index.html`은 필수 아님.
