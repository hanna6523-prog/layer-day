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

const LOCAL_KEY = 'layer_day_v9';
const DAILY_COIN_CAP = 150;
const LEGACY_STARTER_IDS = new Set([
  'o_mat', 'o_tbl', 'o_sh', 'o_fr', 'o_tb', 'o_pl', 'o_pt', 'o_yg', 'o_tn', 'o_dk', 'o_ln', 'rf_1', 'rf_2', 'rf_3'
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
  return { schemaVersion: 9, updatedAt: 0, ...buildPreset(), daysByMonth: {}, notesByMonth: {}, books: {}, mailbox: [], expensesByMonth: {} };
}

function hydrateStore(rawObj) {
  const base = createEmptyStore();
  if (!rawObj) return base;

  const rawFloors = (rawObj.config?.enabledFloors || base.config.enabledFloors).map(f => (f === '4K' ? '9F' : f));
  const enabledFloors = Array.from(new Set(rawFloors));
  const rawRoutines = (rawObj.routines || base.routines).map(r => (r.floorId === '4K' ? { ...r, floorId: '9F' } : r));
  const rawRooms = { ...(rawObj.decor?.rooms || {}) };
  if (rawRooms['4K'] && !rawRooms['9F']) { rawRooms['9F'] = rawRooms['4K']; delete rawRooms['4K']; }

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
        bgMode: cur.bgMode || 'iso',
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
    const raw = localStorage.getItem(LOCAL_KEY) || localStorage.getItem('layer_day_v8') || localStorage.getItem('layer_day_v7');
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
      if ((r.wordOfDay || '').trim() || (r.oneThing || '').trim() || r.restDay || (r.walkTier || 0) > 0 || Object.values(r.checks || {}).some(Boolean)) litSet.add(ds);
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
  else if (floorId === '2F' || floorId === 'B1') { d.waterDrops = (d.waterDrops || 0) + 1; const
