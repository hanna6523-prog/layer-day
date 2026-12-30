import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  DECOR_ITEMS, DEFAULT_HOME_TIPS, DEFAULT_ROUTINES_BY_FLOOR, EMOTION_STAMPS, EXPENSE_CATS,
  FLOOR_ORDER, KID_PILLARS, PET_TYPES, ROOF_ITEMS, buildPreset, getDisplayFloorNum,
  getPlantStage, getRoomPrefix, isAlwaysOnFloor, itemObj, makeDefaultRoom, roofItemObj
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

const LOCAL_KEY = 'layer_day_v10';
const DAILY_COIN_CAP = 150;
const LEGACY_STARTER_IDS = new Set([
  'o_mat', 'o_tbl', 'o_sh', 'o_fr', 'o_tb', 'o_pl', 'o_pt', 'o_yg', 'o_tn', 'o_dk', 'o_ln', 'rf_1', 'rf_2', 'rf_3'
]);
const LEGACY_WORK_LABELS = new Set([
  '핵심 업무 1가지 끝내기', '오늘 중요한 일 1가지 끝내기', '퇴근 전 내일 할 일 3줄 적기', '내일 할 일 3줄 적기'
]);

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

function normalizePlacedList(list, stripLegacy) {
  return (Array.isArray(list) ? list : [])
    .filter(o => !stripLegacy || !LEGACY_STARTER_IDS.has(o.id))
    .map(o => ({ rot: 0, flip: false, scale: 1.0, z: 3, ...o }));
}

export function createEmptyStore() {
  return { schemaVersion: 10, updatedAt: 0, ...buildPreset(), daysByMonth: {}, notesByMonth: {}, books: {}, mailbox: [], expensesByMonth: {} };
}

function hydrateStore(rawObj) {
  const base = createEmptyStore();
  if (!rawObj) return base;

  const rawFloors = (rawObj.config?.enabledFloors || base.config.enabledFloors)
    .map(f => (f === '4K' ? '9F' : f))
    .filter(f => f !== '6F' && FLOOR_ORDER.includes(f));
  const enabledFloors = Array.from(new Set(['RF', '1F', '2F', '3F', 'B1', ...rawFloors]));

  // 구 4K→9F 정리, 삭제된 6F/1F 옛 일터 습관 자동 제거
  const rawRoutines = (rawObj.routines || base.routines)
    .filter(r => r.floorId !== '6F' && !(r.floorId === '1F' && (r.roomId === '101' || LEGACY_WORK_LABELS.has((r.label || '').trim()))))
    .map(r => (r.floorId === '4K' ? { ...r, floorId: '9F' } : r));

  const rawRooms = { ...(rawObj.decor?.rooms || {}) };
  if (rawRooms['4K'] && !rawRooms['9F']) { rawRooms['9F'] = rawRooms['4K']; delete rawRooms['4K']; }
  delete rawRooms['6F'];

  const needStripLegacy = !rawObj.config?.migratedEmptyV9;

  const merged = {
    ...base, ...rawObj,
    config: { ...base.config, ...(rawObj.config || {}), enabledFloors, migratedEmptyV9: true },
    routines: rawRoutines,
    decor: {
      ...base.decor, ...(rawObj.decor || {}),
      unlockedItems: Array.from(new Set([...base.decor.unlockedItems, ...(rawObj.decor?.unlockedItems || [])])),
      unlockedRoof: Array.from(new Set([...base.decor.unlockedRoof, ...(rawObj.decor?.unlockedRoof || [])])),
      unlockedPets: Array.from(new Set([...base.decor.unlockedPets, ...(rawObj.decor?.unlockedPets || [])])),
      rooftop: { water: rawObj.decor?.rooftop?.water ?? 2, birdVisits: rawObj.decor?.rooftop?.birdVisits ?? 1 },
      rooms: rawRooms,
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
    const cur = merged.decor.rooms[fid];
    if (Array.isArray(cur?.placed)) {
      merged.decor.rooms[fid] = {
        mood: cur.mood || (fid === 'B1' ? 'night_cottage' : null),
        bgMode: cur.bgMode || 'wide',
        placed: normalizePlacedList(cur.placed, needStripLegacy)
      };
    } else {
      merged.decor.rooms[fid] = makeDefaultRoom(fid);
    }
  });
  return merged;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY) || localStorage.getItem('layer_day_v9') || localStorage.getItem('layer_day_v8');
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

