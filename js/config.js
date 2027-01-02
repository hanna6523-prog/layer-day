export const APP_VERSION = '5.1';

export const FIREBASE_CONFIG = {
  apiKey: '', authDomain: '', projectId: '',
  storageBucket: '', messagingSenderId: '', appId: '',
};

export const ASSETS = {
  icon: './assets/items/icon.png',
  houseSection: './assets/items/house-section.png',
  rooftop: './assets/items/rooftop.png',
  mascotSheet: './assets/items/mascot-sheet.png',
  rooms: {
    daily: './assets/items/room-daily.png',
    talk: './assets/items/room-talk.png',
    study: './assets/items/room-study.png',
    workshop: './assets/items/room-workshop.png',
    thought: './assets/items/room-thought.png',
  },
};

const preloaded = [];
export function preloadIllustrationsIdle() {
  const urls = [ASSETS.houseSection, ASSETS.mascotSheet, ASSETS.rooftop, ...Object.values(ASSETS.rooms)];
  const run = () => {
    urls.forEach((url, idx) => {
      setTimeout(() => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        if (typeof img.decode === 'function') img.decode().catch(() => {});
        preloaded.push(img);
      }, idx * 120);
    });
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 400);
  }
}

export const MASCOT_POS = {
  lobby: '8% 12%',
  daily: '50% 12%',
  talk: '92% 12%',
  study: '8% 88%',
  workshop: '50% 88%',
  thought: '92% 88%',
};

export function renderMascot(pose = 'lobby') {
  const pos = MASCOT_POS[pose] || MASCOT_POS.lobby;
  return `<div class="mascot-spot" style="background-position:${pos};" aria-hidden="true"></div>`;
}

