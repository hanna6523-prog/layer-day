import { DEFAULT_GOALS, showToast } from './config.js?v=53';
import { extractKeyword, isLongText, buildKeywordSummary } from './classifier.js?v=60';

const STORAGE_KEY = 'layer_day_web_v2';
const DRAFT_KEY = 'layer_day_draft_v5';
const IDB_NAME = 'layer_day_media_v1';
const IDB_STORE = 'photos';
const MAX_PHOTOS = 20;

let dbPromise = null;
const objectUrlCache = new Map();

function openMediaDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  if (parts.length < 2) return null;
  const mimeMatch = parts[0].match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bin = atob(parts[1]);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

export const mediaStore = {
  async putBlob(blob, preferredId = null) {
    const id = preferredId || `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ id, blob, size: blob.size || 0, createdAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    if (objectUrlCache.has(id)) {
      URL.revokeObjectURL(objectUrlCache.get(id));
      objectUrlCache.delete(id);
    }
    return id;
  },

  async putDataUrl(dataUrl) {
    if (!dataUrl || String(dataUrl).startsWith('data:image/svg+xml')) return null;
    const blob = dataUrlToBlob(dataUrl);
    if (!blob) return null;
    return this.putBlob(blob);
  },

  async getBlob(id) {
    if (!id) return null;
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result?.blob || null);
      req.onerror = () => reject(req.error);
    });
  },

  async getUrl(id) {
    if (!id) return null;
    if (objectUrlCache.has(id)) return objectUrlCache.get(id);
    try {
      const blob = await this.getBlob(id);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      objectUrlCache.set(id, url);
      return url;
    } catch {
      return null;
    }
  },

  getCachedUrl(id) {
    return objectUrlCache.get(id) || null;
  },

  async removeIds(ids = []) {
    if (!ids.length) return;
    try {
      const db = await openMediaDB();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const os = tx.objectStore(IDB_STORE);
        ids.forEach((id) => {
          os.delete(id);
          if (objectUrlCache.has(id)) {
            URL.revokeObjectURL(objectUrlCache.get(id));
            objectUrlCache.delete(id);
          }
        });
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch { /* ignore */ }
  },

  async clearAll() {
    objectUrlCache.forEach((url) => URL.revokeObjectURL(url));
    objectUrlCache.clear();
    try {
      const db = await openMediaDB();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch { /* ignore */ }
  },

  async getStats() {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          const bytes = rows.reduce((acc, r) => acc + (r.size || r.blob?.size || 0), 0);
          resolve({ count: rows.length, bytes });
        };
        req.onerror = () => resolve({ count: 0, bytes: 0 });
      });
    } catch {
      return { count: 0, bytes: 0 };
    }
  },

  async gcOrphans(activeIdsSet) {
    try {
      const db = await openMediaDB();
      const allKeys = await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      const orphans = allKeys.filter((k) => !activeIdsSet.has(k));
      if (orphans.length) await this.removeIds(orphans);
    } catch { /* ignore */ }
  },
};

function createDefaultState() {
  return {
    notes: [], deskNotes: [], learnedMap: {}, inboxCandidates: [],
    goals: DEFAULT_GOALS, fontKey: 'gothic', fontSize: 'large', lang: 'ko',
  };
}

function normalizeNote(n) {
  return {
    id: n.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    roomId: n.roomId || 'daily',
    content: String(n.content || ''),
    photoIds: Array.isArray(n.photoIds) ? n.photoIds.slice(0, MAX_PHOTOS) : [],
    habitLabel: n.habitLabel || '',
    entryType: n.entryType || 'note',
    scheduledText: n.scheduledText || '',
    scheduledDate: n.scheduledDate || '',
    isDone: Boolean(n.isDone),
    isPinned: Boolean(n.isPinned),
    isHighlight: Boolean(n.isHighlight),
    createdAt: Number(n.createdAt) || Date.now(),
    updatedAt: Number(n.updatedAt) || Number(n.createdAt) || Date.now(),
  };
}

function normalizeDeskNote(n) {
  return {
    ...normalizeNote(n),
    id: n.id || `desk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    compactOnMove: Boolean(n.compactOnMove),
  };
}

