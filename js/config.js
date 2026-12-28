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
      { id: 'diary', icon: '📓' },
      { id: 'meditation', icon: '🕊️' },
      { id: 'reading', icon: '📚' },
      { id: 'thought', icon: '💭' },
      { id: 'gratitude', icon: '🙏' },
      { id: 'mood', icon: '🙂' }
    ]
  },
  {
    id: 'B1', icon: '📵', accent: '#55626D', alwaysOn: false,
    chips: [
      { id: 'limits', icon: '⏱️' },
      { id: 'bedtime', icon: '🌙' },
      { id: 'alt', icon: '🚶' }
    ]
  },
  {
    id: '3F', icon: '📚', accent: '#43617D', alwaysOn: false,
    chips: [
      { id: 'study', icon: '✏️' },
      { id: 'work', icon: '💼' }
    ]
  },
  {
    id: '4F', icon: '💪', accent: '#7B6143', alwaysOn: false,
    chips: [
      { id: 'workout', icon: '🏃' },
      { id: 'diet', icon: '🥗' },
      { id: 'sleep', icon: '😴' },
      { id: 'chores', icon: '🏠' },
      { id: 'finance', icon: '💰' }
    ]
  },
  {
    id: '5F', icon: '👨‍👩‍👧', accent: '#8A5B5B', alwaysOn: false,
    chips: [
      { id: 'kids', icon: '🐣' },
      { id: 'hobby', icon: '🎨' },
      { id: 'travel', icon: '✈️' }
    ]
  }
];

export const FLOOR_MAP = Object.fromEntries(FLOORS.map(f => [f.id, f]));

export const MOODS = [
  { id: 'joy', icon: '😊', ko: '기쁨', en: 'Joy' },
  { id: 'calm', icon: '😌', ko: '평온', en: 'Calm' },
  { id: 'grateful', icon: '🥹', ko: '감사', en: 'Grateful' },
  { id: 'busy', icon: '🏃', ko: '분주', en: 'Busy' },
  { id: 'tired', icon: '😮‍💨', ko: '지침', en: 'Tired' },
  { id: 'tangled', icon: '🌀', ko: '복잡', en: 'Tangled' }
];

