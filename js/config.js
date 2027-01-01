export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

// 실제 GitHub 저장소(assets/items/) 파일명과 100% 일치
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

export const ROOMS = [
  {
    id: 'daily', floor: 1, color: '#C97B56', bg: '#FDF0E8',
    ko: { short: '일상', name: '일상방', sub: '하루의 소소한 장면과 감사' },
    en: { short: 'Daily', name: 'Daily Room', sub: 'Everyday moments & gratitude' },
  },
  {
    id: 'talk', floor: 2, color: '#5D8A74', bg: '#ECF4EF',
    ko: { short: '대화', name: '대화방', sub: '사람들과 나눈 따뜻한 말' },
    en: { short: 'Talks', name: 'Talks Room', sub: 'Memorable quotes & conversations' },
  },
  {
    id: 'study', floor: 3, color: '#5B7EA1', bg: '#EDF2F7',
    ko: { short: '배움', name: '배움방', sub: '책과 강의에서 건진 문장' },
    en: { short: 'Study', name: 'Study Room', sub: 'Book highlights & takeaways' },
  },
  {
    id: 'workshop', floor: 4, color: '#B5893D', bg: '#FBF4E4',
    ko: { short: '작업', name: '작업실', sub: '진행 중인 프로젝트와 할 일' },
    en: { short: 'Studio', name: 'Work Studio', sub: 'Projects, schedules & tasks' },
  },
  {
    id: 'thought', floor: 5, color: '#8273A3', bg: '#F3EFF8',
    ko: { short: '생각', name: '생각방', sub: '문득 떠오른 영감과 글감' },
    en: { short: 'Mind', name: 'Mind Attic', sub: 'Sparks, questions & essay seeds' },
  },
];

export const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export function getRoomText(roomId, lang = 'ko') {
  const r = ROOM_MAP[roomId] || ROOMS[0];
  const loc = r[lang] || r.ko;
  return {
    id: r.id,
    floor: r.floor,
    color: r.color,
    bg: r.bg,
    short: loc.short,
    name: loc.name,
    sub: loc.sub,
    full: `${r.floor}F ${loc.name}`,
  };
}

export const ENTRY_TYPES = {
  note:      { icon: '📝', color: '#6E6259', bg: '#F5F0E9', ko: '기록', en: 'Note' },
  gratitude: { icon: '🙏', color: '#B8663D', bg: '#FFF1E6', ko: '감사', en: 'Gratitude' },
  schedule:  { icon: '📅', color: '#3F658B', bg: '#EBF2FA', ko: '일정', en: 'Schedule' },
  todo:      { icon: '☑️', color: '#4B7760', bg: '#EAF5EE', ko: '할 일', en: 'To-Do' },
  quote:     { icon: '💬', color: '#4C7A64', bg: '#ECF5F0', ko: '어록', en: 'Quote' },
};

export const FONTS = [
  {
    key: 'gothic',
    family: "'Noto Sans KR', sans-serif",
    ko: { name: '단정한 고딕', desc: '깔끔하고 또렷한 기본 서체', sample: '오늘의 기록을 깔끔하게 남겨요' },
    en: { name: 'Clean Sans', desc: 'Crisp & modern everyday font', sample: 'Keep your daily layers clean and clear' },
  },
  {
    key: 'myeongjo',
    family: "'Gowun Batang', serif",
    ko: { name: '책장 명조', desc: '에세이와 독서 기록에 어울리는 서체', sample: '한 권의 책처럼 차분히 쌓여요' },
    en: { name: 'Book Serif', desc: 'Warm editorial serif for essays', sample: 'Quiet notes that grow into a book' },
  },
  {
    key: 'dodum',
    family: "'Gowun Dodum', sans-serif",
    ko: { name: '포근한 돋움', desc: '부드럽고 따뜻한 손느낌 서체', sample: '다정하고 따뜻한 하루의 온도' },
    en: { name: 'Soft Rounded', desc: 'Gentle, friendly handwritten feel', sample: 'Warm little moments from today' },
  },
];

export const DEFAULT_HABITS = {
  ko: ['☀️ 감사 1줄', '📖 독서 15분', '🚶 산책·운동', '💧 물 마시기'],
  en: ['☀️ 1 Gratitude', '📖 Read 15m', '🚶 Walk & Move', '💧 Drink Water'],
};