export const isFloorEnabled = (id) => FLOOR_ORDER.includes(id) && (isAlwaysOnFloor(id) || (store.config.enabledFloors || []).includes(id));
export const displayFloorNum = (id) => getDisplayFloorNum(id, store.config.enabledFloors || FLOOR_ORDER);
export const displayRoomCode = (id, suffix = '01') => {
  const p = getRoomPrefix(id, store.config.enabledFloors || FLOOR_ORDER);
  return `${p}${suffix}호`;
};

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
      thoughtAnswers: [],
      digitalLog: { bedtimeOk: null, altDone: [] }
    };
  }
  const r = store.daysByMonth[ym][dateStr];
  r.checks = r.checks || {}; r.kidPillars = r.kidPillars || {}; r.kidQuestions = r.kidQuestions || {};
  r.hobbiesDone = r.hobbiesDone || []; r.todos = r.todos || [];
  r.thoughtAnswers = Array.isArray(r.thoughtAnswers) ? r.thoughtAnswers : [];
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
  const hasThought = (rec.thoughtAnswers || []).length > 0;
  const mind = hasNote || hasMail || hasThought || rec.ownPace || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === id)?.floorId === '2F');
  const rest = rec.restDay || rec.digitalLog.bedtimeOk === 'O' || (rec.digitalLog.altDone || []).length > 0 || Boolean((rec.dreamTicket || '').trim());
  return { body, mind, rest, count: [body, mind, rest].filter(Boolean).length };
}

export function hasClaimableBox(dateStr = getLocalDateStr()) {
  const rec = getDayRec(dateStr);
  const axes = getHealthAxesStatus(dateStr);
  const d = store.decor;
  const ok1 = Boolean((rec.wordOfDay || '').trim()) || Boolean((rec.oneThing || '').trim()) || axes.count >= 1;
  const ok2 = axes.count >= 2;
  const ok3 = axes.count >= 3;
  return (ok1 && !d.claimedBoxes[`${dateStr}:box1`])
    || (ok2 && !d.claimedBoxes[`${dateStr}:box2`])
    || (ok3 && !d.claimedBoxes[`${dateStr}:box3`]);
}

export function getUnlockStats() {
  const litSet = new Set();
  Object.values(store.daysByMonth || {}).forEach(m => {
    Object.entries(m || {}).forEach(([ds, r]) => {
      if ((r.wordOfDay || '').trim() || (r.oneThing || '').trim() || r.restDay || (r.walkTier || 0) > 0 || (r.thoughtAnswers || []).length > 0 || Object.values(r.checks || {}).some(Boolean)) litSet.add(ds);
    });
  });
  (store.mailbox || []).forEach(m => { if (m?.date) litSet.add(m.date); });
  const totalWater = (store.decor.rooftop?.water || 0) + Object.values(store.decor.plants || {}).reduce((s, p) => s + (p.water || 0), 0);
  const totalHabits = Object.values(store.decor.counts || {}).reduce((s, n) => s + (Number(n) || 0), 0);
  const totalBirds = store.decor.rooftop?.birdVisits || 0;
  return { days: litSet.size, water: totalWater, habits: totalHabits, birds: totalBirds };
}

export function getUnlockStatus(itemObjOrPet, stats = getUnlockStats()) {
  const u = itemObjOrPet?.unlock;
  if (!u) return { unlocked: true, cur: 0, need: 0, label: '' };
  const cur = stats[u.type] || 0;
  return { unlocked: cur >= u.need, cur: Math.min(cur, u.need), need: u.need, label: u.label };
}

export function hasAffordableShopItem() {
  const d = store.decor;
  const stats = getUnlockStats();
  const coins = d.coins || 0;
  return DECOR_ITEMS.some(it => !d.unlockedItems.includes(it.id) && getUnlockStatus(it, stats).unlocked && coins >= it.price)
    || ROOF_ITEMS.some(it => !d.unlockedRoof.includes(it.id) && getUnlockStatus(it, stats).unlocked && coins >= it.price)
    || PET_TYPES.some(p => !d.unlockedPets.includes(p.id) && getUnlockStatus(p, stats).unlocked && coins >= p.price);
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
  const notOwned = DECOR_ITEMS.filter(it => !d.unlockedItems.includes(it.id));
  playDing();
  if ((tier === 3 || tier === 1) && notOwned.length > 0) {
    const picked = notOwned[Math.floor(Math.random() * notOwned.length)];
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
    onToast(`🌻 옥상 정원에 물을 줬어요! (누적 ${d.rooftop.water}회)`);
    return d.rooftop.water;
  }
  if (!d.plants[floorId]) d.plants[floorId] = { type: 'monstera', water: 0 };
  d.plants[floorId].water += 1;
  const st = getPlantStage(d.plants[floorId].water);
  playDing(); saveConfig({ immediate: true });
  onToast(`💧 ${st.icon} ${st.ko} 단계로 자랐어요!`);
  return st;
}

export function feedRoofBirds() {
  const d = store.decor;
  if ((d.seeds || 0) <= 0) return false;
  d.seeds -= 1;
  d.rooftop.birdVisits = (d.rooftop.birdVisits || 0) + 1;
  grantCoins(10);
  playDing(); saveConfig({ immediate: true });
  onToast(`🐦 새 친구들이 놀러 왔어요! (+10✦ · 총 ${d.rooftop.birdVisits}회)`);
  return true;
}

