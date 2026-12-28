import { signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { FLOOR_MAP, FLOOR_ORDER_TOWER, detectLang, setLangPref, floorLabel, t as tr } from './config.js';
import { auth, provider, store, currentUser, getLocalDateStr, bindStoreCallbacks, initAuthListener, isFloorEnabled, playDing, esc } from './store.js';
import { renderLobby, renderMind, renderDigital, renderSimpleFloor } from './floors_core.js';
import { renderDecorFloor } from './decor.js';
import { openElevator, openOnboarding, openSettings, openNoteModal, openBookModal } from './modals.js';

const THEME_KEY = 'layer_day_theme';
const darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let curLang = setLangPref(detectLang());
const T = (k) => tr(k, curLang);

const state = {
  floor: '1F',
  decorFloor: '2F',
  decorSlot: 'left',
  selectedDate: getLocalDateStr(),
  showEvForm: false,
  mindSearch: '',
  privacyBlur: false,
  settingsTab: 'spaces',
  ob: null
};

const getThemePref = () => { try { return localStorage.getItem(THEME_KEY) || 'system'; } catch { return 'system'; } };
const resolveTheme = (p = getThemePref()) => p === 'system' ? (darkMq?.matches ? 'dark' : 'light') : p;
function applyTheme(p = getThemePref()) {
  const res = resolveTheme(p);
  document.documentElement.setAttribute('data-theme', res);
  document.getElementById('themeToggleBtn').textContent = res === 'dark' ? '☀️' : '🌙';
}
function setTheme(p) { try { localStorage.setItem(THEME_KEY, p); } catch {} applyTheme(p); }
applyTheme();

function toast(msg) {
  const el = document.getElementById('toastPop');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2100);
}

function setSyncBadge(key, mode = '') {
  const el = document.getElementById('syncStatus');
  el.textContent = T(key);
  el.className = 'sync-pill' + (mode ? ' ' + mode : '');
}

function setLang(code) { curLang = setLangPref(code); ctx.lang = curLang; renderAuth(); render(); }

function renderAuth() {
  const area = document.getElementById('authArea');
  if (currentUser) {
    const nm = esc(currentUser.displayName || currentUser.email?.split('@')[0] || 'User');
    area.innerHTML = `<button class="user-chip" id="logoutBtn" type="button">${nm}</button>`;
    document.getElementById('logoutBtn').onclick = async () => { if (confirm(T('logoutAsk'))) await signOut(auth); };
  } else {
    area.innerHTML = `<button class="btn btn-primary btn-sm" id="loginBtn" type="button">${T('login')}</button>`;
    document.getElementById('loginBtn').onclick = async () => { try { await signInWithPopup(auth, provider); } catch (e) { if (e.code !== 'auth/popup-closed-by-user') alert(e.code); } };
  }
}

function rideElevatorTo(targetFloor) {
  const prevIdx = FLOOR_ORDER_TOWER.indexOf(state.floor);
  const nextIdx = FLOOR_ORDER_TOWER.indexOf(targetFloor);
  const ov = document.getElementById('elevatorOverlay');
  document.getElementById('elevAnimArrow').textContent = nextIdx < prevIdx ? '▲' : '▼';
  document.getElementById('elevAnimFloor').textContent = targetFloor;
  document.getElementById('elevAnimSub').textContent = floorLabel(targetFloor, curLang).name;
  ov.classList.remove('open-doors');
  ov.classList.add('open');
  playDing();
  setTimeout(() => ov.classList.add('open-doors'), 180);
  setTimeout(() => { state.floor = targetFloor; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }, 340);
  setTimeout(() => { ov.classList.remove('open', 'open-doors'); }, 760);
}

