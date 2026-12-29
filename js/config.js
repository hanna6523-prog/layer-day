export const LANG_KEY = 'layer_day_lang';

export function detectLang() {
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (s === 'ko' || s === 'en') return s;
  } catch {}
  return (navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en';
}

export function setLangPref(code) {
  const valid = code === 'en' ? 'en' : 'ko';
  try { localStorage.setItem(LANG_KEY, valid); } catch {}
  document.documentElement.lang = valid;
  return valid;
}

export const FLOOR_ORDER_TOWER = ['5F', '4F', '3F', '2F', '1F', 'B1'];

export const FLOORS = [
  { id: '1F', icon: '🏢', accent: '#3F5A45', alwaysOn: true, rooms: [] },
  {
    id: '2F', icon: '🌿', accent: '#4A5D4E', alwaysOn: true,
    rooms: [
      { id: '201', icon: '📓', ko: '마음 노트', en: 'Mind Note' },
      { id: '202', icon: '📚', ko: '책장 · 독서 회로', en: 'Library' },
      { id: '203', icon: '🎨', ko: '쉼 · 취미 · 여행', en: 'Rest & Hobby' }
    ]
  },
  {
    id: '3F', icon: '💪', accent: '#5D7A64', alwaysOn: false,
    rooms: [
      { id: '301', icon: '👟', ko: '걷기 · 움직임', en: 'Walk & Move' },
      { id: '302', icon: '🥗', ko: '식단 · 건강식품', en: 'Food & Care' },
      { id: '303', icon: '😴', ko: '수면 · 컨디션', en: 'Sleep & Rest' }
    ]
  },
  {
    id: '4F', icon: '🏠', accent: '#8A6A3E', alwaysOn: false,
    rooms: [
      { id: '401', icon: '🧹', ko: '집안일 · 비우기', en: 'Home & Tidy' },
      { id: '402', icon: '💛', ko: '소중한 사람', en: 'People' }
    ]
  },
  {
    id: '5F', icon: '📖', accent: '#43617D', alwaysOn: false,
    rooms: [
      { id: '501', icon: '💡', ko: '슬로싱킹 · 몰입', en: 'Deep Study' },
      { id: '502', icon: '💼', ko: '일 · 업무', en: 'Work' },
      { id: '503', icon: '💰', ko: '소비 · 가계부', en: 'Money' }
    ]
  },
  {
    id: 'B1', icon: '🌙', accent: '#55626D', alwaysOn: false,
    rooms: [
      { id: 'B101', icon: '⏱️', ko: '앱 시간 줄이기', en: 'App Limits' },
      { id: 'B102', icon: '🛌', ko: '꿈 쉼터 · 취침 차단', en: 'Dream Rest' }
    ]
  }
];
export const FLOOR_MAP = Object.fromEntries(FLOORS.map(f => [f.id, f]));

export const WISDOM_QUOTES = {
  common: [
    { ko: '탁월함은 초점을 얼마나 좁힐 수 있느냐와 연결되어 있다. 오늘 쓰러뜨릴 첫 도미노 하나만 고르자.', src: '원씽' },
    { ko: '생각하고, 탐구하고, 깨닫는 일은 스스로를 지켜내는 가장 조용한 방어다.', src: '쇼펜하우어 인생수업' },
    { ko: '조급하게 답을 찾지 않고 하나의 질문을 천천히 품을 때, 뇌는 비로소 몰입한다.', src: '몰입 확장판' },
    { ko: '눈으로만 읽으면 흘러간다. 책을 덮고 내 말로 꺼내 적을 때 진짜 내 지식이 된다.', src: '완전학습바이블 · 가짜공부의 종말' },
    { ko: '읽기 독립은 시키는 공부가 아니라, 매일의 즐거운 질문과 책과의 대화에서 자란다.', src: '공부머리 독서법 · 초등읽기 독립의 힘' },
    { ko: '새는 알에서 나오려고 투쟁한다. 남의 기준이 아닌 나만의 길을 묻는 용기를 잃지 말자.', src: '데미안' },
    { ko: '타인의 시선에 길들여지지 않는 나만의 개성과 자유가 삶을 풍요롭게 만든다.', src: '자유론' },
    { ko: '광대한 우주 속에서 우리가 서로를 이해하고 사랑하는 이 작은 하루가 기적이다.', src: '코스모스' },
    { ko: '잠들기 전 마음에 남긴 따뜻한 여운 한 줄이 내일을 버티게 하는 가장 달콤한 꿈이 된다.', src: '달러구트 꿈 백화점' },
    { ko: '나만의 속도에 맞추어 살아가도록 나를 내버려 두라.', src: '느리게 산다는 것' }
  ],
  faith: [
    { ko: '줄의 맨 끝으로 가고, 무대 뒤에 남아 있고, 말석을 택하는 낮아짐의 길.', src: '영성수업' },
    { ko: '은혜는 우리를 훈련시킨다.', src: '자녀교육 은혜를 만나다' }
  ]
};

