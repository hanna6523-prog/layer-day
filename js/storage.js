import { DEFAULT_GOALS, showToast } from './config.js';
import { extractKeyword } from './classifier.js';

const STORAGE_KEY = 'layer_day_web_v2';

const DEMO_PHOTO_1 =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F7E5D0"/><stop offset="100%" stop-color="#E5C4A1"/>
      </linearGradient></defs>
      <rect width="600" height="400" fill="url(#g)"/>
      <circle cx="460" cy="110" r="56" fill="#FFF5E4" opacity="0.8"/>
      <rect x="210" y="210" width="180" height="110" rx="22" fill="#FFFDF9"/>
      <path d="M390 235 h26 a24 24 0 0 1 0 48 h-26" fill="none" stroke="#FFFDF9" stroke-width="16"/>
      <text x="300" y="365" text-anchor="middle" font-size="22" fill="#6E4B2E" font-family="sans-serif">오후의 따뜻한 차 한 잔</text>
    </svg>`
  );

const INITIAL_INBOX = [
  {
    id: 'demo_photo_1',
    track: 'photo_burst',
    roomId: 'daily',
    title: '오후 3시 티타임 (샘플 베스트 1장)',
    extractedText: '햇살 좋은 오후, 따뜻한 차 한 잔과 함께 잠시 숨 고르기.',
    bestPhotoUri: DEMO_PHOTO_1,
    alternativeUris: [DEMO_PHOTO_1],
  },
  {
    id: 'demo_shot_1',
    track: 'screenshot_merge',
    roomId: 'study',
    title: '전자책 캡처 텍스트 추출 (샘플)',
    extractedText: '기록은 기억을 돕는 도구가 아니라, 흩어진 생각을 내 언어로 재조립하는 작업이다.',
    screenshotCount: 2,
  },
];

function createDefaultState() {
  return {
    notes: [],
    learnedMap: {},
    inboxCandidates: INITIAL_INBOX,
    goals: DEFAULT_GOALS,
    fontKey: 'gothic',
    lang: 'ko',
    hasSeenOnboarding: false,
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
    return {
      ...createDefaultState(),
      ...parsed,
      notes: Array.isArray(parsed.notes) ? parsed.notes.map(normalizeNote) : [],
    };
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
    showToast(
      state.lang === 'en'
        ? 'Storage is full. Back up in Settings and remove old photos.'
        : '저장 공간이 부족해요. 설정에서 백업 후 오래된 사진을 정리해 주세요.'
    );
  }
  if (notify) {
    listeners.forEach((fn) => fn(state));
  }
}

export const store = {
  getState: () => state,

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  addNote(payload) {
    return this.addNotesBatch([payload])[0];
  },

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

    state = {
      ...state,
      notes: [...created.reverse(), ...state.notes],
      learnedMap: nextLearned,
    };
    persist(true);
    return created;
  },

  updateNote(id, patch) {
    state = {
      ...state,
      notes: state.notes.map((n) => (n.id === id ? normalizeNote({ ...n, ...patch }) : n)),
    };
    persist(true);
  },

  deleteNote(id) {
    state = { ...state, notes: state.notes.filter((n) => n.id !== id) };
    persist(true);
  },

  togglePin(id) {
    state = {
      ...state,
      notes: state.notes.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)),
    };
    persist(true);
  },

  toggleHighlight(id) {
    state = {
      ...state,
      notes: state.notes.map((n) => (n.id === id ? { ...n, isHighlight: !n.isHighlight } : n)),
    };
    persist(true);
  },

  toggleTodo(id) {
    state = {
      ...state,
      notes: state.notes.map((n) => (n.id === id ? { ...n, isDone: !n.isDone } : n)),
    };
    persist(true);
  },

  addInboxCandidates(items) {
    state = { ...state, inboxCandidates: [...items, ...state.inboxCandidates] };
    persist(true);
  },

  updateInboxRoom(id, roomId, { silent = false } = {}) {
    state = {
      ...state,
      inboxCandidates: state.inboxCandidates.map((it) => (it.id === id ? { ...it, roomId } : it)),
    };
    persist(!silent);
  },

  swapInboxPhoto(id, uri) {
    state = {
      ...state,
      inboxCandidates: state.inboxCandidates.map((it) =>
        it.id === id ? { ...it, bestPhotoUri: uri } : it
      ),
    };
    persist(true);
  },

  skipInboxItem(id) {
    state = {
      ...state,
      inboxCandidates: state.inboxCandidates.filter((it) => it.id !== id),
    };
    persist(true);
  },

  addGoal(title, roomId, targetPerMonth = 10) {
    const clean = String(title || '').trim();
    if (!clean) return;
    const goal = {
      id: `goal_${Date.now()}`,
      title: clean,
      roomId,
      targetPerMonth: Math.max(1, Number(targetPerMonth) || 10),
    };
    state = { ...state, goals: [...state.goals, goal] };
    persist(true);
  },

  deleteGoal(id) {
    state = { ...state, goals: state.goals.filter((g) => g.id !== id) };
    persist(true);
  },

  setFont(fontKey) {
    state = { ...state, fontKey };
    document.body.dataset.font = fontKey;
    persist(true);
  },

  setLang(lang) {
    const next = lang === 'en' ? 'en' : 'ko';
    state = { ...state, lang: next };
    document.documentElement.lang = next;
    document.title = next === 'en' ? 'Layer-Day · 층층노트' : '층층노트 · Layer-Day';
    persist(true);
  },

  toggleLang() {
    this.setLang(state.lang === 'en' ? 'ko' : 'en');
  },

  completeOnboarding() {
    state = { ...state, hasSeenOnboarding: true };
    persist(true);
  },

  reopenOnboarding() {
    state = { ...state, hasSeenOnboarding: false };
    persist(true);
  },

  exportJson() {
    return JSON.stringify(state, null, 2);
  },

  importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.notes)) throw new Error('Invalid backup file');
    state = {
      ...createDefaultState(),
      ...parsed,
      notes: parsed.notes.map(normalizeNote),
    };
    document.body.dataset.font = state.fontKey;
    document.documentElement.lang = state.lang;
    persist(true);
  },

  resetAll() {
    const keepLang = state.lang;
    state = { ...createDefaultState(), lang: keepLang, hasSeenOnboarding: true, inboxCandidates: [] };
    document.body.dataset.font = state.fontKey;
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
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
