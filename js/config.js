export const APP_VERSION = '5.3';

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
  pen: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16.2 4.3a2.1 2.1 0 0 1 3 3L9.3 17.2l-4.2 1.1 1.1-4.2 10-9.8Z" fill="#F9DD8F"/><path d="m14.8 5.7 3 3 1.4-1.4a2.1 2.1 0 0 0-3-3l-1.4 1.4Z" fill="#F3B5A4"/><path d="m6.2 14.1 3.1 3.1-4.2 1.1 1.1-4.2Z" fill="#FFF7E6"/><path d="M13 20.5h6.5" stroke-opacity="0.45"/></svg>`,
  house: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 10.4V19a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-8.6" fill="#FFF7E6"/><path d="M3.2 11.2 10.7 4.4a2 2 0 0 1 2.6 0l7.5 6.8a.9.9 0 0 1-.6 1.6H3.8a.9.9 0 0 1-.6-1.6Z" fill="#E79A74"/><path d="M9.8 21v-4.6a2.2 2.2 0 0 1 4.4 0V21" fill="#F9DD8F"/></svg>`,
  telescope: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 14.6A6.8 6.8 0 0 1 9.4 6.2a6.8 6.8 0 1 0 8.4 8.4Z" fill="#F9DD8F"/><path d="M17 4.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" fill="#F3B5A4" stroke-width="1.3"/><circle cx="19.6" cy="11.2" r="1.1" fill="#F9DD8F" stroke="none"/></svg>`,
  target: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20.5V4.5"/><path d="M7 5.2c2.5-1.2 4.8.9 7.5-.1 1.3-.5 2.4-.2 2.8.2v6.6c-.8.7-2.2 1-3.6.5-2.3-.8-4.4.8-6.7.2V5.2Z" fill="#E79A74"/><path d="M4.5 20.5c1.5-1.3 4.2-1.3 5.8 0" fill="#9EC2A8"/></svg>`,
  search: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.8" cy="10.8" r="6.6" fill="#E4EFF6"/><path d="M8.5 8.5a3.2 3.2 0 0 1 3.8-.5" stroke="#FFFDF9" stroke-width="1.8"/><path d="m16 16 4.2 4.2" stroke-width="2.4"/></svg>`,
  settings: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6.8" fill="#F3E5D5"/><circle cx="12" cy="12" r="2.7" fill="#FFFDF9"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" stroke-width="2.1"/></svg>`,
  gratitude: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-6.8-4.2-8.4-8.1C2.5 9.1 4.4 6 7.6 6c1.9 0 3.3 1 4.4 2.3C13.1 7 14.5 6 16.4 6c3.2 0 5.1 3.1 4 5.9C18.8 15.8 12 20 12 20Z" fill="#F4B49F"/><path d="M18.5 3v2.4M17.3 4.2h2.4" stroke="#E09458" stroke-width="1.8"/></svg>`,
  photo: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3" width="17" height="18" rx="3.2" fill="#FFF7E6"/><rect x="6" y="5.5" width="12" height="9.8" rx="1.6" fill="#DCEBF4"/><circle cx="9.6" cy="8.8" r="1.4" fill="#F9DD8F" stroke="none"/><path d="M6.2 14.8c2.2-2.8 4.4-2.8 6.4 0 1.4-1.6 3.2-1.8 5.2 0v.5H6.2v-.5Z" fill="#9EC2A8" stroke="none"/></svg>`,
  schedule: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.6" fill="#FFF7E6"/><path d="M3.5 9.8V8.6A3.6 3.6 0 0 1 7.1 5h9.8a3.6 3.6 0 0 1 3.6 3.6v1.2H3.5Z" fill="#E79A74"/><path d="M8.2 3.2v3.2M15.8 3.2v3.2"/><circle cx="12" cy="15" r="2.2" fill="#F9DD8F" stroke="#6B4E3D" stroke-width="1.4"/></svg>`,
  todo: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5.5" fill="#B5D4BE"/><path d="m8.2 12.2 2.7 2.7 5.2-5.4" stroke="#FFFDF9" stroke-width="2.3"/></svg>`,
  quote: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4C6.8 4 3 7.4 3 11.7c0 2.1 1 4 2.7 5.4L4.4 21l4.2-1.4c1.1.3 2.2.5 3.4.5 5.2 0 9-3.5 9-7.9S17.2 4 12 4Z" fill="#DFF0E5"/><path d="M12 15.2s-2.9-1.9-3.5-3.4c-.4-1 .3-2.2 1.5-2.2.8 0 1.5.4 2 1 .5-.6 1.2-1 2-1 1.2 0 1.9 1.2 1.5 2.2-.6 1.5-3.5 3.4-3.5 3.4Z" fill="#F3B5A4" stroke-width="1.3"/></svg>`,
  idea: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5V11"/><path d="M12 11.2c0-4.2 3.2-7 7.2-6.8.2 4-2.6 7-7.2 6.8Z" fill="#9EC2A8"/><path d="M12 13.6c0-3.3-2.5-5.6-5.8-5.4-.2 3.2 2 5.6 5.8 5.4Z" fill="#C2DEC9"/><path d="M8 20.5c1.5-1.2 6.5-1.2 8 0" fill="#E7C5A8"/></svg>`,
  highlight: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h11a1.6 1.6 0 0 1 1.6 1.6v15.8l-7.1-4.1-7.1 4.1V5.1a1.6 1.6 0 0 1 1.6-1.6Z" fill="#F9DD8F"/><path d="M12 7.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" fill="#FFFDF9" stroke="none"/></svg>`,
  pin: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="14.5" cy="9.5" r="5" fill="#E79A74"/><path d="m11 13-6.5 6.5"/></svg>`,
  note: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.8l4.2 4.2v12.8H6a1.6 1.6 0 0 1-1.6-1.6V5.1A1.6 1.6 0 0 1 6 3.5Z" fill="#FFF7E6"/><path d="M14.5 3.5V8H19" fill="#F0DFC8"/><path d="M8.2 12h7.2M8.2 15.8h4.8"/></svg>`,
  lamp: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 11.5 9.2 5.2h5.6l1.7 6.3a1 1 0 0 1-1 1.3h-7a1 1 0 0 1-1-1.3Z" fill="#F9DD8F"/><path d="M12 12.8V19"/><path d="M8.5 19.5h7" stroke-width="2.2"/><path d="M12 2.4v1M5.2 8.2l-.9-.4M18.8 8.2l.9-.4" stroke="#E8AE3E"/></svg>`,
  habit: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.8" fill="#F9DD8F"/><path d="M12 3.2v1.6M12 19.2v1.6M3.2 12h1.6M19.2 12h1.6M5.8 5.8l1.1 1.1M17.1 17.1l1.1 1.1M18.2 5.8l-1.1 1.1M6.9 17.1l-1.1 1.1" stroke="#D99B4E" stroke-width="2"/></svg>`,
  inbox: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="4" width="11" height="9" rx="2" fill="#DCEBF4"/><path d="M4.2 11.5h15.6v7a2.5 2.5 0 0 1-2.5 2.5H6.7a2.5 2.5 0 0 1-2.5-2.5v-7Z" fill="#F2D2B6"/><path d="M9.5 15.2h5"/></svg>`,
  book: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.8c-2.2-1.7-5.2-2-7.8-1.3v13c2.6-.7 5.6-.4 7.8 1.3 2.2-1.7 5.2-2 7.8-1.3v-13c-2.6-.7-5.6-.4-7.8 1.3Z" fill="#FFF7E6"/><path d="M12 6.8v13"/></svg>`,
  spark: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2l2 5.4 5.4 2-5.4 2-2 5.4-2-5.4-5.4-2 5.4-2 2-5.4Z" fill="#F9DD8F"/><circle cx="18.2" cy="5.8" r="1.2" fill="#F3B5A4" stroke="none"/></svg>`,
  edit: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4.2 1.2L6 14 16.5 3.5Z" fill="#F9DD8F"/></svg>`,
  trash: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="#8F5D57" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z" fill="#F5DFDC"/><path d="M3.5 7h17M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/></svg>`,
  download: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="15" width="16" height="5" rx="2.2" fill="#F2D2B6"/><path d="M12 4v10m0 0-3.5-3.5M12 14l3.5-3.5"/></svg>`,
  upload: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="15" width="16" height="5" rx="2.2" fill="#DFF0E5"/><path d="M12 14V4m0 0-3.5 3.5M12 4l3.5 3.5"/></svg>`,
  check: `<svg class="svg-ico xs" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5" fill="#B5D4BE"/><path d="m8.2 12.2 2.5 2.5 5-5.2" stroke="#FFFDF9" stroke-width="2.2"/></svg>`,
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
    brand: '층층노트', brandSub: 'Layer-Day', goalBtn: '목표',
    tabMemo: '로비', tabHouse: '우리 집', tabObs: '전망대',
    close: '닫기', save: '책상에 올리기', saveSimple: '저장', delete: '지우기',
    moodMorning: '차분한 아침의 첫 페이지', moodAfternoon: '보통의 오후를 잠시 내려놓아요', moodEvening: '오늘 하루를 따뜻하게 정리해요',
    lobbyPlaceholder: '오늘의 순간을 가볍게 올려두어요.\n하루 동안 여기서 계속 보다가, 밤에 각 방으로 정리돼요.',
    destGo: '갈 예정', destTie: '예정 · 혹시', destLow: '예정',
    destMany: '{n}가지 이야기로 나눠 올려요',
    changeRoomBtn: '다른 방', pickRoomBtn: '방 고르기', doneChangeBtn: '완료',
    keepSingleBtn: '한 장으로 묶기', autoSplitBtn: '줄별 나눠 올리기',
    manualRoomHint: '보낼 방을 미리 고르거나 나누기 방식을 바꿀 수 있어요',
    toolPhoto: '사진', toolHabit: '습관', toolInbox: '사진 정리', selectedHabit: '오늘의 습관',
    upcomingBar: '다가오는 일정 {s}건 · 남은 할 일 {t}건',
    deskTitle: '오늘의 책상 ({n})', deskSub: '밤에 정리하거나 내일 자동 이동',
    deskEmpty: '오늘 적어둔 메모가 여기에 차곡차곡 쌓여요.\n하루 끝에 방으로 옮기거나, 내일 아침 자동으로 정리해 드려요.',
    deskAddedOne: '오늘의 책상에 올려두었어요',
    deskAddedMany: '{n}가지 이야기를 책상에 올려두었어요',
    deskExpand: '펼쳐보기', deskFold: '접기',
    deskCompactOff: '키워드만 보관', deskCompactOn: '키워드만 보관 ✓',
    deskCompactPreview: '방에 보관될 형태',
    deskWrapBtn: '하루 마무리 · 방으로 옮기기 ({n}건)',
    wrapModalTitle: '오늘 하루 마무리',
    wrapModalDesc: '책상에 모인 {n}개의 이야기를 각 방으로 옮겨 따뜻한 불을 켤게요. 방을 톡 눌러 바꾸거나 긴 글은 키워드만 남길 수 있어요.',
    wrapConfirmBtn: '모든 방에 불 켜기 ({n}건)',
    wrapDoneToast: '{n}개의 이야기가 각 방에 정리되어 불이 켜졌어요',
    autoMovedToast: '어제 책상에 둔 이야기 {n}건을 각 방으로 옮겨두었어요',
    todayRoomBar: '오늘 이미 방에 옮긴 하루 {n}건 보기',
    savedReceiptOne: '{room}에 따뜻한 불이 켜졌어요',
    savedReceiptMany: '{n}가지 이야기가 방별로 정리되었어요',
    changeAfterSave: '방 옮기기', viewAfterSave: '확인하기',
    emptyInput: '짧은 한 단어도 좋아요. 마음을 먼저 적어주세요.',
    todayTitle: '오늘 방에 옮긴 하루 ({n})', upcomingSection: '다가오는 일정 · 할 일',
    todayEmpty: '아직 방으로 옮긴 오늘 이야기가 없어요.',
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
    resetConfirm: '지금까지 쌓인 모든 방과 책상의 기록, 사진이 지워져요. 정말 처음부터 다시 시작할까요?',
    guideModalTitle: '층층노트 사용 가이드',
    guideIntro: '낮에는 로비의 [오늘의 책상]에 편하게 쌓아두고, 밤에 [하루 마무리]로 방에 옮기거나 자정이 지나면 자동으로 각 방에 정리돼요. 긴 글은 [키워드만 보관]을 켜 가볍게 남길 수도 있어요.',
  },
  en: {
    brand: 'Layer-Day', brandSub: '층층노트', goalBtn: 'Goals',
    tabMemo: 'Lobby', tabHouse: 'My House', tabObs: 'Rooftop',
    close: 'Close', save: 'Add to Desk', saveSimple: 'Save', delete: 'Delete',
    moodMorning: 'A quiet morning page', moodAfternoon: 'Unwind your ordinary afternoon', moodEvening: 'Wrap up today with warmth',
    lobbyPlaceholder: 'Drop a note onto today’s desk.\nKeep it in sight all day, then sort into rooms at night.',
    destGo: '', destTie: '· or maybe', destLow: 'for now',
    destMany: 'Splitting into {n} desk notes',
    changeRoomBtn: 'Other Room', pickRoomBtn: 'Pick Room', doneChangeBtn: 'Done',
    keepSingleBtn: 'Keep as 1 note', autoSplitBtn: 'Split by line',
    manualRoomHint: 'Pick a room manually or toggle line splitting',
    toolPhoto: 'Photo', toolHabit: 'Habit', toolInbox: 'Curate', selectedHabit: 'Habit',
    upcomingBar: '{s} Upcoming Plans · {t} Open To-Dos',
    deskTitle: "Today's Desk ({n})", deskSub: 'Wrap up tonight or auto-moves tomorrow',
    deskEmpty: 'Your daily notes stay right here all day.\nMove them into rooms tonight, or they auto-sort tomorrow morning.',
    deskAddedOne: 'Placed on today’s desk',
    deskAddedMany: 'Placed {n} notes on today’s desk',
    deskExpand: 'Expand', deskFold: 'Fold',
    deskCompactOff: 'Keywords only', deskCompactOn: 'Keywords only ✓',
    deskCompactPreview: 'Will save as',
    deskWrapBtn: 'Wrap Up Day · Move to Rooms ({n})',
    wrapModalTitle: 'Wrap Up Today',
    wrapModalDesc: 'Move {n} desk notes into their rooms and light up your house. Tap any room pill to adjust, or keep long notes as keywords.',
    wrapConfirmBtn: 'Light Up Rooms ({n})',
    wrapDoneToast: 'Moved {n} stories into your rooms',
    autoMovedToast: 'Auto-moved {n} notes from yesterday’s desk into your rooms',
    todayRoomBar: 'View {n} stories already moved today',
    savedReceiptOne: 'Warm light turned on in {room}',
    savedReceiptMany: 'Sorted {n} stories into your rooms',
    changeAfterSave: 'Move Room', viewAfterSave: 'View',
    emptyInput: 'Even one short word is lovely. Write a line first.',
    todayTitle: "Today's Room Stories ({n})", upcomingSection: 'Upcoming Plans · To-Dos',
    todayEmpty: 'No stories moved into rooms today yet.',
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
    resetConfirm: 'All stories, desk notes, and photos will be erased. Start fresh?',
    guideModalTitle: 'Layer-Day Guide',
    guideIntro: 'Jot notes onto Today’s Desk all day, then move them into rooms at night—or let them auto-sort the next morning. Long notes can optionally be stored as clean keywords.',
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
  const iconHtml = iconKey ? `<span>${getIcon(iconKey)}</span>` : '';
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