export const SELF_CHECK_5 = {
  ko: ['지금 내 시선과 에너지가 어디에 머물고 있나?', '남과 비교하며 조급해하고 있지는 않나?', '오늘 내가 지키고 싶은 단 하나는 무엇인가?', '내 말과 표정은 지금 따뜻한가?', '지금 이 일은 내가 진짜 원하는 방향인가?'],
  en: ['Where is my attention right now?', 'Am I comparing myself to others?', 'What is my One Thing today?', 'Are my words warm right now?', 'Does this match my own pace?']
};

export const TICKET_SUGGESTIONS = {
  ko: ['나답게 가는', '아보하', '하나만 끝내는', '천천히 몰입하는', '비워내는', '질문하는', '푹 쉬는'],
  en: ['my own pace', 'one domino', 'deep focus', 'decluttering', 'curious', 'soft rest']
};

export const WEATHERS = [
  { id: 'sun', icon: '☀️', ko: '맑음', en: 'Sunny', sky: 'linear-gradient(180deg,#7BC0E8,#FCE8A6)' },
  { id: 'cloud', icon: '⛅', ko: '구름', en: 'Cloudy', sky: 'linear-gradient(180deg,#9BB0BE,#E5ECF0)' },
  { id: 'rain', icon: '🌧️', ko: '비', en: 'Rain', sky: 'linear-gradient(180deg,#5C7385,#A8BCC9)' },
  { id: 'rainbow', icon: '🌈', ko: '갬', en: 'Clearing', sky: 'linear-gradient(180deg,#87C5E8,#FDE2C4)' },
  { id: 'night', icon: '🌙', ko: '고요', en: 'Night', sky: 'linear-gradient(180deg,#1B2845,#3B4E73)' }
];

export const MOODS = [
  { id: 'joy', icon: '😊', ko: '기쁨', en: 'Joy' },
  { id: 'calm', icon: '😌', ko: '평온', en: 'Calm' },
  { id: 'grateful', icon: '🥹', ko: '감사', en: 'Grateful' },
  { id: 'focus', icon: '🔥', ko: '몰입', en: 'Focused' },
  { id: 'tired', icon: '😮‍💨', ko: '지침', en: 'Tired' },
  { id: 'tangled', icon: '🌀', ko: '복잡', en: 'Tangled' }
];

export const ROOM_THEMES = {
  lobby: { ko: '로비', en: 'Lobby', icon: '🏢' },
  study: { ko: '마음·서재', en: 'Library', icon: '📖' },
  gym: { ko: '건강·운동', en: 'Wellness', icon: '🧘' },
  family: { ko: '우리집·가족', en: 'Family', icon: '🏠' },
  kids: { ko: '아이방', en: 'Kids', icon: '🧸' },
  work: { ko: '배움·서재', en: 'Desk', icon: '💡' },
  bedroom: { ko: '꿈 쉼터', en: 'Dream Rest', icon: '🌙' }
};

export const WALLPAPERS = [
  { id: 'wall_cream', ko: '크림 벽지', en: 'Cream Wall', price: 0, bg: '#F7F1E5' },
  { id: 'wall_sage', ko: '세이지 벽지', en: 'Sage Wall', price: 15, bg: '#DCE7DD' },
  { id: 'wall_oat', ko: '오트밀 줄무늬', en: 'Oat Stripe', price: 20, bg: 'repeating-linear-gradient(90deg,#F5EFE4,#F5EFE4 14px,#EAE0CF 14px,#EAE0CF 28px)' },
  { id: 'wall_navy', ko: '밤하늘 벽지', en: 'Midnight Wall', price: 0, bg: '#2B3548' }
];

