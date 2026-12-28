import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteField, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { buildPreset, detectLang, FLOOR_MAP, t } from './config.js';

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

const LOCAL_KEY = 'layer_day_v3';
const LEGACY_KEY = 'manna_today_cloud_v2';

export const getLocalDateStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const getYM = (dateStr) => String(dateStr || getLocalDateStr()).slice(0, 7);
export const parseDateStr = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const shiftDate = (s, delta) => {
  const d = parseDateStr(s);
  d.setDate(d.getDate() + delta);
  return getLocalDateStr(d);
};
export const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const genId = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

/* ---------- Calendar Utilities ---------- */
export function calcDDay(targetDateStr) {
  if (!targetDateStr) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tgt = parseDateStr(targetDateStr);
  const diff = Math.round((tgt.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return { diff, label: 'D-Day' };
  if (diff > 0) return { diff, label: `D-${diff}` };
  return { diff, label: `D+${Math.abs(diff)}` };
}

export function buildGoogleCalendarUrl(ev) {
  const d = (ev.date || getLocalDateStr()).replace(/-/g, '');
  let dates = '';
  if (ev.time && /^\d{2}:\d{2}$/.test(ev.time)) {
    const [hh, mm] = ev.time.split(':').map(Number);
    const start = `${d}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
    const endH = String((hh + 1) % 24).padStart(2, '0');
    dates = `${start}/${d}T${endH}${String(mm).padStart(2, '0')}00`;
  } else {
    const nextD = shiftDate(ev.date || getLocalDateStr(), 1).replace(/-/g, '');
    dates = `${d}/${nextD}`;
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title || 'LayerDay Event',
    dates,
    details: ev.memo || ''
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeICS(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function downloadICS(ev) {
  const d = (ev.date || getLocalDateStr()).replace(/-/g, '');
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  let dtStart, dtEnd;
  if (ev.time && /^\d{2}:\d{2}$/.test(ev.time)) {
    const [hh, mm] = ev.time.split(':').map(Number);
    dtStart = `DTSTART:${d}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
    const endH = String((hh + 1) % 24).padStart(2, '0');
    dtEnd = `DTEND:${d}T${endH}${String(mm).padStart(2, '0')}00`;
  } else {
    const nextD = shiftDate(ev.date || getLocalDateStr(), 1).replace(/-/g, '');
    dtStart = `DTSTART;VALUE=DATE:${d}`;
    dtEnd = `DTEND;VALUE=DATE:${nextD}`;
  }
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LayerDay//Calendar//KO',
    'BEGIN:VEVENT',
    `UID:${ev.id || genId('ev')}@layerday`,
    `DTSTAMP:${nowStamp}`,
    dtStart,
    dtEnd,
    `SUMMARY:${escapeICS(ev.title)}`,
    `DESCRIPTION:${escapeICS(ev.memo)}`
  ];
  const remind = Number(ev.remindBeforeMin || 0);
  if (remind > 0) {
    lines.push('BEGIN:VALARM', `TRIGGER:-PT${remind}M`, 'ACTION:DISPLAY', `DESCRIPTION:${escapeICS(ev.title)}`, 'END:VALARM');
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `layerday_${d}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- Empty Store & Normalization ---------- */
export function createEmptyStore(lang = detectLang()) {
  const base = buildPreset('minimal', 'mind', false, lang);
  return {
    schemaVersion: 3,
    updatedAt: 0,
    config: base.config,
    routines: base.routines,
    digitalRules: base.digitalRules,
    events: [],
    daysByMonth: {},
    notesByMonth: {},
    books: {}
  };
}

export function normalizeConfigPayload(raw) {
  const base = createEmptyStore(detectLang());
  if (!raw || typeof raw !== 'object') return base;
  const cfg = { ...base.config, ...(raw.config || {}) };
  const enabled = new Set(Array.isArray(cfg.enabledFloors) ? cfg.enabledFloors : ['1F', '2F']);
  enabled.add('1F');
  enabled.add('2F');
  cfg.enabledFloors = Array.from(enabled).filter(id => FLOOR_MAP[id]);
  cfg.enabledChips = { ...base.config.enabledChips, ...(cfg.enabledChips || {}) };
  cfg.children = Array.isArray(cfg.children) ? cfg.children : [];
  return {
    schemaVersion: 3,
    updatedAt: Number(raw.updatedAt || 0),
    config: cfg,
    routines: Array.isArray(raw.routines) ? raw.routines : base.routines,
    digitalRules: raw.digitalRules && typeof raw.digitalRules === 'object' ? {
      bedtimeCutoff: raw.digitalRules.bedtimeCutoff || '22:30',
      apps: Array.isArray(raw.digitalRules.apps) ? raw.digitalRules.apps : base.digitalRules.apps,
      altActions: Array.isArray(raw.digitalRules.altActions) ? raw.digitalRules.altActions : base.digitalRules.altActions
    } : base.digitalRules,
    events: Array.isArray(raw.events) ? raw.events : []
  };
}

export function migrateLegacyV2(raw) {
  const lang = detectLang();
  const res = createEmptyStore(lang);
  if (!raw || typeof raw !== 'object') return res;
  const oldCfg = raw.config || {};
  const mindMode = oldCfg.mindMode === 'mind' ? 'mind' : 'faith';
  const hasChildren = Boolean(oldCfg.hasChildren || oldCfg.lifestyle === 'family');
  const preset = hasChildren ? 'family' : (oldCfg.ageGroup === 'teen' ? 'student' : 'worker');
  const p = buildPreset(preset, mindMode, hasChildren, lang);

  res.config = {
    ...p.config,
    hasChildren,
    children: Array.isArray(oldCfg.children) ? oldCfg.children.map(c => ({ id: c.id, name: c.name })) : p.config.children,
    onboarded: true
  };
  res.config.appTitle = t('appTitle', lang);
  res.config.appSubtitle = t('appSub', lang);

  const tabToFloor = {
    spirit: { floorId: '2F', chipId: 'meditation' },
    health: { floorId: '4F', chipId: 'workout' },
    study: { floorId: '3F', chipId: 'study' },
    life: { floorId: hasChildren ? '5F' : '4F', chipId: hasChildren ? 'kids' : 'chores' },
    hobby: { floorId: '5F', chipId: 'hobby' }
  };

  if (Array.isArray(oldCfg.routines) && oldCfg.routines.length) {
    res.routines = oldCfg.routines.map((r, i) => {
      const m = tabToFloor[r.tabId] || { floorId: '2F', chipId: 'thought' };
      return {
        id: r.id || `mig_r_${i}`,
        floorId: m.floorId,
        chipId: r.tag === 'diet' ? 'diet' : m.chipId,
        childId: r.childId || undefined,
        label: r.label || '',
        sub: r.sub || '',
        type: r.type === 'flex' ? 'flex' : 'core',
        pinned: i < 4,
        days: Array.isArray(r.days) ? r.days : []
      };
    });
  }

  Object.entries(raw.records || {}).forEach(([dateStr, rec]) => {
    if (!rec || typeof rec !== 'object') return;
    const ym = getYM(dateStr);
    if (!res.daysByMonth[ym]) res.daysByMonth[ym] = {};
    res.daysByMonth[ym][dateStr] = {
      wordOfDay: '',
      mood: '',
      recovery: Boolean(rec.recovery),
      checks: { ...(rec.checks || {}) },
      todos: [],
      digitalLog: { bedtimeOk: null, usageMin: {}, altDone: [] }
    };
    const m1 = (rec.m1 || rec.gratitude || '').trim();
    const m2 = (rec.m2 || rec.havruta || '').trim();
    if (m1) {
      const id = `mig_m1_${dateStr}`;
      if (!res.notesByMonth[ym]) res.notesByMonth[ym] = {};
      res.notesByMonth[ym][id] = { id, date: dateStr, tags: ['gratitude'], mood: '', title: '', verseOrQuote: '', body: m1, apply: '', bookId: '', bookTitle: '', createdAt: Date.now(), updatedAt: Date.now() };
    }
    if (m2) {
      const id = `mig_m2_${dateStr}`;
      if (!res.notesByMonth[ym]) res.notesByMonth[ym] = {};
      res.notesByMonth[ym][id] = { id, date: dateStr, tags: ['thought'], mood: '', title: '', verseOrQuote: '', body: m2, apply: '', bookId: '', bookTitle: '', createdAt: Date.now(), updatedAt: Date.now() };
    }
  });

  if (Array.isArray(raw.books)) {
    raw.books.forEach(b => {
      const id = b.id || genId('bk');
      res.books[id] = {
        id, title: b.title || '', author: b.author || '',
        status: b.status || 'reading', rating: Number(b.rating || 0),
        summary: b.summary || '', doneDate: b.doneDate || '',
        createdAt: b.createdAt || Date.now(), updatedAt: Date.now()
      };
      if (b.quotes || b.thoughts) {
        const dt = b.doneDate || getLocalDateStr();
        const ym = getYM(dt);
        if (!res.notesByMonth[ym]) res.notesByMonth[ym] = {};
        const nid = `mig_bk_${id}`;
        res.notesByMonth[ym][nid] = {
          id: nid, date: dt, tags: ['reading'], mood: '', title: b.title || '',
          verseOrQuote: b.quotes || '', body: b.thoughts || b.summary || '', apply: '',
          bookId: id, bookTitle: b.title || '', createdAt: b.createdAt || Date.now(), updatedAt: Date.now()
        };
      }
    });
  }

  if (Array.isArray(raw.reflections)) {
    raw.reflections.forEach(rf => {
      const dt = rf.date || getLocalDateStr();
      const ym = getYM(dt);
      if (!res.notesByMonth[ym]) res.notesByMonth[ym] = {};
      const id = rf.id || genId('nt');
      res.notesByMonth[ym][id] = {
        id, date: dt, tags: ['meditation'], mood: '', title: rf.title || '',
        verseOrQuote: rf.verse || '', body: rf.body || '', apply: rf.apply || '',
        bookId: '', bookTitle: '', createdAt: rf.createdAt || Date.now(), updatedAt: Date.now()
      };
    });
  }

  res.updatedAt = Date.now();
  return res;
}

/* ---------- Live Store State & Persistence ---------- */
export let store = loadLocal();
export let currentUser = null;
const loadedMonths = new Set();
let unsubConfig = null;
let onSyncBadge = () => {};
let onRemoteUpdate = () => {};
let onPermErr = () => {};
let cfgTimer = null;

export function bindStoreCallbacks({ syncBadge, remoteUpdate, permErr }) {
  if (syncBadge) onSyncBadge = syncBadge;
  if (remoteUpdate) onRemoteUpdate = remoteUpdate;
  if (permErr) onPermErr = permErr;
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const norm = normalizeConfigPayload(parsed);
      return {
        ...norm,
        daysByMonth: parsed.daysByMonth || {},
        notesByMonth: parsed.notesByMonth || {},
        books: parsed.books || {}
      };
    }
    const leg = localStorage.getItem(LEGACY_KEY);
    if (leg) {
      const mig = migrateLegacyV2(JSON.parse(leg));
      localStorage.setItem(LOCAL_KEY, JSON.stringify(mig));
      return mig;
    }
  } catch {}
  return createEmptyStore(detectLang());
}

export function persistLocal() {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(store)); } catch {}
}

export function getDayRec(dateStr) {
  const ym = getYM(dateStr);
  if (!store.daysByMonth[ym]) store.daysByMonth[ym] = {};
  if (!store.daysByMonth[ym][dateStr]) {
    store.daysByMonth[ym][dateStr] = {
      wordOfDay: '', mood: '', recovery: false, checks: {}, todos: [],
      digitalLog: { bedtimeOk: null, usageMin: {}, altDone: [] }
    };
  }
  const r = store.daysByMonth[ym][dateStr];
  if (!r.checks) r.checks = {};
  if (!Array.isArray(r.todos)) r.todos = [];
  if (!r.digitalLog) r.digitalLog = { bedtimeOk: null, usageMin: {}, altDone: [] };
  return r;
}

export function countOpenedDays(ym) {
  const map = store.daysByMonth[ym] || {};
  const notes = store.notesByMonth[ym] || {};
  const opened = new Set();
  Object.entries(map).forEach(([ds, r]) => {
    const hasWord = (r.wordOfDay || '').trim().length > 0;
    const hasMood = Boolean(r.mood);
    const hasCheck = Object.values(r.checks || {}).some(v => v === 'O' || v === 'T');
    const hasTodo = (r.todos || []).some(td => td.done);
    const hasDig = r.digitalLog && (r.digitalLog.bedtimeOk !== null || (r.digitalLog.altDone || []).length > 0);
    if (hasWord || hasMood || hasCheck || hasTodo || hasDig) opened.add(ds);
  });
  Object.values(notes).forEach(n => { if (n && n.date && n.date.startsWith(ym)) opened.add(n.date); });
  return opened.size;
}

function handleCloudErr(err) {
  console.error(err);
  if (err && err.code === 'permission-denied') {
    onSyncBadge('syncErr', 'busy');
    onPermErr();
  } else {
    onSyncBadge('syncErr', 'busy');
  }
}

export function saveConfig({ immediate = false } = {}) {
  store.updatedAt = Date.now();
  persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(async () => {
    try {
      const payload = {
        schemaVersion: 3, updatedAt: store.updatedAt,
        config: store.config, routines: store.routines,
        digitalRules: store.digitalRules, events: store.events
      };
      await setDoc(doc(db, 'users', currentUser.uid, 'core', 'config'), JSON.parse(JSON.stringify(payload)));
      onSyncBadge('synced', 'ok');
    } catch (err) { handleCloudErr(err); }
  }, immediate ? 40 : 500);
}

export async function saveDay(dateStr) {
  const ym = getYM(dateStr);
  const rec = getDayRec(dateStr);
  rec.updatedAt = Date.now();
  store.updatedAt = Date.now();
  persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  try {
    await setDoc(
      doc(db, 'users', currentUser.uid, 'days', ym),
      { items: { [dateStr]: JSON.parse(JSON.stringify(rec)) }, updatedAt: Date.now() },
      { merge: true }
    );
    onSyncBadge('synced', 'ok');
  } catch (err) { handleCloudErr(err); }
}

export async function saveNote(note, oldDate = null) {
  const ym = getYM(note.date);
  note.updatedAt = Date.now();
  if (oldDate && getYM(oldDate) !== ym) {
    await deleteNote(note.id, oldDate);
  }
  if (!store.notesByMonth[ym]) store.notesByMonth[ym] = {};
  store.notesByMonth[ym][note.id] = note;
  store.updatedAt = Date.now();
  persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  try {
    await setDoc(
      doc(db, 'users', currentUser.uid, 'mind_notes', ym),
      { items: { [note.id]: JSON.parse(JSON.stringify(note)) }, updatedAt: Date.now() },
      { merge: true }
    );
    onSyncBadge('synced', 'ok');
  } catch (err) { handleCloudErr(err); }
}

export async function deleteNote(noteId, dateStr) {
  const ym = getYM(dateStr);
  if (store.notesByMonth[ym]) delete store.notesByMonth[ym][noteId];
  persistLocal();
  if (!currentUser) return;
  try {
    await updateDoc(doc(db, 'users', currentUser.uid, 'mind_notes', ym), {
      [`items.${noteId}`]: deleteField(),
      updatedAt: Date.now()
    });
    onSyncBadge('synced', 'ok');
  } catch (err) { if (err.code !== 'not-found') handleCloudErr(err); }
}

export async function saveBook(book) {
  book.updatedAt = Date.now();
  store.books[book.id] = book;
  persistLocal();
  if (!currentUser) { onSyncBadge('localSave'); return; }
  onSyncBadge('syncing', 'busy');
  try {
    await setDoc(
      doc(db, 'users', currentUser.uid, 'library', 'books'),
      { items: { [book.id]: JSON.parse(JSON.stringify(book)) }, updatedAt: Date.now() },
      { merge: true }
    );
    onSyncBadge('synced', 'ok');
  } catch (err) { handleCloudErr(err); }
}

export async function deleteBook(bookId) {
  delete store.books[bookId];
  persistLocal();
  if (!currentUser) return;
  try {
    await updateDoc(doc(db, 'users', currentUser.uid, 'library', 'books'), {
      [`items.${bookId}`]: deleteField(),
      updatedAt: Date.now()
    });
  } catch (err) { if (err.code !== 'not-found') handleCloudErr(err); }
}

export async function ensureMonthLoaded(ym) {
  if (!currentUser || loadedMonths.has(ym)) return;
  loadedMonths.add(ym);
  try {
    const [dSnap, nSnap] = await Promise.all([
      getDoc(doc(db, 'users', currentUser.uid, 'days', ym)),
      getDoc(doc(db, 'users', currentUser.uid, 'mind_notes', ym))
    ]);
    if (dSnap.exists()) {
      const items = dSnap.data().items || {};
      store.daysByMonth[ym] = { ...(store.daysByMonth[ym] || {}), ...items };
    }
    if (nSnap.exists()) {
      const items = nSnap.data().items || {};
      store.notesByMonth[ym] = { ...(store.notesByMonth[ym] || {}), ...items };
    }
    persistLocal();
    onRemoteUpdate();
  } catch (err) { loadedMonths.delete(ym); handleCloudErr(err); }
}

export async function uploadFullSnapshot(user) {
  const uid = user.uid;
  const tasks = [
    setDoc(doc(db, 'users', uid, 'core', 'config'), JSON.parse(JSON.stringify({
      schemaVersion: 3, updatedAt: Date.now(), config: store.config,
      routines: store.routines, digitalRules: store.digitalRules, events: store.events
    }))),
    setDoc(doc(db, 'users', uid, 'library', 'books'), JSON.parse(JSON.stringify({ items: store.books, updatedAt: Date.now() })))
  ];
  Object.entries(store.daysByMonth).forEach(([ym, items]) => {
    tasks.push(setDoc(doc(db, 'users', uid, 'days', ym), JSON.parse(JSON.stringify({ items, updatedAt: Date.now() })), { merge: true }));
  });
  Object.entries(store.notesByMonth).forEach(([ym, items]) => {
    tasks.push(setDoc(doc(db, 'users', uid, 'mind_notes', ym), JSON.parse(JSON.stringify({ items, updatedAt: Date.now() })), { merge: true }));
  });
  await Promise.all(tasks);
}

export function initAuthListener(onAuthReady) {
  onAuthStateChanged(auth, async (user) => {
    if (unsubConfig) { unsubConfig(); unsubConfig = null; }
    currentUser = user;
    loadedMonths.clear();
    if (!user) {
      onSyncBadge('localSave');
      onAuthReady(null);
      return;
    }
    onSyncBadge('loading', 'busy');
    const cfgRef = doc(db, 'users', user.uid, 'core', 'config');
    try {
      const cfgSnap = await getDoc(cfgRef);
      if (cfgSnap.exists()) {
        const remote = normalizeConfigPayload(cfgSnap.data());
        if (!store.config.onboarded || remote.updatedAt >= store.updatedAt) {
          Object.assign(store, remote);
        } else {
          await uploadFullSnapshot(user);
        }
        const bkSnap = await getDoc(doc(db, 'users', user.uid, 'library', 'books'));
        if (bkSnap.exists()) store.books = { ...(store.books || {}), ...(bkSnap.data().items || {}) };
      } else {
        // Check legacy root doc users/{uid}
        const legSnap = await getDoc(doc(db, 'users', user.uid));
        if (legSnap.exists()) {
          store = migrateLegacyV2(legSnap.data());
        }
        await uploadFullSnapshot(user);
      }
      const curYM = getYM(getLocalDateStr());
      const prevYM = getYM(shiftDate(`${curYM}-01`, -1));
      await Promise.all([ensureMonthLoaded(curYM), ensureMonthLoaded(prevYM)]);
      persistLocal();
      onSyncBadge('synced', 'ok');
      onAuthReady(user);

      unsubConfig = onSnapshot(cfgRef, (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const remote = normalizeConfigPayload(snap.data());
        if (remote.updatedAt > store.updatedAt) {
          Object.assign(store, remote);
          persistLocal();
          onRemoteUpdate();
        }
      });
    } catch (err) {
      handleCloudErr(err);
      onAuthReady(user);
    }
  });
}

export function importLegacyLocal() {
  try {
    const leg = localStorage.getItem(LEGACY_KEY);
    if (!leg) return false;
    const mig = migrateLegacyV2(JSON.parse(leg));
    Object.entries(mig.daysByMonth).forEach(([ym, m]) => {
      store.daysByMonth[ym] = { ...m, ...(store.daysByMonth[ym] || {}) };
    });
    Object.entries(mig.notesByMonth).forEach(([ym, m]) => {
      store.notesByMonth[ym] = { ...m, ...(store.notesByMonth[ym] || {}) };
    });
    store.books = { ...mig.books, ...store.books };
    persistLocal();
    if (currentUser) uploadFullSnapshot(currentUser).catch(handleCloudErr);
    return true;
  } catch { return false; }
}

export function replaceFullStore(parsed) {
  const norm = normalizeConfigPayload(parsed);
  store = {
    ...norm,
    daysByMonth: parsed.daysByMonth || {},
    notesByMonth: parsed.notesByMonth || {},
    books: parsed.books || {}
  };
  store.config.onboarded = true;
  persistLocal();
  if (currentUser) uploadFullSnapshot(currentUser).catch(handleCloudErr);
}

export function isFloorEnabled(floorId) {
  if (floorId === '1F' || floorId === '2F') return true;
  return (store.config.enabledFloors || []).includes(floorId);
}

export function isChipEnabled(floorId, chipId) {
  const arr = store.config.enabledChips?.[floorId];
  if (!Array.isArray(arr)) return true;
  return arr.includes(chipId);
}
