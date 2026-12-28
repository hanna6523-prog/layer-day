export const LANG_KEY = 'layer_day_lang';

export function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch {}
  return (navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en';
}

export function setLangPref(code) {
  const valid = code === 'en' ? 'en' : 'ko';
  try { localStorage.setItem(LANG_KEY, valid); } catch {}
  document.documentElement.lang = valid;
  return valid;
}

export const FLOORS = [
  { id: '1F', icon: '🏢', accent: '#3F5A45', alwaysOn: true, chips: [] },
  {
    id: '2F', icon: '🌿', accent: '#4A5D4E', alwaysOn: true,
    chips: [
      { id: 'diary', icon: '📓' }, { id: 'meditation', icon: '🕊️' }, { id: 'reading', icon: '📚' },
      { id: 'thought', icon: '💭' }, { id: 'gratitude', icon: '🙏' }, { id: 'mood', icon: '🙂' }
    ]
  },
  {
    id: 'B1', icon: '📵', accent: '#55626D', alwaysOn: false,
    chips: [{ id: 'limits', icon: '⏱️' }, { id: 'bedtime', icon: '🌙' }, { id: 'alt', icon: '🚶' }]
  },
  {
    id: '3F', icon: '📚', accent: '#43617D', alwaysOn: false,
    chips: [{ id: 'study', icon: '✏️' }, { id: 'work', icon: '💼' }]
  },
  {
    id: '4F', icon: '💪', accent: '#7B6143', alwaysOn: false,
    chips: [
      { id: 'workout', icon: '🏃' }, { id: 'diet', icon: '🥗' }, { id: 'sleep', icon: '😴' },
      { id: 'chores', icon: '🏠' }, { id: 'finance', icon: '💰' }
    ]
  },
  {
    id: '5F', icon: '👨‍👩‍👧', accent: '#8A5B5B', alwaysOn: false,
    chips: [{ id: 'kids', icon: '🐣' }, { id: 'hobby', icon: '🎨' }, { id: 'travel', icon: '✈️' }]
  }
];
export const FLOOR_ORDER_TOWER = ['5F', '4F', '3F', '2F', '1F', 'B1'];
export const FLOOR_MAP = Object.fromEntries(FLOORS.map(f => [f.id, f]));

export const MOODS = [
  { id: 'joy', icon: '😊', ko: '기쁨', en: 'Joy' },
  { id: 'calm', icon: '😌', ko: '평온', en: 'Calm' },
  { id: 'grateful', icon: '🥹', ko: '감사', en: 'Grateful' },
  { id: 'busy', icon: '🏃', ko: '분주', en: 'Busy' },
  { id: 'tired', icon: '😮‍💨', ko: '지침', en: 'Tired' },
  { id: 'tangled', icon: '🌀', ko: '복잡', en: 'Tangled' }
];

export const WEATHERS = [
  { id: 'sun', icon: '☀️', ko: '맑음', en: 'Sunny', sky: 'linear-gradient(180deg,#7BC0E8,#FCE8A6)' },
  { id: 'cloud', icon: '⛅', ko: '구름', en: 'Cloudy', sky: 'linear-gradient(180deg,#9BB0BE,#E5ECF0)' },
  { id: 'rain', icon: '🌧️', ko: '비', en: 'Rain', sky: 'linear-gradient(180deg,#5C7385,#A8BCC9)' },
  { id: 'rainbow', icon: '🌈', ko: '갬', en: 'Clearing', sky: 'linear-gradient(180deg,#87C5E8,#FDE2C4)' },
  { id: 'night', icon: '🌙', ko: '고요', en: 'Night', sky: 'linear-gradient(180deg,#1B2845,#3B4E73)' }
];

export const TICKET_SUGGESTIONS = {
  ko: ['푹 쉬는', '하나만 끝내는', '많이 웃는', '책에 빠지는', '나를 아끼는', '느릿느릿 가는'],
  en: ['slow & cozy', 'one-win', 'joyful', 'book-filled', 'self-care', 'gentle']
};

export const ROOM_THEMES = {
  study: { ko: '개인서재', en: 'Study', icon: '📖' },
  bedroom: { ko: '침실', en: 'Bedroom', icon: '🛏️' },
  dining: { ko: '다이닝룸', en: 'Dining', icon: '🍽️' },
  family: { ko: '가족방', en: 'Family', icon: '🛋️' },
  kids: { ko: '아이방', en: 'Kids', icon: '🧸' },
  gym: { ko: '운동방', en: 'Workout', icon: '🧘' }
};

