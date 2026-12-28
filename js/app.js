import { signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { FLOOR_MAP, detectLang, setLangPref, floorLabel, t as tr } from './config.js';
import { auth, provider, store, currentUser, getLocalDateStr, bindStoreCallbacks, initAuthListener, isFloorEnabled, esc } from './store.js';
import { renderLobby, renderMind, renderDigital, renderSimpleFloor } from './floors_core.js';
import { openElevator, openOnboarding, openSettings, openNoteModal, openBookModal } from './modals.js';

const THEME_KEY = 'layer_day_theme';
const darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let deferredPrompt = null;
let curLang = setLangPref(detectLang());
const T = (k) => tr(k, curLang);

const state = {
  floor: '1F',
  selectedDate: getLocalDateStr(),
  showEvForm: false,
  mindTagFilter: 'all',
  mindSearch: '',
  showAllBooks: false,
  privacyBlur: Boolean(store.config.privacyBlurDefault),
  simpleChipFilter: {},
  settingsTab: 'spaces',
  expandedFloors: new Set(['2F']),
  rtManageFloor: '2F',
  ob: null
};

const getThemePref = () => {
  try {
    const v = localStorage.getItem(THEME_KEY) || localStorage.getItem('manna_today_theme');
    return (v === 'light' || v === 'dark' || v === 'system') ? v : 'system';
  } catch { return 'system'; }
};
const resolveTheme = (pref = getThemePref()) =>
  pref === 'system' ? (darkMq && darkMq.matches ? 'dark' : 'light') : pref;
function applyTheme(pref = getThemePref()) {
  const res = resolveTheme(pref);
  document.documentElement.setAttribute('data-theme', res);
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.setAttribute('content', res === 'dark' ? '#1B1815' : '#F8F5EF');
  document.getElementById('themeToggleBtn').textContent = res === 'dark' ? '☀️' : '🌙';
}
function setTheme(pref) { try { localStorage.setItem(THEME_KEY, pref); } catch {} applyTheme(pref); }

if (darkMq && darkMq.addEventListener) {
  darkMq.addEventListener('change', () => { if (getThemePref() === 'system') applyTheme('system'); });
}
applyTheme();

function setSyncBadge(key, mode = '') {
  const el = document.getElementById('syncStatus');
  el.textContent = T(key);
  el.className = 'sync-pill' + (mode ? ' ' + mode : '');
}

const DEFAULT_TITLES = new Set(['층층일기', 'LayerDay']);
const DEFAULT_SUBS = new Set(['오늘을 만나, 한 층씩 열리는 하루', 'Open your day, layer by layer']);

function setLang(code) {
  curLang = setLangPref(code);
  ctx.lang = curLang;
  if (DEFAULT_TITLES.has(store.config.appTitle)) store.config.appTitle = T('appTitle');
  if (DEFAULT_SUBS.has(store.config.appSubtitle)) store.config.appSubtitle = T('appSub');
  renderAuth();
  render();
}
const toggleLang = () => setLang(curLang === 'ko' ? 'en' : 'ko');

function renderAuth() {
  const area = document.getElementById('authArea');
  if (currentUser) {
    const nm = esc(currentUser.displayName || currentUser.email?.split('@')[0] || 'User');
    const av = currentUser.photoURL ? `<img class="user-avatar" src="${esc(currentUser.photoURL)}" alt="" referrerpolicy="no-referrer" />` : `<span class="user-avatar">👤</span>`;
    area.innerHTML = `<button class="user-chip" id="logoutBtn" type="button">${av}<span>${nm}</span></button>`;
    document.getElementById('logoutBtn').onclick = async () => { if (confirm(`${nm} — ${T('logoutAsk')}`)) await signOut(auth); };
  } else {
    area.innerHTML = `<button class="btn btn-primary btn-sm" id="loginBtn" type="button">${T('login')}</button>`;
    document.getElementById('loginBtn').onclick = async () => {
      try { await signInWithPopup(auth, provider); } catch (err) {
        if (err.code !== 'auth/popup-closed-by-user') alert('Login failed: ' + err.code);
      }
    };
  }
}

function updateShell() {
  document.getElementById('inappBanner').innerHTML = T('inapp');
  document.getElementById('appTitle').textContent = store.config.appTitle || T('appTitle');
  document.getElementById('appSubtitle').textContent = store.config.appSubtitle || T('appSub');
  document.title = store.config.appTitle || T('appTitle');
  document.getElementById('langToggleBtn').textContent = curLang === 'ko' ? 'EN' : '한';
  document.getElementById('bn1F').textContent = T('bn1F');
  document.getElementById('bn2F').textContent = T('bn2F');
  document.getElementById('bnElev').textContent = T('bnElev');
  document.getElementById('bnSet').textContent = T('bnSet');
  document.getElementById('elevModalTitle').textContent = T('elevTitle');
  document.getElementById('settingsModalTitle').textContent = T('setTitle');
  document.getElementById('obModalTitle').textContent = T('obTitle');
  ['closeElevatorBtn', 'closeSettingsBtn', 'closeOnboardX', 'closeEditorBtn'].forEach(id => {
    document.getElementById(id).textContent = T('close');
  });

  if (!isFloorEnabled(state.floor)) state.floor = '1F';
  const f = FLOOR_MAP[state.floor] || FLOOR_MAP['1F'];
  const info = floorLabel(f.id, curLang);
  document.documentElement.style.setProperty('--accent', f.accent);
  document.getElementById('floorIndicator').innerHTML = `
    <div class="floor-badge">
      <span class="floor-num" style="background:${f.accent};">${f.id}</span>
      <span>${f.icon} ${esc(info.name)}</span>
    </div>
    <button class="btn btn-sm" id="quickElevBtn" type="button">🛗 ${T('bnElev')}</button>
  `;
  document.getElementById('quickElevBtn').onclick = () => openElevator(ctx);

  document.querySelectorAll('#bottomNav .bnav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.bnav === state.floor);
  });
  if (!currentUser) setSyncBadge('localSave');
}

