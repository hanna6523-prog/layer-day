import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  DECOR_ITEMS, DEFAULT_HOME_TIPS, DEFAULT_ROUTINES_BY_FLOOR, FLOOR_ORDER, PET_TYPES,
  ROOF_ITEMS, buildPreset, getPlantStage, itemObj, makeDefaultRoom, roofItemObj
} from './config.js';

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

const LOCAL_KEY = 'layer_day_v7';
const DAILY_COIN_CAP = 150;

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
    g.gain.setValueAtTime(0.07, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.34);
    osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.35);
  } catch {}
}

// 구버전 고정 slots → 자유 드래그 placed 배열 자동 변환
function migrateRoomPlaced(floorId, roomObj, plantsMap, petsMap) {
  if (Array.isArray(roomObj?.placed)) return roomObj;
  const fresh = makeDefaultRoom(floorId);
  if (!roomObj?.slots) return { mood: roomObj?.mood || fresh.mood, placed: fresh.placed };

  const zoneCoords = {
    rug: { x: 50, y: 15, z: 1 },
    large: { x: 63, y: 33, z: 2 },
    sub: { x: 37, y: 31, z: 3 },
    center: { x: 50, y: 20, z: 4 },
    lamp: { x: 75, y: 28, z: 5 },
    ceiling: { x: 50, y: 66, z: 6 },
    wallL: { x: 31, y: 52, z: 2 },
    wallR: { x: 72, y: 54, z: 2 }
  };
  const placed = [];
  Object.entries(roomObj.slots).forEach(([zone, val]) => {
    if (!val?.itemId) return;
    const c = zoneCoords[zone] || { x: 50, y: 25, z: 3 };
    placed.push({ id: genId('ob'), kind: 'item', itemId: val.itemId, x: c.x, y: c.y, scale: 1.0, flip: Boolean(val.flip), z: c.z });
  });
  if (plantsMap?.[floorId]) placed.push({ id: genId('pl'), kind: 'plant', itemId: plantsMap[floorId].type || 'monstera', x: 30, y: 24, scale: 0.95, flip: false, z: 5 });
  if (petsMap?.[floorId]) placed.push({ id: genId('pt'), kind: 'pet', itemId: petsMap[floorId], x: 62, y: 15, scale: 0.95, flip: false, z: 6 });
  return { mood: roomObj.mood || null, placed: placed.length ? placed : fresh.placed };
}

export function createEmptyStore() {
  return { schemaVersion: 7, updatedAt: 0, ...buildPreset(), daysByMonth: {}, notesByMonth: {}, books: {}, mailbox: [], expensesByMonth: {} };
}

function hydrateStore(rawObj) {
  const base = createEmptyStore();
  if (!rawObj) return base;
  const merged = {
    ...base, ...rawObj,
    config: { ...base.config, ...(rawObj.config || {}) },
    decor: {
      ...base.decor, ...(rawObj.decor || {}),
      unlockedItems: Array.from(new Set([...base.decor.unlockedItems, ...(rawObj.decor?.unlockedItems || [])])),
      unlockedRoof: Array.from(new Set([...base.decor.unlockedRoof, ...(rawObj.decor?.unlockedRoof || [])])),
      unlockedPets: Array.from(new Set([...base.decor.unlockedPets, ...(rawObj.decor?.unlockedPets || [])])),
      rooftop: { ...base.decor.rooftop, ...(rawObj.decor?.rooftop || {}), slots: { ...base.decor.rooftop.slots, ...(rawObj.decor?.rooftop?.slots || {}) } },
      rooms: { ...(rawObj.decor?.rooms || {}) },
      claimedBoxes: rawObj.decor?.claimedBoxes || {},
      bonusClaims: rawObj.decor?.bonusClaims || {},
      plants: rawObj.decor?.plants || base.decor.plants
    },
    homeTips: Array.isArray(rawObj.homeTips) && rawObj.homeTips.length ? rawObj.homeTips : [...DEFAULT_HOME_TIPS],
    customQuotes: Array.isArray(rawObj.customQuotes) ? rawObj.customQuotes : [],
    customHobbies: Array.isArray(rawObj.customHobbies) ? rawObj.customHobbies : [],
    daysByMonth: rawObj.daysByMonth || {}, notesByMonth: rawObj.notesByMonth || {},
    books: rawObj.books || {}, mailbox: rawObj.mailbox || [],
    expensesByMonth: rawObj.expensesByMonth || {}, prayers: rawObj.prayers || []
  };
  FLOOR_ORDER.forEach(fid => {
    merged.decor.rooms[fid] = migrateRoomPlaced(fid, merged.decor.rooms[fid], merged.decor.plants, rawObj.decor?.activePetByFloor || {});
  });
  return merged;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY) || localStorage.getItem('layer_day_v6') || localStorage.getItem('layer_day_v5');
    if (raw) return hydrateStore(JSON.parse(raw));
  } catch {}
  return createEmptyStore();
}