export const WALLPAPERS = [
  { id: 'wall_cream', ko: '크림 벽지', en: 'Cream Wall', price: 0, bg: '#F7F1E5' },
  { id: 'wall_sage', ko: '세이지 벽지', en: 'Sage Wall', price: 15, bg: '#DCE7DD' },
  { id: 'wall_oat', ko: '오트밀 줄무늬', en: 'Oat Stripe', price: 20, bg: 'repeating-linear-gradient(90deg,#F5EFE4,#F5EFE4 14px,#EAE0CF 14px,#EAE0CF 28px)' },
  { id: 'wall_navy', ko: '밤하늘 벽지', en: 'Midnight Wall', price: 25, bg: '#273549' }
];

export const FLOORINGS = [
  { id: 'floor_wood', ko: '허니 우드', en: 'Honey Wood', price: 0, bg: '#C69B66' },
  { id: 'floor_oak', ko: '화이트 오크', en: 'White Oak', price: 15, bg: '#DEC9AA' },
  { id: 'floor_walnut', ko: '월넛 마루', en: 'Walnut', price: 25, bg: '#8C6239' }
];

export const DECOR_ITEMS = [
  { id: 'frame_hanging', slot: 'wall', price: 0, starter: true, icon: '🖼️', file: 'frame_hanging.png', ko: '액자 & 덩굴', en: 'Wall Frame' },
  { id: 'clock_wall', slot: 'wall', price: 20, icon: '🕰️', file: 'clock_wall.png', ko: '우드 벽시계', en: 'Wood Clock' },
  { id: 'mobile_star', slot: 'wall', price: 25, icon: '✨', file: 'mobile_star.png', ko: '별 모빌', en: 'Star Mobile' },
  { id: 'bookshelf_wood', slot: 'left', price: 0, starter: true, icon: '📚', file: 'bookshelf_wood.png', ko: '원목 책장', en: 'Bookshelf' },
  { id: 'desk_study', slot: 'left', price: 30, icon: '🖥️', file: 'desk_study.png', ko: '스탠드 책상', en: 'Study Desk' },
  { id: 'bed_wood', slot: 'left', price: 45, icon: '🛏️', file: 'bed_wood.png', ko: '원목 침대', en: 'Wood Bed' },
  { id: 'piano_wood', slot: 'left', price: 50, icon: '🎹', file: 'piano_wood.png', ko: '미니 피아노', en: 'Mini Piano' },
  { id: 'table_tea', slot: 'center', price: 0, starter: true, icon: '🍵', file: 'table_tea.png', ko: '찻잔 티테이블', en: 'Tea Table' },
  { id: 'beanbag_sage', slot: 'center', price: 25, icon: '🛋️', file: 'beanbag_sage.png', ko: '세이지 빈백', en: 'Sage Beanbag' },
  { id: 'yoga_set', slot: 'center', price: 25, icon: '🧘', file: 'yoga_set.png', ko: '요가매트 세트', en: 'Yoga Set' },
  { id: 'dining_set', slot: 'center', price: 40, icon: '🍽️', file: 'dining_set.png', ko: '다이닝 테이블', en: 'Dining Table' },
  { id: 'tent_kids', slot: 'center', price: 35, icon: '⛺', file: 'tent_kids.png', ko: '아이 텐트', en: 'Kids Tent' },
  { id: 'armchair_cream', slot: 'right', price: 30, icon: '🪑', file: 'armchair_cream.png', ko: '크림 안락의자', en: 'Armchair' },
  { id: 'lp_player', slot: 'right', price: 35, icon: '💿', file: 'lp_player.png', ko: 'LP 플레이어', en: 'LP Player' },
  { id: 'easel_art', slot: 'right', price: 30, icon: '🎨', file: 'easel_art.png', ko: '화구 이젤', en: 'Art Easel' },
  { id: 'lamp_floor', slot: 'lamp', price: 25, icon: '🪔', file: 'lamp_floor.png', ko: '플로어 램프', en: 'Floor Lamp' },
  { id: 'lantern_camp', slot: 'lamp', price: 25, icon: '🏮', file: 'lantern_camp.png', ko: '캠핑 랜턴', en: 'Lantern' },
  { id: 'mat_welcome', slot: 'rug', price: 0, starter: true, icon: '🟫', file: 'mat_welcome.png', ko: '현관 매트', en: 'Welcome Mat' },
  { id: 'rug_cream', slot: 'rug', price: 20, icon: '⭕', file: 'rug_cream.png', ko: '크림 러그', en: 'Cream Rug' }
];

