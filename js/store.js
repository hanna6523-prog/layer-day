import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteField, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { buildPreset, detectLang, FLOOR_MAP, getPlantStage, itemObj, PET_TYPES, FLOORINGS, WALLPAPERS, t } from './config.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDPTUbknQY_kMc9BgMJ-kZwEhHh3K7ofR0',
  authDomain: 'manna-today-27fb1.firebaseapp.com',
  projectId: 'manna-today-27fb1',
  storageBucket: 'manna-today-27fb1.firebasestorage.app',
  messagingSenderId: '68267614068',
  appId: '1:68267614068:web:48227574c5a97d2ca65621',
  measurementId: 'G-8PBKXD1W48'
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const LOCAL_KEY = 'layer_day_v4';
const LEGACY_V3 = 'layer_day_v3';
const LEGACY_V2 = 'manna_today_cloud_v2';
const DAILY_COIN_CAP = 90;

export const getLocalDateStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const getYM = (ds) => String(ds || getLocalDateStr()).slice(0, 7);
export const parseDateStr = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const shiftDate = (s, delta) => { const d = parseDateStr(s); d.setDate(d.getDate() + delta); return getLocalDateStr(d); };
export const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const genId = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

export function playDing() {
  if (!store.config.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.36);
  } catch {}
}

export function calcDDay(targetDateStr) {
  if (!targetDateStr) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((parseDateStr(targetDateStr) - today) / 86400000);
  if (diff === 0) return { diff, label: 'D-Day' };
  if (diff > 0) return { diff, label: `D-${diff}` };
  return { diff, label: `D+${Math.abs(diff)}` };
}

export function buildGoogleCalendarUrl(ev) {
  const d = (ev.date || getLocalDateStr()).replace(/-/g, '');
  const nextD = shiftDate(ev.date || getLocalDateStr(), 1).replace(/-/g, '');
  const params = new URLSearchParams({ action: 'TEMPLATE', text: ev.title || 'LayerDay', dates: `${d}/${nextD}`, details: ev.memo || '' });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadICS(ev) {
  const d = (ev.date || getLocalDateStr()).replace(/-/g, '');
  const nextD = shiftDate(ev.date || getLocalDateStr(), 1).replace(/-/g, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${nextD}`, `SUMMARY:${ev.title}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = `layerday_${d}.ics`;
  a.click();
}

export function createEmptyStore(lang = detectLang()) {
  const base = buildPreset('minimal', 'mind', [], lang);
  return { schemaVersion: 4, updatedAt: 0, ...base, daysByMonth: {}, notesByMonth: {}, books: {} };
}

function normalizeDecor(rawDecor, baseDecor) {
  const d = { ...baseDecor, ...(rawDecor || {}) };
  d.counts = { ...baseDecor.counts, ...(rawDecor?.counts || {}) };
  d.claimedBoxes = { ...(rawDecor?.claimedBoxes || {}) };
  d.bonusClaims = { ...(rawDecor?.bonusClaims || {}) };
  d.unlockedItems = Array.from(new Set([...(baseDecor.unlockedItems || []), ...(rawDecor?.unlockedItems || [])]));
  d.unlockedWalls = Array.from(new Set([...(baseDecor.unlockedWalls || []), ...(rawDecor?.unlockedWalls || [])]));
  d.unlockedFloors = Array.from(new Set([...(baseDecor.unlockedFloors || []), ...(rawDecor?.unlockedFloors || [])]));
  d.unlockedPets = Array.from(new Set([...(baseDecor.unlockedPets || []), ...(rawDecor?.unlockedPets || [])]));
  d.plants = { ...baseDecor.plants, ...(rawDecor?.plants || {}) };
  d.activePetByFloor = { ...baseDecor.activePetByFloor, ...(rawDecor?.activePetByFloor || {}) };
  d.rooms = { ...baseDecor.rooms };
  Object.entries(rawDecor?.rooms || {}).forEach(([fid, rm]) => {
    d.rooms[fid] = { ...(baseDecor.rooms[fid] || {}), ...rm, slots: { ...(baseDecor.rooms[fid]?.slots || {}), ...(rm?.slots || {}) }, presets: rm?.presets || [] };
  });
  return d;
}

export function normalizeConfigPayload(raw) {
  const base = createEmptyStore(detectLang());
  if (!raw || typeof raw !== 'object') return base;
  const cfg = { ...base.config, ...(raw.config || {}) };
  const enabled = new Set(Array.isArray(cfg.enabledFloors) ? cfg.enabledFloors : ['1F', '2F']);
  enabled.add('1F'); enabled.add('2F');
  cfg.enabledFloors = Array.from(enabled).filter(id => FLOOR_MAP[id]);
  cfg.enabledChips = { ...base.config.enabledChips, ...(cfg.enabledChips || {}) };
  cfg.children = Array.isArray(cfg.children) ? cfg.children : [];
  cfg.hasChildren = cfg.children.length > 0 || Boolean(cfg.hasChildren);
  return {
    schemaVersion: 4,
    updatedAt: Number(raw.updatedAt || 0),
    config: cfg,
    routines: Array.isArray(raw.routines) ? raw.routines : base.routines,
    digitalRules: raw.digitalRules || base.digitalRules,
    events: Array.isArray(raw.events) ? raw.events : [],
    decor: normalizeDecor(raw.decor, base.decor)
  };
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY) || localStorage.getItem(LEGACY_V3);
    if (raw) {
      const parsed = JSON.parse(raw);
      const norm = normalizeConfigPayload(parsed);
      return { ...norm, daysByMonth: parsed.daysByMonth || {}, notesByMonth: parsed.notesByMonth || {}, books: parsed.books || {} };
    }
    const leg2 = localStorage.getItem(LEGACY_V2);
    if (leg2) {
      const p = JSON.parse(leg2);
      const base = createEmptyStore(detectLang());
      base.config.onboarded = true;
      base.books = Array.isArray(p.books) ? Object.fromEntries(p.books.map(b => [b.id || genId('bk'), b])) : {};
      return base;
    }
  } catch {}
  return createEmptyStore(detectLang());
}