export const FLOORINGS = [
  { id: 'floor_wood', ko: '허니 우드', en: 'Honey Wood', price: 0, bg: '#C69B66' },
  { id: 'floor_oak', ko: '화이트 오크', en: 'White Oak', price: 15, bg: '#DEC9AA' },
  { id: 'floor_walnut', ko: '월넛 마루', en: 'Walnut', price: 20, bg: '#8C6239' }
];

// 업로드된 32종 에셋 전체 연결 (기본 소품 넉넉히 열어 바로 배치 가능 + 나머지도 가벼운 코인으로 수집)
export const DECOR_ITEMS = [
  { id: 'frame_hanging', slot: 'wall', price: 0, starter: true, icon: '🖼️', file: 'frame_hanging.png', ko: '액자 & 행잉 화분', en: 'Wall Frame', anim: 'none' },
  { id: 'clock_wall', slot: 'wall', price: 15, icon: '🕰️', file: 'clock_wall.png', ko: '벽시계 & 선반', en: 'Clock & Shelf', anim: 'none' },
  { id: 'mobile_star', slot: 'wall', price: 15, icon: '✨', file: 'mobile_star.png', ko: '별·달 모빌', en: 'Star Mobile', anim: 'sway' },
  { id: 'bookshelf_wood', slot: 'left', price: 0, starter: true, icon: '📚', file: 'bookshelf_wood.png', ko: '원목 책장', en: 'Bookshelf', anim: 'none' },
  { id: 'desk_study', slot: 'left', price: 0, starter: true, icon: '🖥️', file: 'desk_study.png', ko: '원목 책상 세트', en: 'Study Desk', anim: 'none' },
  { id: 'bed_wood', slot: 'left', price: 25, icon: '🛏️', file: 'bed_wood.png', ko: '원목 침대', en: 'Wood Bed', anim: 'none' },
  { id: 'piano_wood', slot: 'left', price: 30, icon: '🎹', file: 'piano_wood.png', ko: '미니 업라이트 피아노', en: 'Mini Piano', anim: 'none' },
  { id: 'table_tea', slot: 'center', price: 0, starter: true, icon: '🍵', file: 'table_tea.png', ko: '찻잔 티테이블', en: 'Tea Table', anim: 'steam' },
  { id: 'beanbag_sage', slot: 'center', price: 15, icon: '🛋️', file: 'beanbag_sage.png', ko: '세이지 코듀로이 빈백', en: 'Sage Beanbag', anim: 'none' },
  { id: 'yoga_set', slot: 'center', price: 0, starter: true, icon: '🧘', file: 'yoga_set.png', ko: '요가매트 & 레몬물', en: 'Yoga Set', anim: 'none' },
  { id: 'dining_set', slot: 'center', price: 25, icon: '🍽️', file: 'dining_set.png', ko: '원목 다이닝 테이블', en: 'Dining Table', anim: 'none' },
  { id: 'tent_kids', slot: 'center', price: 0, starter: true, icon: '⛺', file: 'tent_kids.png', ko: '아이 인디언 텐트', en: 'Kids Tent', anim: 'none' },
  { id: 'toy_box', slot: 'center', price: 20, icon: '🧸', file: 'toy_box.png', ko: '원목 장난감 상자', en: 'Toy Box', anim: 'none' },
  { id: 'armchair_cream', slot: 'right', price: 20, icon: '🪑', file: 'armchair_cream.png', ko: '윙백 안락의자 & 스툴', en: 'Armchair', anim: 'none' },
  { id: 'lp_player', slot: 'right', price: 25, icon: '💿', file: 'lp_player.png', ko: '빈티지 LP 플레이어', en: 'LP Player', anim: 'glow' },
  { id: 'easel_art', slot: 'right', price: 20, icon: '🎨', file: 'easel_art.png', ko: '원목 화구 이젤', en: 'Art Easel', anim: 'none' },
  { id: 'rocking_chair', slot: 'right', price: 25, icon: '🪑', file: 'rocking_chair.png', ko: '원목 흔들의자', en: 'Rocking Chair', anim: 'sway' },
  { id: 'juice_cart', slot: 'right', price: 20, icon: '🧃', file: 'juice_cart.png', ko: '원목 주스 카트', en: 'Juice Cart', anim: 'none' },
  { id: 'plant_monstera_stand', slot: 'right', price: 15, icon: '🪴', file: 'plant_monstera_stand.png', ko: '스탠드 몬스테라', en: 'Monstera Stand', anim: 'none' },
  { id: 'lamp_floor', slot: 'lamp', price: 15, icon: '🪔', file: 'lamp_floor.png', ko: '앤틱 플로어 램프', en: 'Floor Lamp', anim: 'glow' },
  { id: 'lantern_camp', slot: 'lamp', price: 0, starter: true, icon: '🏮', file: 'lantern_camp.png', ko: '세이지 캠핑 랜턴', en: 'Camp Lantern', anim: 'glow' },
  { id: 'mat_welcome', slot: 'rug', price: 0, starter: true, icon: '🟫', file: 'mat_welcome.png', ko: '올리브 현관 매트', en: 'Welcome Mat', anim: 'none' },
  { id: 'rug_cream', slot: 'rug', price: 15, icon: '⭕', file: 'rug_cream.png', ko: '크림 원형 러그', en: 'Cream Rug', anim: 'none' }
];

