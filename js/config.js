// 추후 Firebase 클라우드 동기화 연동 시 기존 키 값을 그대로 넣으면 됩니다.
// 비워 두어도 브라우저 로컬 저장소로 100% 정상 작동합니다.
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const ROOMS = [
  { id: 'daily',    floor: 1, shortName: '일상', name: '일상방', subtitle: '하루의 소소한 장면과 감사',     color: '#C97B56', bg: '#FDF0E8' },
  { id: 'talk',     floor: 2, shortName: '대화', name: '대화방', subtitle: '사람들과 나눈 따뜻한 말',       color: '#5D8A74', bg: '#ECF4EF' },
  { id: 'study',    floor: 3, shortName: '배움', name: '배움방', subtitle: '책과 강의에서 건진 문장',       color: '#5B7EA1', bg: '#EDF2F7' },
  { id: 'workshop', floor: 4, shortName: '작업', name: '작업실', subtitle: '진행 중인 프로젝트와 할 일',     color: '#B5893D', bg: '#FBF4E4' },
  { id: 'thought',  floor: 5, shortName: '생각', name: '생각방', subtitle: '문득 떠오른 영감과 글감',       color: '#8273A3', bg: '#F3EFF8' },
];

export const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export const FONTS = [
  { key: 'gothic',   name: '단정한 고딕', desc: '깔끔하고 또렷한 기본 서체',            sample: '오늘의 기록을 깔끔하게 남겨요', family: "'Noto Sans KR', sans-serif" },
  { key: 'myeongjo', name: '책장 명조',   desc: '에세이와 독서 기록에 어울리는 서체',    sample: '한 권의 책처럼 차분히 쌓여요',  family: "'Gowun Batang', serif" },
  { key: 'dodum',    name: '포근한 돋움', desc: '부드럽고 따뜻한 손느낌 서체',          sample: '다정하고 따뜻한 하루의 온도',   family: "'Gowun Dodum', sans-serif" },
];

export const DEFAULT_HABITS = ['☀️ 감사 1줄', '📖 독서 15분', '🚶 산책·운동', '💧 물 마시기'];

export const DEFAULT_GOALS = [
  { id: 'goal_1', title: '매일 감사와 일상 1줄 남기기', roomId: 'daily', targetPerMonth: 20 },
  { id: 'goal_2', title: '책 읽고 인상 깊은 문장 모으기', roomId: 'study', targetPerMonth: 8 },
  { id: 'goal_3', title: '나만의 에세이 초안 꾸준히 쌓기', roomId: 'thought', targetPerMonth: 4 },
];

export const ASSETS = {
  icon: './assets/images/icon.png',
  houseSection: './assets/illustrations/house-section.png',
  rooftop: './assets/illustrations/rooftop.png',
  rooms: {
    daily: './assets/illustrations/room-daily.png',
    talk: './assets/illustrations/room-talk.png',
    study: './assets/illustrations/room-study.png',
    workshop: './assets/illustrations/room-workshop.png',
    thought: './assets/illustrations/room-thought.png',
  },
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDate(ts, withTime = true) {
  const d = new Date(ts);
  const opts = withTime
    ? { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { year: 'numeric', month: 'numeric', day: 'numeric' };
  return d.toLocaleDateString('ko-KR', opts);
}

let toastTimer = null;
export function showToast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast">${escapeHtml(message)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    root.innerHTML = '';
  }, 2200);
}

export function openModal(html, { center = false, onMount = null } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-backdrop ${center ? 'center' : ''}" id="active-modal-backdrop">${html}</div>`;
  const backdrop = document.getElementById('active-modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
  root.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });
  if (typeof onMount === 'function') onMount(root);
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}