export let store = loadLocal();
export let currentUser = null;
const loadedMonths = new Set();
let unsubConfig = null;
let onSyncBadge = () => {}, onRemoteUpdate = () => {}, onPermErr = () => {}, onToast = () => {};
let cfgTimer = null;

export function bindStoreCallbacks({ syncBadge, remoteUpdate, permErr, toast }) {
  if (syncBadge) onSyncBadge = syncBadge;
  if (remoteUpdate) onRemoteUpdate = remoteUpdate;
  if (permErr) onPermErr = permErr;
  if (toast) onToast = toast;
}

export function persistLocal() { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(store)); } catch {} }

export function getDayRec(dateStr) {
  const ym = getYM(dateStr);
  if (!store.daysByMonth[ym]) store.daysByMonth[ym] = {};
  if (!store.daysByMonth[ym][dateStr]) {
    store.daysByMonth[ym][dateStr] = {
      wordOfDay: '', weather: 'sun', restDay: false, walkTier: 0,
      checks: {}, kidChecks: {}, todos: [],
      digitalLog: { bedtimeOk: null, usageMin: {}, altDone: [] }
    };
  }
  const r = store.daysByMonth[ym][dateStr];
  r.checks = r.checks || {};
  r.kidChecks = r.kidChecks || {};
  r.todos = r.todos || [];
  r.digitalLog = r.digitalLog || { bedtimeOk: null, usageMin: {}, altDone: [] };
  return r;
}

export function grantCoins(amount, dateStr = getLocalDateStr()) {
  const d = store.decor;
  if (d.dailyCoinDate !== dateStr) { d.dailyCoinDate = dateStr; d.dailyEarnedCoins = 0; }
  const left = Math.max(0, DAILY_COIN_CAP - d.dailyEarnedCoins);
  const actual = Math.min(amount, left);
  if (actual > 0) { d.coins += actual; d.dailyEarnedCoins += actual; }
  return actual;
}

export function getHealthAxesStatus(dateStr) {
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const body = (rec.walkTier || 0) > 0 || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && (store.routines.find(r => r.id === id)?.floorId === '4F'));
  const hasNote = Object.values(store.notesByMonth[ym] || {}).some(n => n.date === dateStr);
  const mind = hasNote || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && (store.routines.find(r => r.id === id)?.floorId === '2F'));
  const rest = rec.restDay || rec.digitalLog.bedtimeOk === 'O' || (rec.digitalLog.altDone || []).length > 0;
  return { body, mind, rest, count: [body, mind, rest].filter(Boolean).length };
}

export function rewardHabitAction({ floorId, kind, dateStr = getLocalDateStr() }) {
  const d = store.decor;
  const key = `${dateStr}:${kind}:${floorId || 'any'}`;
  if (d.bonusClaims[key]) return;
  d.bonusClaims[key] = true;
  d.counts[floorId] = (d.counts[floorId] || 0) + 1;
  d.waterDrops = (d.waterDrops || 0) + 1;
  const baseCoin = kind === 'reading_quote' || kind === 'bedtime_ok' ? 15 : kind === 'reading' || kind === 'detox' ? 10 : 6;
  const got = grantCoins(baseCoin, dateStr);
  if (got > 0) onToast(`✦ +${got} · 💧 +1`);
}