export let store = loadLocal();
export let currentUser = null;
let onSyncBadge = () => {}, onToast = () => {};
let cfgTimer = null;

export function bindStoreCallbacks({ syncBadge, toast }) {
  if (syncBadge) onSyncBadge = syncBadge;
  if (toast) onToast = toast;
}

export function persistLocal() { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(store)); } catch {} }

export function ensureDefaultRoutines(floorId) {
  const has = (store.routines || []).some(r => r.floorId === floorId);
  if (!has && DEFAULT_ROUTINES_BY_FLOOR[floorId]) {
    DEFAULT_ROUTINES_BY_FLOOR[floorId].forEach((r, idx) => {
      store.routines.push({ id: genId(`rt_${floorId}_${idx}`), floorId, ...r });
    });
  }
}

export function getDayRec(dateStr) {
  const ym = getYM(dateStr);
  if (!store.daysByMonth[ym]) store.daysByMonth[ym] = {};
  if (!store.daysByMonth[ym][dateStr]) {
    store.daysByMonth[ym][dateStr] = {
      wordOfDay: '', oneThing: '', studyQuestion: '', recallNote: '', studyMood: '', dreamTicket: '',
      weather: 'sun', restDay: false, walkTier: 0, ownPace: false,
      checks: {}, kidPillars: {}, kidQuestions: {}, hobbiesDone: [], todos: [],
      digitalLog: { bedtimeOk: null, altDone: [] }
    };
  }
  const r = store.daysByMonth[ym][dateStr];
  r.checks = r.checks || {}; r.kidPillars = r.kidPillars || {}; r.kidQuestions = r.kidQuestions || {};
  r.hobbiesDone = r.hobbiesDone || []; r.todos = r.todos || [];
  r.digitalLog = r.digitalLog || { bedtimeOk: null, altDone: [] };
  return r;
}

export function grantCoins(amount, dateStr = getLocalDateStr()) {
  const d = store.decor;
  if (d.dailyCoinDate !== dateStr) { d.dailyCoinDate = dateStr; d.dailyEarnedCoins = 0; }
  const actual = Math.min(amount, Math.max(0, DAILY_COIN_CAP - d.dailyEarnedCoins));
  if (actual > 0) { d.coins += actual; d.dailyEarnedCoins += actual; }
  return actual;
}

export function getHealthAxesStatus(dateStr) {
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const body = (rec.walkTier || 0) > 0 || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === id)?.floorId === '3F');
  const hasNote = Object.values(store.notesByMonth[ym] || {}).some(n => n.date === dateStr);
  const hasMail = (store.mailbox || []).some(m => m.date === dateStr);
  const mind = hasNote || hasMail || rec.ownPace || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === id)?.floorId === '2F');
  const rest = rec.restDay || rec.digitalLog.bedtimeOk === 'O' || (rec.digitalLog.altDone || []).length > 0 || Boolean((rec.dreamTicket || '').trim());
  return { body, mind, rest, count: [body, mind, rest].filter(Boolean).length };
}