export const PLANT_TYPES = [
  { id: 'monstera', file: 'plant_monstera.png', altFile: 'monstera.png', ko: '몬스테라', en: 'Monstera' },
  { id: 'olive', file: 'plant_olive.png', ko: '올리브나무', en: 'Olive Tree' },
  { id: 'tulip', file: 'plant_tulip.png', ko: '튤립 화분', en: 'Tulip Pot' },
  { id: 'herb', file: 'plant_herb.png', ko: '허브·바질', en: 'Herb Pot' }
];
export const PLANT_STAGES = [
  { stage: 1, icon: '🌱', ko: '새싹', en: 'Sprout', need: 0 },
  { stage: 2, icon: '🌿', ko: '어린 잎', en: 'Leafy', need: 3 },
  { stage: 3, icon: '🪴', ko: '풍성함', en: 'Lush', need: 7 },
  { stage: 4, icon: '🌸', ko: '만개', en: 'Bloom', need: 12 }
];

export const PET_TYPES = [
  { id: 'calico_cat', file: 'cat_cushion.png', price: 0, starter: true, icon: '🐱', ko: '삼색 고양이', en: 'Calico Cat', msgKo: '오늘도 내 속도로 잘 왔어. 잠깐 숨 고르자!', msgEn: 'Steady pace today. Take a soft breath!' },
  { id: 'cheese_cat', file: 'cat_cheese.png', price: 20, icon: '🐈', ko: '치즈 고양이', en: 'Cheese Cat', msgKo: '포근하게 쉬어가는 시간도 실력이야.', msgEn: 'Rest is part of growing.' },
  { id: 'cheese_dog', file: 'pet_dog.png', price: 25, icon: '🐶', ko: '치즈 강아지', en: 'Cheese Dog', msgKo: '잠깐 걸을까? 물 한 잔 마셔도 좋아!', msgEn: 'Up for a short walk or water?' },
  { id: 'bunny', file: 'pet_bunny.png', price: 25, icon: '🐰', ko: '작은 토끼', en: 'Bunny', msgKo: '책 몇 쪽 읽고 내 말로 한 줄 남겨볼까?', msgEn: 'Read a few pages and write a line!' },
  { id: 'fishbowl', file: 'pet_fish.png', price: 20, icon: '🐠', ko: '미니 어항', en: 'Fishbowl', msgKo: '물결처럼 천천히 머물러도 괜찮아.', msgEn: 'Slow like ripples is just fine.' }
];