export function buyDecorItem(kind, id) {
  const d = store.decor;
  const stats = getUnlockStats();
  if (kind === 'item') {
    const it = itemObj(id);
    if (!it || d.unlockedItems.includes(id)) return { ok: false, reason: 'owned' };
    if (!getUnlockStatus(it, stats).unlocked) return { ok: false, reason: 'locked', req: it.unlock.label };
    if (d.coins < it.price) return { ok: false, reason: 'coins' };
    d.coins -= it.price; d.unlockedItems.push(id);
  } else if (kind === 'roof') {
    const it = roofItemObj(id);
    if (!it || d.unlockedRoof.includes(id)) return { ok: false, reason: 'owned' };
    if (!getUnlockStatus(it, stats).unlocked) return { ok: false, reason: 'locked', req: it.unlock.label };
    if (d.coins < it.price) return { ok: false, reason: 'coins' };
    d.coins -= it.price; d.unlockedRoof.push(id);
  } else if (kind === 'pet') {
    const p = PET_TYPES.find(x => x.id === id);
    if (!p || d.unlockedPets.includes(id)) return { ok: false, reason: 'owned' };
    if (!getUnlockStatus(p, stats).unlocked) return { ok: false, reason: 'locked', req: p.unlock.label };
    if (d.coins < p.price) return { ok: false, reason: 'coins' };
    d.coins -= p.price; d.unlockedPets.push(id);
  }
  playDing(); saveConfig({ immediate: true });
  return { ok: true };
}

export function addHomeTip(cat, text) { if (!text.trim()) return; store.homeTips.unshift({ id: genId('ht'), cat, text: text.trim(), fav: false }); saveConfig({ immediate: true }); }
export function toggleHomeTipFav(id) { const t = store.homeTips.find(x => x.id === id); if (t) { t.fav = !t.fav; saveConfig({ immediate: true }); } }
export function deleteHomeTip(id) { store.homeTips = store.homeTips.filter(x => x.id !== id); saveConfig({ immediate: true }); }
export function addCustomQuote(text, src) { if (!text.trim()) return; store.customQuotes.unshift({ id: genId('cq'), ko: text.trim(), src: (src || '나의 문장').trim() }); saveConfig({ immediate: true }); }
export function deleteCustomQuote(id) { store.customQuotes = store.customQuotes.filter(x => x.id !== id); saveConfig({ immediate: true }); }
export function addCustomHobby(name) { const v = (name || '').trim(); if (!v) return; if (!store.customHobbies.includes(v)) store.customHobbies.push(v); saveConfig({ immediate: true }); }

export function clearRoomDecor(floorId) { if (store.decor.rooms[floorId]) store.decor.rooms[floorId].placed = []; saveConfig({ immediate: true }); }
export function clearAllRoomsDecor() {
  FLOOR_ORDER.forEach(fid => {
    if (store.decor.rooms[fid]) store.decor.rooms[fid].placed = [];
  });
  saveConfig({ immediate: true });
}

// 선택한 하루의 기록만 깔끔하게 초기화 (체크·할 일·티켓·지출·편지·독서기록)
export async function resetDayRecord(dateStr) {
  const ym = getYM(dateStr);
  if (store.daysByMonth[ym]) delete store.daysByMonth[ym][dateStr];
  if (store.expensesByMonth[ym]) {
    store.expensesByMonth[ym] = store.expensesByMonth[ym].filter(e => e.date !== dateStr);
  }
  store.mailbox = (store.mailbox || []).filter(m => m.date !== dateStr);
  if (store.notesByMonth[ym]) {
    Object.keys(store.notesByMonth[ym]).forEach(nid => {
      if (store.notesByMonth[ym][nid]?.date === dateStr) delete store.notesByMonth[ym][nid];
    });
  }
  Object.keys(store.decor.claimedBoxes || {}).forEach(k => { if (k.startsWith(`${dateStr}:`)) delete store.decor.claimedBoxes[k]; });
  Object.keys(store.decor.bonusClaims || {}).forEach(k => { if (k.startsWith(`${dateStr}:`)) delete store.decor.bonusClaims[k]; });
  saveConfig({ immediate: true });
  if (currentUser) {
    try { await updateDoc(doc(db, 'users', currentUser.uid, 'days', ym), { [`items.${dateStr}`]: deleteField() }); } catch {}
  }
}

