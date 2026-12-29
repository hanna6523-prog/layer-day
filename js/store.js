import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { DECOR_ITEMS, FLOORINGS, PET_TYPES, WALLPAPERS, buildPreset, detectLang, getPlantStage, itemObj } from './config.js';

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

const LOCAL_KEY = 'layer_day_v5';
const DAILY_COIN_CAP = 120;

export const getLocalDateStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const getYM = (ds) => String(ds || getLocalDateStr()).slice(0, 7);
export const parseDateStr = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const shiftDate = (s, delta) => { const d = parseDateStr(s); d.setDate(d.getDate() + delta); return getLocalDateStr(d); };
export const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const genId = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

export function playDing() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC(); const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
    g.gain.setValueAtTime(0.08, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.36);
  } catch {}
}

export function createEmptyStore(lang = detectLang()) {
  return { schemaVersion: 5, updatedAt: 0, ...buildPreset('family', 'mind', [], lang), daysByMonth: {}, notesByMonth: {}, books: {} };
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const base = createEmptyStore(detectLang());
      const mergedUnlocked = Array.from(new Set([...(base.decor.unlockedItems || []), ...(p.decor?.unlockedItems || [])]));
      return {
        ...base, ...p,
        config: { ...base.config, ...(p.config || {}) },
        decor: {
          ...base.decor, ...(p.decor || {}),
          unlockedItems: mergedUnlocked,
          rooms: { ...base.decor.rooms, ...(p.decor?.rooms || {}) },
          claimedBoxes: p.decor?.claimedBoxes || {},
          bonusClaims: p.decor?.bonusClaims || {}
        },
        daysByMonth: p.daysByMonth || {}, notesByMonth: p.notesByMonth || {}, books: p.books || {}
      };
    }
  } catch {}
  return createEmptyStore(detectLang());
}

export let store = loadLocal();
export let currentUser = null;
let onSyncBadge = () => {}, onRemoteUpdate = () => {}, onToast = () => {};
let cfgTimer = null;

export function bindStoreCallbacks({ syncBadge, remoteUpdate, toast }) {
  if (syncBadge) onSyncBadge = syncBadge;
  if (remoteUpdate) onRemoteUpdate = remoteUpdate;
  if (toast) onToast = toast;
}

export function persistLocal() { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(store)); } catch {} }

export function getDayRec(dateStr) {
  const ym = getYM(dateStr);
  if (!store.daysByMonth[ym]) store.daysByMonth[ym] = {};
  if (!store.daysByMonth[ym][dateStr]) {
    store.daysByMonth[ym][dateStr] = {
      wordOfDay: '', oneThing: '', studyQuestion: '', recallNote: '', studyMood: '', dreamTicket: '',
      weather: 'sun', restDay: false, walkTier: 0, noCompare: false,
      checks: {}, kidChecks: {}, kidQuestions: {}, todos: [],
      digitalLog: { bedtimeOk: null, altDone: [] }
    };
  }
  const r = store.daysByMonth[ym][dateStr];
  r.checks = r.checks || {}; r.kidChecks = r.kidChecks || {}; r.kidQuestions = r.kidQuestions || {};
  r.todos = r.todos || []; r.digitalLog = r.digitalLog || { bedtimeOk: null, altDone: [] };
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
  const body = (rec.walkTier || 0) > 0 || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === id)?.floorId === '3F');
  const hasNote = Object.values(store.notesByMonth[ym] || {}).some(n => n.date === dateStr);
  const mind = hasNote || rec.noCompare || Boolean((rec.recallNote || '').trim()) || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === id)?.floorId === '2F');
  const rest = rec.restDay || rec.digitalLog.bedtimeOk === 'O' || (rec.digitalLog.altDone || []).length > 0 || Boolean((rec.dreamTicket || '').trim());
  return { body, mind, rest, count: [body, mind, rest].filter(Boolean).length };
}

export function rewardHabitAction({ floorId, kind, dateStr = getLocalDateStr() }) {
  const d = store.decor;
  const key = `${dateStr}:${kind}:${floorId || 'any'}`;
  if (d.bonusClaims[key]) return;
  d.bonusClaims[key] = true;
  d.counts[floorId] = (d.counts[floorId] || 0) + 1;
  d.waterDrops = (d.waterDrops || 0) + 1;
  const amt = (kind === 'reading_quote' || kind === 'bedtime_ok' || kind === 'deep_question' || kind === 'recall') ? 15 : 10;
  const got = grantCoins(amt, dateStr);
  if (got > 0) onToast(`✦ +${got} · 💧 +1`);
}