export const DEFAULT_GOALS = [
  { id: 'goal_1', title: '매일 감사와 일상 1줄 남기기', roomId: 'daily', targetPerMonth: 20 },
  { id: 'goal_2', title: '책 읽고 인상 깊은 문장 모으기', roomId: 'study', targetPerMonth: 8 },
  { id: 'goal_3', title: '나만의 에세이 초안 꾸준히 쌓기', roomId: 'thought', targetPerMonth: 4 },
];

// 일관된 따뜻한 선화 SVG 아이콘 세트
export const ICONS = {
  pen: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  house: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-5.5h5V20"/></svg>`,
  telescope: `<svg class="svg-ico lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 7-15 6 2 4 14-7z"/><path d="m6 13-3 1.2 1 2.4 3-1.2"/><path d="m12 14-3 7"/><path d="m12 14 3 7"/></svg>`,
  search: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  settings: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
  target: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  camera: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  spark: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  edit: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 1 1 3 3L12 15l-4 1 1-4Z"/></svg>`,
  trash: `<svg class="svg-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`,
};

export const I18N = {
  ko: {
    brand: '층층노트',
    brandSub: 'Layer-Day',
    langSwitch: 'EN',
    tabMemo: '로비',
    tabHouse: '우리 집',
    tabObs: '전망대',
    goalBtn: '목표',
    close: '닫기',
    cancel: '취소',
    save: '저장',
    edit: '수정',
    delete: '삭제',
    inboxBar: '📬 사진 정리함 · 새 후보 {n}건 확인하기',
    upcomingBar: '📅 일정 {s}건 · ☑️ 남은 할 일 {t}건 보기',
    lobbyPlaceholder: '감사한 일, 일정, 할 일, 스친 생각까지\n편하게 적어 내려놓으세요.\n(여러 줄로 적으면 방별로 자동 정리돼요)',
    quickGratitude: '🙏 감사',
    quickSchedule: '📅 일정',
    quickTodo: '☑️ 할 일',
    quickQuote: '💬 어록',
    toolPhoto: '사진',
    toolHabit: '습관',
    todayBar: '오늘의 기록 · 일정 {n}건 보기 ›',
    splitAutoLabel: '✨ {n}개 카드로 자동 분리 저장',
    keepSingleBtn: '한 장으로 묶기',
    autoSplitBtn: '줄별 자동 분리',
    selectedHabit: '선택된 습관',
    savedRoom: '{room}에 기록을 내려놓았어요.',
    savedBatch: '{n}개의 기록을 알맞은 방에 정리했어요.',
    emptyInput: '기록할 내용을 한 줄만 적어보세요.',
    todayTitle: '오늘의 기록 ({n})',
    upcomingSection: '📅 다가오는 일정 & ☑️ 할 일',
    todayEmpty: '아직 오늘 남긴 기록이 없어요.\n로비에 감사·일정·생각을 가볍게 적어보세요.',
    editTitle: '기록 수정',
    editSaved: '기록이 수정되었어요.',
    deleteConfirm: '이 기록을 삭제할까요?',
    goalTitle: '🧭 올해 목표',
    goalEmpty: '등록된 올해 목표가 없어요. 아래에서 새 목표를 추가해 보세요.',
    goalAddTitle: '+ 새 목표 추가',
    goalPlaceholder: '예: 매주 감사와 독서 문장 남기기',
    goalAddBtn: '목표 추가',
    goalLinked: '{room} 연동',
    goalProgress: '누적 {c}회 / 월 목표 {m}회 ({p}%)',
    goalNeedText: '목표 내용을 입력해 주세요.',
    goalAdded: '새 목표가 추가되었어요.',
    searchTitle: '🔍 기록 검색',
    searchPlaceholder: '단어 또는 초성(예: ㄱㅅ, ㅇㅈ) 입력...',
    searchEmpty: '검색 결과가 없어요.\n초성이나 방 이름으로도 찾을 수 있어요.',
    houseTitle: '우리 집',
    houseSub: '층을 눌러 방 안의 기록을 열어보세요',
    rooftopBadge: 'RF 전망대',
    backHouse: '‹ 우리 집',
    addMemo: '+ 메모',
    roomWriteTitle: '{room}에 바로 쓰기',
    roomCount: '기록 {n}건',
    filterPin: '📌 고정',
    filterPhoto: '🖼️ 사진',
    filterTodo: '☑️ 할 일',
    roomEmpty: '아직 {room}에 쌓인 기록이 없어요.\n오른쪽 위 [+ 메모]로 첫 기록을 남겨보세요.',
    obsTitle: 'RF 전망대',
    obsSub: '쌓인 기록이 앨범과 한 권의 책이 되는 곳',
    subTimeline: '타임라인',
    subAlbum: '사진첩',
    subEssay: '에세이',
    subReview: '회고',
    timelineEmpty: '아직 쌓인 기록이 없어요.\n로비에서 첫 한 줄을 남겨보세요.',
    albumHint: '스크린샷은 제외하고, 선별된 일상 사진만 폴라로이드로 모았어요.',
    albumEmpty: '사진이 담긴 기록이 아직 없어요.\n로비나 사진 정리함에서 베스트 컷을 남겨보세요.',
    essayTitle: '📖 {month} 기록집 만들기',
    essayDesc: '5개 방에 흩어진 감사·어록·생각 조각을 한 권의 책 흐름으로 자동 조판해요.',
    essayScope: '1. 담을 범위',
    essayAll: '전체 ({n})',
    essayStyle: '2. 편집 스타일',
    styleRaw: '원문 그대로',
    styleRawDesc: '날짜순 · 내가 쓴 문장 원형 보존',
    styleStory: '✨ 에세이 다듬기',
    styleStoryDesc: '감사·대화·생각을 수필 문단으로 연결',
    previewBookBtn: '✨ 이번 달 기록집 미리보기',
    reviewHouseTitle: '{month}의 우리 집',
    reviewTotal: '총 {n}개의 기록이 쌓였어요.',
    reviewTopRoom: '가장 불이 자주 켜진 방: {room} ({c}건)',
    reviewGratitude: '🙏 이달의 감사 {n}건 · ☑️ 완료한 할 일 {d}건',
    reviewHighlights: '⭐ 이달의 대표 문장 3선',
    reviewHighlightsEmpty: '방에서 마음에 남는 메모에 ⭐ 별표를 눌러두면\n이곳에 대표 문장 3선으로 모입니다.',
    bookModalTitle: '기록집 미리보기 ({cur} / 4)',
    bookCoverTitle: '{month},\n나의 다섯 개의 방',
    bookCoverMeta: '총 {n}편의 기록을 엮음',
    bookPrologueTitle: '이달의 집을 돌아보며',
    bookChapterTitle: '오늘의 온도를 남기다',
    bookPhotoEmpty: '사진 정리함에서 선별한 베스트 컷이\n여백 넉넉한 폴라로이드로 배치됩니다.',
    bookPrev: '‹ 이전',
    bookNext: '다음 ›',
    bookCopy: '📋 복사',
    bookPrint: '🖨️ PDF 저장',
    bookCopied: '기록집 텍스트를 복사했어요.',
    inboxTitle: '📬 사진 정리함 ({n})',
    inboxPick: '📷 갤러리에서 사진·캡처 불러오기',
    inboxConfirmAll: '✨ 추천대로 한 번에 저장 ({n}건)',
    inboxHint: '원본 갤러리는 건드리지 않으며, 선택한 베스트 컷만 가볍게 압축해 저장해요.',
    inboxEmpty: '정리할 사진·캡처를 모두 확인했어요.\n위 버튼으로 갤러리 사진을 불러와 보세요.',
    inboxTrackPhoto: '📷 베스트 컷 선별',
    inboxTrackShot: '📄 스크린샷 텍스트 정리',
    inboxSkip: '건너뛰기',
    inboxSaveText: '✓ 텍스트만 깔끔히 저장',
    inboxSaveRoom: '✓ 이 방에 저장',
    inboxNotePlaceholder: '함께 남길 한 줄 메모를 입력하세요',
    settingsTitle: '⚙️ 설정',
    langSection: '언어 (Language)',
    fontSection: '글씨체 선택',
    backupSection: '데이터 백업 · 관리',
    exportJson: '💾 내 기록 파일로 백업 (JSON)',
    importJson: '📂 백업 파일 불러오기',
    reopenOnb: '📖 3단계 사용 안내 다시 보기',
    resetAll: '🗑️ 모든 기록 및 데이터 초기화',
    resetConfirm: '정말 모든 기록을 삭제하고 초기화할까요? 복구할 수 없습니다.',
    onbBadge: '층층노트 시작 안내 ({cur} / 3)',
    onb1Title: '로비에 가볍게 내려놓으세요',
    onb1Desc: '감사한 일, 일정, 할 일, 스친 생각까지 로비에 편하게 적으면 내용에 맞는 5개의 방으로 자동 정리돼요.',
    onb2Title: '쌓인 기록이 앨범과 책이 돼요',
    onb2Desc: '우리 집 5개 방에 모인 메모와 베스트 사진은 꼭대기 전망대에서 사진첩과 월간 기록집으로 완성됩니다.',
    onb3Title: '어울리는 글씨체를 골라보세요',
    onbSkip: '건너뛰기',
    onbPrev: '이전',
    onbNext: '다음',
    onbStart: '기록 시작하기',
  },
  en: {
    brand: 'Layer-Day',
    brandSub: '층층노트',
    langSwitch: '한',
    tabMemo: 'Lobby',
    tabHouse: 'My House',
    tabObs: 'Rooftop',
    goalBtn: 'Goals',
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    edit: 'Edit',
    delete: 'Delete',
    inboxBar: '📬 Photo Inbox · Review {n} new items',
    upcomingBar: '📅 {s} Schedules · ☑️ {t} Open To-Dos',
    lobbyPlaceholder: 'Drop gratitude, schedules, to-dos, or quick thoughts.\n(Multiple lines split cleanly into the right rooms)',
    quickGratitude: '🙏 Gratitude',
    quickSchedule: '📅 Schedule',
    quickTodo: '☑️ To-Do',
    quickQuote: '💬 Quote',
    toolPhoto: 'Photo',
    toolHabit: 'Habit',
    todayBar: "Today's Layers & Plans ({n}) ›",
    splitAutoLabel: '✨ Auto-split into {n} cards',
    keepSingleBtn: 'Keep as 1 card',
    autoSplitBtn: 'Auto-split lines',
    selectedHabit: 'Habit',
    savedRoom: 'Saved to {room}.',
    savedBatch: 'Organized {n} entries into your rooms.',
    emptyInput: 'Write at least one line to save.',
    todayTitle: "Today's Notes ({n})",
    upcomingSection: '📅 Schedules & ☑️ Active To-Dos',
    todayEmpty: 'No entries yet today.\nDrop a gratitude line, plan, or thought in the Lobby.',
    editTitle: 'Edit Note',
    editSaved: 'Note updated.',
    deleteConfirm: 'Delete this entry?',
    goalTitle: '🧭 Yearly Goals',
    goalEmpty: 'No goals yet. Add one below to link it with a room.',
    goalAddTitle: '+ Add New Goal',
    goalPlaceholder: 'e.g., Write one gratitude line every day',
    goalAddBtn: 'Add Goal',
    goalLinked: 'Linked to {room}',
    goalProgress: '{c} logged / {m} monthly goal ({p}%)',
    goalNeedText: 'Please enter a goal title.',
    goalAdded: 'New goal added.',
    searchTitle: '🔍 Search Notes',
    searchPlaceholder: 'Search keywords, rooms, or Korean initials...',
    searchEmpty: 'No matching entries found.',
    houseTitle: 'My House',
    houseSub: 'Tap any floor to step inside that room',
    rooftopBadge: 'RF Rooftop',
    backHouse: '‹ House',
    addMemo: '+ Note',
    roomWriteTitle: 'Write in {room}',
    roomCount: '{n} entries',
    filterPin: '📌 Pinned',
    filterPhoto: '🖼️ Photos',
    filterTodo: '☑️ To-Do',
    roomEmpty: 'No entries in {room} yet.\nTap [+ Note] at the top right to start.',
    obsTitle: 'RF Rooftop',
    obsSub: 'Where scattered layers become albums & books',
    subTimeline: 'Timeline',
    subAlbum: 'Album',
    subEssay: 'Book',
    subReview: 'Review',
    timelineEmpty: 'No entries yet.\nLeave your first note in the Lobby.',
    albumHint: 'Curated everyday photos only — screenshots stay out of your album.',
    albumEmpty: 'No photo entries yet.\nAdd a photo in Lobby or Photo Inbox.',
    essayTitle: '📖 Build {month} Book',
    essayDesc: 'Automatically layout gratitude, quotes, and reflections into a monthly book.',
    essayScope: '1. Select Scope',
    essayAll: 'All ({n})',
    essayStyle: '2. Reading Style',
    styleRaw: 'Original Notes',
    styleRawDesc: 'Chronological · exact words preserved',
    styleStory: '✨ Essay Flow',
    styleStoryDesc: 'Weave notes into flowing essay chapters',
    previewBookBtn: '✨ Preview Monthly Book',
    reviewHouseTitle: 'Your House in {month}',
    reviewTotal: '{n} total layers collected.',
    reviewTopRoom: 'Most lit room: {room} ({c} entries)',
    reviewGratitude: '🙏 {n} Gratitude · ☑️ {d} To-Dos completed',
    reviewHighlights: '⭐ Top 3 Highlight Lines',
    reviewHighlightsEmpty: 'Tap ⭐ on favorite notes inside rooms\nto collect your top 3 lines here.',
    bookModalTitle: 'Book Preview ({cur} / 4)',
    bookCoverTitle: '{month},\nMy Five Rooms',
    bookCoverMeta: '{n} entries gathered',
    bookPrologueTitle: 'Looking Back on This Month',
    bookChapterTitle: 'Keeping the Warmth of Today',
    bookPhotoEmpty: 'Your selected best photos appear here\nin clean polaroid spreads.',
    bookPrev: '‹ Prev',
    bookNext: 'Next ›',
    bookCopy: '📋 Copy',
    bookPrint: '🖨️ Save PDF',
    bookCopied: 'Book text copied to clipboard.',
    inboxTitle: '📬 Photo Inbox ({n})',
    inboxPick: '📷 Pick Photos & Screenshots',
    inboxConfirmAll: '✨ Save All as Suggested ({n})',
    inboxHint: 'Original gallery stays untouched; only chosen cuts are compressed.',
    inboxEmpty: 'All caught up!\nPick photos from your gallery above.',
    inboxTrackPhoto: '📷 Best Shot Pick',
    inboxTrackShot: '📄 Screenshot Note',
    inboxSkip: 'Skip',
    inboxSaveText: '✓ Save Text Only',
    inboxSaveRoom: '✓ Save to Room',
    inboxNotePlaceholder: 'Add a short caption or note...',
    settingsTitle: '⚙️ Settings',
    langSection: 'Language (언어)',
    fontSection: 'Typography',
    backupSection: 'Backup & Data',
    exportJson: '💾 Export Backup (JSON)',
    importJson: '📂 Import Backup File',
    reopenOnb: '📖 View 3-Step Intro Again',
    resetAll: '🗑️ Reset All Data',
    resetConfirm: 'Delete all notes and reset everything? This cannot be undone.',
    onbBadge: 'Welcome to Layer-Day ({cur} / 3)',
    onb1Title: 'Just Drop It in the Lobby',
    onb1Desc: 'Write gratitude, schedules, to-dos, or fleeting thoughts — Layer-Day sorts them into 5 cozy rooms automatically.',
    onb2Title: 'Layers Become Albums & Books',
    onb2Desc: 'Step up to the Rooftop to revisit curated polaroids and turn your month into a printable book.',
    onb3Title: 'Choose Your Writing Font',
    onbSkip: 'Skip',
    onbPrev: 'Back',
    onbNext: 'Next',
    onbStart: 'Start Writing',
  },
};

export function t(key, lang = 'ko', vars = {}) {
  const dict = I18N[lang] || I18N.ko;
  let str = dict[key] ?? I18N.ko[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
export function showToast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast">${escapeHtml(message)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    root.innerHTML = '';
  }, 2200);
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