function normalizeGoals(list) {
  if (!Array.isArray(list) || !list.length) return DEFAULT_GOALS;
  return list
    .filter((g) => g && typeof g === 'object' && String(g.title || '').trim())
    .map((g, idx) => ({
      id: g.id || `goal_${Date.now()}_${idx}`,
      title: String(g.title).trim(),
      titleEn: g.titleEn ? String(g.titleEn) : '',
      roomId: g.roomId || 'daily',
      targetPerMonth: Math.max(1, Number(g.targetPerMonth) || 8),
    }));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const cleanedInbox = Array.isArray(parsed.inboxCandidates)
      ? parsed.inboxCandidates.filter((it) => it && it.id !== 'demo_photo_1' && it.id !== 'demo_shot_1')
      : [];
    return {
      ...createDefaultState(),
      ...parsed,
      fontKey: ['gothic', 'myeongjo', 'dodum'].includes(parsed.fontKey) ? parsed.fontKey : 'gothic',
      fontSize: ['normal', 'large', 'xlarge'].includes(parsed.fontSize) ? parsed.fontSize : 'large',
      lang: parsed.lang === 'en' ? 'en' : 'ko',
      learnedMap: parsed.learnedMap && typeof parsed.learnedMap === 'object' ? parsed.learnedMap : {},
      goals: normalizeGoals(parsed.goals),
      notes: Array.isArray(parsed.notes) ? parsed.notes.map(normalizeNote) : [],
      deskNotes: Array.isArray(parsed.deskNotes) ? parsed.deskNotes.map(normalizeDeskNote) : [],
      inboxCandidates: cleanedInbox,
    };
  } catch {
    return createDefaultState();
  }
}

let state = loadState();
const listeners = new Set();

function collectActiveMediaIds(st) {
  const active = new Set();
  (st.notes || []).forEach((n) => (n.photoIds || []).forEach((id) => active.add(id)));
  (st.deskNotes || []).forEach((n) => (n.photoIds || []).forEach((id) => active.add(id)));
  (st.inboxCandidates || []).forEach((it) => {
    if (it.bestPhotoId) active.add(it.bestPhotoId);
    (it.alternativePhotoIds || []).forEach((id) => active.add(id));
  });
  return active;
}

function commitState(nextState, { notify = true, allowRollback = true } = {}) {
  const prevState = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    state = nextState;
  } catch {
    if (allowRollback) state = prevState;
    showToast(
      state.lang === 'en'
        ? 'Storage is full. Export a backup first.'
        : '저장 공간이 부족해요. 백업 후 오래된 이야기를 정리해 주세요.'
    );
    return false;
  }
  if (notify) listeners.forEach((fn) => fn(state));
  return true;
}

async function migrateLegacyPhotos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      let changed = false;

      const migratedMap = new Map();
      for (const n of parsed.notes || []) {
        if (Array.isArray(n.photos) && n.photos.length) {
          const ids = [...(n.photoIds || [])];
          for (const p of n.photos) {
            const id = await mediaStore.putDataUrl(p);
            if (id) ids.push(id);
          }
          migratedMap.set(n.id, ids.slice(0, MAX_PHOTOS));
          changed = true;
        }
      }

      const nextInbox = await Promise.all(
        (parsed.inboxCandidates || []).map(async (it) => {
          if (!it || it.id === 'demo_photo_1' || it.id === 'demo_shot_1') { changed = true; return null; }
          let bestPhotoId = it.bestPhotoId || null;
          const altIds = [...(it.alternativePhotoIds || [])];
          if (it.bestPhotoUri && !bestPhotoId) {
            bestPhotoId = await mediaStore.putDataUrl(it.bestPhotoUri);
            changed = true;
          }
          if (Array.isArray(it.alternativeUris) && !altIds.length) {
            for (const u of it.alternativeUris) {
              const id = await mediaStore.putDataUrl(u);
              if (id) altIds.push(id);
            }
            changed = true;
          }
          const copy = { ...it, bestPhotoId, alternativePhotoIds: altIds };
          delete copy.bestPhotoUri;
          delete copy.alternativeUris;
          return copy;
        })
      );

      if (changed) {
        const mergedNotes = state.notes.map((n) =>
          migratedMap.has(n.id) ? normalizeNote({ ...n, photoIds: migratedMap.get(n.id) }) : n
        );
        commitState({ ...state, notes: mergedNotes, inboxCandidates: nextInbox.filter(Boolean) }, { notify: true });
      }
    }

    await mediaStore.gcOrphans(collectActiveMediaIds(state));
  } catch { /* ignore */ }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      state = loadState();
      document.body.dataset.font = state.fontKey;
      document.body.dataset.size = state.fontSize;
      document.documentElement.lang = state.lang;
      listeners.forEach((fn) => fn(state));
    }
  });
  migrateLegacyPhotos();
}