const TEXT = {
  ko: {
    appTitle: '층층일기', appSub: '오늘을 만나, 한 층씩 열리는 하루',
    days: ['일', '월', '화', '수', '목', '금', '토'],
    inapp: '⚠️ 카카오톡 등 내부 브라우저에서는 구글 로그인이 제한될 수 있습니다. <strong>크롬·Safari·삼성 인터넷</strong>으로 열어 주세요.',
    localSave: '로컬 저장', syncing: '동기화 중...', synced: '☁️ 동기화됨', syncErr: '동기화 오류', loading: '불러오는 중...',
    permErr: '클라우드 권한 오류가 발생했습니다. Firebase Firestore 보안 규칙을 확인해 주세요.',
    login: '구글 로그인', logoutAsk: '로그아웃할까요? (클라우드 기록은 안전하게 유지됩니다)',
    close: '닫기', save: '저장', cancel: '취소', del: '삭제', add: '추가', edit: '수정', today: '오늘', all: '전체',
    bn1F: '로비', bn2F: '마음', bnElev: '층 이동', bnSet: '구성',
    elevTitle: '🛗 층 이동', setTitle: '⚙️ 내 공간 구성', obTitle: '층층일기 시작하기',
    floors: {
      '1F': { name: '오늘 로비', desc: '한 단어 · 할 일 · D-Day · 고정 루틴' },
      '2F': { name: '마음 · 사유', desc: '일기 · 묵상 · 독서 · 내 생각 · 감사' },
      'B1': { name: '디지털 절제', desc: '앱 제한 · 취침 전 차단 · 대체 행동' },
      '3F': { name: '배움 · 업무', desc: '목적 공부 · 월간 업무 루틴' },
      '4F': { name: '건강 · 생활', desc: '운동 · 식단 · 수면 · 가사 · 수입·지출' },
      '5F': { name: '가족 · 여가', desc: '아이 · 취미 · 여행' }
    },
    chips: {
      diary: '일기', meditationFaith: '묵상', meditationMind: '성찰', reading: '독서',
      thought: '내 생각', gratitude: '감사', mood: '감정',
      limits: '앱 시간 제한', bedtime: '취침 전 차단', alt: '대체 행동',
      study: '공부', work: '월간 업무',
      workout: '운동', diet: '식단·체중', sleep: '수면', chores: '가사', finance: '수입·지출',
      kids: '아이', hobby: '취미', travel: '여행'
    },
    presets: {
      minimal: { title: '🌿 마음·일기 미니멀', desc: '1F 로비 + 2F 마음·사유만 가볍게' },
      worker: { title: '💼 직장인 균형', desc: '+ 디지털 절제 · 업무 · 건강 · 간편 소비' },
      student: { title: '✏️ 학생 집중', desc: '+ 디지털 절제 · 공부 · 건강 · 용돈' },
      family: { title: '👨‍👩‍👧 가정·육아 풀패키지', desc: '+ 디지털 절제 · 건강·살림 · 아이·취미·여행' }
    },
    monthOpened: (n) => `이번 달 ${n}일 열림`,
    recoveryOn: '🌿 회복 모드 ON', recoveryOff: '🌿 회복 모드',
    wordTitle: '오늘을 정의하는 한 단어', wordPh: '예: 여백, 집중, 감사',
    eventTitle: '중요 일정 · D-Day', eventAdd: '+ 일정', eventEmpty: '다가오는 중요 일정이 없습니다.',
    evNamePh: '일정 제목 (예: 발표, 병원, 기념일)', evMemoPh: '메모 (선택)',
    gcal: '구글 캘린더', ics: '알림(.ics)',
    remindNone: '알림 없음', remind1h: '1시간 전', remind1d: '하루 전',
    todoTitle: '오늘 꼭 할 일', todoPh: '오늘 할 일을 적고 추가하세요', todoEmpty: '아직 등록된 할 일이 없습니다.',
    pinRoutineTitle: '즐겨찾는 최소 루틴', pinEmpty: '고정된 루틴이 없습니다. ⚙️ 구성 → 루틴·아이에서 별표(★)를 켜 보세요.',
    mindShortcutTitle: '🌿 오늘의 마음 기록', mindWriteBtn: '+ 마음 적기', mindGoBtn: '마음층 열기 →',
    todayMoodLbl: '오늘의 마음', blurOn: '가림 ON', blurOff: '가리기',
    readingShelf: '읽고 있는 책', allBooks: '전체 책장', addBook: '+ 책 추가', writeFromBook: '노트 쓰기',
    stReading: '읽는 중', stDone: '완독', stWant: '읽고 싶음', bookEmpty: '아직 담긴 책이 없습니다.',
    noteEmpty: '아직 기록된 글이 없습니다. [+ 마음 적기]로 오늘의 마음을 남겨보세요.',
    noteSearchPh: '제목·내용·문장 검색',
    noteNewTitle: '마음 적기', noteEditTitle: '기록 수정',
    tagPickLbl: '태그 (여러 개 선택 가능)',
    noteTitlePh: '제목 (비워두어도 괜찮아요)',
    quotePhFaith: '말씀 구절 또는 책에서 기억할 문장',
    quotePhMind: '책·글에서 마음에 남은 문장',
    bodyPh: '오늘의 일기, 묵상, 내 생각을 편하게 적어보세요.',
    applyPhFaith: '한 줄 기도 또는 오늘의 적용',
    applyPhMind: '내일을 위한 짧은 다짐',
    bookLinkLbl: '연결할 책 (선택)', noBook: '연결 안 함',
    bookNewTitle: '책 추가', bookEditTitle: '책 정보 수정',
    bookTitlePh: '책 제목 *', bookAuthorPh: '저자', bookSummaryPh: '핵심 요약·한 줄 평',
    bedtimeTitle: '취침 전 기기 차단', cutoffTimeLbl: '차단 시각',
    cutOk: '지켰어요', cutLate: '조금 늦음', cutMiss: '놓침',
    appLimitTitle: '앱·콘텐츠 시간 제한', appNamePh: '앱 이름 (예: 유튜브)', limitPh: '제한(분)',
    statusOk: '목표 내', statusWarn: '20% 이내', statusOver: '초과', minUnit: '분',
    altTitle: '대체 행동 체크', altPh: '예: 종이책 10쪽, 스트레칭 5분',
    hideFloor: '이 층 숨기기', switchMind: '신앙/성찰 전환',
    phase2Hint: '심화 계획서·월간 업무·체중/수입·지출·아이 로드맵은 2차 업데이트에서 이 층에 바로 연결됩니다. 지금은 루틴 체크와 세부 칩으로 가볍게 쓰실 수 있어요.',
    addRoutinePh: '이 층에 새 루틴 추가',
    stSpaces: '공간', stRoutines: '루틴·아이', stDisplay: '화면', stBackup: '앱·백업',
    alwaysOn: '항상 ON', meterLight: '가볍게 쓰는 중 🌿', meterMid: '균형 있게 쓰는 중', meterFull: '풍성하게 쓰는 중',
    hideSafeNote: '※ 끈 공간의 기존 기록은 삭제되지 않고, 다시 켜면 그대로 나타납니다.',
    meterCount: (n) => `켜진 층 ${n}개`,
    rerunOb: '✨ 추천 구성 다시 고르기',
    obSubtitle: '원하는 공간만 골라 가볍게 시작해 보세요. 언제든 바꿀 수 있어요.',
    obPresetLbl: '1. 시작 스타일 선택', obMindLbl: '2. 마음 기록 방식',
    mindFaith: '✝️ 신앙 · 묵상 포함', mindFaithSub: '말씀·기도·구절 칸 포함',
    mindReflect: '🌿 마음 · 성찰 중심', mindReflectSub: '호흡·성찰·문장 칸 중심',
    obKidsLbl: '3. 아이와 함께하시나요?', obKidsNo: '아니요', obKidsYes: '네, 함께해요',
    obStart: '층층일기 시작하기',
    themeLbl: '화면 테마 (이 기기 저장)', thLight: '라이트', thDark: '다크', thSys: '기기 설정',
    langLbl: '언어 (Language)', titleLbl: '앱 제목 · 부제',
    blurDefaultLbl: '마음 기록 기본 가리기', showEventsLbl: '1F 로비에 D-Day 표시',
    kidsTitle: '등록된 아이 목록', addChildPh: '아이 애칭',
    routineFloorLbl: '층 선택', pinLbl: '1F 고정',
    installTitle: '📲 앱으로 설치 (PWA)',
    installGuide: '홈 화면에 추가하면 앱처럼 열 수 있어요.<br>• <strong>안드로이드:</strong> 메뉴 → <strong>홈 화면에 추가 / 앱 설치</strong><br>• <strong>아이폰(Safari):</strong> 공유 → <strong>홈 화면에 추가</strong>',
    installBtn: '이 기기에 설치하기',
    cloudTitle: '☁️ 클라우드 동기화', syncNow: '지금 동기화',
    backupTitle: '💾 JSON 백업 · 복원', exportBtn: '백업 내려받기', importBtn: '백업 불러오기',
    legacyTitle: '이전 버전(manna-today) 기록 가져오기', legacyBtn: '로컬 이전 기록 병합',
    legacyDone: '이전 기록을 가져왔습니다.', legacyNone: '가져올 로컬 이전 기록이 없습니다.',
    confirmDel: '정말 삭제할까요?'
  },
  en: {
    appTitle: 'LayerDay', appSub: 'Open your day, layer by layer',
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    inapp: '⚠️ Google Sign-In may be limited in in-app browsers. Please open in <strong>Chrome, Safari, or Samsung Internet</strong>.',
    localSave: 'Local Only', syncing: 'Syncing...', synced: '☁️ Synced', syncErr: 'Sync Error', loading: 'Loading...',
    permErr: 'Cloud permission denied. Please check your Firestore security rules.',
    login: 'Sign in', logoutAsk: 'Sign out? (Your cloud records stay safely saved.)',
    close: 'Close', save: 'Save', cancel: 'Cancel', del: 'Delete', add: 'Add', edit: 'Edit', today: 'Today', all: 'All',
    bn1F: 'Lobby', bn2F: 'Mind', bnElev: 'Floors', bnSet: 'Spaces',
    elevTitle: '🛗 Elevator', setTitle: '⚙️ Customize Spaces', obTitle: 'Welcome to LayerDay',
    floors: {
      '1F': { name: 'Today Lobby', desc: 'Word · To-Do · D-Day · Pinned' },
      '2F': { name: 'Mind & Journal', desc: 'Diary · QT · Reading · Thoughts' },
      'B1': { name: 'Digital Detox', desc: 'App limits · Cutoff · Alternatives' },
      '3F': { name: 'Study & Work', desc: 'Study goals · Monthly work' },
      '4F': { name: 'Health & Life', desc: 'Workout · Diet · Sleep · Chores · Money' },
      '5F': { name: 'Family & Leisure', desc: 'Kids · Hobby · Travel' }
    },
    chips: {
      diary: 'Diary', meditationFaith: 'Meditation', meditationMind: 'Reflection', reading: 'Reading',
      thought: 'Thoughts', gratitude: 'Gratitude', mood: 'Mood',
      limits: 'App Limits', bedtime: 'Bedtime Cutoff', alt: 'Alternatives',
      study: 'Study', work: 'Monthly Work',
      workout: 'Workout', diet: 'Diet & Weight', sleep: 'Sleep', chores: 'Chores', finance: 'Money',
      kids: 'Kids', hobby: 'Hobby', travel: 'Travel'
    },
    presets: {
      minimal: { title: '🌿 Mind Minimal', desc: 'Just 1F Lobby + 2F Mind & Journal' },
      worker: { title: '💼 Work Balance', desc: '+ Digital · Work · Health · Money' },
      student: { title: '✏️ Student Focus', desc: '+ Digital · Study · Health · Allowance' },
      family: { title: '👨‍👩‍👧 Family Pack', desc: '+ Digital · Health/Home · Kids/Leisure' }
    },
    monthOpened: (n) => `Opened ${n} days this month`,
    recoveryOn: '🌿 Recovery ON', recoveryOff: '🌿 Recovery',
    wordTitle: 'Word of the Day', wordPh: 'e.g., Focus, Margin, Peace',
    eventTitle: 'Important Dates · D-Day', eventAdd: '+ Event', eventEmpty: 'No upcoming dates yet.',
    evNamePh: 'Title (e.g., Presentation, Anniversary)', evMemoPh: 'Note (optional)',
    gcal: 'Google Cal', ics: 'Alert(.ics)',
    remindNone: 'No alert', remind1h: '1h before', remind1d: '1d before',
    todoTitle: 'Today To-Do', todoPh: 'Add a task for today', todoEmpty: 'No tasks for today yet.',
    pinRoutineTitle: 'Pinned Core Routines', pinEmpty: 'No pinned routines. Star (★) items in Spaces → Routines.',
    mindShortcutTitle: '🌿 Today’s Mind Note', mindWriteBtn: '+ Write', mindGoBtn: 'Open Mind →',
    todayMoodLbl: 'Today’s Mood', blurOn: 'Blur ON', blurOff: 'Hide Text',
    readingShelf: 'Currently Reading', allBooks: 'All Books', addBook: '+ Add Book', writeFromBook: 'Write Note',
    stReading: 'Reading', stDone: 'Finished', stWant: 'Wishlist', bookEmpty: 'No books saved yet.',
    noteEmpty: 'No entries yet. Tap [+ Write] to capture a thought.',
    noteSearchPh: 'Search title, text, or quotes',
    noteNewTitle: 'Write Mind Note', noteEditTitle: 'Edit Note',
    tagPickLbl: 'Tags (pick one or more)',
    noteTitlePh: 'Title (optional)',
    quotePhFaith: 'Verse or memorable quote',
    quotePhMind: 'Quote or passage to keep',
    bodyPh: 'Write your diary, reflection, or thoughts freely.',
    applyPhFaith: 'One-line prayer or application',
    applyPhMind: 'A small intention for tomorrow',
    bookLinkLbl: 'Link Book (optional)', noBook: 'None',
    bookNewTitle: 'Add Book', bookEditTitle: 'Edit Book',
    bookTitlePh: 'Title *', bookAuthorPh: 'Author', bookSummaryPh: 'Short summary or takeaway',
    bedtimeTitle: 'Bedtime Screen Cutoff', cutoffTimeLbl: 'Cutoff time',
    cutOk: 'Kept it', cutLate: 'Slightly late', cutMiss: 'Missed',
    appLimitTitle: 'Daily App Limits', appNamePh: 'App (e.g., YouTube)', limitPh: 'Limit(m)',
    statusOk: 'Within limit', statusWarn: 'Near limit', statusOver: 'Over', minUnit: 'm',
    altTitle: 'Alternative Actions', altPh: 'e.g., Read 10 pages, Stretch 5m',
    hideFloor: 'Hide floor', switchMind: 'Faith/Reflect',
    phase2Hint: 'Deep planners, monthly work checklists, finance ledger, and kids roadmaps arrive in Phase 2. Use routines and chips here lightly for now.',
    addRoutinePh: 'Add a routine to this floor',
    stSpaces: 'Spaces', stRoutines: 'Routines', stDisplay: 'Display', stBackup: 'App/Backup',
    alwaysOn: 'Always ON', meterLight: 'Light & calm 🌿', meterMid: 'Balanced', meterFull: 'Full featured',
    hideSafeNote: '※ Hiding a space never deletes your existing data.',
    meterCount: (n) => `${n} floors active`,
    rerunOb: '✨ Choose Preset Again',
    obSubtitle: 'Pick only the spaces you need. You can adjust anytime.',
    obPresetLbl: '1. Choose a Starting Style', obMindLbl: '2. Mind Journal Style',
    mindFaith: '✝️ Faith & Devotional', mindFaithSub: 'Scripture, prayer & verse box',
    mindReflect: '🌿 Calm & Reflection', mindReflectSub: 'Mindfulness & reflection box',
    obKidsLbl: '3. Parenting children at home?', obKidsNo: 'No', obKidsYes: 'Yes, with kids',
    obStart: 'Start LayerDay',
    themeLbl: 'Theme (this device)', thLight: 'Light', thDark: 'Dark', thSys: 'System',
    langLbl: 'Language', titleLbl: 'Title & Subtitle',
    blurDefaultLbl: 'Blur mind entries by default', showEventsLbl: 'Show D-Day on 1F Lobby',
    kidsTitle: 'Children List', addChildPh: 'Child nickname',
    routineFloorLbl: 'Floor', pinLbl: 'Pin 1F',
    installTitle: '📲 Install App (PWA)',
    installGuide: 'Add to your home screen for quick full-screen access.<br>• <strong>Android:</strong> Menu → <strong>Add to Home screen / Install app</strong><br>• <strong>iPhone (Safari):</strong> Share → <strong>Add to Home Screen</strong>',
    installBtn: 'Install on this device',
    cloudTitle: '☁️ Cloud Sync', syncNow: 'Sync Now',
    backupTitle: '💾 JSON Backup & Restore', exportBtn: 'Export JSON', importBtn: 'Import JSON',
    legacyTitle: 'Import legacy (manna-today) local data', legacyBtn: 'Merge legacy data',
    legacyDone: 'Legacy data imported.', legacyNone: 'No legacy local data found.',
    confirmDel: 'Delete this item?'
  }
};

