import { GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { auth, getLocalDateStr, shiftDate } from './store.js';

export const GCAL_SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events'
];

const TOK_KEY = 'layer_day_gcal_tok';
const CACHE_PREFIX = 'layer_day_gcal_ev_';

function readTokenObj() {
  try {
    const raw = sessionStorage.getItem(TOK_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj?.token || Date.now() > (obj.expiresAt || 0)) { sessionStorage.removeItem(TOK_KEY); return null; }
    return obj;
  } catch { return null; }
}

export function hasGcalToken() { return Boolean(readTokenObj()); }

export function saveGcalToken(token) {
  if (!token) return;
  try { sessionStorage.setItem(TOK_KEY, JSON.stringify({ token, expiresAt: Date.now() + 50 * 60 * 1000 })); } catch {}
}

export function disconnectGcal() {
  try { sessionStorage.removeItem(TOK_KEY); } catch {}
}

export async function connectGcal() {
  const calProvider = new GoogleAuthProvider();
  GCAL_SCOPES.forEach(s => calProvider.addScope(s));
  calProvider.setCustomParameters({ prompt: 'consent select_account' });
  let res;
  try {
    res = auth.currentUser
      ? await reauthenticateWithPopup(auth.currentUser, calProvider)
      : await signInWithPopup(auth, calProvider);
  } catch (e) {
    if (e.code === 'auth/user-mismatch' || e.code === 'auth/requires-recent-login') {
      res = await signInWithPopup(auth, calProvider);
    } else {
      throw e;
    }
  }
  const cred = GoogleAuthProvider.credentialFromResult(res);
  if (!cred?.accessToken) throw new Error('NO_TOKEN');
  saveGcalToken(cred.accessToken);
  return cred.accessToken;
}