export function rewardHabitAction({ floorId, kind, dateStr = getLocalDateStr() }) {
  const d = store.decor;
  const key = `${dateStr}:${kind}:${floorId || 'any'}`;
  if (d.bonusClaims[key]) return;
  d.bonusClaims[key] = true;
  d.counts[floorId] = (d.counts[floorId] || 0) + 1;

  let msg = '';
  if (floorId === '3F') { d.waterDrops = (d.waterDrops || 0) + 2; const c = grantCoins(10, dateStr); msg = `💧 +2 · ✦ +${c}`; }
  else if (floorId === '2F' || floorId === 'B1') { d.waterDrops = (d.waterDrops || 0) + 1; const c = grantCoins(15, dateStr); msg = `✦ +${c} · 💧 +1`; }
  else { d.seeds = (d.seeds || 0) + 1; const c = grantCoins(12, dateStr); msg = `✦ +${c} · 🌱 +1`; }
  onToast(msg);
  saveConfig();
}

export function claimBox(dateStr, tier) {
  const d = store.decor;
  const k = `${dateStr}:box${tier}`;
  if (d.claimedBoxes[k]) return null;
  const status = getHealthAxesStatus(dateStr);
  const rec = getDayRec(dateStr);
  const unlocked = (tier === 1 && (Boolean((rec.wordOfDay || '').trim()) || Boolean((rec.oneThing || '').trim()) || status.count >= 1))
    || (tier === 2 && status.count >= 2) || (tier === 3 && status.count >= 3);
  if (!unlocked) return null;

  d.claimedBoxes[k] = true;
  const locked = DECOR_ITEMS.filter(it => !d.unlockedItems.includes(it.id));
  playDing();
  if ((tier === 3 || tier === 1) && locked.length > 0) {
    const picked = locked[Math.floor(Math.random() * locked.length)];
    d.unlockedItems.push(picked.id);
    saveConfig({ immediate: true });
    return { type: 'item', item: picked, coins: 0 };
  }
  const got = grantCoins(tier === 1 ? 15 : 25, dateStr);
  d.waterDrops = (d.waterDrops || 0) + 1;
  saveConfig({ immediate: true });
  return { type: 'coins', coins: got, item: null };
}

export function waterPlant(floorId) {
  const d = store.decor;
  if ((d.waterDrops || 0) <= 0) return null;
  d.waterDrops -= 1;
  if (floorId === 'RF') {
    d.rooftop.water = (d.rooftop.water || 0) + 1;
    playDing(); saveConfig({ immediate: true });
    onToast(`🌻 옥상 정원에 물을 줬어요! (${d.rooftop.water}💧)`);
    return d.rooftop.water;
  }
  if (!d.plants[floorId]) d.plants[floorId] = { type: 'monstera', water: 0 };
  d.plants[floorId].water += 1;
  const st = getPlantStage(d.plants[floorId].water);
  playDing(); saveConfig({ immediate: true });
  onToast(`💧 ${st.icon} ${st.ko}`);
  return st;
}

export function feedRoofBirds() {
  const d = store.decor;
  if ((d.seeds || 0) <= 0) return false;
  d.seeds -= 1;
  d.rooftop.birdVisits = (d.rooftop.birdVisits || 0) + 1;
  grantCoins(10);
  playDing(); saveConfig({ immediate: true });
  onToast(`🐦 새 친구들이 놀러 왔어요! (총 ${d.rooftop.birdVisits}회)`);
  return true;
}

export function buyDecorItem(kind, id) {
  const d = store.decor;
  if (kind === 'item') { const it = itemObj(id); if (!it || d.unlockedItems.includes(id) || d.coins < it.price) return false; d.coins -= it.price; d.unlockedItems.push(id); }
  else if (kind === 'roof') { const it = roofItemObj(id); if (!it || d.unlockedRoof.includes(id) || d.coins < it.price) return false; d.coins -= it.price; d.unlockedRoof.push(id); }
  else if (kind === 'pet') { const p = PET_TYPES.find(x => x.id === id); if (!p || d.unlockedPets.includes(id) || d.coins < p.price) return false; d.coins -= p.price; d.unlockedPets.push(id); }
  playDing(); saveConfig({ immediate: true });
  return true;
}

