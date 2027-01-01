import {
  FONTS, ICONS, t, escapeHtml, openModal, closeModal, showToast,
} from './config.js';
import { store } from './storage.js';
import { renderMemoTab } from './tabMemo.js';
import { renderHouseTab, resetHouseView } from './tabDrawer.js';
import { renderObservatoryTab } from './tabShelf.js';

let currentTab = 'memo'; // memo | house | observatory
const viewport = document.getElementById('app-viewport');
const tabBar = document.getElementById('tab-bar');

function renderTabBar() {
  if (!tabBar) return;
  const { lang } = store.getState();
  const tabs = [
    { key: 'memo', icon: ICONS.pen, label: t('tabMemo', lang) },
    { key: 'house', icon: ICONS.house, label: t('tabHouse', lang) },
    { key: 'observatory', icon: ICONS.telescope, label: t('tabObs', lang) },
  ];

  tabBar.innerHTML = tabs
    .map(
      (tb) => `
        <button class="tab-btn ${currentTab === tb.key ? 'active' : ''}" data-tab="${tb.key}" type="button">
          <span>${tb.icon}</span>
          <span class="tab-label">${escapeHtml(tb.label)}</span>
        </button>`
    )
    .join('');

  tabBar.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.tab));
  });
}

function navigate(tab) {
  if (tab === 'house' && currentTab === 'house') {
    resetHouseView();
  }
  currentTab = tab;
  renderTabBar();
  if (viewport) viewport.scrollTop = 0;
  renderCurrentTab();
}

function renderCurrentTab() {
  if (!viewport) return;
  if (currentTab === 'memo') {
    renderMemoTab(viewport, { openSettings: openSettingsModal });
  } else if (currentTab === 'house') {
    renderHouseTab(viewport, { navigate });
  } else {
    renderObservatoryTab(viewport);
  }
}

function openOnboardingModal(startStep = 0) {
  let step = startStep;

  function renderStep() {
    const { fontKey, lang } = store.getState();

    let contentHtml = '';
    if (step === 0) {
      contentHtml = `
        <h2 style="margin:0; font-size:21px; line-height:1.45;">${escapeHtml(t('onb1Title', lang))}</h2>
        <p style="margin:12px 0 0; font-size:16px; color:var(--ink-2); line-height:1.72;">
          ${escapeHtml(t('onb1Desc', lang))}
        </p>`;
    } else if (step === 1) {
      contentHtml = `
        <h2 style="margin:0; font-size:21px; line-height:1.45;">${escapeHtml(t('onb2Title', lang))}</h2>
        <p style="margin:12px 0 0; font-size:16px; color:var(--ink-2); line-height:1.72;">
          ${escapeHtml(t('onb2Desc', lang))}
        </p>`;
    } else {
      contentHtml = `
        <h2 style="margin:0 0 12px; font-size:21px;">${escapeHtml(t('onb3Title', lang))}</h2>
        <div style="display:flex; flex-direction:column; gap:9px;">
          ${FONTS.map((f) => {
            const loc = f[lang] || f.ko;
            return `
              <button type="button" class="option-row ${fontKey === f.key ? 'active' : ''}" data-onb-font="${f.key}">
                <div>
                  <strong style="display:block; font-size:16px; font-family:${f.family};">${escapeHtml(loc.name)}</strong>
                  <span style="display:block; font-size:13.5px; color:var(--muted); font-family:${f.family}; margin-top:2px;">${escapeHtml(loc.sample)}</span>
                </div>
                <strong style="font-size:19px;">${fontKey === f.key ? '✓' : ''}</strong>
              </button>`;
          }).join('')}
        </div>`;
    }

    openModal(
      `
      <div class="dialog-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <span style="font-size:13px; font-weight:800; color:var(--warm);">
            ${escapeHtml(t('onbBadge', lang, { cur: step + 1 }))}
          </span>
          <button type="button" class="lang-btn" id="btn-onb-lang" style="height:32px; font-size:12px;">
            ${escapeHtml(t('langSwitch', lang))}
          </button>
        </div>
        ${contentHtml}
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:24px;">
          <button type="button" class="close-btn" id="btn-onb-prev">
            ${escapeHtml(step > 0 ? t('onbPrev', lang) : t('onbSkip', lang))}
          </button>
          <button type="button" class="save-btn" id="btn-onb-next" style="height:46px; padding:0 22px;">
            ${escapeHtml(step < 2 ? t('onbNext', lang) : t('onbStart', lang))}
          </button>
        </div>
      </div>
      `,
      {
        center: true,
        onMount(root) {
          root.querySelector('#btn-onb-lang')?.addEventListener('click', () => {
            store.toggleLang();
            renderStep();
          });
          root.querySelectorAll('[data-onb-font]').forEach((btn) => {
            btn.addEventListener('click', () => {
              store.setFont(btn.dataset.onbFont);
              renderStep();
            });
          });
          root.querySelector('#btn-onb-prev')?.addEventListener('click', () => {
            if (step > 0) {
              step -= 1;
              renderStep();
            } else {
              store.completeOnboarding();
              closeModal();
            }
          });
          root.querySelector('#btn-onb-next')?.addEventListener('click', () => {
            if (step < 2) {
              step += 1;
              renderStep();
            } else {
              store.completeOnboarding();
              closeModal();
            }
          });
        },
      }
    );
  }

  renderStep();
}