export const ROUTINE_EXAMPLES = {
  '201': ['감사·마음 한 줄 남기기', '5분 고독·사유의 시간', '비교하지 않고 내 속도 지키기', '말씀 1구절 묵상'],
  '202': ['독서 15분 (소리 내어/깊이 읽기)', '책 속 문장 1줄 → 나의 질문 적기', '책 덮고 내 말로 3줄 요약', '읽는 이유 1줄 메모'],
  '203': ['나를 위한 쉼 15분', '피아노·노래 연습 15분', '필사 5분', '산책하며 작은 것 관찰하기'],
  '301': ['가벼운 스트레칭·홈트 15분', '걷기 6,000보 이상', '계단 오르기·테니스'],
  '302': ['아침 따뜻한 물(음양탕)', 'CCA 주스(양배추·당근·사과)', '유산균·비타민 챙기기', '디카페인·건강 차 마시기'],
  '303': ['제시간에 잠들기', '눈 휴식 10분', '오후 카페인 쉬기'],
  '401': ['매일 10분 구역 정리', '설거지·싱크대 비우기', '안 쓰는 물건 1개 비우기', '환기 10분'],
  '402': ['오늘 고마웠던 점 먼저 말하기', '상대 입장에서 한 번 더 듣기', '가족과 눈 맞추고 대화 10분'],
  kid: [
    '잠자리 책 읽기 15분', '하루 15분 소리 내어 읽기(읽기 독립)', '하브루타: 아이와 "왜?" 질문 1개 나누기',
    '기초정서: 하루 한 번 꼭 안아주기', '결과보다 시도·과정 칭찬하기', '보드게임·그리기(노스크린 놀이)', '도서관 들르기'
  ],
  '501': ['답지 보기 전 5분 슬로싱킹', '책 덮고 핵심 3줄 인출하기(완전학습)', '목차·소제목 3번 훑고 구조 잡기', '소리 내어 영어 문장 말하기'],
  '502': ['오늘 핵심 도미노 업무 1가지(원씽)', '출근 전 우선순위 3가지 정리', '반복 업무 체크리스트 점검'],
  '503': ['가계부·소비 한 줄 돌아보기', '무지출 데이 체크', '고정비·예산 점검'],
  'B101': ['유튜브·SNS 목표 시간 지키기', '숏폼 안 보기', '식사 중 폰 내려놓기'],
  'B102': ['취침 30분 전 폰 내려놓기', '잠들기 전 꿈 티켓 1줄 적기']
};