export const PLANT_TYPES = [
  { id: 'monstera', file: 'plant_monstera.png', ko: '몬스테라', en: 'Monstera' },
  { id: 'olive', file: 'plant_olive.png', ko: '올리브나무', en: 'Olive Tree' },
  { id: 'tulip', file: 'plant_tulip.png', ko: '튤립 화분', en: 'Tulip Pot' },
  { id: 'herb', file: 'plant_herb.png', ko: '허브 화분', en: 'Herb Pot' }
];

export const PLANT_STAGES = [
  { stage: 1, icon: '🌱', ko: '새싹', en: 'Sprout', need: 0 },
  { stage: 2, icon: '🌿', ko: '어린 잎', en: 'Leafy', need: 3 },
  { stage: 3, icon: '🪴', ko: '풍성함', en: 'Lush', need: 7 },
  { stage: 4, icon: '🌸', ko: '만개', en: 'Bloom', need: 12 }
];

export const PET_TYPES = [
  { id: 'calico_cat', file: 'cat_cushion.png', price: 0, starter: true, icon: '🐱', ko: '삼색 고양이', en: 'Calico Cat', msgKo: '오늘도 차분히 잘 지냈어. 잠깐 숨 고르자!', msgEn: 'Calm and steady today. Take a breath!' },
  { id: 'cheese_dog', file: 'pet_dog.png', price: 35, icon: '🐶', ko: '치즈 강아지', en: 'Cheese Dog', msgKo: '산책 갈까? 물 한 잔 마셔도 좋아!', msgEn: 'Ready for a short walk or water?' },
  { id: 'bunny', file: 'pet_bunny.png', price: 35, icon: '🐰', ko: '작은 토끼', en: 'Bunny', msgKo: '책 몇 쪽만 읽고 눈 감아도 멋져!', msgEn: 'A few pages before rest is lovely.' },
  { id: 'fishbowl', file: 'pet_fish.png', price: 25, icon: '🐠', ko: '미니 어항', en: 'Fishbowl', msgKo: '물결처럼 천천히 가도 괜찮아.', msgEn: 'Slow like ripples is just fine.' }
];

