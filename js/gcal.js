import { GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { auth, shiftDate } from './store.js';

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

async function gcalFetch(path, options = {}) {
  const tok = readTokenObj();
  if (!tok) { const err = new Error('TOKEN_EXPIRED'); err.code = 'TOKEN_EXPIRED'; throw err; }
  const res = await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${tok.token}`, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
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
    id: c.id, summary: c.summary || c.id, primary: Boolean(c.primary),
    bg: c.backgroundColor || '#3F5A45', canWrite: c.accessRole === 'owner' || c.accessRole === 'writer'
  }));
}

export function getCachedEvents(dateStr) {
  try { return JSON.parse(localStorage.getItem(CACHE_PREFIX + dateStr) || '[]'); } catch { return []; }
}

export async function fetchEventsForDate(dateStr, calendarIds = ['primary']) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const start = new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
  const end = new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
  const ids = (calendarIds && calendarIds.length) ? calendarIds : ['primary'];

  const results = await Promise.all(ids.map(async (cid) => {
    try {
      const q = new URLSearchParams({ timeMin: start, timeMax: end, singleEvents: 'true', orderBy: 'startTime', maxResults: '30' });
      const data = await gcalFetch(`/calendars/${encodeURIComponent(cid)}/events?${q}`);
      return (data.items || []).filter(ev => ev.status !== 'cancelled').map(ev => {
        const allDay = Boolean(ev.start?.date && !ev.start?.dateTime);
        const startTime = allDay ? '' : new Date(ev.start.dateTime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
        const endTime = allDay ? '' : new Date(ev.end.dateTime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
        return {
          id: ev.id, calendarId: cid, title: ev.summary || '(제목 없음)',
          allDay, startTime, endTime, sortKey: allDay ? '00:00' : startTime,
          location: ev.location || '', htmlLink: ev.htmlLink || ''
        };
      });
    } catch (e) {
      if (e.code === 'TOKEN_EXPIRED') throw e;
      return [];
    }
  }));

  const merged = results.flat().sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  try { localStorage.setItem(CACHE_PREFIX + dateStr, JSON.stringify(merged)); } catch {}
  return merged;
}

// 2차 양방향 연동: 할 일 → 구글 캘린더 등록 / 완료 표시 / 삭제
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