export const draftStorage = {
  save(text) { try { sessionStorage.setItem(DRAFT_KEY, String(text || '')); } catch { /* ignore */ } },
  load() { try { return sessionStorage.getItem(DRAFT_KEY) || ''; } catch { return ''; } },
  clear() { try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } },
};

export const store = {
  getState: () => state,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  addDeskNotesBatch(payloads = []) {
    if (!payloads.length) return [];
    const now = Date.now();
    const nextLearned = { ...state.learnedMap };
    const created = payloads.map((p, idx) => {
      const item = normalizeDeskNote({
        id: `desk_${now + idx}_${Math.random().toString(36).slice(2, 6)}`,
        roomId: p.roomId || 'daily',
        content: String(p.content || '').trim(),
        photoIds: p.photoIds || [],
        habitLabel: p.habitLabel || '',
        entryType: p.entryType || 'note',
        scheduledText: p.scheduledText || '',
        scheduledDate: p.scheduledDate || '',
        isDone: Boolean(p.isDone),
        compactOnMove: false,
        createdAt: now + idx,
        updatedAt: now + idx,
      });
      if (p.manualChanged) {
        const kw = extractKeyword(item.content);
        if (kw) nextLearned[kw] = item.roomId;
      }
      return item;
    });

    const nextState = {
      ...state,
      deskNotes: [...[...created].reverse(), ...state.deskNotes],
      learnedMap: nextLearned,
    };
    const ok = commitState(nextState, { notify: true });
    return ok ? created : [];
  },

  updateDeskNote(id, patch) {
    const target = state.deskNotes.find((n) => n.id === id);
    if (!target) return;
    const nextLearned = { ...state.learnedMap };
    if (patch.roomId && target.roomId !== patch.roomId) {
      const kw = extractKeyword(patch.content || target.content);
      if (kw) nextLearned[kw] = patch.roomId;
    }

    const prevIds = target.photoIds || [];
    const nextIds = Array.isArray(patch.photoIds) ? patch.photoIds.slice(0, MAX_PHOTOS) : prevIds;
    const removedIds = prevIds.filter((pid) => !nextIds.includes(pid));

    const nextState = {
      ...state,
      deskNotes: state.deskNotes.map((n) =>
        n.id === id ? normalizeDeskNote({ ...n, ...patch, photoIds: nextIds, updatedAt: Date.now() }) : n
      ),
      learnedMap: nextLearned,
    };
    if (commitState(nextState, { notify: true }) && removedIds.length) {
      const stillUsed = collectActiveMediaIds(nextState);
      mediaStore.removeIds(removedIds.filter((pid) => !stillUsed.has(pid)));
    }
  },

  deleteDeskNote(id) {
    const target = state.deskNotes.find((n) => n.id === id);
    const removedIds = target?.photoIds || [];
    const nextState = { ...state, deskNotes: state.deskNotes.filter((n) => n.id !== id) };
    if (commitState(nextState, { notify: true }) && removedIds.length) {
      const stillUsed = collectActiveMediaIds(nextState);
      mediaStore.removeIds(removedIds.filter((pid) => !stillUsed.has(pid)));
    }
  },

  toggleDeskTodo(id) {
    commitState({
      ...state,
      deskNotes: state.deskNotes.map((n) => (n.id === id ? { ...n, isDone: !n.isDone } : n)),
    });
  },

  toggleDeskCompact(id) {
    commitState({
      ...state,
      deskNotes: state.deskNotes.map((n) => (n.id === id ? { ...n, compactOnMove: !n.compactOnMove } : n)),
    });
  },

  commitDeskToRooms(targetIds = null) {
    const idSet = Array.isArray(targetIds) ? new Set(targetIds) : null;
    const toMove = idSet ? state.deskNotes.filter((n) => idSet.has(n.id)) : [...state.deskNotes];
    if (!toMove.length) return [];

    const remain = idSet ? state.deskNotes.filter((n) => !idSet.has(n.id)) : [];
    const movedNotes = toMove.map((d) => {
      const finalContent = d.compactOnMove && isLongText(d.content)
        ? buildKeywordSummary(d.content, state.lang)
        : d.content;
      return normalizeNote({
        id: `note_${d.createdAt}_${Math.random().toString(36).slice(2, 6)}`,
        roomId: d.roomId,
        content: finalContent,
        photoIds: d.photoIds,
        habitLabel: d.habitLabel,
        entryType: d.entryType,
        scheduledText: d.scheduledText,
        scheduledDate: d.scheduledDate || '',
        isDone: d.isDone,
        isPinned: false,
        isHighlight: false,
        createdAt: d.createdAt,
        updatedAt: Date.now(),
      });
    });

    const mergedNotes = [...movedNotes, ...state.notes].sort((a, b) => b.createdAt - a.createdAt);
    const ok = commitState({ ...state, notes: mergedNotes, deskNotes: remain }, { notify: true });
    return ok ? movedNotes : [];
  },

  autoCommitPastDeskNotes() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const pastIds = state.deskNotes
      .filter((n) => n.createdAt < startOfToday.getTime())
      .map((n) => n.id);
    if (!pastIds.length) return [];
    return this.commitDeskToRooms(pastIds);
  },

  addNote(payload) { return this.addNotesBatch([payload])[0]; },

  addNotesBatch(payloads = []) {
    if (!payloads.length) return [];
    const now = Date.now();
    const nextLearned = { ...state.learnedMap };
    const created = payloads.map((p, idx) => {
      const note = normalizeNote({
        id: `note_${now + idx}_${Math.random().toString(36).slice(2, 6)}`,
        roomId: p.roomId || 'daily',
        content: String(p.content || '').trim(),
        photoIds: p.photoIds || [],
        habitLabel: p.habitLabel || '',
        entryType: p.entryType || 'note',
        scheduledText: p.scheduledText || '',
        scheduledDate: p.scheduledDate || '',
        isDone: Boolean(p.isDone),
        createdAt: now + idx,
        updatedAt: now + idx,
      });
      if (p.manualChanged) {
        const kw = extractKeyword(note.content);
        if (kw) nextLearned[kw] = note.roomId;
      }
      return note;
    });

    const nextState = {
      ...state,
      notes: [...[...created].reverse(), ...state.notes],
      learnedMap: nextLearned,
    };
    const ok = commitState(nextState, { notify: true });
    return ok ? created : [];
  },

  updateNote(id, patch) {
    const target = state.notes.find((n) => n.id === id);
    if (!target) return;
    const nextLearned = { ...state.learnedMap };
    if (patch.roomId && target.roomId !== patch.roomId) {
      const kw = extractKeyword(patch.content || target.content);
      if (kw) nextLearned[kw] = patch.roomId;
    }

    const prevIds = target.photoIds || [];
    const nextIds = Array.isArray(patch.photoIds) ? patch.photoIds.slice(0, MAX_PHOTOS) : prevIds;
    const removedIds = prevIds.filter((pid) => !nextIds.includes(pid));

    const nextState = {
      ...state,
      notes: state.notes.map((n) =>
        n.id === id ? normalizeNote({ ...n, ...patch, photoIds: nextIds, updatedAt: Date.now() }) : n
      ),
      learnedMap: nextLearned,
    };
    if (commitState(nextState, { notify: true }) && removedIds.length) {
      const stillUsed = collectActiveMediaIds(nextState);
      mediaStore.removeIds(removedIds.filter((pid) => !stillUsed.has(pid)));
    }
  },

  deleteNote(id) {
    const target = state.notes.find((n) => n.id === id);
    const removedIds = target?.photoIds || [];
    const nextState = { ...state, notes: state.notes.filter((n) => n.id !== id) };
    if (commitState(nextState, { notify: true }) && removedIds.length) {
      const stillUsed = collectActiveMediaIds(nextState);
      mediaStore.removeIds(removedIds.filter((pid) => !stillUsed.has(pid)));
    }
  },

  togglePin(id) {
    commitState({ ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)) });
  },
  toggleHighlight(id) {
    commitState({ ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, isHighlight: !n.isHighlight } : n)) });
  },
  toggleTodo(id) {
    commitState({ ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, isDone: !n.isDone } : n)) });
  },

  addInboxCandidates(items) {
    commitState({ ...state, inboxCandidates: [...items, ...state.inboxCandidates] });
  },
  updateInboxRoom(id, roomId, { silent = false } = {}) {
    commitState(
      { ...state, inboxCandidates: state.inboxCandidates.map((it) => (it.id === id ? { ...it, roomId } : it)) },
      { notify: !silent }
    );
  },
  swapInboxPhoto(id, photoId) {
    commitState({ ...state, inboxCandidates: state.inboxCandidates.map((it) => (it.id === id ? { ...it, bestPhotoId: photoId } : it)) });
  },
  skipInboxItem(id) {
    const target = state.inboxCandidates.find((it) => it.id === id);
    const nextState = { ...state, inboxCandidates: state.inboxCandidates.filter((it) => it.id !== id) };
    if (commitState(nextState) && target) {
      const ids = [...(target.alternativePhotoIds || [])];
      if (target.bestPhotoId) ids.push(target.bestPhotoId);
      const stillUsed = collectActiveMediaIds(nextState);
      mediaStore.removeIds(ids.filter((pid) => !stillUsed.has(pid)));
    }
  },

  clearLearnedMap() {
    commitState({ ...state, learnedMap: {} });
  },

  addGoal(title, roomId, targetPerMonth = 8) {
    const clean = String(title || '').trim();
    if (!clean) return;
    commitState({
      ...state,
      goals: [...state.goals, { id: `goal_${Date.now()}`, title: clean, titleEn: '', roomId, targetPerMonth: Math.max(1, Number(targetPerMonth) || 8) }],
    });
  },
  deleteGoal(id) {
    commitState({ ...state, goals: state.goals.filter((g) => g.id !== id) });
  },

  setFont(fontKey) { document.body.dataset.font = fontKey; commitState({ ...state, fontKey }); },
  setFontSize(fontSize) {
    const next = ['normal', 'large', 'xlarge'].includes(fontSize) ? fontSize : 'large';
    document.body.dataset.size = next; commitState({ ...state, fontSize: next });
  },
  setLang(lang) {
    const next = lang === 'en' ? 'en' : 'ko';
    document.documentElement.lang = next;
    document.title = next === 'en' ? 'Layer-Day · 층층노트' : '층층노트 · Layer-Day';
    commitState({ ...state, lang: next });
  },
  toggleLang() { this.setLang(state.lang === 'en' ? 'ko' : 'en'); },

  exportTextJson() {
    return JSON.stringify({ version: 6, type: 'text', exportedAt: Date.now(), ...state }, null, 2);
  },

  async exportFullJson() {
    const photos = {};
    const neededIds = new Set();
    state.notes.forEach((n) => (n.photoIds || []).forEach((id) => neededIds.add(id)));
    state.deskNotes.forEach((n) => (n.photoIds || []).forEach((id) => neededIds.add(id)));
    for (const id of neededIds) {
      const blob = await mediaStore.getBlob(id);
      if (blob) photos[id] = await blobToDataUrl(blob);
    }
    return JSON.stringify({ version: 6, type: 'full', exportedAt: Date.now(), ...state, photos }, null, 2);
  },

  async importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.notes)) throw new Error('Invalid backup file');

    if (parsed.photos && typeof parsed.photos === 'object') {
      for (const [id, dataUrl] of Object.entries(parsed.photos)) {
        const blob = dataUrlToBlob(dataUrl);
        if (blob) await mediaStore.putBlob(blob, id);
      }
    }

    const nextState = {
      ...createDefaultState(),
      ...parsed,
      fontKey: ['gothic', 'myeongjo', 'dodum'].includes(parsed.fontKey) ? parsed.fontKey : 'gothic',
      fontSize: ['normal', 'large', 'xlarge'].includes(parsed.fontSize) ? parsed.fontSize : 'large',
      lang: parsed.lang === 'en' ? 'en' : 'ko',
      notes: parsed.notes.map(normalizeNote),
      deskNotes: Array.isArray(parsed.deskNotes) ? parsed.deskNotes.map(normalizeDeskNote) : [],
      learnedMap: parsed.learnedMap && typeof parsed.learnedMap === 'object' ? parsed.learnedMap : {},
      goals: normalizeGoals(parsed.goals),
      inboxCandidates: Array.isArray(parsed.inboxCandidates) ? parsed.inboxCandidates : [],
    };
    commitState(nextState, { notify: true });
    document.body.dataset.font = state.fontKey;
    document.body.dataset.size = state.fontSize;
    document.documentElement.lang = state.lang;
  },

  async resetAll() {
    const keepLang = state.lang;
    const keepSize = state.fontSize;
    const nextState = { ...createDefaultState(), lang: keepLang, fontSize: keepSize };
    commitState(nextState, { notify: true });
    draftStorage.clear();
    await mediaStore.clearAll();
  },
};

export function compressImageToBlob(file, maxWidth = 960, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / Math.max(1, img.width));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        if (typeof canvas.toBlob === 'function') {
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else {
                const fb = dataUrlToBlob(canvas.toDataURL('image/jpeg', quality));
                if (fb) resolve(fb);
                else reject(new Error('Blob failed'));
              }
            },
            'image/jpeg',
            quality
          );
        } else {
          const fb = dataUrlToBlob(canvas.toDataURL('image/jpeg', quality));
          if (fb) resolve(fb);
          else reject(new Error('Blob failed'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