export async function resetAllData() {
  try {
    ['layer_day_v10', 'layer_day_v9', 'layer_day_v8', 'layer_day_v7', 'layer_day_v6', 'layer_day_v5'].forEach(k => localStorage.removeItem(k));
    Object.keys(localStorage).filter(k => k.startsWith('layer_day_gcal_ev_')).forEach(k => localStorage.removeItem(k));
    sessionStorage.removeItem('layer_day_gcal_tok');
  } catch {}
  store = createEmptyStore();
  store.updatedAt = Date.now();
  persistLocal();
  if (currentUser) {
    try {
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify({
        schemaVersion: 10, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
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
    if ((r.wordOfDay || '').trim() || (r.oneThing || '').trim() || r.restDay || (r.walkTier || 0) > 0 || (r.thoughtAnswers || []).length > 0 || Object.values(r.checks || {}).some(Boolean)) set.add(ds);
  });
  Object.values(notes).forEach(n => { if (n?.date?.startsWith(ym)) set.add(n.date); });
  (store.mailbox || []).forEach(m => { if (m?.date?.startsWith(ym)) set.add(m.date); });
  return set.size;
}

// ===== 우편함: 소비성향 심층 분석 + 층별 상세 진단 및 향후 방향 제시 =====
export function getPeriodReport(daysCount = 7, baseDate = getLocalDateStr()) {
  const dates = [];
  const prevDates = [];
  for (let i = 0; i < daysCount; i++) {
    dates.push(shiftDate(baseDate, -i));
    prevDates.push(shiftDate(baseDate, -daysCount - i));
  }
  const dateSet = new Set(dates);
  const yms = Array.from(new Set(dates.map(getYM)));
  const allNotes = yms.flatMap(ym => Object.values(store.notesByMonth[ym] || {})).filter(n => n && dateSet.has(n.date));
  const allMail = (store.mailbox || []).filter(m => m && dateSet.has(m.date));
  const exList = yms.flatMap(ym => store.expensesByMonth[ym] || []).filter(e => e && dateSet.has(e.date));

  const countLit = (dList) => {
    let cnt = 0;
    const dSet = new Set(dList);
    const nDays = new Set(Array.from(new Set(dList.map(getYM))).flatMap(ym => Object.values(store.notesByMonth[ym] || {})).filter(n => n && dSet.has(n.date)).map(n => n.date));
    const mDays = new Set((store.mailbox || []).filter(m => m && dSet.has(m.date)).map(m => m.date));
    dList.forEach(ds => {
      const r = getDayRec(ds);
      const ax = getHealthAxesStatus(ds);
      if (ax.count > 0 || (r.wordOfDay || '').trim() || (r.oneThing || '').trim() || nDays.has(ds) || mDays.has(ds)) cnt++;
    });
    return cnt;
  };

  let litDays = 0, bodyDays = 0, mindDays = 0, restDays = 0;
  let ticketDays = 0, todoDone = 0, todoTotal = 0;
  let walkDays = 0, walkT1 = 0, walkT2 = 0, manboDays = 0, ownPaceDays = 0, thoughtCnt = 0;
  let studyQDays = 0, recallDays = 0, bedtimeOkDays = 0, bedtimeLateDays = 0, dreamDays = 0, altCnt = 0;
  let kidQCount = 0;
  const studyMoods = {};
  const hobbyCounts = {};
  const kidTotals = { health: 0, study: 0, art: 0, heart: 0 };

  const floorActiveSets = {};
  const floorChecks = {};
  FLOOR_ORDER.forEach(fid => { floorActiveSets[fid] = new Set(); floorChecks[fid] = 0; });

  dates.forEach(ds => {
    const rec = getDayRec(ds);
    const ax = getHealthAxesStatus(ds);
    if (ax.body) bodyDays++;
    if (ax.mind) mindDays++;
    if (ax.rest) restDays++;
    if (ax.count > 0 || (rec.wordOfDay || '').trim() || (rec.oneThing || '').trim()) litDays++;

    if ((rec.wordOfDay || '').trim() || (rec.oneThing || '').trim()) {
      ticketDays++;
      floorActiveSets['1F'].add(ds);
    }
    const tds = rec.todos || [];
    todoTotal += tds.length;
    const tdDoneToday = tds.filter(x => x.done).length;
    todoDone += tdDoneToday;
    if (tdDoneToday > 0) floorActiveSets['1F'].add(ds);

    if (rec.ownPace) { ownPaceDays++; floorActiveSets['2F'].add(ds); }
    if ((rec.thoughtAnswers || []).length > 0) {
      thoughtCnt += rec.thoughtAnswers.length;
      floorActiveSets['2F'].add(ds);
    }

    if ((rec.walkTier || 0) > 0) {
      walkDays++;
      if (rec.walkTier === 1) walkT1++;
      else if (rec.walkTier === 2) walkT2++;
      else if (rec.walkTier === 3) manboDays++;
      floorActiveSets['3F'].add(ds);
    }

    if ((rec.studyQuestion || '').trim()) { studyQDays++; floorActiveSets['5F'].add(ds); }
    if ((rec.recallNote || '').trim()) { recallDays++; floorActiveSets['5F'].add(ds); }
    if (rec.studyMood) studyMoods[rec.studyMood] = (studyMoods[rec.studyMood] || 0) + 1;

    const hDone = rec.hobbiesDone || [];
    if (hDone.length > 0) {
      floorActiveSets['8F'].add(ds);
      hDone.forEach(h => { hobbyCounts[h] = (hobbyCounts[h] || 0) + 1; });
    }

    let kidDayHit = false;
    Object.entries(rec.kidPillars || {}).forEach(([k, v]) => {
      if (v) {
        kidDayHit = true;
        const p = k.split(':')[1];
        if (kidTotals[p] !== undefined) kidTotals[p]++;
      }
    });
    Object.values(rec.kidQuestions || {}).forEach(q => {
      if ((q || '').trim()) { kidQCount++; kidDayHit = true; }
    });
    if (kidDayHit) floorActiveSets['9F'].add(ds);

    if (rec.digitalLog.bedtimeOk === 'O') { bedtimeOkDays++; floorActiveSets['B1'].add(ds); }
    else if (rec.digitalLog.bedtimeOk === 'T') { bedtimeLateDays++; }
    if ((rec.dreamTicket || '').trim()) { dreamDays++; floorActiveSets['B1'].add(ds); }
    if ((rec.digitalLog.altDone || []).length > 0) { altCnt += rec.digitalLog.altDone.length; floorActiveSets['B1'].add(ds); }

    Object.entries(rec.checks || {}).forEach(([rid, st]) => {
      if (st === 'O' || st === 'T') {
        const rt = store.routines.find(x => x.id === rid);
        if (rt && floorActiveSets[rt.floorId]) {
          floorActiveSets[rt.floorId].add(ds);
          floorChecks[rt.floorId] += 1;
        }
      }
    });
  });

  allMail.forEach(m => floorActiveSets['2F'].add(m.date));
  allNotes.forEach(n => floorActiveSets['2F'].add(n.date));
  exList.forEach(e => floorActiveSets['7F'].add(e.date));

  // ===== 7F 알뜰방 소비 성향 심층 분석 =====
  const totalSpend = exList.reduce((s, e) => s + (e.amount || 0), 0);
  const byCat = {};
  let goodAmt = 0, needAmt = 0, mehAmt = 0;
  let goodCnt = 0, needCnt = 0, mehCnt = 0;
  exList.forEach(e => {
    const a = e.amount || 0;
    byCat[e.catId] = (byCat[e.catId] || 0) + a;
    if (e.mood === 'good') { goodAmt += a; goodCnt++; }
    else if (e.mood === 'meh') { mehAmt += a; mehCnt++; }
    else { needAmt += a; needCnt++; }
  });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const goodPct = totalSpend ? Math.round((goodAmt / totalSpend) * 100) : 0;
  const needPct = totalSpend ? Math.round((needAmt / totalSpend) * 100) : 0;
  const mehPct = totalSpend ? Math.max(0, 100 - goodPct - needPct) : 0;
  const goodSpendPct = exList.length ? Math.round(((goodCnt + needCnt) / exList.length) * 100) : 100;
  const topExpObj = topCats[0] ? EXPENSE_CATS.find(c => c.id === topCats[0][0]) : null;
  const topCatPct = totalSpend && topCats[0] ? Math.round((topCats[0][1] / totalSpend) * 100) : 0;
  const foodCafePct = totalSpend ? Math.round((((byCat.food || 0) + (byCat.cafe || 0)) / totalSpend) * 100) : 0;
  const avgPerTx = exList.length ? Math.round(totalSpend / exList.length) : 0;
  const noSpendDays = Math.max(0, daysCount - floorActiveSets['7F'].size);

  let spendType = '🌱 소비 기록 시작형';
  let spendSummary = '아직 소비 데이터가 적어 흐름을 파악하는 단계예요.';
  const spendAdvice = [];

  if (!exList.length) {
    spendAdvice.push('하루에 1건이라도 영수증 금액만 3초 기록해 보세요. 1주일만 쌓여도 나의 소비 패턴이 선명해집니다.');
  } else {
    if (mehPct >= 25 || (exList.length >= 3 && mehCnt / exList.length >= 0.3)) {
      spendType = '⚡ 감정·충동 소비 주의형';
      spendSummary = `전체 지출 중 '아쉬운 소비'가 ${mehAmt.toLocaleString()}원(${mehPct}%)을 차지해요.`;
      spendAdvice.push('결제 전 “내일 아침에도 필요할까?” 10초 멈춤 규칙과 장바구니 24시간 보류를 써보세요.');
    } else if (foodCafePct >= 55) {
      spendType = '☕ 식비·카페 집중형';
      spendSummary = `식비와 카페·간식이 전체의 ${foodCafePct}%로 가장 큰 비중을 차지하고 있어요.`;
      spendAdvice.push('다음 주에는 ‘주 2회 홈카페·냉장고 파먹기 날’을 정하면 만족도는 유지하면서 지출이 15~20% 줄어듭니다.');
    } else if (goodPct >= 45 && mehPct <= 15) {
      spendType = '✨ 가치·만족 추구형';
      spendSummary = `만족 소비 비중이 ${goodPct}%로 높고 아쉬운 소비는 ${mehPct}%로 매우 잘 통제되고 있어요.`;
      spendAdvice.push('지금의 균형이 아주 좋아요. 월말에 남는 여유액의 10%를 저축·비상금으로 자동 분리해 보세요.');
    } else if (needPct >= 60 && mehPct <= 15) {
      spendType = '🛡️ 안정·계획 실속형';
      spendSummary = `필요 소비 중심(${needPct}%)으로 군더더기 없이 단단하게 지출을 관리하고 있어요.`;
      spendAdvice.push('고정비·구독 항목 중 안 쓰는 1가지만 점검하면 여유 자금이 더 깔끔하게 쌓입니다.');
    } else {
      spendType = '⚖️ 균형 탐색형';
      spendSummary = `만족(${goodPct}%)·필요(${needPct}%)·아쉬움(${mehPct}%)이 고르게 섞여 있어요.`;
      spendAdvice.push(`가장 비중이 큰 '${topExpObj?.ko || '상위 분류'}'(${topCatPct}%)에만 주간 예산 상한선을 정해두면 관리가 쉬워집니다.`);
    }
    if (noSpendDays >= 2) {
      spendAdvice.push(`최근 ${daysCount}일 중 무지출 날이 ${noSpendDays}일 있었어요! 다음 기간엔 주 2회 무지출 데이를 고정 루틴으로 이어가 보세요.`);
    } else {
      spendAdvice.push(`1회 평균 결제액은 ${avgPerTx.toLocaleString()}원이에요. 소액 결제(간식·배달)를 주 단위로 묶어 정산하면 새는 돈이 줄어듭니다.`);
    }
  }

  const spendingProfile = {
    type: spendType, summary: spendSummary, advice: spendAdvice,
    totalSpend, txCount: exList.length, avgPerTx, noSpendDays,
    goodAmt, needAmt, mehAmt, goodPct, needPct, mehPct,
    topCatName: topExpObj?.ko || '', topCatPct, foodCafePct
  };

  // 감정 우표 비율
  const posStamps = allMail.filter(m => ['joy', 'calm', 'grateful'].includes(m.stampId)).length;
  const heavyStamps = allMail.length - posStamps;

  const topHobbies = Object.entries(hobbyCounts).sort((a, b) => b[1] - a[1]).slice(0, 2);
  const kidStampSum = Object.values(kidTotals).reduce((a, b) => a + b, 0);
  const kidSorted = Object.entries(kidTotals).sort((a, b) => b[1] - a[1]);
  const topKidObj = kidSorted[0]?.[1] > 0 ? KID_PILLARS.find(p => p.id === kidSorted[0][0]) : null;
  const lowKidObj = KID_PILLARS.find(p => p.id === kidSorted[kidSorted.length - 1]?.[0]);

  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  const floorStats = enabled.map(fid => {
    const activeDays = floorActiveSets[fid].size;
    const checks = floorChecks[fid] || 0;
    const rate = Math.round((activeDays / daysCount) * 100);
    let detail = '', analysis = '', nextStep = '';

    if (fid === '1F') {
      const todoPct = todoTotal ? Math.round((todoDone / todoTotal) * 100) : 0;
      detail = `하루 티켓 ${ticketDays}일 · 할 일 완료 ${todoDone}/${todoTotal}건${todoTotal ? ` (${todoPct}%)` : ''}`;
      analysis = todoTotal
        ? (todoPct >= 70 ? `적어둔 할 일의 ${todoPct}%를 끝내며 실행력이 높았어요.` : `할 일 완료율이 ${todoPct}%예요. 하루에 너무 많은 일(평균 ${(todoTotal / daysCount).toFixed(1)}개)을 잡았을 수 있어요.`)
        : '할 일 목록보다 티켓 위주로 가볍게 하루를 열었어요.';
      nextStep = todoPct < 60 && todoTotal
        ? '내일은 할 일을 최대 3개 이하로 줄이고, 가장 짧은 10분짜리 일부터 체크해 보세요.'
        : '아침에 하루 티켓 한 줄을 적고, 로비 고정 습관 3가지를 체크하는 리듬을 유지해 보세요.';
    } else if (fid === '2F') {
      detail = `편지 ${allMail.length}통 · 생각정리 ${thoughtCnt}건 · 독서기록 ${allNotes.length}건`;
      analysis = allMail.length
        ? (heavyStamps > posStamps ? `속상함·지침·답답함 우표(${heavyStamps}통)가 긍정 우표(${posStamps}통)보다 많았어요. 마음 에너지가 소진된 시기입니다.` : `기쁨·평온·감사 우표(${posStamps}통)가 중심을 잡아주며 정서적으로 안정적인 흐름이었어요.`)
        : (thoughtCnt ? `나를 비추는 생각정리를 ${thoughtCnt}건 남기며 스스로를 돌아봤어요.` : '마음 기록이 아직 비어 있어요.');
      nextStep = heavyStamps > posStamps
        ? '다음 주엔 일정을 조금 덜어내고, 2층 생각거리의 [시간과 에너지] 질문으로 나를 지치게 한 원인을 짚어보세요.'
        : '주 2~3회 [나를 비추는 생각 정리]에 한 줄만 남겨두면 한 달 뒤 나의 말과 생각 변화가 또렷해져요.';
    } else if (fid === '3F') {
      detail = `걷기 ${walkDays}일 (3천:${walkT1} · 6천:${walkT2} · 만보:${manboDays}) · 습관 ${checks}회`;
      analysis = walkDays >= Math.ceil(daysCount * 0.5)
        ? `기간의 절반 이상(${walkDays}일) 몸을 움직이며 건강한 기초 체력을 쌓고 있어요.`
        : `움직임 기록이 ${walkDays}일로 다소 적어요. 큰 운동보다 생활 속 활동량이 필요한 구간입니다.`;
      nextStep = walkDays < Math.ceil(daysCount * 0.4)
        ? '운동 시간을 따로 내기보다 ‘아침 물 한 잔 + 계단 2~3층 오르기’ 2가지만 매일 불을 켜보세요.'
        : (manboDays === 0 ? '꾸준히 잘 걷고 있어요! 다음 주엔 1~2일만 6천보 이상으로 한 단계 올려볼까요?' : '최고의 체력 리듬이에요! 스트레칭과 수분 섭취를 함께 챙겨 피로가 쌓이지 않게 관리해요.');
    } else if (fid === '4F') {
      detail = `청소·정리 체크 ${checks}회 · 모아둔 살림 팁 ${(store.homeTips || []).length}개`;
      analysis = checks >= daysCount ? '매일 공간 정돈이 습관으로 자리 잡았어요.' : `정리 체크가 ${checks}회였어요. 몰아서 치우면 금방 지치기 쉽습니다.`;
      nextStep = '‘자기 전 눈에 보이는 물건 3개 제자리 두기’처럼 1분 컷 습관 1개만 고정해 두면 집이 늘 쾌적해져요.';
    } else if (fid === '9F') {
      detail = `4대 영역 도장 ${kidStampSum}회${topKidObj ? ` (최다: ${topKidObj.ko})` : ''} · 아이 질문 ${kidQCount}건`;
      analysis = kidStampSum
        ? `‘${topKidObj?.ko}’ 영역이 가장 풍성했고, 상대적으로 ‘${lowKidObj?.ko}’ 도장이 적었어요.`
        : '아이방 도장 기록이 아직 없어요.';
      nextStep = lowKidObj
        ? `다음 주엔 ‘${lowKidObj.ko}(${lowKidObj.ex})’ 영역에 2번만 집중해서 균형을 맞춰보세요.`
        : '자기 전 10분 눈 맞추고 오늘 제일 재밌었던 일을 물어보며 대화 도장을 찍어보세요.';
    } else if (fid === '7F') {
      const avg = Math.round(totalSpend / daysCount);
      detail = exList.length
        ? `${spendType} · 총 ${totalSpend.toLocaleString()}원 (일평균 ${avg.toLocaleString()}원)`
        : `기록된 지출 없음 · 알뜰 습관 ${checks}회`;
      analysis = spendSummary;
      nextStep = spendAdvice[0] || '하루 1건만 3초 가계부에 기록해 나의 소비 성향을 파악해 보세요.';
    } else if (fid === '5F') {
      const topMood = Object.entries(studyMoods).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
      detail = `질문 품기 ${studyQDays}일 · 3줄 정리 ${recallDays}일 · 공부 습관 ${checks}회`;
      analysis = studyQDays || recallDays
        ? `질문(${studyQDays}일)과 인출 정리(${recallDays}일)를 병행하고 있어요.${topMood ? ` 주된 배움 기분은 '${topMood}'이었어요.` : ''}`
        : '공부·생각 기록이 아직 적어요.';
      nextStep = topMood === '답답'
        ? '배움이 답답하게 느껴질 땐 분량을 절반으로 줄이고, 핵심 개념 1가지를 초등학생에게 설명하듯 3줄만 써보세요.'
        : '검색 전 5분만 스스로 질문해 보고, 끝날 때 책 덮고 3줄 요약하는 루틴을 주 3회 이어가 보세요.';
    } else if (fid === '8F') {
      detail = topHobbies.length
        ? `취미 활동 ${activeDays}일 · 최다: ${topHobbies.map(([h, c]) => `${h}(${c})`).join(', ')}`
        : `취미 기록 ${activeDays}일 · 습관 ${checks}회`;
      analysis = activeDays >= 2 ? '일상 속에서 나만의 즐거움을 잘 챙기고 있어요.' : '의무적인 일정 사이에 나를 즐겁게 하는 숨구멍이 부족했어요.';
      nextStep = '주말이나 평일 저녁 딱 15분만, 결과물 부담 없이 좋아하는 취미 1가지를 일정표에 먼저 넣어두세요.';
    } else if (fid === 'B1') {
      const bedPct = Math.round((bedtimeOkDays / daysCount) * 100);
      detail = `폰 내려놓기 성공 ${bedtimeOkDays}일 (${bedPct}%) · 꿈 티켓 ${dreamDays}일`;
      analysis = bedPct >= 60
        ? `잠들기 전 디지털 디톡스 성공률(${bedPct}%)이 아주 좋아요. 수면의 질이 높아지는 패턴입니다.`
        : `폰 내려놓기 성공률이 ${bedPct}%${bedtimeLateDays ? `(조금 늦음 ${bedtimeLateDays}일)` : ''}예요. 밤 시간 화면 노출이 피로로 이어질 수 있어요.`;
      nextStep = altCnt < 2
        ? '폰을 치운 뒤 손이 심심하지 않도록, 침대 옆에 종이책이나 따뜻한 차 같은 대체 행동 1가지를 미리 세팅해 두세요.'
        : '대체 행동을 잘 활용하고 있어요! 잠들기 30분 전 충전기에 꽂아두는 기준을 주 5일 목표로 이어가 보세요.';
    } else if (fid === 'RF') {
      detail = `누적 물 주기 ${store.decor.rooftop?.water || 0}회 · 새 친구 ${store.decor.rooftop?.birdVisits || 0}회`;
      analysis = '건강방 물방울과 생활방 씨앗이 모이는 휴식 정원이에요.';
      nextStep = '모아둔 물방울과 씨앗을 주 1회 이상 써서 정원을 채우고 보너스 코인(+10✦)도 챙겨보세요.';
    }

    return { fid, activeDays, checks, rate, detail, analysis, nextStep };
  });

  const ranked = [...floorStats].sort((a, b) => (b.activeDays - a.activeDays) || (b.checks - a.checks));
  const bestFloor = ranked[0]?.activeDays > 0 ? ranked[0].fid : '3F';
  const focusCandidates = [...floorStats].filter(s => s.fid !== 'RF' && s.fid !== bestFloor)
    .sort((a, b) => (a.activeDays - b.activeDays) || (a.checks - b.checks));
  const focusFloor = focusCandidates[0]?.fid || '3F';

  // 종합 향후 방향 Top 3
  const overallAdvice = [];
  const weakestAxis = [
    { name: '몸(건강방)', d: bodyDays, tip: '아침 물 한 잔 + 계단 2~3층 오르기부터 매일 불을 켜보세요.' },
    { name: '마음(마음방)', d: mindDays, tip: '2층 생각거리 질문 1개에 한 줄만 남기며 마음을 정돈해 보세요.' },
    { name: '쉼(밤 쉼터)', d: restDays, tip: '잠들기 30분 전 충전기에 폰을 꽂아두는 루틴을 먼저 잡아보세요.' }
  ].sort((a, b) => a.d - b.d)[0];
  overallAdvice.push(`균형 보완: 3대 축 중 '${weakestAxis.name}'(${weakestAxis.d}일)이 가장 비어 있어요. ${weakestAxis.tip}`);
  if (isFloorEnabled('7F') && spendAdvice[0]) {
    overallAdvice.push(`소비 방향(${spendType}): ${spendAdvice[0]}`);
  }
  const focusStat = floorStats.find(s => s.fid === focusFloor);
  if (focusStat?.nextStep && focusFloor !== '7F') {
    overallAdvice.push(`추천 집중 층(${displayFloorNum(focusFloor)}): ${focusStat.nextStep}`);
  }

  const prevLitDays = countLit(prevDates);
  const litDelta = litDays - prevLitDays;
  const warmLetters = allMail.filter(m => m.mode === 'keep');

  return {
    daysCount, litDays, prevLitDays, litDelta, bodyDays, mindDays, restDays,
    bestFloor, focusFloor, floorStats, spendingProfile, overallAdvice,
    totalSpend, topCats, goodSpendPct, kidTotals, warmLetter: warmLetters[0] || null
  };
}

export function saveConfig({ immediate = false } = {}) {
  store.updatedAt = Date.now(); persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(async () => {
    try {
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify({
        schemaVersion: 10, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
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
// === END OF store.js ===