const TEXT = {
  ko: {
    appTitle: '층층일기', appSub: '비울수록 단단해지는 느린 하루의 집',
    days: ['일', '월', '화', '수', '목', '금', '토'],
    inapp: '⚠️ 인앱 브라우저에서는 구글 로그인이 제한될 수 있습니다. <strong>크롬·Safari·삼성 인터넷</strong>으로 열어 주세요.',
    localSave: '이 기기에 저장', syncing: '저장 중...', synced: '☁️ 저장됨', syncErr: '저장 오류', loading: '불러오는 중...',
    login: '구글 로그인', logoutAsk: '로그아웃할까요? (클라우드 기록은 유지됩니다)',
    close: '닫기', save: '저장', cancel: '취소', del: '삭제', add: '추가', edit: '수정', today: '오늘', all: '모두',
    bn1F: '로비', bnElev: '층 이동', bnDecor: '꾸미기', bnSet: '설정',
    elevTitle: '🛗 층 이동', setTitle: '⚙️ 설정', obTitle: '층층일기 입주 수속',
    floors: {
      '1F': { name: '오늘 로비', desc: '타워 · 원씽 · 티켓 · 선물상자' },
      '2F': { name: '마음 · 서재', desc: '사유 · 독서 3단 회로 · 쉼' },
      '3F': { name: '몸 · 건강', desc: '걷기 · CCA/식단 · 수면' },
      '4F': { name: '우리집 · 사람', desc: '비우기 · 사람 · 아이 호수' },
      '5F': { name: '배움 · 일 · 돈', desc: '몰입 · 3줄 인출 · 업무 · 소비' },
      'B1': { name: '디지털 쉼터', desc: '앱 제한 · 꿈 쉼터 · 취침 차단' }
    },
    presets: {
      minimal: { title: '🌿 마음·서재 미니멀', desc: '1F 로비 + 2F 마음·서재만 가볍게' },
      worker: { title: '💼 직장인 균형', desc: '+ 디지털 · 건강 · 일/돈' },
      student: { title: '✏️ 공부·몰입', desc: '+ 디지털 · 건강 · 슬로싱킹/인출' },
      family: { title: '👨‍👩‍👧 우리집 풀패키지', desc: '전 층 활성화 (아이 호수 + 몰입 + 쉼터)' }
    },
    litDays: (n) => `이번 달 창문 불 켜진 날 ${n}일`,
    restDayOn: '🌿 쉬어가는 날 ON', restDayOff: '🌿 쉬어가는 날',
    ticketPrefix: '오늘은', ticketSuffix: '날', ticketPh: '나답게 가는, 아보하, 몰입하는...',
    oneThingLbl: '원씽(The One Thing) 첫 도미노', oneThingPh: '오늘 이것 하나만 지켜도 충분한 핵심',
    selfCheckBtn: '5초 메타인지 자기점검',
    health3Title: '오늘의 선물상자 (3축 최소선)',
    healthDoneMsg: '오늘 건강 최소선을 다 지켰어요. 이제 화면을 끄고 쉬세요 🌙',
    box1: '아침 상자', box2: '건강 상자', box3: '마음·쉼 상자',
    boxReady: '터치해서 열기!', boxClaimed: '받음 ✓', boxLocked: '목표 달성 시 열림',
    placeNowBtn: '바로 방에 놓기',
    todoTitle: '오늘 할 일', todoPh: '할 일을 적어 보세요', todoEmpty: '아직 할 일이 없습니다.',
    pinRoutineTitle: '★ 고정 루틴', pinHint: '1번 O · 2번 △(조금만)',
    addItemBtn: '+ 추가 / 예시에서 담기',
    focusTimerBtn: '15분 몰입 독서',
    readingShelf: '내 책장', addBook: '+ 책 추가', writeFromBook: '3단 노트',
    mindWriteBtn: '+ 마음·독서 3단 기록', blurOn: '가림 ON', blurOff: '내용 가리기',
    walkTitle: '걷기 3단계',
    bedtimeTitle: '취침 전 폰 내려놓기', cutOk: '지켰어요', cutLate: '조금 늦음', cutMiss: '놓침',
    decorTitle: '🛋️ 방 꾸미기', clearSlot: '치우기', flipSlot: '좌우 반전', buyBtn: '열기', equipBtn: '놓기', equippedBtn: '배치됨',
    waterBtn: '💧 물 주기',
    stSpaces: '층·호수', stRoutines: '목록 편집', stDisplay: '글자·화면', stBackup: '백업',
    alwaysOn: '항상 ON', rerunOb: '✨ 입주 수속 다시 하기',
    fontScaleLbl: '글자 크기', favTabLbl: '하단 2번 탭 바로가기',
    obStart: '층층일기 시작하기', confirmDel: '삭제할까요?'
  },
  en: {
    appTitle: 'LayerDay', appSub: 'A slow home that deepens as you declutter',
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    inapp: '⚠️ Google Sign-In may be limited in in-app browsers. Open in <strong>Chrome or Safari</strong>.',
    localSave: 'Saved on device', syncing: 'Saving...', synced: '☁️ Saved', syncErr: 'Save Error', loading: 'Loading...',
    login: 'Sign in', logoutAsk: 'Sign out? (Cloud records stay safe.)',
    close: 'Close', save: 'Save', cancel: 'Cancel', del: 'Delete', add: 'Add', edit: 'Edit', today: 'Today', all: 'All',
    bn1F: 'Lobby', bnElev: 'Floors', bnDecor: 'Decor', bnSet: 'Settings',
    elevTitle: '🛗 Floors', setTitle: '⚙️ Settings', obTitle: 'LayerDay Move-In',
    floors: {
      '1F': { name: 'Today Lobby', desc: 'Tower · One Thing · Boxes' },
      '2F': { name: 'Mind & Library', desc: 'Reflection · 3-Step Reading' },
      '3F': { name: 'Body & Health', desc: 'Walk · Care · Sleep' },
      '4F': { name: 'Home & People', desc: 'Tidy · People · Kids Rooms' },
      '5F': { name: 'Learn · Work · Money', desc: 'Slow Thinking · Recall · Work' },
      'B1': { name: 'Dream Rest', desc: 'Limits · Cutoff · Dream Ticket' }
    },
    presets: {
      minimal: { title: '🌿 Mind Minimal', desc: '1F Lobby + 2F Mind & Library' },
      worker: { title: '💼 Work Balance', desc: '+ Digital · Health · Work/Money' },
      student: { title: '✏️ Deep Study', desc: '+ Digital · Health · Slow Thinking' },
      family: { title: '👨‍👩‍👧 Full Home', desc: 'All 6 floors active' }
    },
    litDays: (n) => `${n} lit windows this month`,
    restDayOn: '🌿 Rest Day ON', restDayOff: '🌿 Rest Day',
    ticketPrefix: 'Today is', ticketSuffix: 'day', ticketPh: 'my own pace, one domino...',
    oneThingLbl: 'The One Thing (First Domino)', oneThingPh: 'One essential focus for today',
    selfCheckBtn: '5-Sec Self Check',
    health3Title: 'Daily Gift Boxes (3 Axes)',
    healthDoneMsg: 'Healthy minimums done! Rest your screen 🌙',
    box1: 'Morning Box', box2: 'Health Box', box3: 'Mind/Rest Box',
    boxReady: 'Tap to open!', boxClaimed: 'Claimed ✓', boxLocked: 'Unlocks on goal',
    placeNowBtn: 'Place in room',
    todoTitle: 'Today To-Do', todoPh: 'Add a task', todoEmpty: 'No tasks yet.',
    pinRoutineTitle: '★ Pinned Routines', pinHint: '1: O · 2: △(light)',
    addItemBtn: '+ Add / Examples',
    focusTimerBtn: '15m Deep Read',
    readingShelf: 'Library', addBook: '+ Add Book', writeFromBook: '3-Step Note',
    mindWriteBtn: '+ 3-Step Note', blurOn: 'Blur ON', blurOff: 'Blur',
    walkTitle: 'Steps (3 Tiers)',
    bedtimeTitle: 'Bedtime Cutoff', cutOk: 'Kept', cutLate: 'Late', cutMiss: 'Missed',
    decorTitle: '🛋️ Decorator', clearSlot: 'Remove', flipSlot: 'Flip', buyBtn: 'Unlock', equipBtn: 'Place', equippedBtn: 'Placed',
    waterBtn: '💧 Water',
    stSpaces: 'Floors', stRoutines: 'Items', stDisplay: 'Display', stBackup: 'Backup',
    alwaysOn: 'Always ON', rerunOb: '✨ Reset Move-In',
    fontScaleLbl: 'Text Size', favTabLbl: 'Bottom 2nd Tab',
    obStart: 'Start LayerDay', confirmDel: 'Delete this item?'
  }
};