// 살림팁 / 나만의 명언 / 나만의 취미 CRUD
export function addHomeTip(cat, text) {
  if (!text.trim()) return;
  store.homeTips.unshift({ id: genId('ht'), cat, text: text.trim(), fav: false });
  saveConfig({ immediate: true });
}
export function toggleHomeTipFav(id) {
  const t = store.homeTips.find(x => x.id === id);
  if (t) { t.fav = !t.fav; saveConfig({ immediate: true }); }
}
export function deleteHomeTip(id) {
  store.homeTips = store.homeTips.filter(x => x.id !== id);
  saveConfig({ immediate: true });
}
export function addCustomQuote(text, src) {
  if (!text.trim()) return;
  store.customQuotes.unshift({ id: genId('cq'), ko: text.trim(), src: (src || '나의 문장').trim() });
  saveConfig({ immediate: true });
}
export function deleteCustomQuote(id) {
  store.customQuotes = store.customQuotes.filter(x => x.id !== id);
  saveConfig({ immediate: true });
}
export function addCustomHobby(name) {
  const v = (name || '').trim();
  if (!v) return;
  if (!store.customHobbies.includes(v)) store.customHobbies.push(v);
  saveConfig({ immediate: true });
}
export function deleteCustomHobby(name) {
  store.customHobbies = store.customHobbies.filter(x => x !== name);
  saveConfig({ immediate: true });
}

// 방 꾸미기 비우기 & 전체 초기화
export function clearRoomDecor(floorId) {
  if (store.decor.rooms[floorId]) store.decor.rooms[floorId].placed = [];
  saveConfig({ immediate: true });
}
export async function resetAllData() {
  try {
    ['layer_day_v7', 'layer_day_v6', 'layer_day_v5', 'layer_day_v4'].forEach(k => localStorage.removeItem(k));
    Object.keys(localStorage).filter(k => k.startsWith('layer_day_gcal_ev_')).forEach(k => localStorage.removeItem(k));
    sessionStorage.removeItem('layer_day_gcal_tok');
  } catch {}
  store = createEmptyStore();
  store.updatedAt = Date.now();
  persistLocal();
  if (currentUser) {
    try {
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify({
        schemaVersion: 7, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, prayers: [], homeTips: store.homeTips,
        customQuotes: [], customHobbies: [], mailbox: [], expensesByMonth: {}, decor: store.decor
      })));
    } catch {}
  }
}

export function addMailboxLetter({ date, stampId, text, mode }) {
  const entry = { id: genId('ml'), date, stampId, text: text.trim(), mode: mode || 'keep', createdAt: Date.now() };
  store.mailbox.unshift(entry);
  if (store.mailbox.length > 200) store.mailbox = store.mailbox.slice(0, 200);
  rewardHabitAction({ floorId: '2F', kind: 'mailbox', dateStr: date });
  saveConfig({ immediate: true });
  return entry;
}

export function addExpense({ date, catId, amount, memo, mood }) {
  const ym = getYM(date);
  if (!store.expensesByMonth[ym]) store.expensesByMonth[ym] = [];
  store.expensesByMonth[ym].unshift({ id: genId('ex'), date, catId, amount: Math.max(0, Number(amount) || 0), memo: (memo || '').trim(), mood: mood || 'need' });
  rewardHabitAction({ floorId: '7F', kind: 'expense', dateStr: date });
  saveConfig({ immediate: true });
}
export function deleteExpense(date, exId) {
  const ym = getYM(date);
  if (!store.expensesByMonth[ym]) return;
  store.expensesByMonth[ym] = store.expensesByMonth[ym].filter(x => x.id !== exId);
  saveConfig({ immediate: true });
}

