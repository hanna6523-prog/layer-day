import { DEFAULT_GOALS, showToast } from './config.js';
import { extractKeyword } from './classifier.js';

const STORAGE_KEY = 'layer_day_web_v2';

function createDefaultState() {
  return {
    notes: [], learnedMap: {}, inboxCandidates: [],
    goals: DEFAULT_GOALS, fontKey: 'gothic', fontSize: 'large', lang: 'ko',
  };
}

function normalizeNote(n) {
  return {
    id: n.id || `note_${Date.now()}`,
    roomId: n.roomId || 'daily',
    content: String(n.content || ''),
    photos: Array.isArray(n.photos) ? n.photos : [],
    habitLabel: n.habitLabel || '',
    entryType: n.entryType || 'note',
    scheduledText: n.scheduledText || '',
    isDone: Boolean(n.isDone),
    isPinned: Boolean(n.isPinned),
    isHighlight: Boolean(n.isHighlight),
    createdAt: Number(n.createdAt) || Date.now(),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const cleanedInbox = Array.isArray(parsed.inboxCandidates)
      ? parsed.inboxCandidates.filter((it) => it.id !== 'demo_photo_1' && it.id !== 'demo_shot_1')
      : [];
    const cleanedNotes = Array.isArray(parsed.notes)
      ? parsed.notes.map((n) => {
          const norm = normalizeNote(n);
          norm.photos = norm.photos.filter((p) => !String(p).startsWith('data:image/svg+xml'));
          return norm;
        })
      : [];
    return { ...createDefaultState(), ...parsed, notes: cleanedNotes, inboxCandidates: cleanedInbox };
  } catch {
    return createDefaultState();
  }
}

let state = loadState();
const listeners = new Set();

function persist(notify = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast(state.lang === 'en' ? 'Storage is full. Back up in Settings.' : '저장 공간이 부족해요. 설정에서 백업 후 정리해 주세요.');
  }
  if (notify) listeners.forEach((fn) => fn(state));
}

export const store = {
  getState: () => state,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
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
        photos: p.photos || [],
        habitLabel: p.habitLabel || '',
        entryType: p.entryType || 'note',
        scheduledText: p.scheduledText || '',
        isDone: Boolean(p.isDone),
        createdAt: now + idx,
      });
      if (p.manualChanged) {
        const kw = extractKeyword(note.content);
        if (kw) nextLearned[kw] = note.roomId;
      }
      return note;
    });
    state = { ...state, notes: [...created.reverse(), ...state.notes], learnedMap: nextLearned };
    persist(true);
    return created;
  },

  updateNote(id, patch) {
    const nextLearned = { ...state.learnedMap };
    if (patch.roomId) {
      const target = state.notes.find((n) => n.id === id);
      if (target && target.roomId !== patch.roomId) {
        const kw = extractKeyword(patch.content || target.content);
        if (kw) nextLearned[kw] = patch.roomId;
      }
    }
    state = {
      ...state,
      notes: state.notes.map((n) => (n.id === id ? normalizeNote({ ...n, ...patch }) : n)),
      learnedMap: nextLearned,
    };
    persist(true);
  },

  deleteNote(id) { state = { ...state, notes: state.notes.filter((n) => n.id !== id) }; persist(true); },
  togglePin(id) { state = { ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)) }; persist(true); },
  toggleHighlight(id) { state = { ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, isHighlight: !n.isHighlight } : n)) }; persist(true); },
  toggleTodo(id) { state = { ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, isDone: !n.isDone } : n)) }; persist(true); },

  addInboxCandidates(items) { state = { ...state, inboxCandidates: [...items, ...state.inboxCandidates] }; persist(true); },
  updateInboxRoom(id, roomId, { silent = false } = {}) {
    state = { ...state, inboxCandidates: state.inboxCandidates.map((it) => (it.id === id ? { ...it, roomId } : it)) };
    persist(!silent);
  },
  swapInboxPhoto(id, uri) {
    state = { ...state, inboxCandidates: state.inboxCandidates.map((it) => (it.id === id ? { ...it, bestPhotoUri: uri } : it)) };
    persist(true);
  },
  skipInboxItem(id) { state = { ...state, inboxCandidates: state.inboxCandidates.filter((it) => it.id !== id) }; persist(true); },

  addGoal(title, roomId, targetPerMonth = 8) {
    const clean = String(title || '').trim();
    if (!clean) return;
    state = { ...state, goals: [...state.goals, { id: `goal_${Date.now()}`, title: clean, roomId, targetPerMonth: Math.max(1, Number(targetPerMonth) || 8) }] };
    persist(true);
  },
  deleteGoal(id) { state = { ...state, goals: state.goals.filter((g) => g.id !== id) }; persist(true); },

  setFont(fontKey) { state = { ...state, fontKey }; document.body.dataset.font = fontKey; persist(true); },
  setFontSize(fontSize) {
    const next = ['normal', 'large', 'xlarge'].includes(fontSize) ? fontSize : 'large';
    state = { ...state, fontSize: next }; document.body.dataset.size = next; persist(true);
  },
  setLang(lang) {
    const next = lang === 'en' ? 'en' : 'ko';
    state = { ...state, lang: next }; document.documentElement.lang = next;
    document.title = next === 'en' ? 'Layer-Day · 층층노트' : '층층노트 · Layer-Day';
    persist(true);
  },
  toggleLang() { this.setLang(state.lang === 'en' ? 'ko' : 'en'); },

  exportJson() { return JSON.stringify(state, null, 2); },
  importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.notes)) throw new Error('Invalid backup file');
    state = { ...createDefaultState(), ...parsed, notes: parsed.notes.map(normalizeNote) };
    document.body.dataset.font = state.fontKey;
    document.body.dataset.size = state.fontSize || 'large';
    document.documentElement.lang = state.lang;
    persist(true);
  },
  resetAll() {
    const keepLang = state.lang; const keepSize = state.fontSize;
    state = { ...createDefaultState(), lang: keepLang, fontSize: keepSize };
    document.body.dataset.font = state.fontKey; document.body.dataset.size = state.fontSize;
    persist(true);
  },
};

export function compressImage(file, maxWidth = 850, quality = 0.68) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
