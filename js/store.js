import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  DECOR_ITEMS, DEFAULT_HOME_TIPS, DEFAULT_ROUTINES_BY_FLOOR, EXPENSE_CATS,
  FLOOR_ORDER, GOAL_BUCKET_TEMPLATES, HOUSE_STAGES, KID_PILLARS, PET_TYPES,
  ROOF_PLANTS, buildPreset, getDisplayFloorNum, getPlantStage, getRoomPrefix,
  isAlwaysOnFloor, itemObj, makeDefaultRoofPlots, makeDefaultRoom, roofPlantObj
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

export function calcDDay(targetDateStr) {
  if (!targetDateStr) return '';
  const today = parseDateStr(getLocalDateStr());
  const target = parseDateStr(targetDateStr);
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return 'D-Day';
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

export function playDing() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC(); const osc = ac.createOscillator(); const g = ac.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(880, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ac.currentTime + 0.14);
    g.gain.setValueAtTime(0.07, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.34);
    osc.connect(g); g.connect(ac.destination); osc.start(); osc.stop(ac.currentTime + 0.35);
  } catch {}
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function normalizePlacedList(list, stripLegacy) {
  return (Array.isArray(list) ? list : [])
    .filter((o) => !stripLegacy || !LEGACY_STARTER_IDS.has(o.id))
    .map((o) => {
      const baseScale = clamp(Number(o.scale || 1), 0.4, 2.2);
      const wScale = clamp(Number(o.wScale ?? baseScale), 0.4, 2.2);
      const hScale = clamp(Number(o.hScale ?? baseScale), 0.4, 2.2);
      return {
        rot: 0,
        flip: false,
        scale: baseScale,
        wScale,
        hScale,
        lockRatio: o.lockRatio !== false,
        z: 3,
        ...o,
        x: clamp(Number(o.x ?? 50), 5, 95),
        y: clamp(Number(o.y ?? 16), 0, 80),
        wScale,
        hScale
      };
    });
}

export function createEmptyStore() {
  return {
    schemaVersion: 13, updatedAt: 0, ...buildPreset(),
    daysByMonth: {}, notesByMonth: {}, books: {}, mailbox: [], expensesByMonth: {}
  };
}

