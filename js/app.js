import {
  ROOMS, FONTS, FONT_SIZES, ICONS, getIcon, getRoomText,
  preloadIllustrations, t, escapeHtml, openModal, closeModal, showToast,
} from './config.js';
import { store } from './storage.js';
import { renderMemoTab } from './tabMemo.js';
import { renderHouseTab, resetHouseView } from './tabDrawer.js';
import { renderObservatoryTab } from './tabShelf.js';

let currentTab = 'memo';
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
  tabBar.innerHTML = tabs.map((tb) => `
    <button class="tab-btn ${currentTab === tb.key ? 'active' : ''}" data-tab="${tb.key}" type="button">
      <span>${tb.icon}</span><span class="tab-label">${escapeHtml(tb.label)}</span>
    </button>`).join('');
  tabBar.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.tab)));
}

function navigate(tab) {
  if (tab === 'house' && currentTab === 'house') resetHouseView();
  currentTab = tab;
  renderTabBar();
  if (viewport) viewport.scrollTop = 0;
  renderCurrentTab();
}

function renderCurrentTab() {
  if (!viewport) return;
  if (currentTab === 'memo') renderMemoTab(viewport, { openSettings: openSettingsModal });
  else if (currentTab === 'house') renderHouseTab(viewport, { navigate });
  else renderObservatoryTab(viewport);
}

function openRoomGuideModal() {
  const { lang } = store.getState();
  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${ICONS.house} ${escapeHtml(t('guideModalTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <p style="margin:0; font-size:var(--fs-sm); color:var(--ink-2); line-height:1.7;">${escapeHtml(t('guideIntro', lang))}</p>
        ${ROOMS.map((r) => {
          const rt = getRoomText(r.id, lang);
          return `
            <div class="card" style="padding:15px;">
              <span class="room-pill" style="background:${rt.bg}; color:${rt.color}; margin-bottom:6px;">${escapeHtml(rt.full)}</span>
              <div style="font-size:var(--fs-sm); color:var(--ink-2); margin-top:4px;">${escapeHtml(rt.guide)}</div>
            </div>`;
        }).join('')}
      </div>
    </div>`
  );
}

function openSettingsModal() {
  const { fontKey, fontSize, lang } = store.getState();
  const samplePx = { normal: '16px', large: '20px', xlarge: '24px' };

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${ICONS.settings} ${escapeHtml(t('settingsTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:10px;">${escapeHtml(t('langSection', lang))}</strong>
          <div class="mode-grid">
            <button type="button" class="mode-box ${lang === 'ko' ? 'active' : ''}" data-set-lang="ko"><strong>한국어</strong><span>층층노트</span></button>
            <button type="button" class="mode-box ${lang === 'en' ? 'active' : ''}" data-set-lang="en"><strong>English</strong><span>Layer-Day</span></button>
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:10px;">${escapeHtml(t('fontSizeSection', lang))}</strong>
          <div class="mode-grid-3">
            ${FONT_SIZES.map((s) => {
              const loc = s[lang] || s.ko;
              return `<button type="button" class="mode-box center ${fontSize === s.key ? 'active' : ''}" data-set-size="${s.key}"><strong style="font-size:${samplePx[s.key]}; line-height:1.2;">${loc.sample}</strong><span>${escapeHtml(loc.name)}</span></button>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:10px;">${escapeHtml(t('fontSection', lang))}</strong>
          <div style="display:flex; flex-direction:column; gap:9px;">
            ${FONTS.map((f) => {
              const loc = f[lang] || f.ko;
              return `
                <button type="button" class="option-row ${fontKey === f.key ? 'active' : ''}" data-set-font="${f.key}">
                  <div>
                    <strong style="display:block; font-size:var(--fs-body); font-family:${f.family};">${escapeHtml(loc.name)}</strong>
                    <span style="display:block; font-size:var(--fs-xs); color:var(--muted); margin-top:2px;">${escapeHtml(loc.desc)}</span>
                  </div>
                  <strong style="font-size:19px;">${fontKey === f.key ? '✓' : ''}</strong>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:8px;">${escapeHtml(t('backupSection', lang))}</strong>
          <button type="button" class="menu-row" id="btn-room-guide"><span class="menu-left">${getIcon('book')} ${escapeHtml(t('roomGuideMenu', lang))}</span><span>›</span></button>
          <div class="divider"></div>
          <button type="button" class="menu-row" id="btn-export-json"><span class="menu-left">${getIcon('download')} ${escapeHtml(t('exportJson', lang))}</span><span>›</span></button>
          <div class="divider"></div>
          <input type="file" id="import-json-input" accept=".json,application/json" hidden />
          <button type="button" class="menu-row" id="btn-import-json"><span class="menu-left">${getIcon('upload')} ${escapeHtml(t('importJson', lang))}</span><span>›</span></button>
          <div class="divider"></div>
          <button type="button" class="menu-row danger" id="btn-reset-all"><span class="menu-left">${getIcon('trash')} ${escapeHtml(t('resetAll', lang))}</span><span>›</span></button>
        </div>

        <div style="text-align:center; font-size:var(--fs-xs); color:var(--muted-2); padding-bottom:6px;">층층노트 · Layer-Day v4.0</div>
      </div>
    </div>`,
    {
      onMount(root) {
        root.querySelectorAll('[data-set-lang]').forEach((b) => b.addEventListener('click', () => { store.setLang(b.dataset.setLang); openSettingsModal(); }));
        root.querySelectorAll('[data-set-size]').forEach((b) => b.addEventListener('click', () => { store.setFontSize(b.dataset.setSize); openSettingsModal(); }));
        root.querySelectorAll('[data-set-font]').forEach((b) => b.addEventListener('click', () => { store.setFont(b.dataset.setFont); openSettingsModal(); }));
        root.querySelector('#btn-room-guide')?.addEventListener('click', openRoomGuideModal);
        root.querySelector('#btn-export-json')?.addEventListener('click', () => {
          const blob = new Blob([store.exportJson()], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = `layer-day-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
          URL.revokeObjectURL(url);
          showToast(lang === 'en' ? 'Backup file downloaded.' : '백업 파일이 다운로드되었어요.');
        });
        const importInput = root.querySelector('#import-json-input');
        root.querySelector('#btn-import-json')?.addEventListener('click', () => importInput?.click());
        importInput?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          try { store.importJson(await file.text()); showToast(lang === 'en' ? 'Backup restored.' : '백업 데이터를 복원했어요.'); closeModal(); }
          catch { showToast(lang === 'en' ? 'Invalid backup file.' : '올바른 층층노트 백업 파일이 아니에요.'); }
        });
        root.querySelector('#btn-reset-all')?.addEventListener('click', () => {
          if (window.confirm(t('resetConfirm', lang))) { store.resetAll(); showToast(lang === 'en' ? 'All data reset.' : '모든 데이터가 초기화되었어요.'); closeModal(); }
        });
      },
    }
  );
}

function init() {
  const { fontKey, fontSize, lang } = store.getState();
  document.body.dataset.font = fontKey || 'gothic';
  document.body.dataset.size = fontSize || 'large';
  document.documentElement.lang = lang || 'ko';
  document.title = lang === 'en' ? 'Layer-Day · 층층노트' : '층층노트 · Layer-Day';

  preloadIllustrations();
  renderTabBar();

  store.subscribe(() => {
    renderTabBar();
    if (document.activeElement?.id !== 'lobby-textarea') renderCurrentTab();
  });

  renderCurrentTab();
}

init();
