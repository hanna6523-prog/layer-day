import {
  FONTS, FONT_SIZES, ICONS, getIcon,
  preloadIllustrationsIdle, setModalHooks, isModalOpen, closeModal,
  t, escapeHtml, openModal, showToast,
} from './config.js?v=53';
import { store, mediaStore } from './storage.js?v=53';
import { renderMemoTab } from './tabMemo.js?v=60';
import { renderHouseTab, resetHouseView, isInRoomDetail } from './tabDrawer.js?v=60';
import { renderObservatoryTab } from './tabShelf.js?v=60';

let currentTab = 'memo';
let navDepth = 0;
let ignoringPopstate = false;

const viewport = document.getElementById('app-viewport');
const tabBar = document.getElementById('tab-bar');

function pushNavState() {
  if (ignoringPopstate) return;
  navDepth += 1;
  try { history.pushState({ layerDayDepth: navDepth }, ''); } catch { /* ignore */ }
}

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
      <span class="tab-ico-pill">${tb.icon}</span>
      <span class="tab-label">${escapeHtml(tb.label)}</span>
    </button>`).join('');
  tabBar.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.tab)));
}

function navigate(tab, { push = false } = {}) {
  if (tab === 'house' && currentTab === 'house' && isInRoomDetail() && !push) {
    resetHouseView();
  }
  currentTab = tab;
  if (push) pushNavState();
  renderTabBar();
  if (viewport) viewport.scrollTop = 0;
  renderCurrentTab();
}

function renderCurrentTab({ preserveScroll = false } = {}) {
  if (!viewport) return;
  const prevScroll = preserveScroll ? viewport.scrollTop : 0;
  if (currentTab === 'memo') renderMemoTab(viewport, { openSettings: openSettingsModal });
  else if (currentTab === 'house') renderHouseTab(viewport, { navigate });
  else renderObservatoryTab(viewport);
  if (preserveScroll) viewport.scrollTop = prevScroll;
}

function runAutoCommitCheck() {
  const moved = store.autoCommitPastDeskNotes();
  if (moved.length) {
    const { lang } = store.getState();
    showToast(t('autoMovedToast', lang, { n: moved.length }), { iconKey: 'lamp', duration: 4200 });
  }
}

setModalHooks({
  onOpen: () => pushNavState(),
  onClose: () => {
    renderTabBar();
    renderCurrentTab({ preserveScroll: true });
  },
});

window.addEventListener('popstate', () => {
  ignoringPopstate = true;
  const lbRoot = document.getElementById('lightbox-root');
  if (lbRoot && lbRoot.innerHTML.trim()) {
    lbRoot.innerHTML = '';
  } else if (isModalOpen()) {
    closeModal();
  } else if (currentTab === 'house' && isInRoomDetail()) {
    resetHouseView();
    renderCurrentTab();
  }
  navDepth = Math.max(0, navDepth - 1);
  setTimeout(() => { ignoringPopstate = false; }, 50);
});

if (window.visualViewport) {
  let maxHeight = window.innerHeight;
  window.visualViewport.addEventListener('resize', () => {
    if (window.visualViewport.height > maxHeight) maxHeight = window.visualViewport.height;
    const kbdOpen = window.visualViewport.height < maxHeight * 0.76;
    document.body.classList.toggle('kbd-open', kbdOpen);
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    runAutoCommitCheck();
  }
});

async function openSettingsModal() {
  const { fontKey, fontSize, lang, notes, deskNotes } = store.getState();
  const samplePx = { normal: '15px', large: '18px', xlarge: '21px' };
  const stats = await mediaStore.getStats();
  const mb = (stats.bytes / (1024 * 1024)).toFixed(2);

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${ICONS.settings}<span>${escapeHtml(t('settingsTitle', lang))}</span></h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:9px;">${escapeHtml(t('langSection', lang))}</strong>
          <div class="mode-grid">
            <button type="button" class="mode-box ${lang === 'ko' ? 'active' : ''}" data-set-lang="ko"><strong>한국어</strong><span>층층노트</span></button>
            <button type="button" class="mode-box ${lang === 'en' ? 'active' : ''}" data-set-lang="en"><strong>English</strong><span>Layer-Day</span></button>
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:9px;">${escapeHtml(t('fontSizeSection', lang))}</strong>
          <div class="mode-grid-3">
            ${FONT_SIZES.map((s) => {
              const loc = s[lang] || s.ko;
              return `<button type="button" class="mode-box center ${fontSize === s.key ? 'active' : ''}" data-set-size="${s.key}"><strong style="font-size:${samplePx[s.key]}; line-height:1.2;">${loc.sample}</strong><span>${escapeHtml(loc.name)}</span></button>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:9px;">${escapeHtml(t('fontSection', lang))}</strong>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${FONTS.map((f) => {
              const loc = f[lang] || f.ko;
              return `
                <button type="button" class="option-row ${fontKey === f.key ? 'active' : ''}" data-set-font="${f.key}">
                  <div>
                    <strong style="display:block; font-size:var(--fs-body); font-family:${f.family};">${escapeHtml(loc.name)}</strong>
                    <span style="display:block; font-size:var(--fs-xs); color:var(--muted); margin-top:2px;">${escapeHtml(loc.desc)}</span>
                  </div>
                  <strong style="font-size:18px;">${fontKey === f.key ? '✓' : ''}</strong>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:5px;">${escapeHtml(t('storageSection', lang))}</strong>
          <div style="font-size:var(--fs-xs); color:var(--muted);">
            ${lang === 'en'
              ? `${notes.length} room stories · ${deskNotes.length} on desk · ${stats.count} photos (~${mb} MB)`
              : `방 이야기 ${notes.length}편 · 책상 ${deskNotes.length}건 · 사진 ${stats.count}장 (약 ${mb} MB)`}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:var(--fs-sm); display:block; margin-bottom:6px;">${lang === 'en' ? 'Backup & Data' : '백업 · 데이터 관리'}</strong>
          <button type="button" class="menu-row" id="btn-export-full">
            <span class="menu-left">${getIcon('download')}<span>${lang === 'en' ? 'Save Full Backup (Notes + Photos)' : '백업 저장 (글 + 사진)'}</span></span>
            <span>›</span>
          </button>
          <div class="divider"></div>
          <input type="file" id="import-json-input" accept=".json,application/json" hidden />
          <button type="button" class="menu-row" id="btn-import-json">
            <span class="menu-left">${getIcon('upload')}<span>${lang === 'en' ? 'Restore Backup' : '백업 불러오기'}</span></span>
            <span>›</span>
          </button>
          <div class="divider"></div>
          <button type="button" class="menu-row danger" id="btn-reset-all">
            <span class="menu-left">${getIcon('trash')}<span>${lang === 'en' ? 'Reset All Data' : '모든 기록 및 사진 초기화'}</span></span>
            <span>›</span>
          </button>
        </div>

        <div style="text-align:center; font-size:var(--fs-xs); color:var(--muted-2); padding-bottom:4px;">층층노트 · Layer-Day v6.0</div>
      </div>
    </div>`,
    {
      onMount(root) {
        root.querySelectorAll('[data-set-lang]').forEach((b) => b.addEventListener('click', () => { store.setLang(b.dataset.setLang); openSettingsModal(); }));
        root.querySelectorAll('[data-set-size]').forEach((b) => b.addEventListener('click', () => { store.setFontSize(b.dataset.setSize); openSettingsModal(); }));
        root.querySelectorAll('[data-set-font]').forEach((b) => b.addEventListener('click', () => { store.setFont(b.dataset.setFont); openSettingsModal(); }));

        root.querySelector('#btn-export-full')?.addEventListener('click', async () => {
          showToast(lang === 'en' ? 'Packing notes & photos...' : '글과 사진을 함께 묶는 중...', { iconKey: 'photo' });
          const fullJson = await store.exportFullJson();
          const blob = new Blob([fullJson], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `layer-day-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast(lang === 'en' ? 'Backup saved.' : '백업 파일을 내려받았어요.', { iconKey: 'lamp' });
        });

        const importInput = root.querySelector('#import-json-input');
        root.querySelector('#btn-import-json')?.addEventListener('click', () => importInput?.click());
        importInput?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          try {
            await store.importJson(await file.text());
            showToast(lang === 'en' ? 'Backup restored.' : '백업 데이터를 복원했어요.', { iconKey: 'lamp' });
            closeModal();
          } catch {
            showToast(lang === 'en' ? 'Invalid backup file.' : '올바른 층층노트 백업 파일이 아니에요.');
          }
        });

        root.querySelector('#btn-reset-all')?.addEventListener('click', async () => {
          if (window.confirm(t('resetConfirm', lang))) {
            try { localStorage.removeItem('layer_day_daily_checks_v1'); } catch { /* ignore */ }
            await store.resetAll();
            showToast(lang === 'en' ? 'Started fresh.' : '깨끗하게 초기화했어요.');
            closeModal();
          }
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

  preloadIllustrationsIdle();
  renderTabBar();

  store.subscribe(() => {
    renderTabBar();
    if (!isModalOpen() && document.activeElement?.id !== 'lobby-textarea') {
      renderCurrentTab({ preserveScroll: true });
    }
  });

  runAutoCommitCheck();
  renderCurrentTab();
  window.__LAYER_DAY_BOOTED__ = true;
}

init();