function openSettingsModal() {
  const { fontKey, lang } = store.getState();

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('settingsTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>

      <div class="sheet-body">
        <div class="card">
          <strong style="font-size:16px; display:block; margin-bottom:10px;">
            ${escapeHtml(t('langSection', lang))}
          </strong>
          <div class="mode-grid">
            <button type="button" class="mode-box ${lang === 'ko' ? 'active' : ''}" data-set-lang="ko">
              <strong>한국어</strong>
              <span>층층노트</span>
            </button>
            <button type="button" class="mode-box ${lang === 'en' ? 'active' : ''}" data-set-lang="en">
              <strong>English</strong>
              <span>Layer-Day</span>
            </button>
          </div>
        </div>

        <div class="card">
          <strong style="font-size:16px; display:block; margin-bottom:10px;">
            ${escapeHtml(t('fontSection', lang))}
          </strong>
          <div style="display:flex; flex-direction:column; gap:9px;">
            ${FONTS.map((f) => {
              const loc = f[lang] || f.ko;
              return `
                <button type="button" class="option-row ${fontKey === f.key ? 'active' : ''}" data-set-font="${f.key}">
                  <div>
                    <strong style="display:block; font-size:16px; font-family:${f.family};">${escapeHtml(loc.name)}</strong>
                    <span style="display:block; font-size:13px; color:var(--muted); margin-top:2px;">${escapeHtml(loc.desc)}</span>
                  </div>
                  <strong style="font-size:19px;">${fontKey === f.key ? '✓' : ''}</strong>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:16px; display:block; margin-bottom:8px;">
            ${escapeHtml(t('backupSection', lang))}
          </strong>
          <button type="button" class="menu-row" id="btn-export-json">
            <span>${escapeHtml(t('exportJson', lang))}</span><span>›</span>
          </button>
          <div class="divider"></div>
          <input type="file" id="import-json-input" accept=".json,application/json" hidden />
          <button type="button" class="menu-row" id="btn-import-json">
            <span>${escapeHtml(t('importJson', lang))}</span><span>›</span>
          </button>
          <div class="divider"></div>
          <button type="button" class="menu-row" id="btn-reopen-onb">
            <span>${escapeHtml(t('reopenOnb', lang))}</span><span>›</span>
          </button>
          <div class="divider"></div>
          <button type="button" class="menu-row danger" id="btn-reset-all">
            <span>${escapeHtml(t('resetAll', lang))}</span><span>›</span>
          </button>
        </div>

        <div style="text-align:center; font-size:13px; color:var(--muted-2); padding-bottom:6px;">
          층층노트 · Layer-Day v3.0
        </div>
      </div>
    </div>
    `,
    {
      onMount(root) {
        root.querySelectorAll('[data-set-lang]').forEach((btn) => {
          btn.addEventListener('click', () => {
            store.setLang(btn.dataset.setLang);
            openSettingsModal();
          });
        });

        root.querySelectorAll('[data-set-font]').forEach((btn) => {
          btn.addEventListener('click', () => {
            store.setFont(btn.dataset.setFont);
            openSettingsModal();
          });
        });

        root.querySelector('#btn-export-json')?.addEventListener('click', () => {
          const blob = new Blob([store.exportJson()], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `layer-day-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast(lang === 'en' ? 'Backup file downloaded.' : '백업 파일이 다운로드되었어요.');
        });

        const importInput = root.querySelector('#import-json-input');
        root.querySelector('#btn-import-json')?.addEventListener('click', () => {
          importInput?.click();
        });
        importInput?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          try {
            const text = await file.text();
            store.importJson(text);
            showToast(lang === 'en' ? 'Backup restored.' : '백업 데이터를 복원했어요.');
            closeModal();
          } catch {
            showToast(lang === 'en' ? 'Invalid backup file.' : '올바른 층층노트 백업 파일이 아니에요.');
          }
        });

        root.querySelector('#btn-reopen-onb')?.addEventListener('click', () => {
          store.reopenOnboarding();
          openOnboardingModal(0);
        });

        root.querySelector('#btn-reset-all')?.addEventListener('click', () => {
          if (window.confirm(t('resetConfirm', lang))) {
            store.resetAll();
            showToast(lang === 'en' ? 'All data reset.' : '모든 데이터가 초기화되었어요.');
            closeModal();
          }
        });
      },
    }
  );
}

function init() {
  const { fontKey, lang, hasSeenOnboarding } = store.getState();
  document.body.dataset.font = fontKey || 'gothic';
  document.documentElement.lang = lang || 'ko';
  document.title = lang === 'en' ? 'Layer-Day · 층층노트' : '층층노트 · Layer-Day';

  renderTabBar();

  store.subscribe(() => {
    renderTabBar();
    // 로비 입력창에 포커스된 상태에서는 타이핑 조합이 끊기지 않도록 DOM 재렌더를 건너뜀
    if (document.activeElement?.id !== 'lobby-textarea') {
      renderCurrentTab();
    }
  });

  renderCurrentTab();

  if (!hasSeenOnboarding) {
    openOnboardingModal(0);
  }
}

init();