function hydrateStore(rawObj) {
  const base = createEmptyStore();
  if (!rawObj) return base;

  const rawFloors = (rawObj.config?.enabledFloors || base.config.enabledFloors)
    .map((f) => (f === '4K' ? '9F' : f))
    .filter((f) => f !== '6F' && FLOOR_ORDER.includes(f));
  const enabledFloors = Array.from(new Set(['RF', '1F', '2F', '3F', 'B1', ...rawFloors]));

  const rawRoutines = (rawObj.routines || base.routines)
    .filter((r) => r.floorId !== '6F' && !(r.floorId === '1F' && (r.roomId === '101' || LEGACY_WORK_LABELS.has((r.label || '').trim()))))
    .map((r) => {
      let next = { ...r };
      if (next.floorId === '4K') next.floorId = '9F';
      if (next.floorId === '3F' && next.roomId === '303') { next.floorId = 'B1'; next.roomId = 'B101'; }
      if (next.floorId === '2F' && next.roomId === '203') next.roomId = '202_dev';
      if (typeof next.label === 'string' && next.label.includes('짧은 기도')) {
        next.label = next.label.replace(/짧은 기도/g, '순간 기도');
      }
      return next;
    });

  const rawRooms = { ...(rawObj.decor?.rooms || {}) };
  if (rawRooms['4K'] && !rawRooms['9F']) { rawRooms['9F'] = rawRooms['4K']; delete rawRooms['4K']; }
  delete rawRooms['6F'];

  const needStripLegacy = !rawObj.config?.migratedEmptyV9;

  const existingGoals = Array.isArray(rawObj.goalPlanners) ? rawObj.goalPlanners : [];
  const legacyLife = Array.isArray(rawObj.lifePlanners) ? rawObj.lifePlanners : [];
  const existingIds = new Set(existingGoals.map((g) => g.id));
  const migratedGoals = [
    ...existingGoals.map((g) => ({ targetDate: '', ...g })),
    ...legacyLife
      .filter((lp) => lp && !existingIds.has(lp.id))
      .map((lp) => ({
        id: lp.id || genId('gp'),
        cat: lp.templateId === 'travel' ? '여행' : '프로젝트',
        title: lp.title || '나의 프로젝트',
        targetDate: lp.targetDate || '',
        steps: Array.isArray(lp.steps) ? lp.steps : []
      }))
  ];

  const rawRoof = rawObj.decor?.rooftop || {};
  const plots = Array.isArray(rawRoof.plots) && rawRoof.plots.length === 5
    ? rawRoof.plots
    : makeDefaultRoofPlots();

  const cleanBooks = {};
  Object.entries(rawObj.books || {}).forEach(([bid, bk]) => {
    if (bk && typeof bk === 'object' && (bk.title || '').trim()) {
      cleanBooks[bid] = { id: bk.id || bid, ...bk };
    }
  });

  const rawDust = Array.isArray(rawObj.decor?.dustTiles) && rawObj.decor.dustTiles.length === 9
    ? rawObj.decor.dustTiles.map(Boolean)
    : [false, false, false, false, false, false, false, false, false];

  const migratedStage = rawObj.config?.migratedV37Stage
    ? clamp(Number(rawObj.config?.houseStage ?? 0), 0, 4)
    : 0;

  const merged = {
    ...base, ...rawObj,
    config: {
      ...base.config,
      ...(rawObj.config || {}),
      enabledFloors,
      migratedEmptyV9: true,
      migratedV37Stage: true,
      houseStage: migratedStage,
      appMode: rawObj.config?.appMode === 'public' ? 'public' : 'family',
      cozyMode: Boolean(rawObj.config?.cozyMode),
      yearCompass2027: rawObj.config?.yearCompass2027 || ''
    },
    routines: rawRoutines,
    decor: {
      ...base.decor,
      ...(rawObj.decor || {}),
      warmth: Number.isFinite(Number(rawObj.decor?.warmth)) ? Number(rawObj.decor.warmth) : 1,
      dustTiles: rawDust,
      soloPot: {
        water: Number(rawObj.decor?.soloPot?.water || 0),
        harvests: Number(rawObj.decor?.soloPot?.harvests || 0)
      },
      stageActions: Number(rawObj.decor?.stageActions || 0),
      unlockedItems: Array.from(new Set([...base.decor.unlockedItems, ...(rawObj.decor?.unlockedItems || [])])),
      unlockedRoof: [],
      unlockedPets: Array.from(new Set([...base.decor.unlockedPets, ...(rawObj.decor?.unlockedPets || [])])),
      rooftop: {
        water: rawRoof.water ?? 2,
        birdVisits: rawRoof.birdVisits ?? 1,
        plots,
        sunTick: rawRoof.sunTick || 0,
        harvested: rawRoof.harvested || 0
      },
      rooms: rawRooms,
      claimedBoxes: rawObj.decor?.claimedBoxes || {},
      bonusClaims: rawObj.decor?.bonusClaims || {},
      plants: rawObj.decor?.plants || base.decor.plants
    },
    homeTips: Array.isArray(rawObj.homeTips) && rawObj.homeTips.length ? rawObj.homeTips : [...DEFAULT_HOME_TIPS],
    customQuotes: Array.isArray(rawObj.customQuotes) ? rawObj.customQuotes : [],
    customHobbies: Array.isArray(rawObj.customHobbies) ? rawObj.customHobbies : [],
    hobbyFromStudy: Array.isArray(rawObj.hobbyFromStudy) ? rawObj.hobbyFromStudy : [],
    customExpenseCats: Array.isArray(rawObj.customExpenseCats) ? rawObj.customExpenseCats : [],
    studyCompass: {
      activeField: rawObj.studyCompass?.activeField || 'human',
      focusTopic: rawObj.studyCompass?.focusTopic || '',
      curiosities: Array.isArray(rawObj.studyCompass?.curiosities) ? rawObj.studyCompass.curiosities : []
    },
    studyPlans: Array.isArray(rawObj.studyPlans) ? rawObj.studyPlans : [],
    goalPlanners: migratedGoals,
    lifePlanners: [],
    qnaAnswers: rawObj.qnaAnswers && typeof rawObj.qnaAnswers === 'object' ? rawObj.qnaAnswers : {},
    awardPicks: rawObj.awardPicks && typeof rawObj.awardPicks === 'object' ? rawObj.awardPicks : {},
    awardFrame: rawObj.awardFrame || 'burgundy',
    daysByMonth: rawObj.daysByMonth || {},
    notesByMonth: rawObj.notesByMonth || {},
    books: cleanBooks,
    mailbox: rawObj.mailbox || [],
    expensesByMonth: rawObj.expensesByMonth || {},
    prayers: rawObj.prayers || []
  };

  FLOOR_ORDER.forEach((fid) => {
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

export function getHouseStage() {
  return clamp(Number(store.config.houseStage ?? 0), 0, 4);
}
export function getStageInfo(stageNum = getHouseStage()) {
  return HOUSE_STAGES[clamp(Number(stageNum), 0, 4)] || HOUSE_STAGES[0];
}
export function isFloorUnlockedByStage(id) {
  return getStageInfo().unlockFloors.includes(id);
}
export const isFloorEnabled = (id) => FLOOR_ORDER.includes(id)
  && isFloorUnlockedByStage(id)
  && (isAlwaysOnFloor(id) || (store.config.enabledFloors || []).includes(id));

export const displayFloorNum = (id) => {
  const active = FLOOR_ORDER.filter(isFloorEnabled);
  return getDisplayFloorNum(id, active);
};
export const displayRoomCode = (id, suffix = '01') => {
  const active = FLOOR_ORDER.filter(isFloorEnabled);
  const p = getRoomPrefix(id, active);
  return `${p}${suffix}호`;
};

export function setHouseStage(stageNum) {
  const next = clamp(Number(stageNum), 0, 4);
  store.config.houseStage = next;
  if (next >= 1) {
    store.decor.dustTiles = [true, true, true, true, true, true, true, true, true];
  }
  saveConfig({ immediate: true });
  return next;
}

export function tryAdvanceHouseStage() {
  const cur = getHouseStage();
  const d = store.decor;
  let next = cur;
  if (cur === 0 && Array.isArray(d.dustTiles) && d.dustTiles.every(Boolean)) next = 1;
  else if (cur === 1 && (d.stageActions || 0) >= 6) next = 2;
  else if (cur === 2 && (d.stageActions || 0) >= 12) next = 3;
  else if (cur === 3 && (d.stageActions || 0) >= 20) next = 4;

  if (next > cur) {
    store.config.houseStage = next;
    playDing();
    const info = getStageInfo(next);
    onToast(`🎉 우리 집이 넓어졌어요! [${info.short}] 열림!`);
    saveConfig({ immediate: true });
    return next;
  }
  return null;
}

export function recordStageAction(amount = 1) {
  store.decor.stageActions = (store.decor.stageActions || 0) + amount;
  return tryAdvanceHouseStage();
}

export function wipeDustTile(idx) {
  if (!Array.isArray(store.decor.dustTiles) || store.decor.dustTiles.length !== 9) {
    store.decor.dustTiles = [false, false, false, false, false, false, false, false, false];
  }
  if (idx < 0 || idx > 8 || store.decor.dustTiles[idx]) return { ok: false };
  store.decor.dustTiles[idx] = true;
  const doneCnt = store.decor.dustTiles.filter(Boolean).length;
  grantCoins(4);
  if (doneCnt % 3 === 0) store.decor.waterDrops = (store.decor.waterDrops || 0) + 1;
  playDing();
  const newStage = tryAdvanceHouseStage();
  saveConfig({ immediate: true });
  return { ok: true, doneCnt, allDone: doneCnt >= 9, newStage };
}

export function doPauseRest(dateStr) {
  const rec = getDayRec(dateStr);
  rec.pauseCount = (rec.pauseCount || 0) + 1;
  rec.restDay = true;
  store.decor.warmth = (store.decor.warmth || 0) + 1;
  const c = grantCoins(10, dateStr);
  playDing();
  const newStage = recordStageAction(1);
  saveDay(dateStr);
  saveConfig({ immediate: true });
  return { warmth: store.decor.warmth, coins: c, pauseCount: rec.pauseCount, newStage };
}

export function clearWorryNote(dateStr, text) {
  const v = (text || '').trim();
  if (!v) return { ok: false };
  const rec = getDayRec(dateStr);
  rec.clearedWorries = rec.clearedWorries || [];
  rec.clearedWorries.unshift({ id: genId('cw'), text: v, at: Date.now() });
  store.decor.warmth = (store.decor.warmth || 0) + 1;
  const c = grantCoins(10, dateStr);
  playDing();
  const newStage = recordStageAction(1);
  saveDay(dateStr);
  saveConfig({ immediate: true });
  return { ok: true, coins: c, warmth: store.decor.warmth, newStage };
}

export function waterSoloPot(dateStr) {
  const d = store.decor;
  if (!d.soloPot) d.soloPot = { water: 0, harvests: 0 };
  if (d.soloPot.water >= 3) {
    const got = grantCoins(20, dateStr);
    d.soloPot.harvests = (d.soloPot.harvests || 0) + 1;
    d.soloPot.water = 0;
    playDing();
    const newStage = recordStageAction(1);
    saveConfig({ immediate: true });
    onToast(`🌸 작은 화분 꽃을 피웠어요! (+${got}✦)`);
    return { ok: true, harvested: true, water: 0, harvests: d.soloPot.harvests, newStage };
  }
  if ((d.waterDrops || 0) <= 0) return { ok: false, reason: 'no_water' };
  d.waterDrops -= 1;
  d.soloPot.water += 1;
  playDing();
  const newStage = recordStageAction(1);
  saveConfig({ immediate: true });
  return { ok: true, harvested: false, water: d.soloPot.water, harvests: d.soloPot.harvests || 0, newStage };
}

export function setCozyMode(on, dateStr = getLocalDateStr()) {
  const next = Boolean(on);
  store.config.cozyMode = next;
  try { localStorage.setItem('layer_day_cozy', next ? '1' : '0'); } catch {}
  document.documentElement.setAttribute('data-cozy', next ? '1' : '0');
  let grantedWarmth = false;
  if (next) {
    const key = `${dateStr}:cozy_warmth`;
    if (!store.decor.bonusClaims[key]) {
      store.decor.bonusClaims[key] = true;
      store.decor.warmth = (store.decor.warmth || 0) + 1;
      const rec = getDayRec(dateStr);
      rec.restDay = true;
      recordStageAction(1);
      saveDay(dateStr);
      grantedWarmth = true;
    }
  }
  saveConfig({ immediate: true });
  return { cozyMode: next, grantedWarmth };
}

export function saveBookQuoteLine(dateStr, bookTitle, quoteText) {
  const rec = getDayRec(dateStr);
  const q = (quoteText || '').trim();
  const t = (bookTitle || '').trim() || '오늘 읽은 책';
  if (!q) return false;
  rec.bookQuoteTitle = t;
  rec.bookQuote = q;
  const bookRt = store.routines.find((r) => r.floorId === '2F' && (r.roomId === '202_book' || (r.label || '').includes('책 15분')));
  if (bookRt) rec.checks[bookRt.id] = 'O';
  rewardHabitAction({ floorId: '2F', kind: 'book_quote', dateStr });
  recordStageAction(1);
  saveDay(dateStr);
  return true;
}

export function toggleBodyPart(dateStr, part) {
  const rec = getDayRec(dateStr);
  const cur = rec.bodyRecovery.parts || [];
  rec.bodyRecovery.parts = cur.includes(part) ? cur.filter((x) => x !== part) : [...cur, part];
  saveDay(dateStr);
}

export function toggleBodyRecoveryChip(dateStr, chipId) {
  const rec = getDayRec(dateStr);
  const cur = rec.bodyRecovery.actions || [];
  const on = cur.includes(chipId);
  rec.bodyRecovery.actions = on ? cur.filter((x) => x !== chipId) : [...cur, chipId];
  saveDay(dateStr);
  if (!on) {
    rewardHabitAction({ floorId: '3F', kind: `brec_${chipId}`, dateStr });
    recordStageAction(1);
  }
  return !on;
}

export function saveBodyRecoverySignal(dateStr, text) {
  const rec = getDayRec(dateStr);
  rec.bodyRecovery.signal = (text || '').trim();
  saveDay(dateStr);
  if (rec.bodyRecovery.signal) rewardHabitAction({ floorId: '3F', kind: 'brec_signal', dateStr });
}

export function saveQnaAnswer(qId, text) {
  if (!store.qnaAnswers) store.qnaAnswers = {};
  const v = (text || '').trim();
  if (v) store.qnaAnswers[qId] = v;
  else delete store.qnaAnswers[qId];
  saveConfig({ immediate: true });
}

export function setAwardPick(qId, text) {
  if (!store.awardPicks) store.awardPicks = {};
  const v = (text || '').trim();
  if (v) store.awardPicks[qId] = v;
  else delete store.awardPicks[qId];
  saveConfig({ immediate: true });
}

export function setYearCompass2027(text) {
  store.config.yearCompass2027 = (text || '').trim();
  saveConfig({ immediate: true });
}

export function setAwardFrame(frameId) {
  store.awardFrame = frameId || 'burgundy';
  saveConfig({ immediate: true });
}

export function getAutoAwardSuggestions() {
  const res = {
    book: [], bookQuote: [], meal: [], expense: [], expenseGood: [], expenseMeh: [],
    declutter: [], clear: [], gratitude: [], hobby: [], drink: []
  };
  Object.values(store.books || {}).forEach((b) => { if (b?.title) res.book.push(b.title); });
  Object.values(store.daysByMonth || {}).forEach((m) => {
    Object.values(m || {}).forEach((r) => {
      if (r?.bookQuote) res.bookQuote.push(r.bookQuoteTitle ? `${r.bookQuote} (${r.bookQuoteTitle})` : r.bookQuote);
      if (r?.gratitude) res.gratitude.push(r.gratitude);
      if (r?.declutterLog) res.declutter.push(r.declutterLog);
      (r?.meals || []).forEach((ml) => { if (ml?.text) res.meal.push(ml.text); });
      (r?.clearedWorries || []).forEach((cw) => { if (cw?.text) res.clear.push(cw.text); });
      (r?.hobbiesDone || []).forEach((hb) => res.hobby.push(hb));
      if (r?.hobbyLog?.drink) res.drink.push(r.hobbyLog.drink);
    });
  });
  Object.values(store.expensesByMonth || {}).forEach((list) => {
    (list || []).forEach((e) => {
      if (!e?.memo && !e?.amount) return;
      const label = e.memo ? `${e.memo} (${(e.amount || 0).toLocaleString()}원)` : `${(e.amount || 0).toLocaleString()}원`;
      res.expense.push(label);
      if (e.mood === 'good') res.expenseGood.push(label);
      if (e.mood === 'meh') res.expenseMeh.push(label);
    });
  });
  Object.keys(res).forEach((k) => {
    res[k] = Array.from(new Set(res[k])).slice(0, 6);
  });
  return res;
}

export function buildFourLinePostcard(dateStr) {
  const rec = getDayRec(dateStr);
  const doneHabits = Object.values(rec.checks || {}).filter((v) => v === 'O' || v === 'T').length;
  const line1 = rec.wordOfDay
    ? `오늘은 '${rec.wordOfDay}' 날로 천천히 걸었어요.`
    : (rec.restDay ? '오늘은 잠시 멈춰 서서 포근하게 쉬어갔어요.' : '오늘도 내 집의 문을 열고 차분히 하루를 보냈어요.');
  const line2 = rec.clearedWorries?.length
    ? `마음속 걱정 '${rec.clearedWorries[0].text}'을(를) 종이비행기로 멀리 비웠어요.`
    : (rec.declutterLog ? `'${rec.declutterLog}'을(를) 정리하며 공간을 가볍게 비웠어요.` : '머릿속 복잡한 생각들을 잠시 내려놓고 숨을 골랐어요.');
  const line3 = rec.bookQuote
    ? `책 속 한 문장: "${rec.bookQuote}"`
    : (rec.gratitude ? `감사한 순간: "${rec.gratitude}"` : (doneHabits > 0 ? `작은 약속 ${doneHabits}가지를 내 속도로 차곡차곡 세웠어요.` : '무엇을 많이 하지 않아도 머물렀다는 것만으로 충분한 날이에요.'));
  const line4 = `집의 온기 ${store.decor.warmth || 0} · 물방울 ${store.decor.waterDrops || 0} · 현재 ${getStageInfo().short}`;
  return [line1, line2, line3, line4];
}

export function getAllExpenseCats() {
  return [...(store.customExpenseCats || []), ...EXPENSE_CATS];
}
export function addCustomExpenseCat(name, icon = '🏷️') {
  const ko = (name || '').trim();
  if (!ko) return null;
  const dup = getAllExpenseCats().find((c) => c.ko === ko);
  if (dup) return dup;
  const item = { id: genId('ec'), icon: (icon || '🏷️').trim() || '🏷️', ko, custom: true };
  store.customExpenseCats = [item, ...(store.customExpenseCats || [])];
  saveConfig({ immediate: true });
  return item;
}
export function deleteCustomExpenseCat(catId) {
  store.customExpenseCats = (store.customExpenseCats || []).filter((c) => c.id !== catId);
  saveConfig({ immediate: true });
}

export function ensureDefaultRoutines(floorId) {
  const has = (store.routines || []).some((r) => r.floorId === floorId);
  if (!has && DEFAULT_ROUTINES_BY_FLOOR[floorId]) {
    DEFAULT_ROUTINES_BY_FLOOR[floorId].forEach((r, idx) => {
      store.routines.push({ id: genId(`rt_${floorId}_${idx}`), floorId, ...r });
    });
  }
}

export function ensureDevotionRoutines() {
  if (!store.config.devotionOn) return;
  const has = (store.routines || []).some((r) => r.floorId === '2F' && (r.roomId === '202_dev' || r.roomId === '203' || (r.label || '').includes('말씀')));
  if (!has) {
    (DEFAULT_ROUTINES_BY_FLOOR['2F_devotion'] || []).forEach((r, idx) => {
      store.routines.push({ id: genId(`rt_dev_${idx}`), floorId: '2F', ...r });
    });
  }
}

export function getDayRec(dateStr) {
  const ym = getYM(dateStr);
  if (!store.daysByMonth[ym]) store.daysByMonth[ym] = {};
  if (!store.daysByMonth[ym][dateStr]) {
    store.daysByMonth[ym][dateStr] = {
      wordOfDay: '', oneThing: '', gratitude: '',
      bookQuote: '', bookQuoteTitle: '',
      clearedWorries: [], pauseCount: 0,
      bodyRecovery: { parts: [], actions: [], signal: '' },
      studyQuestion: '', recallNote: '', studyVocab: '', studyMood: '',
      dreamTicket: '', weather: 'sun', restDay: false, walkTier: 0, ownPace: false,
      microWorkouts: [], meals: [], mealTags: [],
      choresDone: [], declutterZones: [], declutterLog: '',
      checks: {}, kidPillars: {}, kidQuestions: {}, kidStudyLog: {},
      hobbiesDone: [], hobbyLog: { drink: '', memo: '' }, todos: [],
      thoughtAnswers: [],
      digitalLog: { bedtimeOk: null, altDone: [] }
    };
  }
  const r = store.daysByMonth[ym][dateStr];
  r.gratitude = r.gratitude || '';
  r.bookQuote = r.bookQuote || '';
  r.bookQuoteTitle = r.bookQuoteTitle || '';
  r.clearedWorries = Array.isArray(r.clearedWorries) ? r.clearedWorries : [];
  r.pauseCount = Number(r.pauseCount || 0);
  r.bodyRecovery = r.bodyRecovery && typeof r.bodyRecovery === 'object'
    ? {
        parts: Array.isArray(r.bodyRecovery.parts) ? r.bodyRecovery.parts : [],
        actions: Array.isArray(r.bodyRecovery.actions) ? r.bodyRecovery.actions : [],
        signal: r.bodyRecovery.signal || ''
      }
    : { parts: [], actions: [], signal: '' };
  r.studyVocab = r.studyVocab || '';
  r.checks = r.checks || {}; r.kidPillars = r.kidPillars || {}; r.kidQuestions = r.kidQuestions || {};
  r.kidStudyLog = r.kidStudyLog || {};
  r.microWorkouts = Array.isArray(r.microWorkouts) ? r.microWorkouts : [];
  r.meals = Array.isArray(r.meals) ? r.meals : [];
  r.mealTags = Array.isArray(r.mealTags) ? r.mealTags : [];
  r.choresDone = Array.isArray(r.choresDone) ? r.choresDone : [];
  r.declutterZones = Array.isArray(r.declutterZones) ? r.declutterZones : [];
  r.declutterLog = r.declutterLog || '';
  r.hobbiesDone = r.hobbiesDone || [];
  r.hobbyLog = r.hobbyLog || { drink: '', memo: '' };
  r.todos = r.todos || [];
  r.thoughtAnswers = Array.isArray(r.thoughtAnswers) ? r.thoughtAnswers : [];
  r.digitalLog = r.digitalLog || { bedtimeOk: null, altDone: [] };
  return r;
}

export function analyzeDailyMeals(meals = [], mealTags = []) {
  const txt = (meals || []).map((m) => m.text || '').join(' ').toLowerCase();
  const tags = new Set(mealTags || []);
  const has = (kwList) => kwList.some((k) => txt.includes(k));

  const veg = tags.has('veg') || has(['샐러드', '채소', '야채', '나물', '양배추', '당근', '사과', '과일', '브로콜리', '토마토', '오이', '김치', '쌈', '버섯', '시금치', '주스', 'cca']);
  const protein = tags.has('protein') || has(['달걀', '계란', '두부', '닭', '고기', '돼지', '소고기', '생선', '고등어', '참치', '콩', '요거트', '우유', '치즈', '보쌈', '불고기', '샤브', '오리', '새우']);
  const grain = tags.has('grain') || has(['현미', '잡곡', '귀리', '오트밀', '밥', '고구마', '감자', '통밀', '누룽지']);
  const water = tags.has('water') || has(['물', '차', '허브', '캐모마일', '페퍼민트', '보리차', '작두콩', '녹차', '디카페인']);
  const heavy = tags.has('carb') || tags.has('sweet') || has(['라면', '빵', '케이크', '과자', '치킨', '피자', '떡볶이', '아이스크림', '콜라', '탕후루', '마라', '튀김', '도넛', '국수', '파스타']);

  const filled = [veg, protein, grain, water].filter(Boolean).length;
  const totalCount = (meals || []).length + tags.size;
  if (!totalCount) {
    return { empty: true, score: 0, veg, protein, grain, water, heavy, msg: '오늘 먹은 음식이나 태그를 톡 남기면 식단 균형을 바로 알려드려요.' };
  }

  let score = Math.min(100, filled * 24 + (heavy ? -10 : 6));
  if (score < 20) score = 20;

  let msg = '';
  if (veg && protein && !heavy) {
    msg = '채소와 단백질이 균형 있게 챙겨졌어요! 따뜻한 물이나 차로 수분도 이어가 보세요.';
  } else if (heavy && !veg) {
    msg = '밀가루·단 음식이 조금 있었어요. 다음 끼니엔 채소 반찬이나 따뜻한 차 한 잔으로 속을 가볍게 달래보세요.';
  } else if (!protein) {
    msg = '단백질이 살짝 아쉬워요. 삶은 달걀·두부·요거트 중 하나만 곁들이면 훨씬 든든해요.';
  } else if (!veg) {
    msg = '초록 채소나 과일이 조금 비어 있어요. 샐러드나 과일 한 조각을 곁들여 보세요.';
  } else if (!water) {
    msg = '식사 구성이 좋아요! 오후엔 미지근한 물이나 허브차 한 잔으로 수분을 채워주세요.';
  } else {
    msg = '골고루 잘 드시고 계세요! 천천히 꼭꼭 씹어 먹는 리듬을 이어가 보세요.';
  }
  return { empty: false, score, veg, protein, grain, water, heavy, msg };
}

export function setStudyCompassField(fieldId) { store.studyCompass.activeField = fieldId; saveConfig(); }
export function setStudyFocusTopic(topic) { store.studyCompass.focusTopic = (topic || '').trim(); saveConfig(); }
export function addStudyCuriosity(text, fieldId) {
  const v = (text || '').trim();
  if (!v) return;
  store.studyCompass.curiosities.unshift({
    id: genId('cur'), text: v, field: fieldId || store.studyCompass.activeField || 'human', date: getLocalDateStr()
  });
  if (store.studyCompass.curiosities.length > 40) store.studyCompass.curiosities = store.studyCompass.curiosities.slice(0, 40);
  rewardHabitAction({ floorId: '5F', kind: 'curiosity' });
  saveConfig({ immediate: true });
}
export function deleteStudyCuriosity(id) {
  store.studyCompass.curiosities = (store.studyCompass.curiosities || []).filter((c) => c.id !== id);
  saveConfig({ immediate: true });
}
export function sendStudyToHobby(name) {
  const v = (name || '').trim();
  if (!v) return false;
  if (!store.customHobbies.includes(v)) store.customHobbies.unshift(v);
  if (!store.hobbyFromStudy.includes(v)) store.hobbyFromStudy.unshift(v);
  saveConfig({ immediate: true });
  return true;
}

export function plantRoofPlot(slotIdx, plantId) {
  const rf = store.decor.rooftop;
  if (!Array.isArray(rf.plots) || rf.plots.length !== 5) rf.plots = makeDefaultRoofPlots();
  if (slotIdx < 0 || slotIdx > 4) return null;
  const pl = roofPlantObj(plantId);
  rf.plots[slotIdx] = { plantId: pl.id, growth: 0 };
  playDing();
  recordStageAction(1);
  saveConfig({ immediate: true });
  return pl;
}

export function waterRoofPlot(slotIdx) {
  const d = store.decor;
  if ((d.waterDrops || 0) <= 0) return { ok: false, reason: 'no_water' };
  const rf = d.rooftop;
  if (!Array.isArray(rf.plots) || rf.plots.length !== 5) rf.plots = makeDefaultRoofPlots();
  const slot = rf.plots[slotIdx];
  if (!slot) return { ok: false, reason: 'empty' };
  if (slot.growth >= 3) return { ok: false, reason: 'max' };
  d.waterDrops -= 1;
  rf.water = (rf.water || 0) + 1;
  slot.growth = Math.min(3, (slot.growth || 0) + 1);
  playDing();
  recordStageAction(1);
  saveConfig({ immediate: true });
  const pl = roofPlantObj(slot.plantId);
  onToast(`💧 ${pl.ko}에 물을 줬어요! (${slot.growth + 1}/4단계)`);
  return { ok: true, growth: slot.growth, plant: pl };
}

export function harvestRoofPlot(slotIdx) {
  const rf = store.decor.rooftop;
  const slot = rf?.plots?.[slotIdx];
  if (!slot || slot.growth < 3) return null;
  const pl = roofPlantObj(slot.plantId);
  const got = grantCoins(pl.harvestCoins || 20);
  rf.harvested = (rf.harvested || 0) + 1;
  rf.plots[slotIdx] = { plantId: pl.id, growth: 1 };
  playDing();
  recordStageAction(1);
  saveConfig({ immediate: true });
  onToast(`${pl.icon} ${pl.ko} 수확 완료! (+${got}✦) 새 싹이 다시 돋아나요!`);
  return { plant: pl, coins: got };
}

export function clearRoofPlot(slotIdx) {
  const rf = store.decor.rooftop;
  if (!Array.isArray(rf.plots)) return;
  rf.plots[slotIdx] = null;
  saveConfig({ immediate: true });
}

function autoTickRoofGrowth() {
  const rf = store.decor.rooftop;
  if (!Array.isArray(rf?.plots)) return;
  rf.sunTick = (rf.sunTick || 0) + 1;
  if (rf.sunTick % 2 !== 0) return;
  const growable = rf.plots.filter((p) => p && p.growth < 3);
  if (growable.length) {
    const target = growable[Math.floor(Math.random() * growable.length)];
    target.growth = Math.min(3, (target.growth || 0) + 1);
  }
}

export function saveGratitudeLine(dateStr, text) {
  const rec = getDayRec(dateStr);
  const v = (text || '').trim();
  rec.gratitude = v;
  const grRt = store.routines.find((r) => r.floorId === '2F' && (r.label || '').includes('감사'));
  if (grRt && v) rec.checks[grRt.id] = 'O';
  if (v) {
    rewardHabitAction({ floorId: '2F', kind: 'gratitude', dateStr });
    recordStageAction(1);
  }
  saveDay(dateStr);
}

export function addStudyPlan({ ownerId = 'self', subject, examDate = '', targetRounds = 1 }) {
  const v = (subject || '').trim();
  if (!v) return;
  store.studyPlans.unshift({
    id: genId('sp'), ownerId, subject: v, examDate,
    targetRounds: Math.max(1, Number(targetRounds) || 1),
    doneRounds: 0, tasks: []
  });
  saveConfig({ immediate: true });
}
export function stepStudyRound(planId) {
  const p = store.studyPlans.find((x) => x.id === planId);
  if (!p) return;
  p.doneRounds = p.doneRounds >= p.targetRounds ? 0 : p.doneRounds + 1;
  rewardHabitAction({ floorId: p.ownerId === 'self' ? '5F' : '9F', kind: `study_${planId}_${p.doneRounds}` });
  saveConfig({ immediate: true });
}
export function addStudyTask(planId, text) {
  const p = store.studyPlans.find((x) => x.id === planId);
  const v = (text || '').trim();
  if (!p || !v) return;
  p.tasks.push({ id: genId('st'), text: v, done: false });
  saveConfig({ immediate: true });
}
export function toggleStudyTask(planId, taskId) {
  const p = store.studyPlans.find((x) => x.id === planId);
  const t = p?.tasks?.find((x) => x.id === taskId);
  if (!t) return;
  t.done = !t.done;
  if (t.done) rewardHabitAction({ floorId: p.ownerId === 'self' ? '5F' : '9F', kind: `stask_${taskId}` });
  saveConfig({ immediate: true });
}
export function deleteStudyTask(planId, taskId) {
  const p = store.studyPlans.find((x) => x.id === planId);
  if (!p) return;
  p.tasks = (p.tasks || []).filter((t) => t.id !== taskId);
  saveConfig({ immediate: true });
}
export function deleteStudyPlan(planId) {
  store.studyPlans = store.studyPlans.filter((x) => x.id !== planId);
  saveConfig({ immediate: true });
}

export function addGoalPlanner({ title, cat = '버킷리스트', targetDate = '', milestones = [] }) {
  const v = (title || '').trim();
  if (!v) return;
  const tpl = GOAL_BUCKET_TEMPLATES.find((g) => g.title === v);
  const baseSteps = milestones.length ? milestones : (tpl?.milestones || ['첫 번째 작은 준비하기', '중간 점검하기', '나만의 방식으로 완성하기']);
  store.goalPlanners.unshift({
    id: genId('gp'),
    cat: cat || tpl?.cat || '버킷리스트',
    title: v,
    targetDate: (targetDate || '').trim(),
    steps: baseSteps.map((t, i) => ({ id: genId(`gs_${i}`), text: t, done: false }))
  });
  saveConfig({ immediate: true });
}
export function addGoalStep(goalId, text) {
  const g = store.goalPlanners.find((x) => x.id === goalId);
  const v = (text || '').trim();
  if (!g || !v) return;
  g.steps.push({ id: genId('gs'), text: v, done: false });
  saveConfig({ immediate: true });
}
export function toggleGoalStep(goalId, stepId) {
  const g = store.goalPlanners.find((x) => x.id === goalId);
  const s = g?.steps?.find((x) => x.id === stepId);
  if (!s) return;
  s.done = !s.done;
  if (s.done) rewardHabitAction({ floorId: '2F', kind: `goal_${stepId}` });
  saveConfig({ immediate: true });
}
export function deleteGoalStep(goalId, stepId) {
  const g = store.goalPlanners.find((x) => x.id === goalId);
  if (!g) return;
  g.steps = (g.steps || []).filter((s) => s.id !== stepId);
  saveConfig({ immediate: true });
}
export function deleteGoalPlanner(goalId) {
  store.goalPlanners = store.goalPlanners.filter((x) => x.id !== goalId);
  saveConfig({ immediate: true });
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
  const body = (rec.walkTier || 0) > 0
    || (rec.microWorkouts || []).length > 0
    || (rec.meals || []).length > 0
    || (rec.mealTags || []).length > 0
    || (rec.bodyRecovery?.actions || []).length > 0
    || Boolean((rec.bodyRecovery?.signal || '').trim())
    || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find((r) => r.id === id)?.floorId === '3F');
  const hasNote = Object.values(store.notesByMonth[ym] || {}).some((n) => n.date === dateStr);
  const hasMail = (store.mailbox || []).some((m) => m.date === dateStr);
  const hasThought = (rec.thoughtAnswers || []).length > 0;
  const mind = hasNote || hasMail || hasThought
    || Boolean((rec.gratitude || '').trim())
    || Boolean((rec.bookQuote || '').trim())
    || (rec.clearedWorries || []).length > 0
    || rec.ownPace
    || Object.entries(rec.checks).some(([id, v]) => (v === 'O' || v === 'T') && store.routines.find((r) => r.id === id)?.floorId === '2F');
  const rest = rec.restDay || (rec.pauseCount || 0) > 0 || rec.digitalLog.bedtimeOk === 'O' || (rec.digitalLog.altDone || []).length > 0 || Boolean((rec.dreamTicket || '').trim());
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
  Object.values(store.daysByMonth || {}).forEach((m) => {
    Object.entries(m || {}).forEach(([ds, r]) => {
      if ((r.wordOfDay || '').trim() || (r.gratitude || '').trim() || (r.bookQuote || '').trim() || r.restDay || (r.pauseCount || 0) > 0 || (r.clearedWorries || []).length > 0 || (r.walkTier || 0) > 0 || (r.microWorkouts || []).length > 0 || (r.bodyRecovery?.actions || []).length > 0 || (r.thoughtAnswers || []).length > 0 || Object.values(r.checks || {}).some(Boolean)) litSet.add(ds);
    });
  });
  (store.mailbox || []).forEach((m) => { if (m?.date) litSet.add(m.date); });
  const totalWater = (store.decor.rooftop?.water || 0) + (store.decor.soloPot?.water || 0) + Object.values(store.decor.plants || {}).reduce((s, p) => s + (p.water || 0), 0);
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
  if (getHouseStage() < 1) return false;
  const d = store.decor;
  const stats = getUnlockStats();
  const coins = d.coins || 0;
  return DECOR_ITEMS.some((it) => !d.unlockedItems.includes(it.id) && getUnlockStatus(it, stats).unlocked && coins >= it.price)
    || PET_TYPES.some((p) => !d.unlockedPets.includes(p.id) && getUnlockStatus(p, stats).unlocked && coins >= p.price);
}

export function rewardHabitAction({ floorId, kind, dateStr = getLocalDateStr() }) {
  const d = store.decor;
  const key = `${dateStr}:${kind}:${floorId || 'any'}`;
  if (d.bonusClaims[key]) return;
  d.bonusClaims[key] = true;
  d.counts[floorId] = (d.counts[floorId] || 0) + 1;
  autoTickRoofGrowth();
  recordStageAction(1);

  let msg = '';
  if (floorId === '3F') { d.waterDrops = (d.waterDrops || 0) + 2; const c = grantCoins(10, dateStr); msg = `💧 물 +2 · ✦ +${c}`; }
  else if (floorId === 'B1') { d.warmth = (d.warmth || 0) + 1; d.waterDrops = (d.waterDrops || 0) + 1; const c = grantCoins(15, dateStr); msg = `🕯️ 온기 +1 · 💧 +1 · ✦ +${c}`; }
  else if (floorId === '2F') { d.waterDrops = (d.waterDrops || 0) + 1; const c = grantCoins(15, dateStr); msg = `✦ +${c} · 💧 물 +1`; }
  else { d.seeds = (d.seeds || 0) + 1; const c = grantCoins(12, dateStr); msg = `✦ +${c} · 🌱 씨앗 +1`; }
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
  const notOwned = DECOR_ITEMS.filter((it) => !d.unlockedItems.includes(it.id));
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
  if (floorId === 'RF') {
    if (!Array.isArray(d.rooftop.plots)) d.rooftop.plots = makeDefaultRoofPlots();
    const planted = d.rooftop.plots.filter(Boolean);
    if (!planted.length) {
      onToast('🌱 빈 화분을 먼저 눌러 꽃이나 채소 씨앗을 심어보세요!');
      return 'empty';
    }
    const growable = planted.filter((p) => p.growth < 3);
    if (!growable.length) {
      onToast('✨ 다 자란 꽃·채소가 있어요! 화분을 톡 눌러 수확해 보세요!');
      return 'ready';
    }
    d.waterDrops -= 1;
    d.rooftop.water = (d.rooftop.water || 0) + 1;
    growable.forEach((p) => { p.growth = Math.min(3, (p.growth || 0) + 1); });
    playDing();
    recordStageAction(1);
    saveConfig({ immediate: true });
    onToast(`💧 옥상 화분 ${growable.length}칸이 쑥쑥 자랐어요!`);
    return growable.length;
  }
  d.waterDrops -= 1;
  if (!d.plants[floorId]) d.plants[floorId] = { type: 'monstera', water: 0 };
  d.plants[floorId].water += 1;
  const st = getPlantStage(d.plants[floorId].water);
  playDing();
  recordStageAction(1);
  saveConfig({ immediate: true });
  onToast(`💧 ${st.icon} ${st.ko} 단계로 자랐어요!`);
  return st;
}

export function feedRoofBirds() {
  const d = store.decor;
  if ((d.seeds || 0) <= 0) return false;
  d.seeds -= 1;
  d.rooftop.birdVisits = (d.rooftop.birdVisits || 0) + 1;
  grantCoins(10);
  playDing();
  recordStageAction(1);
  saveConfig({ immediate: true });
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
  } else if (kind === 'pet') {
    const p = PET_TYPES.find((x) => x.id === id);
    if (!p || d.unlockedPets.includes(id)) return { ok: false, reason: 'owned' };
    if (!getUnlockStatus(p, stats).unlocked) return { ok: false, reason: 'locked', req: p.unlock.label };
    if (d.coins < p.price) return { ok: false, reason: 'coins' };
    d.coins -= p.price; d.unlockedPets.push(id);
  }
  playDing(); saveConfig({ immediate: true });
  return { ok: true };
}

export function addHomeTip(cat, text) { if (!text.trim()) return; store.homeTips.unshift({ id: genId('ht'), cat, text: text.trim(), fav: false }); saveConfig({ immediate: true }); }
export function toggleHomeTipFav(id) { const t = store.homeTips.find((x) => x.id === id); if (t) { t.fav = !t.fav; saveConfig({ immediate: true }); } }
export function deleteHomeTip(id) { store.homeTips = store.homeTips.filter((x) => x.id !== id); saveConfig({ immediate: true }); }
export function addCustomQuote(text, src) { if (!text.trim()) return; store.customQuotes.unshift({ id: genId('cq'), ko: text.trim(), src: (src || '나의 문장').trim() }); saveConfig({ immediate: true }); }
export function deleteCustomQuote(id) { store.customQuotes = store.customQuotes.filter((x) => x.id !== id); saveConfig({ immediate: true }); }
export function addCustomHobby(name) { const v = (name || '').trim(); if (!v) return; if (!store.customHobbies.includes(v)) store.customHobbies.unshift(v); saveConfig({ immediate: true }); }

export function clearRoomDecor(floorId) { if (store.decor.rooms[floorId]) store.decor.rooms[floorId].placed = []; saveConfig({ immediate: true }); }
export function clearAllRoomsDecor() {
  FLOOR_ORDER.forEach((fid) => {
    if (store.decor.rooms[fid]) store.decor.rooms[fid].placed = [];
  });
  saveConfig({ immediate: true });
}

export async function resetDayRecord(dateStr) {
  const ym = getYM(dateStr);
  if (store.daysByMonth[ym]) delete store.daysByMonth[ym][dateStr];
  if (store.expensesByMonth[ym]) store.expensesByMonth[ym] = store.expensesByMonth[ym].filter((e) => e.date !== dateStr);
  store.mailbox = (store.mailbox || []).filter((m) => m.date !== dateStr);
  if (store.notesByMonth[ym]) {
    Object.keys(store.notesByMonth[ym]).forEach((nid) => {
      if (store.notesByMonth[ym][nid]?.date === dateStr) delete store.notesByMonth[ym][nid];
    });
  }
  Object.keys(store.decor.claimedBoxes || {}).forEach((k) => { if (k.startsWith(`${dateStr}:`)) delete store.decor.claimedBoxes[k]; });
  Object.keys(store.decor.bonusClaims || {}).forEach((k) => { if (k.startsWith(`${dateStr}:`)) delete store.decor.bonusClaims[k]; });
  saveConfig({ immediate: true });
  if (currentUser) {
    try { await updateDoc(doc(db, 'users', currentUser.uid, 'days', ym), { [`items.${dateStr}`]: deleteField() }); } catch {}
  }
}

export async function resetAllData() {
  try {
    ['layer_day_v10', 'layer_day_v9', 'layer_day_v8', 'layer_day_v7', 'layer_day_v6', 'layer_day_v5', 'layer_day_gcal_tok', 'layer_day_cozy'].forEach((k) => localStorage.removeItem(k));
    Object.keys(localStorage).filter((k) => k.startsWith('layer_day_gcal_ev_')).forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem('layer_day_gcal_tok');
  } catch {}
  store = createEmptyStore();
  store.updatedAt = Date.now();
  persistLocal();
  if (currentUser) {
    try {
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify({
        schemaVersion: 13, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, prayers: [], homeTips: store.homeTips,
        customQuotes: [], customHobbies: [], hobbyFromStudy: [], customExpenseCats: [],
        studyCompass: store.studyCompass, studyPlans: [], lifePlanners: [], goalPlanners: [],
        qnaAnswers: {}, awardPicks: {}, awardFrame: 'burgundy',
        mailbox: [], expensesByMonth: {}, decor: store.decor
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
  store.expensesByMonth[ym] = store.expensesByMonth[ym].filter((x) => x.id !== exId);
  saveConfig({ immediate: true });
}

export function countOpenedDays(ym) {
  const map = store.daysByMonth[ym] || {}; const notes = store.notesByMonth[ym] || {}; const set = new Set();
  Object.entries(map).forEach(([ds, r]) => {
    if ((r.wordOfDay || '').trim() || (r.gratitude || '').trim() || (r.bookQuote || '').trim() || r.restDay || (r.pauseCount || 0) > 0 || (r.clearedWorries || []).length > 0 || (r.walkTier || 0) > 0 || (r.microWorkouts || []).length > 0 || (r.bodyRecovery?.actions || []).length > 0 || (r.choresDone || []).length > 0 || (r.thoughtAnswers || []).length > 0 || Object.values(r.checks || {}).some(Boolean)) set.add(ds);
  });
  Object.values(notes).forEach((n) => { if (n?.date?.startsWith(ym)) set.add(n.date); });
  (store.mailbox || []).forEach((m) => { if (m?.date?.startsWith(ym)) set.add(m.date); });
  return set.size;
}

export function getPeriodReport(daysCount = 7, baseDate = getLocalDateStr()) {
  const dates = [];
  const prevDates = [];
  for (let i = 0; i < daysCount; i++) {
    dates.push(shiftDate(baseDate, -i));
    prevDates.push(shiftDate(baseDate, -daysCount - i));
  }
  const dateSet = new Set(dates);
  const yms = Array.from(new Set(dates.map(getYM)));
  const allNotes = yms.flatMap((ym) => Object.values(store.notesByMonth[ym] || {})).filter((n) => n && dateSet.has(n.date));
  const allMail = (store.mailbox || []).filter((m) => m && dateSet.has(m.date));
  const exList = yms.flatMap((ym) => store.expensesByMonth[ym] || []).filter((e) => e && dateSet.has(e.date));
  const allExpCats = getAllExpenseCats();

  const countLit = (dList) => {
    let cnt = 0;
    const dSet = new Set(dList);
    const nDays = new Set(Array.from(new Set(dList.map(getYM))).flatMap((ym) => Object.values(store.notesByMonth[ym] || {})).filter((n) => n && dSet.has(n.date)).map((n) => n.date));
    const mDays = new Set((store.mailbox || []).filter((m) => m && dSet.has(m.date)).map((m) => m.date));
    dList.forEach((ds) => {
      const r = getDayRec(ds);
      const ax = getHealthAxesStatus(ds);
      if (ax.count > 0 || (r.wordOfDay || '').trim() || (r.choresDone || []).length > 0 || nDays.has(ds) || mDays.has(ds)) cnt++;
    });
    return cnt;
  };

  let litDays = 0, bodyDays = 0, mindDays = 0, restDays = 0, restDayCnt = 0;
  let ticketDays = 0, todoDone = 0, todoTotal = 0, gratitudeDays = 0, bookQuoteDays = 0;
  let walkDays = 0, microDays = 0, recoveryDays = 0, walkT1 = 0, walkT2 = 0, manboDays = 0, ownPaceDays = 0, thoughtCnt = 0;
  let choreCnt = 0, declutterCnt = 0, clearWorryCnt = 0, pauseCnt = 0;
  let studyQDays = 0, recallDays = 0, bedtimeOkDays = 0, bedtimeLateDays = 0, dreamDays = 0, altCnt = 0;
  let kidQCount = 0;
  const studyMoods = {};
  const hobbyCounts = {};
  const kidTotals = { health: 0, study: 0, art: 0, heart: 0 };

  const floorActiveSets = {};
  const floorChecks = {};
  FLOOR_ORDER.forEach((fid) => { floorActiveSets[fid] = new Set(); floorChecks[fid] = 0; });

  dates.forEach((ds) => {
    const rec = getDayRec(ds);
    const ax = getHealthAxesStatus(ds);
    if (ax.body) bodyDays++;
    if (ax.mind) mindDays++;
    if (ax.rest) restDays++;
    if (ax.count > 0 || (rec.wordOfDay || '').trim() || (rec.choresDone || []).length > 0) litDays++;

    if ((rec.wordOfDay || '').trim() || (rec.oneThing || '').trim()) { ticketDays++; floorActiveSets['1F'].add(ds); }
    if ((rec.pauseCount || 0) > 0) { pauseCnt += rec.pauseCount; floorActiveSets['1F'].add(ds); }
    if ((rec.clearedWorries || []).length > 0) { clearWorryCnt += rec.clearedWorries.length; floorActiveSets['1F'].add(ds); }

    const tds = rec.todos || [];
    todoTotal += tds.length;
    const tdDoneToday = tds.filter((x) => x.done).length;
    todoDone += tdDoneToday;
    if (tdDoneToday > 0) floorActiveSets['1F'].add(ds);

    if ((rec.gratitude || '').trim()) { gratitudeDays++; floorActiveSets['2F'].add(ds); }
    if ((rec.bookQuote || '').trim()) { bookQuoteDays++; floorActiveSets['2F'].add(ds); }
    if (rec.ownPace) { ownPaceDays++; floorActiveSets['2F'].add(ds); }
    if ((rec.thoughtAnswers || []).length > 0) { thoughtCnt += rec.thoughtAnswers.length; floorActiveSets['2F'].add(ds); }

    if ((rec.walkTier || 0) > 0) {
      walkDays++;
      if (rec.walkTier === 1) walkT1++; else if (rec.walkTier === 2) walkT2++; else if (rec.walkTier === 3) manboDays++;
      floorActiveSets['3F'].add(ds);
    }
    if ((rec.microWorkouts || []).length > 0) { microDays++; floorActiveSets['3F'].add(ds); }
    if ((rec.bodyRecovery?.actions || []).length > 0 || (rec.bodyRecovery?.signal || '').trim()) { recoveryDays++; floorActiveSets['3F'].add(ds); }
    if ((rec.meals || []).length > 0 || (rec.mealTags || []).length > 0) floorActiveSets['3F'].add(ds);

    if ((rec.choresDone || []).length > 0) { choreCnt += rec.choresDone.length; floorActiveSets['4F'].add(ds); }
    if ((rec.declutterZones || []).length > 0 || (rec.declutterLog || '').trim()) { declutterCnt++; floorActiveSets['4F'].add(ds); }

    if ((rec.studyQuestion || '').trim()) { studyQDays++; floorActiveSets['5F'].add(ds); }
    if ((rec.recallNote || '').trim()) { recallDays++; floorActiveSets['5F'].add(ds); }
    if ((rec.studyVocab || '').trim()) floorActiveSets['5F'].add(ds);
    if (rec.studyMood) studyMoods[rec.studyMood] = (studyMoods[rec.studyMood] || 0) + 1;

    const hDone = rec.hobbiesDone || [];
    if (hDone.length > 0) { floorActiveSets['8F'].add(ds); hDone.forEach((h) => { hobbyCounts[h] = (hobbyCounts[h] || 0) + 1; }); }

    let kidDayHit = false;
    Object.entries(rec.kidPillars || {}).forEach(([k, v]) => { if (v) { kidDayHit = true; const p = k.split(':')[1]; if (kidTotals[p] !== undefined) kidTotals[p]++; } });
    Object.values(rec.kidQuestions || {}).forEach((q) => { if ((q || '').trim()) { kidQCount++; kidDayHit = true; } });
    if (kidDayHit) floorActiveSets['9F'].add(ds);

    if (rec.restDay) { restDayCnt++; floorActiveSets['B1'].add(ds); }
    if (rec.digitalLog.bedtimeOk === 'O') { bedtimeOkDays++; floorActiveSets['B1'].add(ds); }
    else if (rec.digitalLog.bedtimeOk === 'T') { bedtimeLateDays++; }
    if ((rec.dreamTicket || '').trim()) { dreamDays++; floorActiveSets['B1'].add(ds); }
    if ((rec.digitalLog.altDone || []).length > 0) { altCnt += rec.digitalLog.altDone.length; floorActiveSets['B1'].add(ds); }

    Object.entries(rec.checks || {}).forEach(([rid, st]) => {
      if (st === 'O' || st === 'T') {
        const rt = store.routines.find((x) => x.id === rid);
        if (rt && floorActiveSets[rt.floorId]) { floorActiveSets[rt.floorId].add(ds); floorChecks[rt.floorId] += 1; }
      }
    });
  });

  allMail.forEach((m) => floorActiveSets['2F'].add(m.date));
  allNotes.forEach((n) => floorActiveSets['2F'].add(n.date));
  exList.forEach((e) => floorActiveSets['7F'].add(e.date));

  const totalSpend = exList.reduce((s, e) => s + (e.amount || 0), 0);
  const byCat = {};
  let goodAmt = 0, needAmt = 0, mehAmt = 0, goodCnt = 0, needCnt = 0, mehCnt = 0;
  exList.forEach((e) => {
    const a = e.amount || 0;
    byCat[e.catId] = (byCat[e.catId] || 0) + a;
    if (e.mood === 'good') { goodAmt += a; goodCnt++; } else if (e.mood === 'meh') { mehAmt += a; mehCnt++; } else { needAmt += a; needCnt++; }
  });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const goodPct = totalSpend ? Math.round((goodAmt / totalSpend) * 100) : 0;
  const needPct = totalSpend ? Math.round((needAmt / totalSpend) * 100) : 0;
  const mehPct = totalSpend ? Math.max(0, 100 - goodPct - needPct) : 0;
  const goodSpendPct = exList.length ? Math.round(((goodCnt + needCnt) / exList.length) * 100) : 100;
  const topExpObj = topCats[0] ? allExpCats.find((c) => c.id === topCats[0][0]) : null;
  const topCatPct = totalSpend && topCats[0] ? Math.round((topCats[0][1] / totalSpend) * 100) : 0;
  const foodCafePct = totalSpend ? Math.round((((byCat.food || 0) + (byCat.cafe || 0)) / totalSpend) * 100) : 0;
  const avgPerTx = exList.length ? Math.round(totalSpend / exList.length) : 0;
  const noSpendDays = Math.max(0, daysCount - floorActiveSets['7F'].size);

  let spendType = '🌱 소비 기록 시작형';
  let spendSummary = '아직 소비 데이터가 적어 흐름을 파악하는 단계예요.';
  const spendAdvice = [];
  if (!exList.length) {
    spendAdvice.push('하루에 1건이라도 금액만 3초 기록해 보세요.');
  } else {
    if (mehPct >= 25 || (exList.length >= 3 && mehCnt / exList.length >= 0.3)) {
      spendType = '⚡ 기분 소비 주의형'; spendSummary = `아쉬운 소비가 ${mehAmt.toLocaleString()}원(${mehPct}%)을 차지해요.`;
      spendAdvice.push('결제 전 10초 멈춤과 장바구니 하루 두기를 써보세요.');
    } else if (foodCafePct >= 55) {
      spendType = '☕ 식비·카페 집중형'; spendSummary = `식비·카페가 전체의 ${foodCafePct}%를 차지해요.`;
      spendAdvice.push('주 2회 집밥·홈카페 날을 정해 보세요.');
    } else if (goodPct >= 45 && mehPct <= 15) {
      spendType = '✨ 만족 중심 소비형'; spendSummary = `만족 소비 비중이 ${goodPct}%로 높고 잘 관리되고 있어요.`;
      spendAdvice.push('월말 여유액의 10%를 저축으로 떼어 보세요.');
    } else if (needPct >= 60 && mehPct <= 15) {
      spendType = '🛡️ 실속 계획형'; spendSummary = `필요 소비 중심(${needPct}%)으로 깔끔하게 관리되고 있어요.`;
      spendAdvice.push('고정비·구독 중 안 쓰는 1가지만 점검해 보세요.');
    } else {
      spendType = '⚖️ 균형 탐색형'; spendSummary = `만족(${goodPct}%)·필요(${needPct}%)·아쉬움(${mehPct}%)이 섞여 있어요.`;
      spendAdvice.push(`'${topExpObj?.ko || '상위 분류'}'(${topCatPct}%) 한 주 예산을 정해 보세요.`);
    }
    spendAdvice.push(noSpendDays >= 2 ? `돈 안 쓴 날이 ${noSpendDays}일 있었어요!` : `1회 평균 ${avgPerTx.toLocaleString()}원이에요.`);
  }

  const spendingProfile = { type: spendType, summary: spendSummary, advice: spendAdvice, totalSpend, txCount: exList.length, avgPerTx, noSpendDays, goodAmt, needAmt, mehAmt, goodPct, needPct, mehPct };
  const posStamps = allMail.filter((m) => ['joy', 'calm', 'grateful'].includes(m.stampId)).length;
  const heavyStamps = allMail.length - posStamps;
  const topHobbies = Object.entries(hobbyCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const kidStampSum = Object.values(kidTotals).reduce((a, b) => a + b, 0);
  const kidSorted = Object.entries(kidTotals).sort((a, b) => b[1] - a[1]);
  const topKidObj = kidSorted[0]?.[1] > 0 ? KID_PILLARS.find((p) => p.id === kidSorted[0][0]) : null;
  const lowKidObj = KID_PILLARS.find((p) => p.id === kidSorted[kidSorted.length - 1]?.[0]);

  const kidStudies = (store.studyPlans || []).filter((p) => p.ownerId !== 'self');

  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  const floorStats = enabled.map((fid) => {
    const activeDays = floorActiveSets[fid].size;
    const checks = floorChecks[fid] || 0;
    const rate = Math.round((activeDays / daysCount) * 100);
    let detail = '', analysis = '', nextStep = '', extra = {};

    if (fid === '1F') {
      const todoPct = todoTotal ? Math.round((todoDone / todoTotal) * 100) : 0;
      detail = `잠깐 쉬기 ${pauseCnt}회 · 비우기 ${clearWorryCnt}건 · 할 일 ${todoDone}/${todoTotal}건`;
      analysis = (pauseCnt + clearWorryCnt + ticketDays) > 0 ? '멈춤·비움·세움 리듬으로 집을 차분히 가꾸고 있어요.' : '하루에 쉬기나 비우기 하나만 가볍게 눌러도 좋아요.';
      nextStep = '아침이나 저녁에 내 집에서 숨 고르기 1번부터 시작해 보세요.';
      extra = { kind: 'lobby', goalCount: (store.goalPlanners || []).length, todoPct };
    } else if (fid === '2F') {
      detail = `감사 ${gratitudeDays}일 · 책 1문장 ${bookQuoteDays}일 · 편지 ${allMail.length}통 · 일상 질문 ${thoughtCnt}건`;
      analysis = allMail.length ? (heavyStamps > posStamps ? `지침·속상함 우표(${heavyStamps}통)가 많았어요. 마음을 먼저 쉬게 해주세요.` : `기쁨·평온·감사 우표(${posStamps}통)가 중심을 잡아줬어요.`) : '감사 한 줄이나 책 1문장으로 마음을 열어보세요.';
      nextStep = '오늘 읽은 책이나 감사한 일 딱 한 줄만 가볍게 남겨보세요.';
      extra = { kind: 'mind', posStamps, heavyStamps };
    } else if (fid === '3F') {
      detail = `걷기 ${walkDays}일 · 틈새 운동 ${microDays}일 · 303호 몸 돌보기 ${recoveryDays}일`;
      analysis = (walkDays + microDays + recoveryDays) >= Math.ceil(daysCount * 0.5) ? '생활 속 움직임과 몸 풀기 리듬이 잘 잡히고 있어요.' : '1분 스트레칭이나 303호 뻐근한 부위 풀기부터 챙겨보세요.';
      nextStep = '양치하며 까치발 20회나 목·어깨 기지개 1분부터 체크해 보세요.';
      extra = { kind: 'health', walkT1, walkT2, manboDays, recoveryDays };
    } else if (fid === '4F') {
      detail = `오늘 집안일 ${choreCnt}회 · 구역 정리·비우기 ${declutterCnt}일`;
      analysis = (choreCnt + checks) >= daysCount ? '집안일과 정리 정돈이 차곡차곡 쌓이고 있어요.' : '하루에 딱 한 칸, 10분만 정리해도 집이 훨씬 가벼워져요.';
      nextStep = '오늘은 주방 서랍이나 옷장 중 한 칸만 열어 비워보세요.';
    } else if (fid === '9F') {
      detail = `4가지 도장 ${kidStampSum}회 · 생각 질문 ${kidQCount}건 · 학습 계획 ${kidStudies.length}개`;
      analysis = kidStampSum ? `‘${topKidObj?.ko}’ 영역이 풍성했고 ‘${lowKidObj?.ko}’이 상대적으로 적었어요.` : '아이와 책 한 권 읽고 짧은 질문을 나눠보세요.';
      nextStep = lowKidObj ? `다음엔 ‘${lowKidObj.ko}(${lowKidObj.ex})’ 도장을 채워 균형을 맞춰보세요.` : '아이가 오늘 읽은 이야기를 선생님처럼 설명하게 해보세요.';
      extra = { kind: 'kids', kidTotals };
    } else if (fid === '7F') {
      const avg = Math.round(totalSpend / daysCount);
      detail = exList.length ? `총 ${totalSpend.toLocaleString()}원 (${exList.length}건 · 일평균 ${avg.toLocaleString()}원) · 무지출 ${noSpendDays}일` : `지출 기록 없음 · 알뜰 습관 ${checks}회`;
      analysis = spendSummary;
      nextStep = spendAdvice[0] || '하루 1건만 3초 가계부에 기록해 보세요.';
      extra = { kind: 'money', spendingProfile, topCats };
    } else if (fid === '5F') {
      const topMood = Object.entries(studyMoods).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
      detail = `질문 품기 ${studyQDays}일 · 책 덮고 3줄 ${recallDays}일 · 궁금증 ${(store.studyCompass?.curiosities || []).length}개`;
      analysis = studyQDays || recallDays ? `스스로 묻고 정리하는 배움이 쌓이고 있어요.${topMood ? ` 주된 기분: ${topMood}` : ''}` : '궁금한 주제를 하나 골라 5분만 생각해 보세요.';
      nextStep = '재밌어진 주제는 [🎈 취미로]를 눌러 취미방과 이어보세요.';
    } else if (fid === '8F') {
      detail = topHobbies.length ? `취미 활동 ${activeDays}일 · 즐긴 취미: ${topHobbies.map(([h, c]) => `${h}(${c})`).join(', ')}` : `취미 기록 ${activeDays}일 · 습관 ${checks}회`;
      analysis = activeDays >= 2 ? '일상 속에 나만의 취미 카페 시간을 잘 챙기고 있어요.' : '바쁜 일상 사이 나를 위한 즐거운 15분을 먼저 잡아보세요.';
      nextStep = '취미 카페 뽑기를 눌러 오늘의 가벼운 취미를 즐겨보세요.';
    } else if (fid === 'B1') {
      const bedPct = Math.round((bedtimeOkDays / daysCount) * 100);
      detail = `폰 내려놓기 ${bedtimeOkDays}일 (${bedPct}%) · 꿈 티켓 ${dreamDays}일${restDayCnt ? ` · 쉬어가기 ${restDayCnt}일` : ''}`;
      analysis = bedPct >= 60 || restDayCnt > 0 ? '잠들기 전 쉼과 휴식 리듬을 잘 챙기고 있어요.' : `폰 내려놓기 성공률이 ${bedPct}%${bedtimeLateDays ? `(조금 늦음 ${bedtimeLateDays}일)` : ''}예요.`;
      nextStep = altCnt < 2 ? '침대 옆에 종이책이나 따뜻한 차를 미리 둬 보세요.' : '잠들기 30분 전 충전 습관을 이어가 보세요.';
    } else if (fid === 'RF') {
      const planted = (store.decor.rooftop?.plots || []).filter(Boolean).length;
      detail = `심은 화분 ${planted}/5칸 · 물 주기 ${store.decor.rooftop?.water || 0}회 · 새 방문 ${store.decor.rooftop?.birdVisits || 0}회`;
      analysis = '물방울과 생활 습관이 모여 꽃과 채소가 자라는 살아있는 텃밭이에요.';
      nextStep = '다 자란 꽃·채소를 수확(+20✦)하고 새 모이도 챙겨주세요.';
    }
    return { fid, activeDays, checks, rate, detail, analysis, nextStep, extra };
  });

  const ranked = [...floorStats].sort((a, b) => (b.activeDays - a.activeDays) || (b.checks - a.checks));
  const bestFloor = ranked[0]?.activeDays > 0 ? ranked[0].fid : null;
  const focusCandidates = [...floorStats].filter((s) => s.fid !== 'RF' && s.fid !== bestFloor).sort((a, b) => (a.activeDays - b.activeDays) || (a.checks - b.checks));
  const focusFloor = focusCandidates[0]?.fid || '1F';

  const weakestAxis = [
    { name: '몸(건강)', d: bodyDays, tip: '1분 틈새 운동과 303호 몸 풀기부터 챙겨보세요.' },
    { name: '마음(기록)', d: mindDays, tip: '오늘 감사한 일이나 책 1문장만 가볍게 남겨보세요.' },
    { name: '쉼(휴식)', d: restDays, tip: '힘든 날엔 위 [🛋️ 쉬기]를 누르고 푹 쉬어가도 괜찮아요.' }
  ].sort((a, b) => a.d - b.d)[0];

  const overallAdvice = [
    `건강 3축 중 '${weakestAxis.name}'(${weakestAxis.d}일)이 가장 쉬고 있었어요. ${weakestAxis.tip}`,
    ...(isFloorEnabled('7F') && spendAdvice[0] ? [`알뜰방(${spendType}): ${spendAdvice[0]}`] : []),
    `${displayFloorNum(focusFloor)} 한 걸음: ${floorStats.find((s) => s.fid === focusFloor)?.nextStep || '하루 1가지만 체크해 보세요.'}`
  ];

  const prevLitDays = countLit(prevDates);
  const warmLetters = allMail.filter((m) => m.mode === 'keep');

  return {
    daysCount, litDays, prevLitDays, litDelta: litDays - prevLitDays, bodyDays, mindDays, restDays,
    bestFloor, focusFloor, floorStats, spendingProfile, overallAdvice,
    totalSpend, topCats, goodSpendPct, kidTotals, warmLetter: warmLetters[0] || null,
    pauseCnt, clearWorryCnt, bookQuoteDays, recoveryDays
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
        schemaVersion: 13, updatedAt: store.updatedAt, config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, prayers: store.prayers, homeTips: store.homeTips,
        customQuotes: store.customQuotes, customHobbies: store.customHobbies,
        hobbyFromStudy: store.hobbyFromStudy || [],
        customExpenseCats: store.customExpenseCats || [],
        studyCompass: store.studyCompass,
        studyPlans: store.studyPlans, lifePlanners: [], goalPlanners: store.goalPlanners,
        qnaAnswers: store.qnaAnswers || {}, awardPicks: store.awardPicks || {}, awardFrame: store.awardFrame || 'burgundy',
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

export async function deleteBook(bookId) {
  if (store.books && store.books[bookId]) delete store.books[bookId];
  persistLocal();
  if (!currentUser) return;
  try { await updateDoc(doc(db, 'users', currentUser.uid, 'library', 'books'), { [`items.${bookId}`]: deleteField() }); } catch {}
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
      if (bk.exists()) {
        const remoteBooks = bk.data().items || {};
        Object.entries(remoteBooks).forEach(([bid, b]) => {
          if (b && (b.title || '').trim()) store.books[bid] = b;
        });
      }
      persistLocal(); onSyncBadge('synced', 'ok'); onAuthReady(user);
    } catch { onSyncBadge('syncErr', 'busy'); onAuthReady(user); }
  });
}