function updateShell() {
  document.getElementById('inappBanner').innerHTML = T('inapp');
  document.getElementById('appTitle').textContent = store.config.appTitle || T('appTitle');
  document.getElementById('appSubtitle').textContent = store.config.appSubtitle || T('appSub');
  document.getElementById('coinBadge').textContent = `✦ ${store.decor.coins || 0}`;
  document.getElementById('dropBadge').textContent = `💧 ${store.decor.waterDrops || 0}`;
  document.getElementById('langToggleBtn').textContent = curLang === 'ko' ? 'EN' : '한';
  document.getElementById('bn1F').textContent = T('bn1F');
  document.getElementById('bn2F').textContent = T('bn2F');
  document.getElementById('bnElev').textContent = T('bnElev');
  document.getElementById('bnDecor').textContent = T('bnDecor');
  document.getElementById('bnSet').textContent = T('bnSet');
  document.getElementById('elevModalTitle').textContent = T('elevTitle');
  document.getElementById('settingsModalTitle').textContent = T('setTitle');

  const isDecor = state.floor === 'decor';
  const f = FLOOR_MAP[isDecor ? state.decorFloor : state.floor] || FLOOR_MAP['1F'];
  const info = floorLabel(f.id, curLang);
  document.getElementById('floorIndicator').innerHTML = `
    <div class="floor-badge"><span class="floor-num" style="background:${f.accent};">${f.id}</span><span>${isDecor ? '🛋️ ' + T('bnDecor') : f.icon + ' ' + esc(info.name)}</span></div>
    <button class="btn btn-sm" id="quickElevBtn" type="button">🛗 ${T('bnElev')}</button>
  `;
  document.getElementById('quickElevBtn').onclick = () => openElevator(ctx);
  document.querySelectorAll('#bottomNav .bnav-btn').forEach(b => b.classList.toggle('active', b.dataset.bnav === state.floor));
}

function render() {
  updateShell();
  const main = document.getElementById('appMain');
  if (state.floor === '1F') renderLobby(main, ctx);
  else if (state.floor === '2F') renderMind(main, ctx);
  else if (state.floor === 'B1') renderDigital(main, ctx);
  else if (state.floor === 'decor') renderDecorFloor(main, ctx);
  else renderSimpleFloor(main, ctx, state.floor);
}

const ctx = {
  state, lang: curLang, T, render, setLang, toast, rideElevatorTo,
  openElevator: () => openElevator(ctx),
  openSettings: (t) => openSettings(ctx, t),
  openOnboarding: (r) => openOnboarding(ctx, r),
  openNoteModal: (n, p) => openNoteModal(ctx, n, p),
  openBookModal: (b) => openBookModal(ctx, b)
};

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
if (/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(navigator.userAgent || '')) document.getElementById('inappBanner').style.display = 'block';

document.getElementById('langToggleBtn').onclick = () => setLang(curLang === 'ko' ? 'en' : 'ko');
document.getElementById('themeToggleBtn').onclick = () => setTheme(resolveTheme() === 'dark' ? 'light' : 'dark');
document.getElementById('bottomNav').addEventListener('click', (e) => {
  const b = e.target.closest('.bnav-btn'); if (!b) return;
  const k = b.dataset.bnav;
  if (k === 'elevator') openElevator(ctx);
  else if (k === 'settings') openSettings(ctx, 'spaces');
  else if (k === 'decor') { state.decorFloor = FLOOR_MAP[state.floor] ? state.floor : '2F'; state.floor = 'decor'; render(); }
  else rideElevatorTo(k);
});
['elevatorModal', 'settingsModal', 'editorModal'].forEach(id => {
  const el = document.getElementById(id);
  el.addEventListener('click', (ev) => { if (ev.target === el) el.classList.remove('open'); });
});
document.getElementById('closeElevatorBtn').onclick = () => document.getElementById('elevatorModal').classList.remove('open');
document.getElementById('closeSettingsBtn').onclick = () => document.getElementById('settingsModal').classList.remove('open');
document.getElementById('closeOnboardX').onclick = () => document.getElementById('onboardingModal').classList.remove('open');
document.getElementById('closeEditorBtn').onclick = () => document.getElementById('editorModal').classList.remove('open');

bindStoreCallbacks({ syncBadge: setSyncBadge, remoteUpdate: () => { if (!['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) render(); }, permErr: () => alert(T('permErr')), toast });
initAuthListener(() => { renderAuth(); render(); if (!store.config.onboarded) openOnboarding(ctx, false); });
renderAuth(); render();
if (!store.config.onboarded) openOnboarding(ctx, false);