function render() {
  updateShell();
  const main = document.getElementById('appMain');
  if (state.floor === '1F') renderLobby(main, ctx);
  else if (state.floor === '2F') renderMind(main, ctx);
  else if (state.floor === 'B1') renderDigital(main, ctx);
  else renderSimpleFloor(main, ctx, state.floor);
}

const ctx = {
  state, lang: curLang, T, render, setLang, toggleLang,
  getThemePref, setTheme,
  openElevator: () => openElevator(ctx),
  openSettings: (tab) => openSettings(ctx, tab),
  openOnboarding: (reset) => openOnboarding(ctx, reset),
  openNoteModal: (n, preset) => openNoteModal(ctx, n, preset),
  openBookModal: (b) => openBookModal(ctx, b),
  hasInstallPrompt: () => Boolean(deferredPrompt),
  triggerInstall: async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
  }
};

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
if (/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(navigator.userAgent || '')) {
  document.getElementById('inappBanner').style.display = 'block';
}

document.getElementById('langToggleBtn').onclick = toggleLang;
document.getElementById('themeToggleBtn').onclick = () => setTheme(resolveTheme() === 'dark' ? 'light' : 'dark');
document.getElementById('bottomNav').addEventListener('click', (e) => {
  const b = e.target.closest('.bnav-btn');
  if (!b) return;
  const k = b.dataset.bnav;
  if (k === 'elevator') openElevator(ctx);
  else if (k === 'settings') openSettings(ctx, 'spaces');
  else { state.floor = k; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
});

['elevatorModal', 'settingsModal', 'editorModal'].forEach(id => {
  document.getElementById(id).addEventListener('click', (e) => {
    if (e.target.id === id) document.getElementById(id).classList.remove('open');
  });
});
document.getElementById('closeElevatorBtn').onclick = () => document.getElementById('elevatorModal').classList.remove('open');
document.getElementById('closeSettingsBtn').onclick = () => document.getElementById('settingsModal').classList.remove('open');
document.getElementById('closeOnboardX').onclick = () => document.getElementById('onboardingModal').classList.remove('open');
document.getElementById('closeEditorBtn').onclick = () => document.getElementById('editorModal').classList.remove('open');

let permAlerted = false;
bindStoreCallbacks({
  syncBadge: setSyncBadge,
  remoteUpdate: () => {
    const a = document.activeElement;
    if (!(a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT'))) render();
  },
  permErr: () => {
    if (!permAlerted) { permAlerted = true; alert(T('permErr')); }
  }
});

initAuthListener(() => {
  renderAuth();
  render();
  if (!store.config.onboarded) openOnboarding(ctx, false);
});

renderAuth();
render();
if (!store.config.onboarded) openOnboarding(ctx, false);
