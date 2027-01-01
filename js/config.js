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

const preloadedImages = [];
export function preloadIllustrations() {
  [ASSETS.icon, ASSETS.houseSection, ASSETS.rooftop, ...Object.values(ASSETS.rooms)].forEach((url) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (typeof img.decode === 'function') img.decode().catch(() => {});
    preloadedImages.push(img);
  });
}

// 수채화 톤에 맞춘 따뜻한 듀오톤 선화 SVG 아이콘 세트
export const ICONS = {
  pen: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" fill="currentColor" fill-opacity="0.14"/></svg>`,
  house: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5" fill="currentColor" fill-opacity="0.12"/><path d="M9.5 20v-5.5h5V20"/></svg>`,
  telescope: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m21 7-15 6 2 4 14-7z" fill="currentColor" fill-opacity="0.14"/><path d="m6 13-3 1.2 1 2.4 3-1.2"/><path d="m12 14-3 7"/><path d="m12 14 3 7"/></svg>`,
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
};

export function getIcon(key) { return ICONS[key] || ICONS.note; }

export const ROOMS = [
  {
    id: 'daily', floor: 1, color: '#C67D5B', bg: '#FDF1E8',
    ko: { short: '일상', name: '일상방', sub: '보통의 하루와 소소한 감사', guide: '오늘 마주한 따뜻한 장면, 감사한 일, 일상 사진을 담는 방이에요.', examples: ['감사: 따뜻한 차 마시며 잠시 숨 고른 오후', '저녁 산책길 노을이 유난히 포근했다'] },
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
  daily: [
    { key: 'all', icon: '', ko: '전체', en: 'All' },
    { key: 'gratitude', icon: 'gratitude', ko: '감사', en: 'Gratitude' },
    { key: 'photo', icon: 'photo', ko: '사진', en: 'Photos' },
  ],
  talk: [
    { key: 'all', icon: '', ko: '전체', en: 'All' },
    { key: 'quote', icon: 'quote', ko: '어록', en: 'Quotes' },
    { key: 'photo', icon: 'photo', ko: '사진', en: 'Photos' },
  ],
  study: [
    { key: 'all', icon: '', ko: '전체', en: 'All' },
    { key: 'photo', icon: 'photo', ko: '사진', en: 'Photos' },
    { key: 'highlight', icon: 'highlight', ko: '대표문장', en: 'Highlights' },
  ],
  workshop: [
    { key: 'all', icon: '', ko: '전체', en: 'All' },
    { key: 'schedule', icon: 'schedule', ko: '일정', en: 'Plans' },
    { key: 'todo', icon: 'todo', ko: '할 일', en: 'To-Do' },
  ],
  thought: [
    { key: 'all', icon: '', ko: '전체', en: 'All' },
    { key: 'idea', icon: 'idea', ko: '글감', en: 'Seeds' },
    { key: 'highlight', icon: 'highlight', ko: '대표문장', en: 'Highlights' },
  ],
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
  { id: 'goal_1', title: '매일 감사와 일상 1줄 남기기', roomId: 'daily', targetPerMonth: 20 },
  { id: 'goal_2', title: '책 읽고 인상 깊은 문장 모으기', roomId: 'study', targetPerMonth: 8 },
  { id: 'goal_3', title: '나만의 에세이 초안 꾸준히 쌓기', roomId: 'thought', targetPerMonth: 4 },
];

export const I18N = {
  ko: {
    brand: '층층노트', brandSub: 'Layer-Day', langSwitch: 'EN',
    tabMemo: '로비', tabHouse: '우리 집', tabObs: '전망대',
    close: '닫기', save: '기록하기', saveSimple: '저장', delete: '삭제',
    moodMorning: '차분한 아침의 기록', moodAfternoon: '보통의 오후를 잠시 내려놓아요', moodEvening: '오늘 하루를 따뜻하게 정리해요',
    lobbyPlaceholder: '오늘 감사한 일, 다가올 일정, 스친 생각까지\n아무 형식 없이 편하게 적어보세요.\n\n적고 나면 알맞은 방으로 알아서 정리해 드려요.',
    destAutoOne: '{room}으로 갈 예정이에요', destAutoMany: '{n}개 카드로 알맞은 방에 나눠 담겨요',
    changeRoomBtn: '변경', doneChangeBtn: '완료', keepSingleBtn: '한 장으로 묶기', autoSplitBtn: '줄별 자동 분리',
    manualRoomHint: '직접 보낼 방을 고르거나 분리 방식을 바꿀 수 있어요',
    toolPhoto: '사진', toolHabit: '습관', toolInbox: '정리함', selectedHabit: '오늘의 습관',
    upcomingBar: '일정 {s}건 · 남은 할 일 {t}건', todayBar: '오늘 남긴 기록 {n}건 보기',
    savedReceiptOne: '{room}에 불이 켜졌어요', savedReceiptMany: '{n}개 기록이 방별로 정리되었어요',
    changeAfterSave: '방 바꾸기', viewAfterSave: '확인하기', emptyInput: '마음에 남은 한 줄을 적어보세요.',
    todayTitle: '오늘의 기록 ({n})', upcomingSection: '다가오는 일정 · 할 일',
    todayEmpty: '아직 오늘 남긴 기록이 없어요.\n로비 종이에 첫 한 줄을 가볍게 내려놓아 보세요.',
    editTitle: '기록 수정 · 방 옮기기', editSaved: '기록이 수정되었어요.', deleteConfirm: '이 기록을 삭제할까요?',
    actPin: '상단고정', actUnpin: '고정됨', actStar: '대표문장', actStarOn: '대표선정', actEdit: '수정', actDel: '삭제',
    pinnedZoneLabel: '이 방 맨 위에 고정된 기록',
    goalTitle: '올해 목표', goalEmpty: '등록된 올해 목표가 없어요. 아래에서 새 목표를 추가해 보세요.',
    goalAddTitle: '+ 새 목표 추가', goalPlaceholder: '예: 매주 감사와 독서 문장 남기기',
    goalFreqLabel: '한 달 목표 횟수', goalUnitPrefix: '월', goalUnitSuffix: '회',
    goalPreset1: '주 1회 (월 4)', goalPreset2: '주 2회 (월 8)', goalPreset3: '평일 (월 20)',
    goalAddBtn: '목표 추가', goalLinked: '{room} 연동', goalProgress: '누적 {c}회 / 월 목표 {m}회 ({p}%)',
    goalNeedText: '목표 내용을 입력해 주세요.', goalAdded: '새 목표가 추가되었어요.',
    searchTitle: '기록 검색', searchPlaceholder: '단어 또는 초성(예: ㄱㅅ, ㅇㅈ) 입력...',
    searchEmpty: '검색 결과가 없어요.\n초성이나 방 이름으로도 찾을 수 있어요.',
    houseTitle: '우리 집', houseSub: '오늘 기록이 쌓인 방에 따뜻한 불이 켜져요', rooftopBadge: 'RF 전망대',
    backHouse: '‹ 우리 집', addMemo: '+ 메모', roomWriteTitle: '{room}에 바로 쓰기', roomCount: '기록 {n}건',
    roomGuideTip: '예시 카드를 누르면 바로 써볼 수 있어요 · [상단고정]은 방 맨 위에, [대표문장]은 전망대 회고에 모여요.',
    roomFilterEmpty: '선택한 조건에 맞는 기록이 아직 없어요.',
    obsTitle: 'RF 전망대', obsSub: '쌓인 하루가 앨범과 한 권의 책이 되는 곳',
    subTimeline: '타임라인', subAlbum: '사진첩', subEssay: '에세이', subReview: '회고',
    timelineEmpty: '아직 쌓인 기록이 없어요.\n로비에서 오늘의 첫 한 줄을 남겨보세요.',
    albumHint: '스크린샷은 빼고, 선별된 일상 사진만 폴라로이드로 모았어요.',
    albumEmpty: '사진이 담긴 기록이 아직 없어요.\n로비에서 사진을 첨부하거나 정리함을 이용해 보세요.',
    essayTitle: '{month} 기록집 만들기', essayDesc: '5개 방에 모인 감사·대화·생각 조각을 단행본 감성으로 자동 조판해요.',
    essayScope: '1. 담을 범위', essayAll: '전체 ({n})', essayStyle: '2. 편집 스타일',
    styleRaw: '원문 그대로', styleRawDesc: '날짜순 · 내가 쓴 문장 원형 보존',
    styleStory: '에세이 다듬기', styleStoryDesc: '감사·대화·생각을 수필 문단으로 연결',
    previewBookBtn: '이번 달 기록집 미리보기',
    reviewHouseTitle: '{month}의 우리 집', reviewTotal: '총 {n}개의 기록이 쌓였어요.',
    reviewTopRoom: '가장 불이 자주 켜진 방: {room} ({c}건)', reviewGratitude: '감사 {n}건 · 완료한 할 일 {d}건',
    reviewHighlights: '이달의 대표 문장 3선',
    reviewHighlightsEmpty: '방에서 마음에 드는 기록의 [대표문장]을 눌러두면\n이곳에 이달의 대표 문장 3선으로 모입니다.',
    bookModalTitle: '기록집 미리보기 ({cur} / 4)', bookCoverTitle: '{month},\n나의 다섯 개의 방',
    bookCoverMeta: '총 {n}편의 하루를 엮음', bookPrologueTitle: '이달의 집을 돌아보며',
    bookChapterTitle: '오늘의 온도를 남기다', bookPhotoEmpty: '소중한 일상 사진이 쌓이면\n이곳에 폴라로이드 화보로 채워집니다.',
    bookPrev: '‹ 이전', bookNext: '다음 ›', bookCopy: '복사', bookPrint: 'PDF 저장', bookCopied: '기록집 텍스트를 복사했어요.',
    inboxTitle: '사진 정리함 ({n})', inboxPick: '갤러리에서 사진·캡처 불러오기', inboxConfirmAll: '추천대로 한 번에 저장 ({n}건)',
    inboxHint: '원본 갤러리는 건드리지 않으며, 선택한 베스트 컷만 가볍게 압축해 저장해요.',
    inboxEmpty: '갤러리에서 정리할 사진을 골라보세요.\n연사는 베스트 1장만 고르고, 스크린샷은 텍스트로 깔끔히 정리해 드려요.',
    inboxTrackPhoto: '베스트 컷 선별', inboxTrackShot: '스크린샷 텍스트 정리',
    inboxSkip: '건너뛰기', inboxSaveText: '텍스트만 깔끔히 저장', inboxSaveRoom: '이 방에 저장',
    inboxNotePlaceholder: '함께 남길 한 줄 메모를 입력하세요',
    settingsTitle: '설정', langSection: '언어 (Language)', fontSizeSection: '글씨 크기',
    fontSection: '글씨체 선택', backupSection: '데이터 백업 · 안내',
    exportJson: '내 기록 파일로 백업 (JSON)', importJson: '백업 파일 불러오기',
    roomGuideMenu: '5개의 방 역할 & 사용 가이드', resetAll: '모든 기록 및 데이터 초기화',
    resetConfirm: '정말 모든 기록을 삭제하고 초기화할까요? 복구할 수 없습니다.',
    guideModalTitle: '층층노트 사용 가이드',
    guideIntro: '로비에 형식 없이 적기만 하면 내용에 맞는 방으로 자동 정리됩니다. 각 방에서 [상단고정]을 누르면 방 맨 위에 고정되고, [대표문장]을 누르면 전망대 회고에 모입니다.',
  },
  en: {
    brand: 'Layer-Day', brandSub: '층층노트', langSwitch: '한',
    tabMemo: 'Lobby', tabHouse: 'My House', tabObs: 'Rooftop',
    close: 'Close', save: 'Save Layer', saveSimple: 'Save', delete: 'Delete',
    moodMorning: 'A quiet morning page', moodAfternoon: 'Unwind your ordinary afternoon', moodEvening: 'Wrap up today with warmth',
    lobbyPlaceholder: 'Write gratitude, plans, tasks, or fleeting thoughts.\nNo folders needed — Layer-Day sorts them into your rooms automatically.',
    destAutoOne: 'Heading to {room}', destAutoMany: 'Splitting into {n} room cards',
    changeRoomBtn: 'Change', doneChangeBtn: 'Done', keepSingleBtn: 'Keep as 1 card', autoSplitBtn: 'Auto-split lines',
    manualRoomHint: 'Pick a room manually or toggle line splitting',
    toolPhoto: 'Photo', toolHabit: 'Habit', toolInbox: 'Inbox', selectedHabit: 'Habit',
    upcomingBar: '{s} Plans · {t} Open To-Dos', todayBar: "Today's layers ({n})",
    savedReceiptOne: 'Lit up {room}', savedReceiptMany: 'Sorted {n} layers into your rooms',
    changeAfterSave: 'Move Room', viewAfterSave: 'View', emptyInput: 'Write at least one line to keep.',
    todayTitle: "Today's Notes ({n})", upcomingSection: 'Upcoming Plans · To-Dos',
    todayEmpty: 'No entries yet today.\nDrop a quiet thought or plan in the Lobby.',
    editTitle: 'Edit Note · Move Room', editSaved: 'Note updated.', deleteConfirm: 'Delete this entry?',
    actPin: 'Pin Top', actUnpin: 'Pinned', actStar: 'Highlight', actStarOn: 'Featured', actEdit: 'Edit', actDel: 'Delete',
    pinnedZoneLabel: 'Pinned to top of this room',
    goalTitle: 'Yearly Goals', goalEmpty: 'No goals yet. Add one below to link it with a room.',
    goalAddTitle: '+ Add New Goal', goalPlaceholder: 'e.g., Write one gratitude line every day',
    goalFreqLabel: 'Monthly Target', goalUnitPrefix: '', goalUnitSuffix: '/ mo',
    goalPreset1: '1x/wk (4)', goalPreset2: '2x/wk (8)', goalPreset3: 'Weekdays (20)',
    goalAddBtn: 'Add Goal', goalLinked: 'Linked to {room}', goalProgress: '{c} logged / {m} monthly goal ({p}%)',
    goalNeedText: 'Please enter a goal title.', goalAdded: 'New goal added.',
    searchTitle: 'Search Notes', searchPlaceholder: 'Search words, rooms, or Korean initials...',
    searchEmpty: 'No matching entries found.',
    houseTitle: 'My House', houseSub: 'Rooms light up gently whenever you leave a note', rooftopBadge: 'RF Rooftop',
    backHouse: '‹ House', addMemo: '+ Note', roomWriteTitle: 'Write in {room}', roomCount: '{n} entries',
    roomGuideTip: 'Tap an example to try · [Pin Top] keeps a note at the top of this room, and [Highlight] features it in Rooftop Review.',
    roomFilterEmpty: 'No entries match this filter yet.',
    obsTitle: 'RF Rooftop', obsSub: 'Where ordinary layers become albums & books',
    subTimeline: 'Timeline', subAlbum: 'Album', subEssay: 'Book', subReview: 'Review',
    timelineEmpty: 'No entries yet.\nLeave your first line in the Lobby.',
    albumHint: 'Curated everyday photos only — screenshots stay out of your album.',
    albumEmpty: 'No photo entries yet.\nAttach a photo in Lobby or Photo Inbox.',
    essayTitle: 'Build {month} Book', essayDesc: 'Automatically weave gratitude, quotes, and reflections into an editorial monthly book.',
    essayScope: '1. Select Scope', essayAll: 'All ({n})', essayStyle: '2. Reading Style',
    styleRaw: 'Original Notes', styleRawDesc: 'Chronological · exact words preserved',
    styleStory: 'Essay Flow', styleStoryDesc: 'Weave notes into flowing essay chapters',
    previewBookBtn: 'Preview Monthly Book',
    reviewHouseTitle: 'Your House in {month}', reviewTotal: '{n} layers collected.',
    reviewTopRoom: 'Most lit room: {room} ({c} entries)', reviewGratitude: '{n} Gratitude · {d} To-Dos done',
    reviewHighlights: 'Top 3 Highlight Lines',
    reviewHighlightsEmpty: 'Tap [Highlight] on favorite notes inside rooms\nto collect your top 3 lines here.',
    bookModalTitle: 'Book Preview ({cur} / 4)', bookCoverTitle: '{month},\nMy Five Rooms',
    bookCoverMeta: '{n} layers woven together', bookPrologueTitle: 'Looking Back on This Month',
    bookChapterTitle: 'Keeping the Warmth of Today', bookPhotoEmpty: 'Everyday photos you save will appear\nhere as clean polaroid spreads.',
    bookPrev: '‹ Prev', bookNext: 'Next ›', bookCopy: 'Copy', bookPrint: 'Save PDF', bookCopied: 'Book text copied to clipboard.',
    inboxTitle: 'Photo Inbox ({n})', inboxPick: 'Pick Photos & Screenshots', inboxConfirmAll: 'Save All as Suggested ({n})',
    inboxHint: 'Original gallery stays untouched; only chosen cuts are compressed.',
    inboxEmpty: 'Pick photos from your gallery to curate.\nChoose 1 best shot from bursts, and turn screenshots into clean text.',
    inboxTrackPhoto: 'Best Shot Pick', inboxTrackShot: 'Screenshot Note',
    inboxSkip: 'Skip', inboxSaveText: 'Save Text Only', inboxSaveRoom: 'Save to Room',
    inboxNotePlaceholder: 'Add a short caption or note...',
    settingsTitle: 'Settings', langSection: 'Language (언어)', fontSizeSection: 'Text Size',
    fontSection: 'Typography', backupSection: 'Backup & Guide',
    exportJson: 'Export Backup (JSON)', importJson: 'Import Backup File',
    roomGuideMenu: 'Room Roles & Quick Guide', resetAll: 'Reset All Data',
    resetConfirm: 'Delete all notes and reset everything? This cannot be undone.',
    guideModalTitle: 'Layer-Day Guide',
    guideIntro: 'Just write freely in the Lobby — entries sort automatically into the right room. [Pin Top] sticks a note to the top of its room, and [Highlight] features it in Rooftop Review.',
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

export function isModalOpen() {
  const root = document.getElementById('modal-root');
  return Boolean(root && root.innerHTML.trim().length > 0);
}

export function openModal(html, { center = false, onMount = null } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-backdrop ${center ? 'center' : ''}" id="active-modal-backdrop">${html}</div>`;
  const backdrop = document.getElementById('active-modal-backdrop');
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
  root.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeModal));
  if (typeof onMount === 'function') onMount(root);
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}