export const t = (key, lang = detectLang()) => (TEXT[lang] || TEXT.ko)[key] ?? TEXT.ko[key];
export const floorLabel = (id, lang = detectLang()) => (TEXT[lang] || TEXT.ko).floors[id] || { name: id, desc: '' };
export const weatherObj = (id) => WEATHERS.find(w => w.id === id) || WEATHERS[0];
export const itemObj = (id) => DECOR_ITEMS.find(d => d.id === id) || null;
export const plantTypeObj = (id) => PLANT_TYPES.find(p => p.id === id) || PLANT_TYPES[0];
export const petTypeObj = (id) => PET_TYPES.find(p => p.id === id) || PET_TYPES[0];
export const getPlantStage = (water = 0) => { let cur = PLANT_STAGES[0]; for (const s of PLANT_STAGES) { if (water >= s.need) cur = s; } return cur; };

export function buildPreset(preset = 'family', mindMode = 'mind', childrenSpec = [], lang = detectLang()) {
  const isKo = lang === 'ko';
  const hasKids = Array.isArray(childrenSpec) && childrenSpec.length > 0;
  const enabledFloors = ['1F', '2F'];
  if (preset === 'worker' || preset === 'student') enabledFloors.push('B1', '3F', '5F');
  else if (preset === 'family') enabledFloors.push('B1', '3F', '4F', '5F');
  if (hasKids && !enabledFloors.includes('4F')) enabledFloors.push('4F');

  const routines = [
    { id: 'rt_201', floorId: '2F', roomId: '201', label: mindMode === 'faith' ? (isKo ? '말씀 1구절 묵상 & 감사' : '1-verse QT') : (isKo ? '감사·사유 한 줄 남기기' : 'One-line reflection'), pinned: true, kidScope: 'none' },
    { id: 'rt_202', floorId: '2F', roomId: '202', label: isKo ? '독서 15분 & 문장 1줄' : 'Read 15m & 1 quote', pinned: true, kidScope: 'none' },
    { id: 'rt_301', floorId: '3F', roomId: '301', label: isKo ? '걷기·스트레칭 15분' : '15m walk/stretch', pinned: true, kidScope: 'none' },
    { id: 'rt_302', floorId: '3F', roomId: '302', label: isKo ? '아침 따뜻한 물(음양탕) / 주스' : 'Warm water / juice', pinned: false, kidScope: 'none' },
    { id: 'rt_401', floorId: '4F', roomId: '401', label: isKo ? '매일 10분 비우기·정리' : '10m tidy & declutter', pinned: false, kidScope: 'none' },
    { id: 'rt_402', floorId: '4F', roomId: '402', label: isKo ? '고마운 점 먼저 말하기' : 'Say thank you first', pinned: false, kidScope: 'none' },
    { id: 'rt_kid', floorId: '4F', roomId: 'kid_shared', label: isKo ? '잠자리 책 읽기 & 질문 1개' : 'Bedtime reading & Q', pinned: hasKids, kidScope: 'shared' },
    { id: 'rt_501', floorId: '5F', roomId: '501', label: isKo ? '책 덮고 핵심 3줄 인출하기' : 'Close-book 3-line recall', pinned: false, kidScope: 'none' },
    { id: 'rt_502', floorId: '5F', roomId: '502', label: isKo ? '오늘 원씽 핵심 업무 1가지' : '1 top work domino', pinned: false, kidScope: 'none' }
  ];

  // 층마다 어울리는 기본 소품을 미리 1~2개 얹어 첫 화면부터 아늑한 타워 완성
  const rooms = {
    '5F': { theme: 'work', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: { wall: null, left: { itemId: 'desk_study', flip: false }, center: null, right: null, lamp: null, rug: null } },
    '4F': { theme: hasKids ? 'kids' : 'family', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: { wall: null, left: null, center: { itemId: 'tent_kids', flip: false }, right: null, lamp: null, rug: null } },
    '3F': { theme: 'gym', wallpaper: 'wall_sage', flooring: 'floor_oak', lighting: 'warm', slots: { wall: null, left: null, center: { itemId: 'yoga_set', flip: false }, right: null, lamp: null, rug: null } },
    '2F': { theme: 'study', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: { wall: { itemId: 'frame_hanging', flip: false }, left: { itemId: 'bookshelf_wood', flip: false }, center: { itemId: 'table_tea', flip: false }, right: null, lamp: null, rug: null } },
    '1F': { theme: 'lobby', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: { wall: null, left: null, center: null, right: null, lamp: null, rug: { itemId: 'mat_welcome', flip: false } } },
    'B1': { theme: 'bedroom', wallpaper: 'wall_navy', flooring: 'floor_walnut', lighting: 'night', slots: { wall: null, left: null, center: null, right: null, lamp: { itemId: 'lantern_camp', flip: false }, rug: null } }
  };

  return {
    config: {
      appTitle: t('appTitle', lang), appSubtitle: t('appSub', lang),
      preset, mindMode, hasChildren: hasKids, children: childrenSpec,
      enabledFloors, favFloor: '2F', fontScale: 'normal', showWisdom: true,
      soundOn: true, onboarded: false
    },
    routines,
    digitalRules: {
      bedtimeCutoff: '22:30',
      altActions: isKo ? ['종이책 5쪽', '따뜻한 차 한 잔', '창밖 밤하늘 3분', '목·어깨 스트레칭 5분'] : ['Read 5 pages', 'Warm tea', '3m night sky', '5m stretch']
    },
    events: [],
    decor: {
      coins: 100, waterDrops: 3, dailyEarnedCoins: 0, dailyCoinDate: '',
      claimedBoxes: {}, bonusClaims: {}, counts: { '1F': 0, '2F': 0, '3F': 0, '4F': 0, '5F': 0, 'B1': 0 },
      unlockedItems: DECOR_ITEMS.filter(d => d.starter).map(d => d.id),
      unlockedWalls: ['wall_cream', 'wall_sage', 'wall_navy'], unlockedFloors: ['floor_wood', 'floor_oak', 'floor_walnut'],
      unlockedPets: ['calico_cat'], activePetByFloor: { '2F': 'calico_cat' },
      plants: { '2F': { type: 'monstera', water: 3 }, '3F': { type: 'olive', water: 1 } },
      rooms
    }
  };
}