export function claimBox(dateStr, tier) {
  const d = store.decor;
  const k = `${dateStr}:box${tier}`;
  if (d.claimedBoxes[k]) return null;
  const status = getHealthAxesStatus(dateStr);
  const unlocked = (tier === 1 && ((getDayRec(dateStr).wordOfDay || '').trim() || status.count >= 1))
    || (tier === 2 && status.count >= 2)
    || (tier === 3 && status.count >= 3);
  if (!unlocked) return null;
  d.claimedBoxes[k] = true;
  const pool = DECOR_ITEMS.filter(it => !it.starter && !d.unlockedItems.includes(it.id));
  let rewardText = '';
  if (tier === 3 && pool.length) {
    const picked = pool[Math.floor(Math.random() * pool.length)];
    d.unlockedItems.push(picked.id);
    rewardText = picked.ko;
  } else {
    const got = grantCoins(tier === 1 ? 10 : 18, dateStr);
    rewardText = `✦ +${got}`;
  }
  playDing();
  saveConfig({ immediate: true });
  return rewardText;
}

export function waterPlant(floorId, dateStr = getLocalDateStr()) {
  const d = store.decor;
  if ((d.waterDrops || 0) <= 0) return false;
  d.waterDrops -= 1;
  if (!d.plants[floorId]) d.plants[floorId] = { type: 'monstera', water: 0 };
  d.plants[floorId].water += 1;
  const st = getPlantStage(d.plants[floorId].water);
  playDing();
  saveConfig({ immediate: true });
  onToast(`💧 ${st.icon} ${st.ko}`);
  return true;
}

export function buyDecorItem(kind, id) {
  const d = store.decor;
  let price = 0;
  if (kind === 'item') { const it = itemObj(id); if (!it || d.unlockedItems.includes(id)) return false; price = it.price; if (d.coins < price) return false; d.coins -= price; d.unlockedItems.push(id); }
  else if (kind === 'wall') { const w = WALLPAPERS.find(x => x.id === id); if (!w || d.unlockedWalls.includes(id)) return false; price = w.price; if (d.coins < price) return false; d.coins -= price; d.unlockedWalls.push(id); }
  else if (kind === 'floor') { const f = FLOORINGS.find(x => x.id === id); if (!f || d.unlockedFloors.includes(id)) return false; price = f.price; if (d.coins < price) return false; d.coins -= price; d.unlockedFloors.push(id); }
  else if (kind === 'pet') { const p = PET_TYPES.find(x => x.id === id); if (!p || d.unlockedPets.includes(id)) return false; price = p.price; if (d.coins < price) return false; d.coins -= price; d.unlockedPets.push(id); }
  playDing();
  saveConfig({ immediate: true });
  return true;
}

export function countOpenedDays(ym) {
  const map = store.daysByMonth[ym] || {};
  const notes = store.notesByMonth[ym] || {};
  const set = new Set();
  Object.entries(map).forEach(([ds, r]) => {
    if ((r.wordOfDay || '').trim() || r.restDay || (r.walkTier || 0) > 0 || Object.values(r.checks || {}).some(Boolean) || (r.todos || []).some(t => t.done)) set.add(ds);
  });
  Object.values(notes).forEach(n => { if (n?.date?.startsWith(ym)) set.add(n.date); });
  return set.size;
}

export function saveConfig({ immediate = false } = {}) {
  store.updatedAt = Date.now(); persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(async () => {
    try {
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify({
        schemaVersion: 4, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, events: store.events, decor: store.decor
      })));
      onSyncBadge('synced', 'ok');
    } catch (e) { console.error(e); onSyncBadge('syncErr', 'busy'); if (e.code === 'permission-denied') onPermErr(); }
  }, immediate ? 40 : 450);
}

export async function saveDay(dateStr) {
  const ym = getYM(dateStr);
  const rec = getDayRec(dateStr);
  rec.updatedAt = Date.now(); store.updatedAt = Date.now(); persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  try {
    await setDoc(doc(db, 'users', currentUser.uid, 'days', ym), { items: { [dateStr]: JSON.parse(JSON.stringify(rec)) }, updatedAt: Date.now() }, { merge: true });
    onSyncBadge('synced', 'ok');
  } catch (e) { console.error(e); onSyncBadge('syncErr', 'busy'); }
}