const TEXT = {
  ko: {
    appTitle: '층층일기', appSub: '오늘을 만나, 한 층씩 열리는 하루',
    days: ['일', '월', '화', '수', '목', '금', '토'],
    inapp: '⚠️ 인앱 브라우저에서는 구글 로그인이 제한될 수 있습니다. <strong>크롬·Safari·삼성 인터넷</strong>으로 열어 주세요.',
    localSave: '이 기기에 저장', syncing: '저장 중...', synced: '☁️ 저장됨', syncErr: '저장 오류', loading: '불러오는 중...',
    permErr: '클라우드 권한 오류입니다. Firestore 규칙을 확인해 주세요.',
    login: '구글 로그인', logoutAsk: '로그아웃할까요? (클라우드 기록은 유지됩니다)',
    close: '닫기', save: '저장', cancel: '취소', del: '삭제', add: '추가', edit: '수정', today: '오늘', all: '전체',
    bn1F: '로비', bn2F: '마음', bnElev: '층 이동', bnDecor: '꾸미기', bnSet: '설정',
    elevTitle: '🛗 엘리베이터 이동', setTitle: '⚙️ 설정', obTitle: '층층일기 시작하기',
    floors: {
      '1F': { name: '오늘 로비', desc: '타워 · 티켓 · 건강 3축 · 할 일' },
      '2F': { name: '마음 · 일기', desc: '일기 · 묵상 · 독서 · 생각 · 감사' },
      'B1': { name: '휴식 · 디지털 절제', desc: '앱 제한 · 취침 차단 · 대체 행동' },
      '3F': { name: '배움 · 서재', desc: '공부 · 월간 업무 체크' },
      '4F': { name: '건강 · 루틴', desc: '걷기 · 운동 · 식단 · 수면 · 살림' },
      '5F': { name: '가족 · 여가', desc: '아이 · 취미 · 여행' }
    },
    chips: {
      diary: '일기', meditationFaith: '묵상', meditationMind: '성찰', reading: '독서',
      thought: '내 생각', gratitude: '감사', mood: '감정',
      limits: '앱 제한', bedtime: '취침 차단', alt: '대체 행동',
      study: '공부', work: '월간 업무',
      workout: '운동', diet: '식단·체중', sleep: '수면', chores: '살림', finance: '간편 소비',
      kids: '아이', hobby: '취미', travel: '여행'
    },
    presets: {
      minimal: { title: '🌿 마음·일기 미니멀', desc: '1F 로비 + 2F 마음·일기만 가볍게' },
      worker: { title: '💼 직장인 균형', desc: '+ 디지털 절제 · 업무 · 건강' },
      student: { title: '✏️ 학생 집중', desc: '+ 디지털 절제 · 공부 · 건강' },
      family: { title: '👨‍👩‍👧 가정·육아 풀패키지', desc: '+ 디지털 절제 · 건강·살림 · 아이·여가' }
    },
    litDays: (n) => `이번 달 창문 불 켜진 날 ${n}일`,
    restDayOn: '🌿 쉬어가는 날 ON', restDayOff: '🌿 쉬어가는 날',
    ticketPrefix: '오늘은', ticketSuffix: '날', ticketPh: '여백, 집중, 감사...',
    stampOpened: '오늘 열림 ✓', stampRest: '쉬어가도 괜찮아 🌿',
    health3Title: '오늘의 건강한 최소선 (3축)',
    healthDoneMsg: '오늘 건강 루틴을 다 지켰어요. 이제 화면을 끄고 쉬세요 🌙',
    box1: '아침 상자', box2: '건강 상자', box3: '마음·절제 상자',
    boxReady: '터치해서 열기!', boxClaimed: '받음 ✓', boxLocked: '목표 달성 시 열림',
    walkTitle: '오늘 걸음 수 (건강 3단계)',
    todoTitle: '오늘 할 일', todoPh: '할 일을 적어 보세요', todoEmpty: '아직 할 일이 없습니다.',
    pinRoutineTitle: '자주 하는 루틴 (★ 고정)', pinHint: '1번 O · 2번 △(조금만)',
    kidAll: '모두',
    eventTitle: '다가오는 날', eventAdd: '+ 일정', eventEmpty: '등록된 일정이 없습니다.',
    gcal: '구글 캘린더', ics: '폰 캘린더에 저장',
    mindShortcutTitle: '🌿 오늘의 마음 기록', mindWriteBtn: '+ 마음 적기', mindGoBtn: '마음층 열기 →',
    focusTimerBtn: '15분 집중 독서',
    readingShelf: '읽고 있는 책', allBooks: '전체 책장', addBook: '+ 책 추가', writeFromBook: '노트 쓰기',
    bookTitlePh: '책 제목 *', bookAuthorPh: '저자', bookSummaryPh: '한 줄 평·메모',
    noteEmpty: '아직 기록이 없습니다. [+ 마음 적기]로 남겨보세요.',
    noteSearchPh: '제목·내용·문장 검색',
    blurOn: '내용 가림 ON', blurOff: '내용 가리기',
    bedtimeTitle: '취침 전 기기 차단', cutOk: '지켰어요', cutLate: '조금 늦음', cutMiss: '놓침',
    appLimitTitle: '앱 시간 제한', altTitle: '대체 행동 체크',
    decorTitle: '🛋️ 층별 방 꾸미기', roomThemeLbl: '방 테마', wallLbl: '벽지', floorLbl: '바닥',
    lightLbl: '조명', clearSlot: '치우기', flipSlot: '좌우 반전', buyBtn: '열기', equipBtn: '놓기', equippedBtn: '배치됨',
    waterBtn: '💧 물 주기', petFollowLbl: '오늘 불 켜진 방에 반려동물 놀러 오기',
    presetSaveBtn: '이 조합 저장',
    stSpaces: '공간', stRoutines: '루틴·아이', stDisplay: '화면', stBackup: '백업',
    alwaysOn: '항상 ON', hideSafeNote: '※ 끈 공간의 기록은 지워지지 않고 다시 켜면 나타납니다.',
    rerunOb: '✨ 시작 설정 다시 하기',
    obPresetLbl: '1. 시작 스타일', obMindLbl: '2. 마음 기록 방식',
    mindFaith: '✝️ 신앙 · 묵상', mindReflect: '🌿 마음 · 성찰',
    obKidsLbl: '3. 아이와 함께하시나요?', obKidsNo: '아니요', obKidsYes: '네, 함께해요',
    obKidsCount: '아이 수', obChildPh: '애칭 (예: 첫째)',
    ageBands: { toddler: '영유아', elemLow: '초등 저', elemHigh: '초등 고', youth: '중·고등', adult: '성인' },
    obStart: '층층일기 시작하기',
    confirmDel: '삭제할까요?'
  },
  en: {
    appTitle: 'LayerDay', appSub: 'Open your day, layer by layer',
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    inapp: '⚠️ Google Sign-In may be limited in in-app browsers. Open in <strong>Chrome, Safari, or Samsung Internet</strong>.',
    localSave: 'Saved on device', syncing: 'Saving...', synced: '☁️ Saved', syncErr: 'Save Error', loading: 'Loading...',
    permErr: 'Permission error. Check Firestore rules.',
    login: 'Sign in', logoutAsk: 'Sign out? (Cloud records stay safe.)',
    close: 'Close', save: 'Save', cancel: 'Cancel', del: 'Delete', add: 'Add', edit: 'Edit', today: 'Today', all: 'All',
    bn1F: 'Lobby', bn2F: 'Mind', bnElev: 'Floors', bnDecor: 'Decor', bnSet: 'Settings',
    elevTitle: '🛗 Elevator', setTitle: '⚙️ Settings', obTitle: 'Welcome to LayerDay',
    floors: {
      '1F': { name: 'Today Lobby', desc: 'Tower · Ticket · 3-Axis · To-Do' },
      '2F': { name: 'Mind & Journal', desc: 'Diary · QT · Reading · Thoughts' },
      'B1': { name: 'Digital Rest', desc: 'Limits · Cutoff · Alternatives' },
      '3F': { name: 'Study & Desk', desc: 'Study · Monthly tasks' },
      '4F': { name: 'Health & Home', desc: 'Walk · Workout · Diet · Chores' },
      '5F': { name: 'Family & Play', desc: 'Kids · Hobby · Travel' }
    },
    chips: {
      diary: 'Diary', meditationFaith: 'Meditation', meditationMind: 'Reflection', reading: 'Reading',
      thought: 'Thoughts', gratitude: 'Gratitude', mood: 'Mood',
      limits: 'App Limits', bedtime: 'Cutoff', alt: 'Alternatives',
      study: 'Study', work: 'Monthly Work',
      workout: 'Workout', diet: 'Diet', sleep: 'Sleep', chores: 'Chores', finance: 'Money',
      kids: 'Kids', hobby: 'Hobby', travel: 'Travel'
    },
    presets: {
      minimal: { title: '🌿 Mind Minimal', desc: '1F Lobby + 2F Mind only' },
      worker: { title: '💼 Work Balance', desc: '+ Digital · Work · Health' },
      student: { title: '✏️ Student Focus', desc: '+ Digital · Study · Health' },
      family: { title: '👨‍👩‍👧 Family Pack', desc: '+ Digital · Health/Home · Kids/Play' }
    },
    litDays: (n) => `${n} lit windows this month`,
    restDayOn: '🌿 Rest Day ON', restDayOff: '🌿 Rest Day',
    ticketPrefix: 'Today is a', ticketSuffix: 'day', ticketPh: 'calm, focus, cozy...',
    stampOpened: 'Opened ✓', stampRest: 'Rest is OK 🌿',
    health3Title: 'Healthy Minimum (3 Axes)',
    healthDoneMsg: 'Healthy minimums done! Time to rest your screen 🌙',
    box1: 'Morning Box', box2: 'Health Box', box3: 'Mind/Rest Box',
    boxReady: 'Tap to open!', boxClaimed: 'Claimed ✓', boxLocked: 'Unlocks on goal',
    walkTitle: 'Steps (3 Gentle Tiers)',
    todoTitle: 'Today To-Do', todoPh: 'Add a task', todoEmpty: 'No tasks yet.',
    pinRoutineTitle: 'Pinned Routines (★)', pinHint: '1: O · 2: △(light)',
    kidAll: 'All',
    eventTitle: 'Upcoming Dates', eventAdd: '+ Event', eventEmpty: 'No upcoming dates.',
    gcal: 'Google Cal', ics: 'Save to Calendar',
    mindShortcutTitle: '🌿 Today’s Mind Note', mindWriteBtn: '+ Write', mindGoBtn: 'Open Mind →',
    focusTimerBtn: '15m Focus Read',
    readingShelf: 'Reading Now', allBooks: 'All Books', addBook: '+ Add Book', writeFromBook: 'Write Note',
    bookTitlePh: 'Title *', bookAuthorPh: 'Author', bookSummaryPh: 'Note or takeaway',
    noteEmpty: 'No notes yet.', noteSearchPh: 'Search notes',
    blurOn: 'Blur ON', blurOff: 'Blur Text',
    bedtimeTitle: 'Bedtime Cutoff', cutOk: 'Kept', cutLate: 'Late', cutMiss: 'Missed',
    appLimitTitle: 'App Limits', altTitle: 'Alternatives',
    decorTitle: '🛋️ Room Decorator', roomThemeLbl: 'Theme', wallLbl: 'Wall', floorLbl: 'Floor',
    lightLbl: 'Lighting', clearSlot: 'Remove', flipSlot: 'Flip', buyBtn: 'Unlock', equipBtn: 'Place', equippedBtn: 'Placed',
    waterBtn: '💧 Water', petFollowLbl: 'Pet visits lit rooms today',
    presetSaveBtn: 'Save Preset',
    stSpaces: 'Spaces', stRoutines: 'Routines', stDisplay: 'Display', stBackup: 'Backup',
    alwaysOn: 'Always ON', hideSafeNote: '※ Hiding never deletes your records.',
    rerunOb: '✨ Reset Setup',
    obPresetLbl: '1. Starting Style', obMindLbl: '2. Mind Style',
    mindFaith: '✝️ Faith & QT', mindReflect: '🌿 Calm & Reflect',
    obKidsLbl: '3. Parenting kids?', obKidsNo: 'No', obKidsYes: 'Yes',
    obKidsCount: 'Count', obChildPh: 'Nickname',
    ageBands: { toddler: 'Toddler', elemLow: 'Early Elem', elemHigh: 'Upper Elem', youth: 'Youth', adult: 'Adult' },
    obStart: 'Start LayerDay',
    confirmDel: 'Delete this item?'
  }
};