// GET/DELETE 요청에는 Content-Type 헤더를 빼서 깔끔히 전송
async function gcalFetch(path, options = {}) {
  const tok = readTokenObj();
  if (!tok) { const err = new Error('TOKEN_EXPIRED'); err.code = 'TOKEN_EXPIRED'; throw err; }
  const method = (options.method || 'GET').toUpperCase();
  const headers = { Authorization: `Bearer ${tok.token}`, ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

  const res = await fetch(`https://www.googleapis.com/calendar/v3${path}`, { ...options, method, headers });
  if (res.status === 401) {
    disconnectGcal();
    const err = new Error('TOKEN_EXPIRED'); err.code = 'TOKEN_EXPIRED'; throw err;
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(data.error?.message || `HTTP ${res.status}`); err.code = res.status; throw err; }
  return data;
}

export async function listCalendars() {
  const data = await gcalFetch('/users/me/calendarList?minAccessRole=reader');
  return (data.items || []).map(c => ({
    id: c.id, summary: c.summaryOverride || c.summary || c.id,
    primary: Boolean(c.primary), selected: c.selected !== false,
    bg: c.backgroundColor || '#3F5A45',
    canWrite: c.accessRole === 'owner' || c.accessRole === 'writer'
  }));
}

export function getCachedEvents(dateStr) {
  try { return JSON.parse(localStorage.getItem(CACHE_PREFIX + dateStr) || '[]'); } catch { return []; }
}

export async function fetchEventsForDate(dateStr, calendarIds = []) {
  // 지정된 캘린더가 비어 있으면 계정의 모든 활성 캘린더 자동 조회 (가족·공유 달력 포함)
  let ids = Array.isArray(calendarIds) ? calendarIds.filter(Boolean) : [];
  let fetchedCals = [];
  if (!ids.length) {
    fetchedCals = await listCalendars();
    ids = fetchedCals.filter(c => c.selected || c.primary).map(c => c.id);
    if (!ids.length && fetchedCals.length) ids = fetchedCals.map(c => c.id);
    if (!ids.length) ids = ['primary'];
  }

  // 시차/종일 경계 누락 방지: 앞뒤 하루 여유 있게 가져온 뒤 로컬 날짜로 정확히 필터링
  const timeMin = new Date(shiftDate(dateStr, -1) + 'T00:00:00').toISOString();
  const timeMax = new Date(shiftDate(dateStr, 2) + 'T00:00:00').toISOString();
  let lastErr = '';

  const results = await Promise.all(ids.map(async (cid) => {
    try {
      const q = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '50' });
      const data = await gcalFetch(`/calendars/${encodeURIComponent(cid)}/events?${q}`);
      return (data.items || []).filter(ev => ev.status !== 'cancelled').map(ev => {
        const allDay = Boolean(ev.start?.date && !ev.start?.dateTime);
        if (allDay) {
          const sd = ev.start.date;
          const ed = ev.end?.date || shiftDate(sd, 1);
          if (!(sd <= dateStr && dateStr < ed)) return null;
          return {
            id: `${cid}:${ev.id}`, rawId: ev.id, calendarId: cid,
            title: ev.summary || '(제목 없음)', allDay: true,
            startTime: '', endTime: '', sortKey: '00:00',
            location: ev.location || '', htmlLink: ev.htmlLink || ''
          };
        }
        const stObj = new Date(ev.start.dateTime);
        const enObj = new Date(ev.end?.dateTime || ev.start.dateTime);
        const stDay = getLocalDateStr(stObj);
        const enDay = getLocalDateStr(enObj);
        if (!(stDay <= dateStr && dateStr <= enDay)) return null;
        const startTime = stDay === dateStr ? stObj.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '00:00';
        const endTime = enDay === dateStr ? enObj.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '23:59';
        return {
          id: `${cid}:${ev.id}`, rawId: ev.id, calendarId: cid,
          title: ev.summary || '(제목 없음)', allDay: false,
          startTime, endTime, sortKey: startTime,
          location: ev.location || '', htmlLink: ev.htmlLink || ''
        };
      }).filter(Boolean);
    } catch (e) {
      if (e.code === 'TOKEN_EXPIRED') throw e;
      lastErr = e.message || String(e);
      return [];
    }
  }));

  const seen = new Set();
  const merged = results.flat().filter(ev => {
    const k = `${ev.allDay}:${ev.startTime}:${ev.title}`;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  try { localStorage.setItem(CACHE_PREFIX + dateStr, JSON.stringify(merged)); } catch {}
  return { events: merged, calendarCount: ids.length, discoveredIds: fetchedCals.length ? ids : null, error: lastErr };
}

export async function syncTodoToGcal(todo, dateStr, calendarId = 'primary') {
  const summary = `${todo.done ? '[✓] ' : ''}${todo.text}`;
  let body;
  if (todo.time && /^\d{2}:\d{2}$/.test(todo.time)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = todo.time.split(':').map(Number);
    const s = new Date(y, m - 1, d, hh, mm, 0);
    const e = new Date(s.getTime() + 60 * 60 * 1000);
    body = { summary, description: '층층일기에서 등록한 할 일', start: { dateTime: s.toISOString() }, end: { dateTime: e.toISOString() } };
  } else {
    body = { summary, description: '층층일기에서 등록한 할 일', start: { date: dateStr }, end: { date: shiftDate(dateStr, 1) } };
  }
  const data = await gcalFetch(`/calendars/${encodeURIComponent(calendarId)}/events`, { method: 'POST', body: JSON.stringify(body) });
  return { gcalEventId: data.id, gcalCalendarId: calendarId };
}

export async function updateSyncedTodoStatus(todo) {
  if (!todo.gcalEventId || !hasGcalToken()) return;
  const cid = todo.gcalCalendarId || 'primary';
  const summary = `${todo.done ? '[✓] ' : ''}${todo.text}`;
  await gcalFetch(`/calendars/${encodeURIComponent(cid)}/events/${encodeURIComponent(todo.gcalEventId)}`, {
    method: 'PATCH', body: JSON.stringify({ summary })
  });
}

export async function deleteSyncedTodoEvent(todo) {
  if (!todo.gcalEventId || !hasGcalToken()) return;
  const cid = todo.gcalCalendarId || 'primary';
  await gcalFetch(`/calendars/${encodeURIComponent(cid)}/events/${encodeURIComponent(todo.gcalEventId)}`, { method: 'DELETE' });
}