export function countOpenedDays(ym) {
  const map = store.daysByMonth[ym] || {}; const notes = store.notesByMonth[ym] || {}; const set = new Set();
  Object.entries(map).forEach(([ds, r]) => {
    if ((r.wordOfDay || '').trim() || (r.oneThing || '').trim() || r.restDay || (r.walkTier || 0) > 0 || Object.values(r.checks || {}).some(Boolean)) set.add(ds);
  });
  Object.values(notes).forEach(n => { if (n?.date?.startsWith(ym)) set.add(n.date); });
  (store.mailbox || []).forEach(m => { if (m?.date?.startsWith(ym)) set.add(m.date); });
  return set.size;
}

export function getPeriodReport(daysCount = 7, baseDate = getLocalDateStr()) {
  const dates = [];
  for (let i = 0; i < daysCount; i++) dates.push(shiftDate(baseDate, -i));
  const floorHits = {}; let litDays = 0, bodyDays = 0, mindDays = 0, restDays = 0;
  const kidTotals = { health: 0, study: 0, art: 0, heart: 0 };
  dates.forEach(ds => {
    const rec = getDayRec(ds); const ax = getHealthAxesStatus(ds);
    if (ax.body) bodyDays++; if (ax.mind) mindDays++; if (ax.rest) restDays++;
    if (ax.count > 0 || (rec.wordOfDay || '').trim() || (rec.oneThing || '').trim()) litDays++;
    Object.entries(rec.checks || {}).forEach(([rid, st]) => {
      if (st === 'O' || st === 'T') { const rt = store.routines.find(x => x.id === rid); if (rt) floorHits[rt.floorId] = (floorHits[rt.floorId] || 0) + 1; }
    });
    if ((rec.walkTier || 0) > 0) floorHits['3F'] = (floorHits['3F'] || 0) + 1;
    Object.entries(rec.kidPillars || {}).forEach(([k, v]) => { if (v) { const p = k.split(':')[1]; if (kidTotals[p] !== undefined) kidTotals[p]++; } });
  });
  const bestFloor = Object.entries(floorHits).sort((a, b) => b[1] - a[1])[0]?.[0] || '3F';
  const yms = Array.from(new Set(dates.map(getYM)));
  const exList = yms.flatMap(ym => store.expensesByMonth[ym] || []).filter(e => dates.includes(e.date));
  const totalSpend = exList.reduce((s, e) => s + (e.amount || 0), 0);
  const byCat = {}; exList.forEach(e => { byCat[e.catId] = (byCat[e.catId] || 0) + (e.amount || 0); });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const goodCnt = exList.filter(e => e.mood === 'good' || e.mood === 'need').length;
  const goodSpendPct = exList.length ? Math.round((goodCnt / exList.length) * 100) : 100;
  const warmLetters = (store.mailbox || []).filter(m => dates.includes(m.date) && m.mode === 'keep');
  return { daysCount, litDays, bodyDays, mindDays, restDays, bestFloor, totalSpend, topCats, goodSpendPct, kidTotals, warmLetter: warmLetters[0] || null };
}

export function saveConfig({ immediate = false } = {}) {
  store.updatedAt = Date.now(); persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(async () => {
    try {
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify({
        schemaVersion: 7, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, prayers: store.prayers, homeTips: store.homeTips,
        customQuotes: store.customQuotes, customHobbies: store.customHobbies,
        mailbox: store.mailbox, expensesByMonth: store.expensesByMonth, decor: store.decor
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
      if (snap.exists() && (snap.data().updatedAt || 0) >= store.updatedAt) store = hydrateStore({ ...store, ...snap.data() });
      const bk = await getDoc(doc(db, 'users', user.uid, 'library', 'books'));
      if (bk.exists()) store.books = { ...(store.books || {}), ...(bk.data().items || {}) };
      persistLocal(); onSyncBadge('synced', 'ok'); onAuthReady(user);
    } catch { onSyncBadge('syncErr', 'busy'); onAuthReady(user); }
  });
}

export const isFloorEnabled = (id) => ['RF', '1F', '2F', '3F', 'B1'].includes(id) || (store.config.enabledFloors || []).includes(id);