export const t = (key, lang = detectLang()) => (TEXT[lang] || TEXT.ko)[key] ?? TEXT.ko[key];
export const floorLabel = (id, lang = detectLang()) => (TEXT[lang] || TEXT.ko).floors[id] || { name: id, desc: '' };
export const chipLabel = (id, mindMode = 'mind', lang = detectLang()) => {
  const p = TEXT[lang] || TEXT.ko;
  if (id === 'meditation') return mindMode === 'faith' ? p.chips.meditationFaith : p.chips.meditationMind;
  return p.chips[id] || id;
};
export const moodObj = (id) => MOODS.find(m => m.id === id) || null;
export const weatherObj = (id) => WEATHERS.find(w => w.id === id) || WEATHERS[0];
export const itemObj = (id) => DECOR_ITEMS.find(d => d.id === id) || null;
export const plantTypeObj = (id) => PLANT_TYPES.find(p => p.id === id) || PLANT_TYPES[0];
export const petTypeObj = (id) => PET_TYPES.find(p => p.id === id) || PET_TYPES[0];
export const getPlantStage = (waterCount = 0) => {
  let cur = PLANT_STAGES[0];
  for (const s of PLANT_STAGES) { if (waterCount >= s.need) cur = s; }
  return cur;
};

export function buildPreset(preset = 'minimal', mindMode = 'mind', childrenSpec = [], lang = detectLang()) {
  const isKo = lang === 'ko';
  const hasChildren = Array.isArray(childrenSpec) && childrenSpec.length > 0;
  const enabledFloors = ['1F', '2F'];
  const enabledChips = {
    '2F': ['diary', 'meditation', 'reading', 'thought', 'gratitude', 'mood'],
    'B1': ['limits', 'bedtime', 'alt'],
    '3F': ['study', 'work'],
    '4F': ['workout', 'diet', 'sleep', 'chores', 'finance'],
    '5F': ['kids', 'hobby', 'travel']
  };
  if (preset === 'worker') { enabledFloors.push('B1', '3F', '4F'); enabledChips['3F'] = ['work']; enabledChips['4F'] = ['workout', 'sleep', 'finance']; }
  else if (preset === 'student') { enabledFloors.push('B1', '3F', '4F'); enabledChips['3F'] = ['study']; enabledChips['4F'] = ['workout', 'sleep', 'finance']; }
  else if (preset === 'family') { enabledFloors.push('B1', '4F', '5F'); }
  if (hasChildren && !enabledFloors.includes('5F')) enabledFloors.push('5F');

  const routines = [
    { id: 'rt_m1', floorId: '2F', chipId: 'meditation', label: mindMode === 'faith' ? (isKo ? '말씀 1구절 묵상' : '1-verse meditation') : (isKo ? '5분 호흡·멈춤' : '5-min mindful pause'), type: 'core', pinned: true, kidScope: 'none' },
    { id: 'rt_m2', floorId: '2F', chipId: 'reading', label: isKo ? '독서 10분 이상' : 'Read 10+ min', type: 'core', pinned: true, kidScope: 'none' },
    { id: 'rt_h1', floorId: '4F', chipId: 'workout', label: isKo ? '걷기·스트레칭 10분' : '10-min walk/stretch', type: 'core', pinned: true, kidScope: 'none' },
    { id: 'rt_w1', floorId: '3F', chipId: 'work', label: isKo ? '오늘 핵심 업무 1개' : '1 top work item', type: 'core', pinned: false, kidScope: 'none' },
    { id: 'rt_s1', floorId: '3F', chipId: 'study', label: isKo ? '집중 공부 20분' : '20-min study', type: 'core', pinned: false, kidScope: 'none' },
    { id: 'rt_h2', floorId: '4F', chipId: 'chores', label: isKo ? '공간 정리 10분' : '10-min tidy', type: 'core', pinned: false, kidScope: 'none' },
    { id: 'rt_k1', floorId: '5F', chipId: 'kids', label: isKo ? '잠자리 책 읽기 & 감정 묻기' : 'Bedtime story & check-in', type: 'core', pinned: hasChildren, kidScope: 'shared' },
    { id: 'rt_hb', floorId: '5F', chipId: 'hobby', label: isKo ? '나를 채우는 취미 20분' : '20-min hobby', type: 'flex', pinned: false, kidScope: 'none' }
  ];

  const roomThemes = { '1F': 'family', '2F': 'study', 'B1': 'bedroom', '3F': 'study', '4F': 'gym', '5F': hasChildren ? 'kids' : 'family' };
  const rooms = {};
  Object.keys(roomThemes).forEach(fid => {
    rooms[fid] = {
      theme: roomThemes[fid],
      wallpaper: 'wall_cream',
      flooring: 'floor_wood',
      lighting: 'warm',
      slots: {
        wall: fid === '2F' ? { itemId: 'frame_hanging', flip: false } : null,
        left: fid === '2F' ? { itemId: 'bookshelf_wood', flip: false } : null,
        center: fid === '1F' ? { itemId: 'table_tea', flip: false } : null,
        right: null,
        lamp: null,
        rug: fid === '1F' ? { itemId: 'mat_welcome', flip: false } : null
      },
      presets: []
    };
  });

  const decor = {
    coins: 20,
    waterDrops: 1,
    dailyEarnedCoins: 0,
    dailyCoinDate: '',
    claimedBoxes: {},
    bonusClaims: {},
    counts: { '1F': 0, '2F': 0, 'B1': 0, '3F': 0, '4F': 0, '5F': 0 },
    unlockedItems: DECOR_ITEMS.filter(d => d.starter).map(d => d.id),
    unlockedWalls: ['wall_cream'],
    unlockedFloors: ['floor_wood'],
    unlockedPets: ['calico_cat'],
    petFollowLit: true,
    activePetByFloor: { '2F': 'calico_cat' },
    plants: {
      '2F': { type: 'monstera', water: 1 },
      '4F': { type: 'olive', water: 0 }
    },
    rooms
  };

  return {
    config: {
      appTitle: t('appTitle', lang), appSubtitle: t('appSub', lang),
      preset, mindMode, hasChildren, children: childrenSpec,
      enabledFloors, enabledChips, privacyBlurDefault: false, showEventsOnLobby: true,
      soundOn: true, onboarded: false
    },
    routines,
    digitalRules: {
      bedtimeCutoff: '22:30',
      apps: [{ id: 'app_yt', name: isKo ? '유튜브' : 'YouTube', limitMin: 30 }],
      altActions: isKo ? ['종이책 5쪽', '물 한 잔+스트레칭', '창밖 3분'] : ['Read 5 pages', 'Water+stretch', '3m sky view']
    },
    events: [],
    decor
  };
}