export function claimBox(dateStr, tier) {
  const d = store.decor;
  const k = `${dateStr}:box${tier}`;
  if (d.claimedBoxes[k]) return null;
  const status = getHealthAxesStatus(dateStr);
  const rec = getDayRec(dateStr);
  const unlocked = (tier === 1 && (Boolean((rec.wordOfDay || '').trim()) || Boolean((rec.oneThing || '').trim()) || status.count >= 1))
    || (tier === 2 && status.count >= 2)
    || (tier === 3 && status.count >= 3);
  if (!unlocked) return null;

  d.claimedBoxes[k] = true;
  const locked = DECOR_ITEMS.filter(it => !d.unlockedItems.includes(it.id));
  playDing();
  if ((tier === 3 || (tier === 1 && locked.length > 0)) && locked.length > 0) {
    const picked = locked[Math.floor(Math.random() * locked.length)];
    d.unlockedItems.push(picked.id);
    saveConfig({ immediate: true });
    return { type: 'item', item: picked, coins: 0 };
  }
  const got = grantCoins(tier === 1 ? 15 : 25, dateStr);
  saveConfig({ immediate: true });
  return { type: 'coins', coins: got, item: null };
}

export function waterPlant(floorId) {
  const d = store.decor;
  if ((d.waterDrops || 0) <= 0) return null;
  d.waterDrops -= 1;
  if (!d.plants[floorId]) d.plants[floorId] = { type: 'monstera', water: 0 };
  d.plants[floorId].water += 1;
  const st = getPlantStage(d.plants[floorId].water);
  playDing(); saveConfig({ immediate: true });
  onToast(`💧 ${st.icon} ${st.ko}`);
  return st;
}

export function buyDecorItem(kind, id) {
  const d = store.decor;
  if (kind === 'item') { const it = itemObj(id); if (!it || d.unlockedItems.includes(id) || d.coins < it.price) return false; d.coins -= it.price; d.unlockedItems.push(id); }
  else if (kind === 'wall') { const w = WALLPAPERS.find(x => x.id === id); if (!w || d.unlockedWalls.includes(id) || d.coins < w.price) return false; d.coins -= w.price; d.unlockedWalls.push(id); }
  else if (kind === 'floor') { const f = FLOORINGS.find(x => x.id === id); if (!f || d.unlockedFloors.includes(id) || d.coins < f.price) return false; d.coins -= f.price; d.unlockedFloors.push(id); }
  else if (kind === 'pet') { const p = PET_TYPES.find(x => x.id === id); if (!p || d.unlockedPets.includes(id) || d.coins < p.price) return false; d.coins -= p.price; d.unlockedPets.push(id); }
  playDing(); saveConfig({ immediate: true });
  return true;
}

export function countOpenedDays(ym) {
  const map = store.daysByMonth[ym] || {}; const notes = store.notesByMonth[ym] || {}; const set = new Set();
  Object.entries(map).forEach(([ds, r]) => { if ((r.wordOfDay || '').trim() || (r.oneThing || '').trim() || r.restDay || (r.walkTier || 0) > 0 || Object.values(r.checks || {}).some(Boolean)) set.add(ds); });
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
        schemaVersion: 5, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, events: store.events, decor: store.decor
      })));
      onSyncBadge('synced', 'ok');
    } catch (e) { console.error(e); onSyncBadge('syncErr', 'busy'); }
  }, immediate ? 40 : 450);
}

export async function saveDay(dateStr) {
  const ym = getYM(dateStr); const rec = getDayRec(dateStr);
  rec.updatedAt = Date.now(); store.updatedAt = Date.now(); persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  try { await setDoc(doc(db, 'users', currentUser.uid, 'days', ym), { items: { [dateStr]: JSON.parse(JSON.stringify(rec)) }, updatedAt: Date.now() }, { merge: true }); onSyncBadge('synced', 'ok'); } catch { onSyncBadge('syncErr', 'busy'); }
}

export async function saveNote(note, oldDate = null) {
  const ym = getYM(note.date); note.updatedAt = Date.now();
  if (oldDate && getYM(oldDate) !== ym) await deleteNote(note.id, oldDate);
  if (!store.notesByMonth[ym]) store.notesByMonth[ym] = {};
  store.notesByMonth[ym][note.id] = note;
  rewardHabitAction({ floorId: '2F', kind: note.verseOrQuote ? 'reading_quote' : 'reading', dateStr: note.date });
  saveConfig({ immediate: true });
  if (!currentUser) return;
  try { await setDoc(doc(db, 'users', currentUser.uid, 'mind_notes', ym), { items: { [note.id]: JSON.parse(JSON.stringify(note)) } }, { merge: true }); } catch {}
}

export async function deleteNote(noteId, dateStr) {
  const ym = getYM(dateStr); if (store.notesByMonth[ym]) delete store.notesByMonth[ym][noteId]; persistLocal();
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

export function initAuthListener(onAuthReady) {
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (!user) { onSyncBadge('localSave'); onAuthReady(null); return; }
    onSyncBadge('loading', 'busy');
    try {
      const snap = await getDoc(doc(db, 'users', user.uid, 'core', 'config'));
      if (snap.exists() && snap.data().updatedAt >= store.updatedAt) Object.assign(store, snap.data());
      const bk = await getDoc(doc(db, 'users', user.uid, 'library', 'books'));
      if (bk.exists()) store.books = { ...(store.books || {}), ...(bk.data().items || {}) };
      persistLocal(); onSyncBadge('synced', 'ok'); onAuthReady(user);
    } catch { onSyncBadge('syncErr', 'busy'); onAuthReady(user); }
  });
}

export const isFloorEnabled = (id) => id === '1F' || id === '2F' || (store.config.enabledFloors || []).includes(id);