export const ICONS = {
  pen: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" fill="currentColor" fill-opacity="0.16"/></svg>`,
  house: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5" fill="currentColor" fill-opacity="0.14"/><path d="M9.5 20v-5.5h5V20"/></svg>`,
  telescope: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m21 7-15 6 2 4 14-7z" fill="currentColor" fill-opacity="0.16"/><path d="m6 13-3 1.2 1 2.4 3-1.2"/><path d="m12 14-3 7"/><path d="m12 14 3 7"/></svg>`,
  search: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity="0.09"/><path d="m20 20-3.5-3.5"/></svg>`,
  settings: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity="0.16"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
  target: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.1"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>`,
  gratitude: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.2s-6.8-4.3-8.5-8.2C2.3 9.1 4.2 5.8 7.5 5.8c1.9 0 3.4 1 4.5 2.4 1.1-1.4 2.6-2.4 4.5-2.4 3.3 0 5.2 3.3 4 6.2-1.7 3.9-8.5 8.2-8.5 8.2Z" fill="currentColor" fill-opacity="0.2"/><path d="M17.5 3.2v2.4M16.3 4.4h2.4"/></svg>`,
  photo: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3" width="17" height="18" rx="3" fill="currentColor" fill-opacity="0.13"/><rect x="6" y="5.5" width="12" height="9.5" rx="1.5" fill="#FFFEFC" fill-opacity="0.7"/><circle cx="9.5" cy="9" r="1.1" fill="currentColor"/><path d="m6.5 14.5 3.4-3.1 2.4 2.1 2.1-1.8 3.1 2.8"/></svg>`,
  schedule: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" fill="currentColor" fill-opacity="0.14"/><path d="M8 3.2v3.4M16 3.2v3.4M3.5 10h17"/><circle cx="12" cy="15" r="2" fill="currentColor" fill-opacity="0.35"/></svg>`,
  todo: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="currentColor" fill-opacity="0.16"/><path d="m8.2 12.2 2.6 2.6 5.2-5.4"/></svg>`,
  quote: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4C6.8 4 3 7.4 3 11.7c0 2.1 1 4 2.7 5.4L4.4 21l4.2-1.4c1.1.3 2.2.5 3.4.5 5.2 0 9-3.5 9-7.9S17.2 4 12 4Z" fill="currentColor" fill-opacity="0.16"/><path d="M9.5 11.2c.6-.8 1.8-.8 2.5 0 .7-.8 1.9-.8 2.5 0 .7.8.5 2-.4 2.8L12 15.6l-2.1-1.6c-.9-.8-1.1-2-.4-2.8Z" fill="currentColor" fill-opacity="0.3"/></svg>`,
  idea: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5V11"/><path d="M12 11c0-4.2 3.2-7 7.2-6.8.2 4-2.6 7-7.2 6.8Z" fill="currentColor" fill-opacity="0.22"/><path d="M12 13.5c0-3.4-2.6-5.7-6-5.5-.2 3.3 2.1 5.7 6 5.5Z" fill="currentColor" fill-opacity="0.15"/><path d="M8.5 20.5h7"/></svg>`,
  highlight: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v16l-7-4.2-7 4.2V5a1.5 1.5 0 0 1 1.5-1.5Z" fill="currentColor" fill-opacity="0.18"/><path d="M12 7.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" fill="currentColor"/></svg>`,
  pin: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 4.5 19.5 8.5l-4.2 4.2.7 3.8-4.5-4.5-5.5 5.5M15.5 4.5l-3.8.7-4.2 4.2 4.5 4.5" fill="currentColor" fill-opacity="0.16"/></svg>`,
  note: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h9l4 4v13H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5Z" fill="currentColor" fill-opacity="0.13"/><path d="M14.5 3.5V8H19M8.5 12h7M8.5 15.8h5"/></svg>`,
  lamp: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5v3"/><path d="M7.5 13a4.5 4.5 0 1 1 9 0c0 1.6-.8 2.8-1.8 3.7-.4.4-.7 1-.7 1.6h-4c0-.6-.3-1.2-.7-1.6C8.3 15.8 7.5 14.6 7.5 13Z" fill="currentColor" fill-opacity="0.25"/><path d="M10 21h4"/></svg>`,
  habit: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity="0.22"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/></svg>`,
  inbox: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 5.2h14.4L21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6l1.8-7.8Z" fill="currentColor" fill-opacity="0.13"/><path d="M3 13h5.5l1.6 2.5h3.8L15.5 13H21"/></svg>`,
  book: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5c-2.2-1.8-5.3-2.2-8-1.5v13.5c2.7-.7 5.8-.3 8 1.5 2.2-1.8 5.3-2.2 8-1.5V5c-2.7-.7-5.8-.3-8 1.5Z" fill="currentColor" fill-opacity="0.14"/><path d="M12 6.5V20"/></svg>`,
  spark: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9L12 3Z" fill="currentColor" fill-opacity="0.2"/></svg>`,
  edit: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 1 1 3 3L12 15l-4 1 1-4Z"/></svg>`,
  trash: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`,
  download: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4-4m4 4 4-4"/><path d="M4.5 18.5h15"/></svg>`,
  upload: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4m0 0-4 4m4-4 4 4"/><path d="M4.5 18.5h15"/></svg>`,
  check: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>`,
};

export function getIcon(key) { return ICONS[key] || ICONS.note; }

export function withRo(word = '') {
  const s = String(word).trim();
  if (!s) return '으로';
  const code = s.charCodeAt(s.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return '으로';
  const jong = (code - 0xac00) % 28;
  return jong === 0 || jong === 8 ? '로' : '으로';
}

export const ROOMS = [
  {
    id: 'daily', floor: 1, color: '#C67D5B', bg: '#FDF2E8',
    ko: { short: '일상', name: '일상방', sub: '보통의 하루와 소소한 감사', guide: '오늘 마주한 따뜻한 장면, 감사한 일, 소소한 일상 사진을 담는 방이에요.', examples: ['감사: 따뜻한 차 마시며 잠시 숨 고른 오후', '저녁 산책길 노을이 유난히 포근했다'] },
    en: { short: 'Daily', name: 'Daily Room', sub: 'Ordinary warmth & gratitude', guide: 'Keep quiet gratitude, gentle daily moments, and everyday photos here.', examples: ['Gratitude: A quiet cup of tea in the afternoon sun', 'Soft sunset during my evening walk'] },
  },
  {
    id: 'talk', floor: 2, color: '#5D8A74', bg: '#EDF5F0',
    ko: { short: '대화', name: '대화방', sub: '마음에 남은 다정한 말과 어록', guide: '가족·아이·친구와 나눈 잊고 싶지 않은 말 한마디를 모아두는 방이에요.', examples: ['"엄마, 오늘 구름이 솜사탕 같아!"', '오랜만에 언니와 통화하며 한참 웃었다'] },
    en: { short: 'Talks', name: 'Talks Room', sub: 'Warm words & memorable quotes', guide: 'Save cherished conversations and words you never want to forget.', examples: ['"Look, the clouds look like cotton candy!"', 'A long warm phone call with my sister'] },
  },
  {
    id: 'study', floor: 3, color: '#5B7EA1', bg: '#EEF3F8',
    ko: { short: '배움', name: '배움방', sub: '책과 강의에서 건진 문장', guide: '독서 밑줄, 강의 메모, 새로 알게 된 지식을 차곡차곡 쌓는 방이에요.', examples: ['p.84 기록은 흩어진 생각을 내 언어로 다시 엮는 일이다', '오늘 들은 강의에서 메모해 둔 핵심 포인트'] },
    en: { short: 'Study', name: 'Study Room', sub: 'Book lines & new takeaways', guide: 'Collect favorite book passages, lessons, and things you learned.', examples: ['p.84 Writing turns scattered memories into your own language', 'Key takeaway from today’s lecture'] },
  },
  {
    id: 'workshop', floor: 4, color: '#B5893D', bg: '#FBF5E6',
    ko: { short: '작업', name: '작업실', sub: '약속·일정과 해야 할 일', guide: '놓치지 말아야 할 일정, 체크할 할 일, 진행 중인 프로젝트를 관리하는 방이에요.', examples: ['내일 오후 3시 치과 예약', '[] 피아노 악보 출력하기'] },
    en: { short: 'Studio', name: 'Work Studio', sub: 'Schedules, projects & to-dos', guide: 'Track upcoming plans, interactive to-dos, and ongoing projects.', examples: ['Tomorrow 3pm dentist appointment', '[] Print piano sheet music'] },
  },
  {
    id: 'thought', floor: 5, color: '#8273A3', bg: '#F4F0F9',
    ko: { short: '생각', name: '생각방', sub: '문득 떠오른 영감과 글감', guide: '스쳐 지나가는 질문, 나만의 다짐, 나중에 에세이로 쓰고 싶은 글감을 담는 방이에요.', examples: ['거창한 계획보다 매일의 작은 리듬이 나를 지켜주는 걸까?', '에세이 글감: 비 오는 날의 집 안 소리들'] },
    en: { short: 'Mind', name: 'Mind Attic', sub: 'Sparks, questions & essay seeds', guide: 'Hold fleeting ideas, reflections, and seeds for future essays.', examples: ['Maybe quiet daily rhythms matter more than grand plans?', 'Essay idea: Sounds inside a rainy home'] },
  },
];

export const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export const ROOM_FILTERS = {
  daily:    [{ key: 'all', icon: '', ko: '전체', en: 'All' }, { key: 'gratitude', icon: 'gratitude', ko: '감사', en: 'Gratitude' }, { key: 'photo', icon: 'photo', ko: '사진', en: 'Photos' }],
  talk:     [{ key: 'all', icon: '', ko: '전체', en: 'All' }, { key: 'quote', icon: 'quote', ko: '어록', en: 'Quotes' }, { key: 'photo', icon: 'photo', ko: '사진', en: 'Photos' }],
  study:    [{ key: 'all', icon: '', ko: '전체', en: 'All' }, { key: 'photo', icon: 'photo', ko: '사진', en: 'Photos' }, { key: 'highlight', icon: 'highlight', ko: '대표 문장', en: 'Highlights' }],
  workshop: [{ key: 'all', icon: '', ko: '전체', en: 'All' }, { key: 'schedule', icon: 'schedule', ko: '일정', en: 'Plans' }, { key: 'todo', icon: 'todo', ko: '할 일', en: 'To-Do' }],
  thought:  [{ key: 'all', icon: '', ko: '전체', en: 'All' }, { key: 'idea', icon: 'idea', ko: '글감', en: 'Seeds' }, { key: 'highlight', icon: 'highlight', ko: '대표 문장', en: 'Highlights' }],
};

export function getRoomText(roomId, lang = 'ko') {
  const r = ROOM_MAP[roomId] || ROOMS[0];
  const loc = r[lang] || r.ko;
  return { id: r.id, floor: r.floor, color: r.color, bg: r.bg, ...loc, full: `${r.floor}F ${loc.name}` };
}

export const ENTRY_TYPES = {
  note:      { iconKey: 'note',      color: '#6E6259', bg: '#F4EFE7', ko: '기록', en: 'Note' },
  gratitude: { iconKey: 'gratitude', color: '#B8663D', bg: '#FFF1E6', ko: '감사', en: 'Gratitude' },
  schedule:  { iconKey: 'schedule',  color: '#3F658B', bg: '#EBF2FA', ko: '일정', en: 'Schedule' },
  todo:      { iconKey: 'todo',      color: '#4B7760', bg: '#EAF5EE', ko: '할 일', en: 'To-Do' },
  quote:     { iconKey: 'quote',     color: '#4C7A64', bg: '#ECF5F0', ko: '어록', en: 'Quote' },
  idea:      { iconKey: 'idea',      color: '#766599', bg: '#F3EFF8', ko: '글감', en: 'Idea' },
};

export const FONTS = [
  { key: 'gothic',   family: "'Noto Sans KR', sans-serif", ko: { name: '단정한 고딕', desc: '깔끔하고 또렷한 기본 서체' }, en: { name: 'Clean Sans', desc: 'Crisp & modern everyday font' } },
  { key: 'myeongjo', family: "'Gowun Batang', serif",      ko: { name: '책장 명조', desc: '에세이와 독서 기록에 어울리는 서체' }, en: { name: 'Book Serif', desc: 'Warm editorial serif for essays' } },
  { key: 'dodum',    family: "'Gowun Dodum', sans-serif",  ko: { name: '포근한 돋움', desc: '부드럽고 따뜻한 손느낌 서체' }, en: { name: 'Soft Rounded', desc: 'Gentle, friendly handwritten feel' } },
];

export const FONT_SIZES = [
  { key: 'normal', ko: { name: '보통', sample: '가' }, en: { name: 'Regular', sample: 'Aa' } },
  { key: 'large',  ko: { name: '크게', sample: '가' }, en: { name: 'Large', sample: 'Aa' } },
  { key: 'xlarge', ko: { name: '아주 크게', sample: '가' }, en: { name: 'Extra', sample: 'Aa' } },
];

export const DEFAULT_HABITS = {
  ko: ['감사 1줄', '독서 15분', '산책 · 운동', '물 마시기'],
  en: ['1 Gratitude', 'Read 15m', 'Walk & Move', 'Drink Water'],
};

export const DEFAULT_GOALS = [
  { id: 'goal_1', title: '매일 감사와 일상 1줄 남기기', titleEn: 'Write 1 daily gratitude line', roomId: 'daily', targetPerMonth: 20 },
  { id: 'goal_2', title: '책 읽고 인상 깊은 문장 모으기', titleEn: 'Collect favorite book passages', roomId: 'study', targetPerMonth: 8 },
  { id: 'goal_3', title: '나만의 에세이 초안 꾸준히 쌓기', titleEn: 'Gather essay seeds steadily', roomId: 'thought', targetPerMonth: 4 },
];

export const I18N = {
  ko: {
    brand: '층층노트', brandSub: 'Layer-Day', langSwitch: 'EN',
    tabMemo: '로비', tabHouse: '우리 집', tabObs: '전망대',
    close: '닫기', save: '담아두기', saveSimple: '저장', delete: '지우기',
    moodMorning: '차분한 아침의 첫 페이지', moodAfternoon: '보통의 오후를 잠시 내려놓아요', moodEvening: '오늘 하루를 따뜻하게 정리해요',
    lobbyPlaceholder: '오늘 마음에 남은 한 줄을 가볍게 내려놓아요.\n감사, 일정, 스친 생각까지 알맞은 방으로 찾아가요.',
    destGo: '가요', destTie: '에 둘게요 · 혹시', destLow: '에 둘게요',
    destMany: '{n}가지 이야기로 나눠 담겨요',
    changeRoomBtn: '다른 방', pickRoomBtn: '방 고르기', doneChangeBtn: '완료',
    keepSingleBtn: '한 장으로 묶기', autoSplitBtn: '줄별 나눠 담기',
    manualRoomHint: '직접 보낼 방을 고르거나 나누기 방식을 바꿀 수 있어요',
    toolPhoto: '사진', toolHabit: '습관', toolInbox: '사진 정리', selectedHabit: '오늘의 습관',
    upcomingBar: '다가오는 일정 {s}건 · 남은 할 일 {t}건',
    todayBarZero: '오늘의 첫 한 줄을 기다리고 있어요',
    todayBarCount: '오늘 쌓인 하루 {n}건 보기',
    savedReceiptOne: '{room}에 따뜻한 불이 켜졌어요',
    savedReceiptMany: '{n}가지 이야기가 방별로 정리되었어요',
    changeAfterSave: '방 옮기기', viewAfterSave: '확인하기',
    emptyInput: '짧은 한 단어도 좋아요. 마음을 먼저 적어주세요.',
    todayTitle: '오늘 쌓인 하루 ({n})', upcomingSection: '다가오는 일정 · 할 일',
    todayEmpty: '아직 오늘 남긴 이야기가 없어요.\n로비 종이에 첫 한 줄을 가볍게 내려놓아 볼까요?',
    editTitle: '이야기 고치기 · 방 옮기기', editSaved: '깔끔하게 고쳐두었어요.', deleteConfirm: '이 이야기를 정말 지울까요?',
    actPin: '맨 위 고정', actUnpin: '고정됨', actStar: '대표 문장', actStarOn: '대표 선정',
    actDone: '일정 완료', actDoneOn: '다녀옴', actEdit: '고치기', actDel: '지우기',
    pinnedZoneLabel: '이 방 맨 위에 붙여둔 메모',
    goalTitle: '이달의 리듬 · 목표', goalEmpty: '아직 정해둔 리듬이 없어요. 아래에서 가볍게 추가해 볼까요?',
    goalAddTitle: '+ 새 목표 더하기', goalPlaceholder: '예: 매주 감사와 독서 문장 남기기',
    goalFreqLabel: '한 달 목표 횟수', goalUnitPrefix: '월', goalUnitSuffix: '번',
    goalPreset1: '주 1회 (월 4)', goalPreset2: '주 2회 (월 8)', goalPreset3: '평일 (월 20)',
    goalAddBtn: '목표 더하기', goalLinked: '{room} 연동', goalProgress: '이번 달 {c}번 / 목표 {m}번 ({p}%)',
    goalNeedText: '어떤 목표인지 한 줄로 적어주세요.', goalAdded: '새 목표를 담아두었어요.',
    searchTitle: '이야기 찾기', searchPlaceholder: '단어, 여러 단어, 초성(예: ㄱㅅ)으로 찾기...',
    searchEmpty: '찾는 이야기가 아직 없어요.\n다른 단어나 초성으로 다시 찾아볼까요?',
    houseTitle: '우리 집', houseSub: '오늘 머문 방에 따뜻한 불이 켜져요', rooftopBadge: 'RF 전망대',
    backHouse: '‹ 우리 집', addMemo: '+ 쓰기', roomWriteTitle: '{room}에 바로 쓰기', roomCount: '이야기 {n}건',
    roomGuideTip: '아래 문장을 눌러 가볍게 시작해 볼까요?',
    roomFilterEmpty: '이 조건에 맞는 이야기는 아직 비어 있어요.',
    obsTitle: 'RF 전망대', obsSub: '쌓인 하루가 사진첩과 한 권의 책이 되는 곳',
    monthAllBtn: '전체',
    subTimeline: '타임라인', subAlbum: '사진첩', subEssay: '에세이', subReview: '회고',
    timelineEmpty: '아직 쌓인 이야기가 없어요.\n로비에서 오늘의 첫 한 줄을 남겨볼까요?',
    albumHint: '캡처는 빼고, 소중한 일상 장면만 폴라로이드로 모았어요.',
    albumEmpty: '사진이 담긴 이야기가 아직 없어요.\n로비에서 사진을 첨부하거나 사진 정리를 이용해 보세요.',
    essayTitle: '{month}의 기록집', essayDesc: '다섯 방에 쌓인 하루를 표지와 이야기가 있는 한 권으로 엮어드려요.',
    essayScope: '1. 담을 방 고르기', essayAll: '전체 ({n})', essayStyle: '2. 엮는 방식',
    styleRaw: '적은 그대로', styleRawDesc: '날짜순 · 내가 쓴 문장 그대로',
    styleStory: '에세이로 엮기', styleStoryDesc: '감사·대화·생각을 수필처럼 연결',
    previewBookBtn: '기록집 펼쳐보기',
    reviewHouseTitle: '{month}의 우리 집', reviewTotal: '총 {n}개의 하루가 쌓였어요.',
    reviewEmptyMonth: '아직 이번 달 불빛이 없어요. 로비에서 첫 불을 켜볼까요?',
    reviewTopRoom: '가장 오래 머문 방: {room} ({c}건)', reviewGratitude: '감사 {n}건 · 마친 할 일 {d}건',
    reviewHighlights: '이달의 대표 문장 3선',
    reviewHighlightsEmpty: '오래 기억하고 싶은 글에 [대표 문장]을 눌러두면,\n이곳에 차곡차곡 모여요.',
    bookModalTitle: '기록집 미리보기 ({cur} / 4)', bookCoverTitle: '{month},\n나의 다섯 개의 방',
    bookCoverMeta: '총 {n}편의 하루를 엮음', bookPrologueTitle: '이달의 집을 돌아보며',
    bookChapterTitle: '오늘의 온도를 남기다', bookPhotoEmpty: '소중한 일상 사진이 쌓이면\n이곳에 폴라로이드 화보로 채워져요.',
    bookPrev: '‹ 이전', bookNext: '다음 ›', bookCopy: '복사', bookPrint: 'PDF 저장', bookCopied: '기록집 글을 복사해 두었어요.',
    inboxTitle: '사진 정리 ({n})', inboxPick: '갤러리에서 사진 · 캡처 고르기', inboxConfirmAll: '추천대로 한 번에 담기 ({n}건)',
    inboxHint: '원본 사진첩은 건드리지 않으며, 고른 장면만 가볍게 담아두어요.',
    inboxEmpty: '사진첩에서 남기고 싶은 장면을 골라보세요.\n비슷한 연사는 베스트 1장만, 캡처는 글만 깔끔히 담아둘 수 있어요.',
    inboxTrackPhoto: '베스트 장면 고르기', inboxTrackShot: '캡처 글로 옮기기',
    inboxPreviewShow: '캡처 화면 보기 ▾', inboxPreviewHide: '캡처 화면 접기 ▴',
    inboxSkip: '건너뛰기', inboxSaveText: '글만 깔끔히 담기', inboxSaveRoom: '이 방에 담기',
    inboxNotePlaceholder: '함께 남길 한 줄을 적어보세요',
    settingsTitle: '설정', langSection: '언어 (Language)', fontSizeSection: '글씨 크기',
    fontSection: '글씨체 선택', storageSection: '내 저장 공간', backupSection: '백업 · 사용 안내',
    exportText: '글만 가볍게 백업 (JSON)', exportFull: '사진까지 모두 백업 (JSON)',
    importJson: '백업 파일 불러오기', roomGuideMenu: '5개의 방 역할 & 사용 가이드',
    clearLearned: '자동 분류 학습 초기화', clearLearnedDone: '자동 분류 학습 기록을 비웠어요.',
    resetAll: '모든 기록 및 사진 초기화',
    resetConfirm: '지금까지 쌓인 모든 방의 기록과 사진이 지워져요. 정말 처음부터 다시 시작할까요?',
    guideModalTitle: '층층노트 사용 가이드',
    guideIntro: '로비에 형식 없이 적기만 하면 내용에 맞는 방으로 알아서 찾아가요. 각 방에서 [맨 위 고정]을 누르면 방 맨 위에 붙고, [대표 문장]을 누르면 전망대 회고에 모여요.',
  },
  en: {
    brand: 'Layer-Day', brandSub: '층층노트', langSwitch: '한',
    tabMemo: 'Lobby', tabHouse: 'My House', tabObs: 'Rooftop',
    close: 'Close', save: 'Keep Layer', saveSimple: 'Save', delete: 'Delete',
    moodMorning: 'A quiet morning page', moodAfternoon: 'Unwind your ordinary afternoon', moodEvening: 'Wrap up today with warmth',
    lobbyPlaceholder: 'Drop a quiet line from today.\nGratitude, plans, or passing thoughts find their room gently.',
    destGo: '', destTie: '· or maybe', destLow: 'for now',
    destMany: 'Splitting into {n} cozy layers',
    changeRoomBtn: 'Other Room', pickRoomBtn: 'Pick Room', doneChangeBtn: 'Done',
    keepSingleBtn: 'Keep as 1 note', autoSplitBtn: 'Split by line',
    manualRoomHint: 'Pick a room manually or toggle line splitting',
    toolPhoto: 'Photo', toolHabit: 'Habit', toolInbox: 'Curate', selectedHabit: 'Habit',
    upcomingBar: '{s} Upcoming Plans · {t} Open To-Dos',
    todayBarZero: 'Waiting for your first line today',
    todayBarCount: "View today's {n} layers",
    savedReceiptOne: 'Warm light turned on in {room}',
    savedReceiptMany: 'Sorted {n} stories into your rooms',
    changeAfterSave: 'Move Room', viewAfterSave: 'View',
    emptyInput: 'Even one short word is lovely. Write a line first.',
    todayTitle: "Today's Layers ({n})", upcomingSection: 'Upcoming Plans · To-Dos',
    todayEmpty: 'No stories yet today.\nLeave a gentle line on the Lobby page.',
    editTitle: 'Edit Story · Move Room', editSaved: 'Updated cleanly.', deleteConfirm: 'Remove this story?',
    actPin: 'Pin Top', actUnpin: 'Pinned', actStar: 'Highlight', actStarOn: 'Featured',
    actDone: 'Mark Done', actDoneOn: 'Done', actEdit: 'Edit', actDel: 'Delete',
    pinnedZoneLabel: 'Pinned to the top of this room',
    goalTitle: 'Monthly Rhythm · Goals', goalEmpty: 'No rhythm set yet. Add a gentle goal below.',
    goalAddTitle: '+ Add New Goal', goalPlaceholder: 'e.g., Write one gratitude line every day',
    goalFreqLabel: 'Monthly Target', goalUnitPrefix: '', goalUnitSuffix: '/ mo',
    goalPreset1: '1x/wk (4)', goalPreset2: '2x/wk (8)', goalPreset3: 'Weekdays (20)',
    goalAddBtn: 'Add Goal', goalLinked: 'Linked to {room}', goalProgress: '{c} this month / {m} goal ({p}%)',
    goalNeedText: 'Write a short title for your goal.', goalAdded: 'New rhythm added.',
    searchTitle: 'Find Stories', searchPlaceholder: 'Search words, multiple terms, or initials...',
    searchEmpty: 'No matching stories yet.\nTry another keyword.',
    houseTitle: 'My House', houseSub: 'Rooms glow gently whenever you visit', rooftopBadge: 'RF Rooftop',
    backHouse: '‹ House', addMemo: '+ Write', roomWriteTitle: 'Write in {room}', roomCount: '{n} stories',
    roomGuideTip: 'Tap an example below to begin gently.',
    roomFilterEmpty: 'Nothing under this filter yet.',
    obsTitle: 'RF Rooftop', obsSub: 'Where ordinary layers become albums & books',
    monthAllBtn: 'All',
    subTimeline: 'Timeline', subAlbum: 'Album', subEssay: 'Book', subReview: 'Review',
    timelineEmpty: 'No stories gathered yet.\nLeave your first line in the Lobby.',
    albumHint: 'Curated everyday photos only — screenshots stay out of your album.',
    albumEmpty: 'No photo stories yet.\nAttach a photo in Lobby or try Photo Curate.',
    essayTitle: '{month} Keepsake Book', essayDesc: 'Weave your five rooms into a cozy book with a cover and flowing chapters.',
    essayScope: '1. Choose Rooms', essayAll: 'All ({n})', essayStyle: '2. Reading Style',
    styleRaw: 'As Written', styleRawDesc: 'Chronological · your exact words',
    styleStory: 'Essay Flow', styleStoryDesc: 'Weave gratitude, quotes & ideas smoothly',
    previewBookBtn: 'Open Keepsake Book',
    reviewHouseTitle: 'Your House in {month}', reviewTotal: '{n} layers gathered.',
    reviewEmptyMonth: 'No warm lights this month yet. Shall we start in the Lobby?',
    reviewTopRoom: 'Most visited room: {room} ({c})', reviewGratitude: '{n} Gratitude · {d} To-Dos done',
    reviewHighlights: 'Top 3 Highlight Lines',
    reviewHighlightsEmpty: 'Tap [Highlight] on lines you want to keep forever,\nand they will gather here.',
    bookModalTitle: 'Book Preview ({cur} / 4)', bookCoverTitle: '{month},\nMy Five Rooms',
    bookCoverMeta: '{n} layers woven together', bookPrologueTitle: 'Looking Back on This Month',
    bookChapterTitle: 'Keeping the Warmth of Today', bookPhotoEmpty: 'Everyday photos you save will appear\nhere as clean polaroid spreads.',
    bookPrev: '‹ Prev', bookNext: 'Next ›', bookCopy: 'Copy', bookPrint: 'Save PDF', bookCopied: 'Book text copied.',
    inboxTitle: 'Photo Curate ({n})', inboxPick: 'Pick Photos & Screenshots', inboxConfirmAll: 'Save All as Suggested ({n})',
    inboxHint: 'Your original gallery stays untouched; only chosen cuts are kept.',
    inboxEmpty: 'Pick moments from your gallery.\nKeep 1 best shot from bursts, and turn screenshots into clean text.',
    inboxTrackPhoto: 'Best Shot Pick', inboxTrackShot: 'Screenshot to Text',
    inboxPreviewShow: 'Show screenshot ▾', inboxPreviewHide: 'Hide screenshot ▴',
    inboxSkip: 'Skip', inboxSaveText: 'Keep Text Only', inboxSaveRoom: 'Keep in Room',
    inboxNotePlaceholder: 'Add a short note to go with it...',
    settingsTitle: 'Settings', langSection: 'Language (언어)', fontSizeSection: 'Text Size',
    fontSection: 'Typography', storageSection: 'Local Storage', backupSection: 'Backup & Guide',
    exportText: 'Light Backup · Text Only (JSON)', exportFull: 'Full Backup · With Photos (JSON)',
    importJson: 'Restore from Backup', roomGuideMenu: 'Room Roles & Quick Guide',
    clearLearned: 'Reset Auto-Sort Learning', clearLearnedDone: 'Auto-sort learning cleared.',
    resetAll: 'Reset All Stories & Photos',
    resetConfirm: 'All stories and photos across every room will be erased. Start fresh?',
    guideModalTitle: 'Layer-Day Guide',
    guideIntro: 'Write freely in the Lobby — stories find their room automatically. [Pin Top] keeps a note at the top of its room, and [Highlight] gathers it in Rooftop Review.',
  },
};

export function t(key, lang = 'ko', vars = {}) {
  const dict = I18N[lang] || I18N.ko;
  let str = dict[key] ?? I18N.ko[key] ?? key;
  for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
  return str;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function formatDate(ts, lang = 'ko', withTime = true) {
  const d = new Date(ts);
  const locale = lang === 'en' ? 'en-US' : 'ko-KR';
  const opts = withTime
    ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { year: 'numeric', month: 'short', day: 'numeric' };
  return d.toLocaleDateString(locale, opts);
}

let toastTimer = null;
export function showToast(message, { iconKey = '', actionLabel = '', onAction = null, duration = 2800 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const iconHtml = iconKey ? `<span style="color:#FFD7B5;">${getIcon(iconKey)}</span>` : '';
  root.innerHTML = `
    <div class="toast">
      <span class="toast-msg">${iconHtml}<span>${escapeHtml(message)}</span></span>
      ${actionLabel ? `<button type="button" class="toast-action" id="toast-act-btn">${escapeHtml(actionLabel)}</button>` : ''}
    </div>`;
  if (actionLabel && typeof onAction === 'function') {
    root.querySelector('#toast-act-btn')?.addEventListener('click', () => {
      clearTimeout(toastTimer);
      root.innerHTML = '';
      onAction();
    });
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.innerHTML = ''; }, duration);
}

let modalHooks = { onOpen: null, onClose: null };
export function setModalHooks({ onOpen = null, onClose = null } = {}) {
  modalHooks = { onOpen, onClose };
}

export function isModalOpen() {
  const root = document.getElementById('modal-root');
  return Boolean(root && root.innerHTML.trim().length > 0);
}

export function openModal(html, { center = false, onMount = null, skipHistory = false } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  const wasOpen = isModalOpen();
  root.innerHTML = `<div class="modal-backdrop ${center ? 'center' : ''}" id="active-modal-backdrop">${html}</div>`;
  const backdrop = document.getElementById('active-modal-backdrop');

  let downOnBackdrop = false;
  backdrop.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === backdrop; });
  backdrop.addEventListener('click', (e) => { if (downOnBackdrop && e.target === backdrop) closeModal(); });
  root.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeModal));

  if (!wasOpen && !skipHistory && typeof modalHooks.onOpen === 'function') modalHooks.onOpen();
  if (typeof onMount === 'function') onMount(root);
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  const wasOpen = isModalOpen();
  if (root) root.innerHTML = '';
  if (wasOpen && typeof modalHooks.onClose === 'function') modalHooks.onClose();
}