export function t(key, lang = detectLang()) {
  const pack = TEXT[lang] || TEXT.ko;
  return pack[key] !== undefined ? pack[key] : TEXT.ko[key];
}

export function floorLabel(floorId, lang = detectLang()) {
  const pack = TEXT[lang] || TEXT.ko;
  return pack.floors[floorId] || { name: floorId, desc: '' };
}

export function chipLabel(chipId, mindMode = 'mind', lang = detectLang()) {
  const pack = TEXT[lang] || TEXT.ko;
  if (chipId === 'meditation') return mindMode === 'faith' ? pack.chips.meditationFaith : pack.chips.meditationMind;
  return pack.chips[chipId] || chipId;
}

export function moodObj(id) {
  return MOODS.find(m => m.id === id) || null;
}

export function buildPreset(preset = 'minimal', mindMode = 'mind', hasChildren = false, lang = detectLang()) {
  const isKo = lang === 'ko';
  const enabledFloors = ['1F', '2F'];
  const enabledChips = {
    '2F': ['diary', 'meditation', 'reading', 'thought', 'gratitude', 'mood'],
    'B1': ['limits', 'bedtime', 'alt'],
    '3F': ['study', 'work'],
    '4F': ['workout', 'diet', 'sleep', 'chores', 'finance'],
    '5F': ['kids', 'hobby', 'travel']
  };

  if (preset === 'worker') {
    enabledFloors.push('B1', '3F', '4F');
    enabledChips['3F'] = ['work'];
    enabledChips['4F'] = ['workout', 'sleep', 'finance'];
  } else if (preset === 'student') {
    enabledFloors.push('B1', '3F', '4F');
    enabledChips['3F'] = ['study'];
    enabledChips['4F'] = ['workout', 'sleep', 'finance'];
  } else if (preset === 'family') {
    enabledFloors.push('B1', '4F', '5F');
    enabledChips['4F'] = ['workout', 'diet', 'sleep', 'chores', 'finance'];
    enabledChips['5F'] = ['kids', 'hobby', 'travel'];
  }

  if (hasChildren && !enabledFloors.includes('5F')) {
    enabledFloors.push('5F');
    if (!enabledChips['5F'].includes('kids')) enabledChips['5F'].push('kids');
  } else if (!hasChildren && preset !== 'family') {
    enabledChips['5F'] = enabledChips['5F'].filter(c => c !== 'kids');
  }

  const routines = [
    mindMode === 'faith'
      ? { id: 'rt_m1', floorId: '2F', chipId: 'meditation', label: isKo ? '말씀 1구절 묵상 & 한 줄 기도' : '1-verse meditation & short prayer', sub: '', type: 'core', pinned: true, days: [] }
      : { id: 'rt_m1', floorId: '2F', chipId: 'meditation', label: isKo ? '하루 5분 호흡 · 마음 멈춤' : '5-min mindful pause & breathing', sub: '', type: 'core', pinned: true, days: [] },
    { id: 'rt_m2', floorId: '2F', chipId: 'gratitude', label: isKo ? '오늘 감사한 일 1가지 적기' : 'Write 1 gratitude today', sub: '', type: 'core', pinned: true, days: [] },
    { id: 'rt_m3', floorId: '2F', chipId: 'reading', label: isKo ? '나를 위한 독서 15분' : '15-min personal reading', sub: '', type: 'core', pinned: true, days: [] },
    { id: 'rt_w1', floorId: '3F', chipId: 'work', label: isKo ? '오늘의 핵심 업무 1가지' : '1 top work priority', sub: '', type: 'core', pinned: true, days: [] },
    { id: 'rt_s1', floorId: '3F', chipId: 'study', label: isKo ? '집중 공부 · 복습 20분' : '20-min focused study', sub: '', type: 'core', pinned: false, days: [] },
    { id: 'rt_h1', floorId: '4F', chipId: 'workout', label: isKo ? '걷기·스트레칭 15분' : '15-min walk or stretch', sub: '', type: 'core', pinned: true, days: [] },
    { id: 'rt_h2', floorId: '4F', chipId: 'chores', label: isKo ? '공간 정리 최소선 10분' : '10-min space reset', sub: '', type: 'core', pinned: false, days: [] },
    { id: 'rt_k1', floorId: '5F', chipId: 'kids', label: isKo ? '아이와 책 읽기 & 감정 묻기' : 'Reading & feelings check with kids', sub: '', type: 'core', pinned: hasChildren, days: [] },
    { id: 'rt_hb', floorId: '5F', chipId: 'hobby', label: isKo ? '나를 채우는 취미 20분' : '20-min creative hobby', sub: '', type: 'flex', pinned: false, days: [0, 3, 6] }
  ];

  const digitalRules = {
    bedtimeCutoff: '22:30',
    apps: [
      { id: 'app_yt', name: isKo ? '유튜브' : 'YouTube', limitMin: 30 },
      { id: 'app_sns', name: isKo ? 'SNS · 숏폼' : 'SNS / Reels', limitMin: 20 }
    ],
    altActions: isKo
      ? ['종이책 10쪽 읽기', '물 한 잔 + 스트레칭', '창밖 보며 5분 산책']
      : ['Read 10 pages', 'Water + quick stretch', '5-min short walk']
  };

  const config = {
    appTitle: t('appTitle', lang),
    appSubtitle: t('appSub', lang),
    preset,
    mindMode,
    hasChildren: Boolean(hasChildren),
    children: hasChildren ? [{ id: 'ch1', name: isKo ? '첫째' : 'Kid 1' }] : [],
    enabledFloors,
    enabledChips,
    privacyBlurDefault: false,
    showEventsOnLobby: true,
    onboarded: false
  };

  return { config, routines, digitalRules, events: [] };
}