export async function saveNote(note, oldDate = null) {
  const ym = getYM(note.date);
  note.updatedAt = Date.now();
  if (oldDate && getYM(oldDate) !== ym) await deleteNote(note.id, oldDate);
  if (!store.notesByMonth[ym]) store.notesByMonth[ym] = {};
  store.notesByMonth[ym][note.id] = note;
  rewardHabitAction({ floorId: '2F', kind: note.verseOrQuote ? 'reading_quote' : 'reading', dateStr: note.date });
  saveConfig({ immediate: true });
  if (!currentUser) return;
  try { await setDoc(doc(db, 'users', currentUser.uid, 'mind_notes', ym), { items: { [note.id]: JSON.parse(JSON.stringify(note)) }, updatedAt: Date.now() }, { merge: true }); } catch (e) { console.error(e); }
}

export async function deleteNote(noteId, dateStr) {
  const ym = getYM(dateStr);
  if (store.notesByMonth[ym]) delete store.notesByMonth[ym][noteId];
  persistLocal();
  if (!currentUser) return;
  try { await updateDoc(doc(db, 'users', currentUser.uid, 'mind_notes', ym), { [`items.${noteId}`]: deleteField() }); } catch {}
}

export async function saveBook(book) {
  book.updatedAt = Date.now(); store.books[book.id] = book; persistLocal();
  if (book.status === 'done') grantCoins(25, getLocalDateStr());
  saveConfig({ immediate: true });
  if (!currentUser) return;
  try { await setDoc(doc(db, 'users', currentUser.uid, 'library', 'books'), { items: { [book.id]: JSON.parse(JSON.stringify(book)) } }, { merge: true }); } catch {}
}

export async function deleteBook(bookId) {
  delete store.books[bookId]; persistLocal();
  if (!currentUser) return;
  try { await updateDoc(doc(db, 'users', currentUser.uid, 'library', 'books'), { [`items.${bookId}`]: deleteField() }); } catch {}
}

export async function ensureMonthLoaded(ym) {
  if (!currentUser || loadedMonths.has(ym)) return;
  loadedMonths.add(ym);
  try {
    const [dSnap, nSnap] = await Promise.all([getDoc(doc(db, 'users', currentUser.uid, 'days', ym)), getDoc(doc(db, 'users', currentUser.uid, 'mind_notes', ym))]);
    if (dSnap.exists()) store.daysByMonth[ym] = { ...(store.daysByMonth[ym] || {}), ...(dSnap.data().items || {}) };
    if (nSnap.exists()) store.notesByMonth[ym] = { ...(store.notesByMonth[ym] || {}), ...(nSnap.data().items || {}) };
    persistLocal(); onRemoteUpdate();
  } catch { loadedMonths.delete(ym); }
}

export function initAuthListener(onAuthReady) {
  onAuthStateChanged(auth, async (user) => {
    if (unsubConfig) { unsubConfig(); unsubConfig = null; }
    currentUser = user; loadedMonths.clear();
    if (!user) { onSyncBadge('localSave'); onAuthReady(null); return; }
    onSyncBadge('loading', 'busy');
    const cfgRef = doc(db, 'users', user.uid, 'core', 'config');
    try {
      const snap = await getDoc(cfgRef);
      if (snap.exists()) {
        const remote = normalizeConfigPayload(snap.data());
        if (!store.config.onboarded || remote.updatedAt >= store.updatedAt) Object.assign(store, remote);
      }
      const bkSnap = await getDoc(doc(db, 'users', user.uid, 'library', 'books'));
      if (bkSnap.exists()) store.books = { ...(store.books || {}), ...(bkSnap.data().items || {}) };
      const curYM = getYM(getLocalDateStr());
      await ensureMonthLoaded(curYM);
      persistLocal(); onSyncBadge('synced', 'ok'); onAuthReady(user);
      unsubConfig = onSnapshot(cfgRef, (s) => {
        if (!s.exists() || s.metadata.hasPendingWrites) return;
        const r = normalizeConfigPayload(s.data());
        if (r.updatedAt > store.updatedAt) { Object.assign(store, r); persistLocal(); onRemoteUpdate(); }
      });
    } catch (e) { console.error(e); onSyncBadge('syncErr', 'busy'); onAuthReady(user); }
  });
}

export const isFloorEnabled = (id) => id === '1F' || id === '2F' || (store.config.enabledFloors || []).includes(id);
export const isChipEnabled = (fid, cid) => !(store.config.enabledChips?.[fid]) || store.config.enabledChips[fid].includes(cid);
