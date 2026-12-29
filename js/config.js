export const LANG_KEY = 'layer_day_lang';
export const ASSET_BASE = './assets/items/';

export function detectLang() {
  try { const s = localStorage.getItem(LANG_KEY); if (s === 'ko' || s === 'en') return s; } catch {}
  return (navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en';
}
export function setLangPref(code) {
  const v = code === 'en' ? 'en' : 'ko';
  try { localStorage.setItem(LANG_KEY, v); } catch {}
  document.documentElement.lang = v;
  return v;
}

export const FLOOR_ORDER = ['RF', '8F', '7F', '6F', '5F', '4K', '4F', '3F', '2F', '1F', 'B1'];

export const FLOORS = [
  { id: 'RF', icon: '🌻', badge: 'badge_sunflower.png', accent: '#6B8E4E', alwaysOn: true, ko: '옥상정원', en: 'Rooftop Garden', descKo: '꽃·나무·채소 가꾸기 & 새 키우기', descEn: 'Plants, veggies & birds', tipKo: '건강 습관으로 모은 물방울과 씨앗으로 정원을 채워 보세요!', actKo: '물 주거나 새 모이 주기', rewKo: '정원 화분 성장 & 새 방문' },
  { id: '8F', icon: '🎈', badge: 'badge_balloon.png', accent: '#B86E79', alwaysOn: false, ko: '취미방', en: 'Hobby Room', descKo: '등산·음악·영화·피아노·운동·게임', descEn: 'Joyful hobbies', tipKo: '잘하려고 애쓰지 않고 온전히 즐거운 15분을 선물하는 방이에요.', actKo: '좋아하는 취미 15분 즐기기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '7F', icon: '🪐', badge: 'badge_saturn.png', accent: '#5A7696', alwaysOn: false, ko: '가계부방', en: 'Money Room', descKo: '3초 분류 소비 기록 & 패턴 분석', descEn: 'Quick expense log', tipKo: '분류 버튼 누르고 금액만 적으면 이번 달 소비 패턴을 그려줘요.', actKo: '오늘 소비 1건 기록하기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '6F', icon: '☀️', badge: 'badge_sun.png', accent: '#C48A3D', alwaysOn: false, ko: '일터', en: 'Work Room', descKo: '오늘 핵심 업무 1가지 · 우선순위', descEn: 'Top work domino', tipKo: '할 일이 많을수록 가장 중요한 딱 한 가지부터 끝내 보세요.', actKo: '핵심 업무 1가지 체크', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '5F', icon: '🐰', badge: 'badge_rabbit.png', accent: '#4A6984', alwaysOn: false, ko: '공부방', en: 'Study Room', descKo: '천천히 생각하기 · 내 말로 3줄 정리', descEn: 'Slow thinking & recall', tipKo: '바로 검색하지 않고 질문 하나를 품고, 책 덮고 3줄만 써 보세요.', actKo: '질문 칩 1개 골라 생각하기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '4K', icon: '🧒', badge: 'floor_icon_kids.png', accent: '#C97B63', alwaysOn: false, ko: '아이방', en: 'Kids Rooms', descKo: '건강 · 학업 · 예체능 · 정서 교감', descEn: 'Health, learn, art, care', tipKo: '아이마다 방이 생겨요. 건강·책·예체능·교감 4가지를 고르게 챙겨요.', actKo: '아이와 눈 맞추고 대화 10분', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '4F', icon: '🧤', badge: 'badge_mitten.png', accent: '#8A6A3E', alwaysOn: false, ko: '살림 · 안부', en: 'Home & Warmth', descKo: '집 정리·비우기 · 함께한 사람', descEn: 'Tidy & warm people', tipKo: '10분만 정리하고, 오늘 고마웠던 사람에게 짧은 안부를 남겨요.', actKo: '10분 정리 또는 고마움 전하기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '3F', icon: '🐻', badge: 'badge_bear.png', accent: '#5D7A64', alwaysOn: true, ko: '건강방', en: 'Health Room', descKo: '걷기 · 물/식단 · 꿀잠과 휴식', descEn: 'Walk, food & sleep', tipKo: '몸이 가벼워야 하루가 단단해져요. 물 한 잔이나 가벼운 걷기부터!', actKo: '물 한 잔 또는 3,000보 걷기', rewKo: '💧 물방울 (정원 성장!)' },
  { id: '2F', icon: '🌿', badge: 'badge_rabbit.png', accent: '#4A5D4E', alwaysOn: true, ko: '마음 · 책방', en: 'Mind & Books', descKo: '감정우체통 · 마음 일기 · 책장 · 말씀', descEn: 'Mailbox, diary & books', tipKo: '기쁜 일도 속상한 일도 감정우체통에 쏙 넣어 마음을 가볍게 비워요.', actKo: '감정우체통 우표 1개 붙이기', rewKo: '✦ 코인 (가구 해금!)' },
  { id: '1F', icon: '🏠', badge: 'floor_icon_lobby.png', accent: '#3F5A45', alwaysOn: true, ko: '오늘 로비', en: 'Today Lobby', descKo: '우리 집 타워 · 캘린더 일정 · 선물상자', descEn: 'Tower, calendar & boxes', tipKo: '오늘의 일정과 핵심 한 가지를 보고, 원하는 층으로 바로 이동해요.', actKo: '오늘 한 가지 적고 상자 열기', rewKo: '🎁 새 가구 선물상자' },
  { id: 'B1', icon: '🌙', badge: 'wx_night.png', accent: '#4F5D73', alwaysOn: true, ko: '밤 쉼터', en: 'Night Rest', descKo: '앱 시간 줄이기 · 취침 전 폰 내려놓기', descEn: 'Screen rest & bedtime', tipKo: '자기 전 정해둔 기준대로 폰을 내려놓고 따뜻한 꿈 티켓을 남겨요.', actKo: '내 기준대로 폰 내려놓기', rewKo: '✦ 코인 + 💧 물방울' }
];
export const FLOOR_MAP = Object.fromEntries(FLOORS.map(f => [f.id, f]));

export const HOUSE_MOODS = [
  { id: 'french_wood', ko: '햇살 프렌치 우드', en: 'French Wood', desc: '아치 창문 · 헤링본 마루', tint: 'rgba(255,243,210,0.10)', wall: '#F5EFE4', floor: '#C49A67', bgImg: 'room_bg_luxury.png' },
  { id: 'modern_white', ko: '모던 미니멀 화이트', en: 'Minimal White', desc: '밝은 화이트 · 내추럴 오크', tint: 'rgba(255,255,255,0.22)', wall: '#FAF9F6', floor: '#DECBA9', bgImg: 'room_bg_luxury.png' },
  { id: 'cozy_plant', ko: '코지 플랜테리어', en: 'Planterior', desc: '세이지 그린 · 햇살과 식물', tint: 'rgba(182,216,184,0.16)', wall: '#E3ECE2', floor: '#BFA074', bgImg: 'room_bg_luxury.png' },
  { id: 'night_cottage', ko: '따뜻한 밤 코티지', en: 'Night Cottage', desc: '은은한 조명 · 아늑한 월넛', tint: 'rgba(42,36,68,0.24)', wall: '#2B3447', floor: '#7D5B39', bgImg: 'room_bg_luxury.png' }
];

export const HOBBY_LIST = ['등산', '독서', '음악감상', '영화관람', '피아노', '테니스', '요가', '게임', '그림·만들기', '산책'];

export const READING_GENRES = [
  { id: 'essay', ko: '에세이 · 심리', rec: ['쇼펜하우어 인생수업', '달러구트 꿈 백화점'] },
  { id: 'human', ko: '인문 · 철학', rec: ['사피엔스', '자유론', '데미안'] },
  { id: 'health', ko: '건강 · 습관', rec: ['원씽', '아주 작은 습관의 힘'] },
  { id: 'money', ko: '경제 · 재테크', rec: ['돈의 심리학', '부자 아빠 가난한 아빠'] },
  { id: 'novel', ko: '소설 · 문학', rec: ['어린왕자', '토지', '전쟁과 평화'] },
  { id: 'parent', ko: '자녀교육 · 대화', rec: ['초등읽기 독립의 힘', '공부머리 독서법'] },
  { id: 'study', ko: '공부법 · 몰입', rec: ['몰입 확장판', '완전학습바이블'] }
];

export function computePersonality(cfg) {
  const fs = cfg.enabledFloors || [];
  if (fs.includes('4K')) return { code: '포근 패밀리형', desc: '집의 온기와 가족의 하루를 다정하게 가꾸는 타입' };
  if (fs.includes('5F') || fs.includes('6F')) return { code: '몰입 크리에이터형', desc: '생각을 깊게 품고 핵심 한 가지를 끝내는 타입' };
  if (fs.includes('8F')) return { code: '햇살 서재·취미형', desc: '책과 취미 속에서 나만의 속도를 지키는 타입' };
  return { code: '균형 웰니스형', desc: '몸·마음·휴식의 건강한 리듬을 차곡차곡 쌓는 타입' };
}

export const BEDTIME_STANDARDS = [
  { id: 'charge30', ko: '잠들기 30분 전 충전기에 꽂아두기', en: 'Plug phone 30m before bed' },
  { id: 'outside', ko: '침대 밖(거실·책상)에 두고 눕기', en: 'Keep phone outside bed' },
  { id: 'mode_off', ko: '취침 모드 켜고 영상·SNS 안 열기', en: 'Sleep mode & no feeds' }
];

export const SLOW_THINKING_CHIPS = [
  { tag: '원리', text: '이 개념이나 방식은 왜 생겼을까? 핵심 전제 하나만 꼽는다면?' },
  { tag: '예외', text: '이 규칙이 잘 안 통하는 상황은 언제일까?' },
  { tag: '우선순위', text: '지금 당장 안 해도 되는 일은 무엇일까?' },
  { tag: '시점', text: '한 달 뒤에 돌아봐도 똑같이 중요할까?' },
  { tag: '쉬운 말', text: '어려운 말 다 빼고 초등학생에게 설명한다면?' }
];

export const EMOTION_STAMPS = [
  { id: 'joy', icon: '😊', ko: '기쁨', reply: '오늘 환하게 웃은 순간을 꼭 기억해 둘게! 정말 잘 보냈어.' },
  { id: 'calm', icon: '😌', ko: '평온', reply: '잔잔하고 편안한 하루였구나. 이 고요함이 내일까지 이어지길!' },
  { id: 'grateful', icon: '🥹', ko: '감사', reply: '고마움을 알아채는 마음이 참 따뜻해. 주말 우편함에 곱게 담아둘게.' },
  { id: 'sad', icon: '😢', ko: '속상함', reply: '오늘 마음이 꽤 무거웠구나. 여기에 잠시 내려놓고 따뜻한 차 한 잔 하자.' },
  { id: 'frust', icon: '😤', ko: '답답함', reply: '꽉 막힌 기분을 꺼내놓기만 해도 반은 가벼워져. 잘 털어냈어!' },
  { id: 'tired', icon: '😮‍💨', ko: '지침', reply: '오늘 참 애썼어. 더 잘하려 하지 말고 오늘은 푹 쉬어가도 괜찮아.' }
];

export const EXPENSE_CATS = [
  { id: 'food', icon: '🍽️', ko: '식비' }, { id: 'cafe', icon: '☕', ko: '카페·간식' },
  { id: 'mart', icon: '🛒', ko: '생활·마트' }, { id: 'trans', icon: '🚌', ko: '교통·차량' },
  { id: 'home', icon: '🏠', ko: '주거·통신' }, { id: 'med', icon: '💊', ko: '의료·건강' },
  { id: 'edu', icon: '📚', ko: '교육·도서' }, { id: 'hobby', icon: '🎨', ko: '문화·취미' },
  { id: 'cloth', icon: '👕', ko: '의류·미용' }, { id: 'gift', icon: '🎁', ko: '경조사·선물' }
];
export const EXPENSE_MOODS = [
  { id: 'good', icon: '😊', ko: '만족 소비' },
  { id: 'need', icon: '✓', ko: '필요 소비' },
  { id: 'meh', icon: '😅', ko: '아쉬운 소비' }
];

export const KID_PILLARS = [
  { id: 'health', icon: '🍎', ko: '건강', cls: 'pill-rose', ex: '일찍 자기 · 골고루 먹기 · 바깥놀이' },
  { id: 'study', icon: '📖', ko: '학업·독서', cls: 'pill-blue', ex: '매일 책 읽기 15분 · 스스로 공부' },
  { id: 'art', icon: '🎨', ko: '예체능', cls: 'pill-amber', ex: '피아노 · 그림 · 체육 · 노래 놀이' },
  { id: 'heart', icon: '💛', ko: '정서 교감', cls: 'pill-accent', ex: '눈 맞추고 대화 · 꼭 안아주기 · 과정 칭찬' }
];

export const WISDOM_QUOTES = {
  common: [
    { ko: '오늘 쓰러뜨릴 첫 번째 도미노 하나만 고르면 하루가 훨씬 가벼워진다.', src: '원씽' },
    { ko: '생각하고, 탐구하고, 깨닫는 일은 스스로를 지켜내는 가장 조용한 힘이다.', src: '쇼펜하우어 인생수업' },
    { ko: '조급하게 답을 찾지 않고 질문을 천천히 품을 때 비로소 깊은 몰입이 온다.', src: '몰입 확장판' },
    { ko: '책을 덮고 내 말로 세 줄만 꺼내 적을 때 진짜 내 지식이 된다.', src: '완전학습바이블' },
    { ko: '잠들기 전 마음에 남긴 따뜻한 여운 한 줄이 내일을 버티게 하는 꿈이 된다.', src: '달러구트 꿈 백화점' },
    { ko: '나만의 속도에 맞추어 살아가도록 나를 내버려 두라.', src: '느리게 산다는 것' }
  ],
  devotion: [
    { ko: '항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라.', src: '데살로니가전서 5:16-18' },
    { ko: '여호와는 나의 목자시니 내게 부족함이 없으리로다.', src: '시편 23:1' },
    { ko: '은혜는 우리를 조급하게 몰아세우지 않고, 하루하루 훈련시킨다.', src: '묵상 노트' }
  ]
};

export const SELF_CHECK_5 = {
  ko: ['지금 내 마음과 몸이 너무 급하지는 않나요?', '오늘 내가 지키고 싶은 단 한 가지는 무엇인가요?', '오늘 나에게 건네고 싶은 다정한 한마디는?', '잠깐 숨을 고르고 물 한 잔 마실까요?'],
  en: ['Am I rushing too much right now?', 'What is my One Thing today?', 'One kind word for myself today?', 'Ready for a slow breath and water?']
};

export const TICKET_SUGGESTIONS = {
  ko: ['내 속도대로 가는', '건강 챙기는', '하나만 끝내는', '천천히 생각하는', '푹 쉬는', '웃음 많은'],
  en: ['my own pace', 'healthy', 'one domino', 'deep thinking', 'soft rest']
};

export const WEATHERS = [
  { id: 'sun', icon: '☀️', file: 'wx_sun.png', ko: '맑음', en: 'Sunny' },
  { id: 'cloud', icon: '⛅', file: 'wx_cloud.png', ko: '구름', en: 'Cloudy' },
  { id: 'rain', icon: '🌧️', file: 'wx_rain.png', ko: '비', en: 'Rain' },
  { id: 'rainbow', icon: '🌈', file: 'wx_rainbow.png', ko: '갬', en: 'Clearing' },
  { id: 'night', icon: '🌙', file: 'wx_night.png', ko: '고요', en: 'Night' }
];
export const MOODS = [
  { id: 'joy', icon: '😊', ko: '기쁨', en: 'Joy' }, { id: 'calm', icon: '😌', ko: '평온', en: 'Calm' },
  { id: 'grateful', icon: '🥹', ko: '감사', en: 'Grateful' }, { id: 'focus', icon: '🔥', ko: '몰입', en: 'Focused' },
  { id: 'tired', icon: '😮‍💨', ko: '지침', en: 'Tired' }
];

export const SEASONS = [
  { id: 'all', ko: '전체', icon: '✨' },
  { id: 'spring', ko: '봄', icon: '🌸' },
  { id: 'summer', ko: '여름', icon: '🌊' },
  { id: 'autumn', ko: '가을', icon: '🍁' },
  { id: 'winter', ko: '겨울', icon: '❄️' }
];
export function getCurrentSeason(d = new Date()) {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

export const ROOM_ZONES = [
  { id: 'large', ko: '큰 가구(침대·소파·책장)' },
  { id: 'sub', ko: '보조 가구(책상·식탁·취미)' },
  { id: 'center', ko: '가운데(테이블·소품)' },
  { id: 'rug', ko: '바닥 러그' },
  { id: 'lamp', ko: '스탠드 조명' },
  { id: 'ceiling', ko: '천장 조명·모빌' },
  { id: 'wallL', ko: '왼쪽 벽면' },
  { id: 'wallR', ko: '오른쪽 벽면' }
];
export const ZONE_TIPS = {
  large: '방의 중심이 되는 침대·소파·책장을 두면 가장 안정적이에요!',
  sub: '책상, 식탁, 피아노, 신발장처럼 자주 쓰는 가구를 놓기 좋아요.',
  center: '티테이블·트레이·요가매트·아이 텐트가 아늑하게 어울려요.',
  rug: '원형 러그나 현관 매트를 깔면 방 전체가 포근하게 이어져요.',
  lamp: '플로어 램프·버섯 램프·캔들 워머로 따뜻한 불빛을 켜 보세요.',
  ceiling: '샹들리에·별 모빌·유리 풍경·별 펜던트 조명이 딱이에요!',
  wallL: '액자·벽시계·계절 리스로 빈 벽에 포인트를 주세요.',
  wallR: '로비 게시판·바다 액자·낙엽 가랜드를 걸기 좋은 자리예요.'
};

// 기존 업로드 23종 + 아이 스케치 8종 + 확장 가구 18종 + 사계절 24종 = 73종
export const DECOR_ITEMS = [
  // 기본 업로드 완료 (starter 포함)
  { id: 'bookshelf_wood', zone: 'large', season: 'all', price: 0, starter: true, icon: '📚', file: 'bookshelf_wood.png', ko: '원목 책장' },
  { id: 'bed_wood', zone: 'large', season: 'all', price: 20, icon: '🛏️', file: 'bed_wood.png', ko: '원목 침대' },
  { id: 'armchair_cream', zone: 'large', season: 'all', price: 15, icon: '🪑', file: 'armchair_cream.png', ko: '크림 안락의자' },
  { id: 'beanbag_sage', zone: 'large', season: 'all', price: 15, icon: '🛋️', file: 'beanbag_sage.png', ko: '세이지 빈백' },
  { id: 'desk_study', zone: 'sub', season: 'all', price: 0, starter: true, icon: '🖥️', file: 'desk_study.png', ko: '원목 책상 세트' },
  { id: 'piano_wood', zone: 'sub', season: 'all', price: 25, icon: '🎹', file: 'piano_wood.png', ko: '미니 피아노' },
  { id: 'dining_set', zone: 'sub', season: 'all', price: 20, icon: '🍽️', file: 'dining_set.png', ko: '원목 식탁' },
  { id: 'lp_player', zone: 'sub', season: 'all', price: 20, icon: '💿', file: 'lp_player.png', ko: 'LP 플레이어', anim: 'glow' },
  { id: 'easel_art', zone: 'sub', season: 'all', price: 15, icon: '🎨', file: 'easel_art.png', ko: '원목 이젤' },
  { id: 'rocking_chair', zone: 'sub', season: 'all', price: 20, icon: '🪑', file: 'rocking_chair.png', ko: '흔들의자', anim: 'sway' },
  { id: 'juice_cart', zone: 'sub', season: 'all', price: 15, icon: '🧃', file: 'juice_cart.png', ko: '주스 카트' },
  { id: 'plant_monstera_stand', zone: 'sub', season: 'all', price: 15, icon: '🪴', file: 'plant_monstera_stand.png', ko: '스탠드 몬스테라' },
  { id: 'table_tea', zone: 'center', season: 'all', price: 0, starter: true, icon: '🍵', file: 'table_tea.png', ko: '찻잔 티테이블' },
  { id: 'yoga_set', zone: 'center', season: 'all', price: 0, starter: true, icon: '🧘', file: 'yoga_set.png', ko: '요가매트 세트' },
  { id: 'tent_kids', zone: 'center', season: 'all', price: 0, starter: true, icon: '⛺', file: 'tent_kids.png', ko: '아이 인디언 텐트' },
  { id: 'toy_box', zone: 'center', season: 'all', price: 15, icon: '🧸', file: 'toy_box.png', ko: '장난감 상자' },
  { id: 'lamp_floor', zone: 'lamp', season: 'all', price: 15, icon: '🪔', file: 'lamp_floor.png', ko: '플로어 램프', anim: 'glow' },
  { id: 'lantern_camp', zone: 'lamp', season: 'all', price: 0, starter: true, icon: '🏮', file: 'lantern_camp.png', ko: '캠핑 랜턴', anim: 'glow' },
  { id: 'mat_welcome', zone: 'rug', season: 'all', price: 0, starter: true, icon: '🟫', file: 'mat_welcome.png', ko: '현관 매트' },
  { id: 'rug_cream', zone: 'rug', season: 'all', price: 15, icon: '⭕', file: 'rug_cream.png', ko: '크림 원형 러그' },
  { id: 'mobile_star', zone: 'ceiling', season: 'all', price: 15, icon: '✨', file: 'mobile_star.png', ko: '별·달 모빌', anim: 'sway' },
  { id: 'frame_hanging', zone: 'wallL', season: 'all', price: 0, starter: true, icon: '🖼️', file: 'frame_hanging.png', ko: '액자 & 행잉 화분' },
  { id: 'clock_wall', zone: 'wallR', season: 'all', price: 15, icon: '🕰️', file: 'clock_wall.png', ko: '벽시계 & 선반' },
  // 확장 침대·소파·책상·로비·조명 & 아이 스케치 소품
  { id: 'bed_bunk_kids', zone: 'large', season: 'all', price: 30, icon: '🛏️', file: 'bed_bunk_kids.png', ko: '아이 2층 침대' },
  { id: 'bed_loft_desk', zone: 'large', season: 'all', price: 35, icon: '🛏️', file: 'bed_loft_desk.png', ko: '책상 벙커 침대' },
  { id: 'bed_family_king', zone: 'large', season: 'all', price: 35, icon: '🛏️', file: 'bed_family_king.png', ko: '패밀리 킹 침대' },
  { id: 'bed_canopy_day', zone: 'large', season: 'all', price: 35, icon: '🛏️', file: 'bed_canopy_day.png', ko: '캐노피 데이베드' },
  { id: 'sofa_family_l', zone: 'large', season: 'all', price: 30, icon: '🛋️', file: 'sofa_family_l.png', ko: '가족 L자 소파' },
  { id: 'sofa_cream_3', zone: 'large', season: 'all', price: 25, icon: '🛋️', file: 'sofa_cream_3.png', ko: '크림 3인 소파' },
  { id: 'bed_check_single', zone: 'large', season: 'all', price: 25, icon: '🛏️', file: 'bed_check_single.png', ko: '체크 이불 침대' },
  { id: 'armchair_sage_set', zone: 'large', season: 'all', price: 25, icon: '🪑', file: 'armchair_sage_set.png', ko: '세이지 윙백 체어' },
  { id: 'desk_walnut_study', zone: 'sub', season: 'all', price: 30, icon: '📚', file: 'desk_walnut_study.png', ko: '월넛 서재 책상' },
  { id: 'desk_gaming_dual', zone: 'sub', season: 'all', price: 35, icon: '🎮', file: 'desk_gaming_dual.png', ko: '게이밍 듀얼 책상' },
  { id: 'desk_kids_oak', zone: 'sub', season: 'all', price: 25, icon: '✏️', file: 'desk_kids_oak.png', ko: '아이용 책상' },
  { id: 'dining_table_4', zone: 'sub', season: 'all', price: 30, icon: '🍽️', file: 'dining_table_4.png', ko: '4인 원목 식탁' },
  { id: 'lobby_shoe_bench', zone: 'sub', season: 'all', price: 20, icon: '👟', file: 'lobby_shoe_bench.png', ko: '신발장 벤치' },
  { id: 'mirror_arch_floor', zone: 'sub', season: 'all', price: 20, icon: '🪞', file: 'mirror_arch_floor.png', ko: '아치 전신거울' },
  { id: 'lobby_umbrella_stand', zone: 'center', season: 'all', price: 15, icon: '☂️', file: 'lobby_umbrella_stand.png', ko: '황동 우산꽂이' },
  { id: 'hobby_headset_cat', zone: 'center', season: 'all', price: 20, icon: '🎧', file: 'hobby_headset_cat.png', ko: '고양이 귀 헤드셋' },
  { id: 'hobby_skateboard', zone: 'center', season: 'all', price: 20, icon: '🛹', file: 'hobby_skateboard.png', ko: '스케이트보드' },
  { id: 'light_chandelier', zone: 'ceiling', season: 'all', price: 30, icon: '💡', file: 'light_chandelier.png', ko: '황동 샹들리에', anim: 'glow' },
  { id: 'lamp_mushroom', zone: 'lamp', season: 'all', price: 20, icon: '🍄', file: 'lamp_mushroom.png', ko: '버섯 램프', anim: 'glow' },
  { id: 'lamp_arch_floor', zone: 'lamp', season: 'all', price: 20, icon: '🪔', file: 'lamp_arch_floor.png', ko: '아치 플로어 스탠드', anim: 'glow' },
  { id: 'lamp_candle_lantern', zone: 'lamp', season: 'all', price: 20, icon: '🕯️', file: 'lamp_candle_lantern.png', ko: '황금 촛불 랜턴', anim: 'glow' },
  { id: 'rug_jute_round', zone: 'rug', season: 'all', price: 15, icon: '⭕', file: 'rug_jute_round.png', ko: '황마 원형 러그' },
  { id: 'lobby_board', zone: 'wallR', season: 'all', price: 15, icon: '📌', file: 'lobby_board.png', ko: '로비 알림 게시판' },
  { id: 'wall_wreath_star', zone: 'wallL', season: 'all', price: 15, icon: '⭐', file: 'wall_wreath_star.png', ko: '황금 별 리스' },
  // 🌸 봄 6종
  { id: 'sn_spring_blossom_vase', zone: 'sub', season: 'spring', price: 20, icon: '🌸', file: 'sn_spring_blossom_vase.png', ko: '벚꽃 도자기 화병' },
  { id: 'sn_spring_cushion_blanket', zone: 'large', season: 'spring', price: 20, icon: '💐', file: 'sn_spring_cushion_blanket.png', ko: '잔꽃 쿠션 & 민트 담요' },
  { id: 'sn_spring_wreath', zone: 'wallL', season: 'spring', price: 15, icon: '🌼', file: 'sn_spring_wreath.png', ko: '데이지·튤립 봄 리스' },
  { id: 'sn_spring_picnic_basket', zone: 'center', season: 'spring', price: 20, icon: '🧺', file: 'sn_spring_picnic_basket.png', ko: '피크닉 라탄 바구니' },
  { id: 'sn_spring_tea_tray', zone: 'center', season: 'spring', price: 20, icon: '🫖', file: 'sn_spring_tea_tray.png', ko: '봄 티 & 스콘 트레이' },
  { id: 'sn_spring_ivy_hanging', zone: 'ceiling', season: 'spring', price: 15, icon: '🌿', file: 'sn_spring_ivy_hanging.png', ko: '흰 꽃 행잉 아이비', anim: 'sway' },
  // 🌊 여름 6종
  { id: 'sn_summer_rattan_chair', zone: 'large', season: 'summer', price: 25, icon: '🪑', file: 'sn_summer_rattan_chair.png', ko: '라탄 여름 체어' },
  { id: 'sn_summer_retro_fan', zone: 'sub', season: 'summer', price: 20, icon: '🌀', file: 'sn_summer_retro_fan.png', ko: '레트로 민트 선풍기' },
  { id: 'sn_summer_wind_chime', zone: 'ceiling', season: 'summer', price: 15, icon: '🎐', file: 'sn_summer_wind_chime.png', ko: '유리 풍경', anim: 'sway' },
  { id: 'sn_summer_lemonade_tray', zone: 'center', season: 'summer', price: 20, icon: '🍋', file: 'sn_summer_lemonade_tray.png', ko: '아이스 레모네이드' },
  { id: 'sn_summer_ocean_frame', zone: 'wallR', season: 'summer', price: 15, icon: '🌊', file: 'sn_summer_ocean_frame.png', ko: '바다 수채화 액자' },
  { id: 'sn_summer_seashell_bowl', zone: 'rug', season: 'summer', price: 15, icon: '🐚', file: 'sn_summer_seashell_bowl.png', ko: '조개 볼 & 여름 매트' },
  // 🍁 가을 6종
  { id: 'sn_autumn_blanket_cushion', zone: 'large', season: 'autumn', price: 20, icon: '🧶', file: 'sn_autumn_blanket_cushion.png', ko: '테라코타 담요 & 쿠션' },
  { id: 'sn_autumn_maple_vase', zone: 'sub', season: 'autumn', price: 20, icon: '🍁', file: 'sn_autumn_maple_vase.png', ko: '단풍·밀 도자기 화병' },
  { id: 'sn_autumn_pumpkin_tray', zone: 'center', season: 'autumn', price: 20, icon: '🎃', file: 'sn_autumn_pumpkin_tray.png', ko: '미니 호박 & 시나몬' },
  { id: 'sn_autumn_candle_warmer', zone: 'lamp', season: 'autumn', price: 20, icon: '🕯️', file: 'sn_autumn_candle_warmer.png', ko: '캔들 워머 램프', anim: 'glow' },
  { id: 'sn_autumn_leaf_garland', zone: 'wallR', season: 'autumn', price: 15, icon: '🍂', file: 'sn_autumn_leaf_garland.png', ko: '가을 낙엽 가랜드' },
  { id: 'sn_autumn_woven_rug', zone: 'rug', season: 'autumn', price: 15, icon: '🟫', file: 'sn_autumn_woven_rug.png', ko: '캐러멜 프린지 러그' },
  // ❄️ 겨울 6종
  { id: 'sn_winter_mini_tree', zone: 'sub', season: 'winter', price: 25, icon: '🎄', file: 'sn_winter_mini_tree.png', ko: '미니 크리스마스 트리', anim: 'glow' },
  { id: 'sn_winter_stove_heater', zone: 'large', season: 'winter', price: 30, icon: '🔥', file: 'sn_winter_stove_heater.png', ko: '빈티지 난로', anim: 'glow' },
  { id: 'sn_winter_fur_rug_slippers', zone: 'rug', season: 'winter', price: 20, icon: '🐑', file: 'sn_winter_fur_rug_slippers.png', ko: '양모 러그 & 실내화' },
  { id: 'sn_winter_cocoa_cushion', zone: 'center', season: 'winter', price: 20, icon: '☕', file: 'sn_winter_cocoa_cushion.png', ko: '핫초코 & 니트 쿠션' },
  { id: 'sn_winter_pine_wreath', zone: 'wallL', season: 'winter', price: 15, icon: '🎄', file: 'sn_winter_pine_wreath.png', ko: '솔방울 겨울 리스' },
  { id: 'sn_winter_star_lantern', zone: 'ceiling', season: 'winter', price: 20, icon: '🌟', file: 'sn_winter_star_lantern.png', ko: '별 종이 펜던트 조명', anim: 'glow' }
];

export const ROOF_ITEMS = [
  { id: 'rf_planter_flower', slot: 'left', price: 0, starter: true, icon: '💐', file: 'rf_planter_flower.png', ko: '수국·튤립 꽃 화분' },
  { id: 'rf_planter_veggie', slot: 'center', price: 0, starter: true, icon: '🍅', file: 'rf_planter_veggie.png', ko: '방울토마토·바질 텃밭' },
  { id: 'rf_tree_lemon', slot: 'left', price: 20, icon: '🍋', file: 'rf_tree_lemon.png', ko: '레몬나무 화분' },
  { id: 'rf_tree_olive', slot: 'right', price: 20, icon: '🫒', file: 'rf_tree_olive.png', ko: '올리브나무 화분' },
  { id: 'rf_bench_wood', slot: 'frontL', price: 20, icon: '🪑', file: 'rf_bench_wood.png', ko: '원목 정원 벤치' },
  { id: 'rf_parasol', slot: 'frontR', price: 25, icon: '⛱️', file: 'rf_parasol.png', ko: '스트라이프 파라솔' },
  { id: 'rf_fountain_birdbath', slot: 'center', price: 30, icon: '⛲', file: 'rf_fountain_birdbath.png', ko: '미니 정원 분수' },
  { id: 'rf_bird_feeder', slot: 'bird', price: 0, starter: true, icon: '🐦', file: 'rf_bird_feeder.png', ko: '새 모이통 & 새 친구들' }
];

// 실제 업로드된 4단계 연결 화분 파일명에 정확히 매칭
export const PLANT_TYPES = [
  { id: 'monstera', file: 'monstera.png', altFile: 'plant_monstera.png', ko: '몬스테라' },
  { id: 'olive', file: 'olive.png', altFile: 'plant_olive.png', ko: '올리브나무' },
  { id: 'tulip', file: 'tulip.png', altFile: 'plant_tulip.png', ko: '튤립 화분' },
  { id: 'herb', file: 'herb.png', altFile: 'plant_herb.png', ko: '허브·바질' }
];
export const PLANT_STAGES = [
  { stage: 1, icon: '🌱', ko: '새싹', need: 0 },
  { stage: 2, icon: '🌿', ko: '어린 잎', need: 3 },
  { stage: 3, icon: '🪴', ko: '풍성함', need: 7 },
  { stage: 4, icon: '🌸', ko: '만개', need: 12 }
];

export const PET_TYPES = [
  { id: 'calico_cat', file: 'cat_cushion.png', price: 0, starter: true, icon: '🐱', ko: '삼색 고양이', msg: '오늘도 내 속도로 잘 왔어. 잠깐 숨 고르자!' },
  { id: 'cheese_cat', file: 'cat_cheese.png', price: 20, icon: '🐈', ko: '치즈 고양이', msg: '포근하게 쉬어가는 시간도 건강한 습관이야.' },
  { id: 'cheese_dog', file: 'pet_dog.png', price: 20, icon: '🐶', ko: '치즈 강아지', msg: '잠깐 걸을까? 물 한 잔 마셔도 좋아!' },
  { id: 'bunny', file: 'pet_bunny.png', price: 20, icon: '🐰', ko: '작은 토끼', scaleSmall: true, msg: '책 몇 쪽 읽고 한 줄 남겨볼까?' },
  { id: 'fishbowl', file: 'pet_fish.png', price: 20, icon: '🐠', ko: '미니 어항', msg: '물결처럼 천천히 머물러도 괜찮아.' }
];

export const DEFAULT_ROUTINES_BY_FLOOR = {
  '2F': [
    { roomId: '201', label: '오늘 감사한 일 1줄 남기기', pinned: true },
    { roomId: '202', label: '책 15분 읽기 & 마음에 남은 1문장', pinned: true }
  ],
  '2F_devotion': [
    { roomId: '203', label: '오늘의 말씀 묵상 · 짧은 기도', pinned: true }
  ],
  '3F': [
    { roomId: '301', label: '가벼운 걷기 · 스트레칭 15분', pinned: true },
    { roomId: '302', label: '아침 물 한 잔 · 영양제 챙기기', pinned: false },
    { roomId: '303', label: '제시간에 눕기 · 눈 5분 휴식', pinned: false }
  ],
  '4F': [
    { roomId: '401', label: '매일 10분 구역 정리 · 1개 비우기', pinned: false },
    { roomId: '402', label: '함께한 사람에게 고마운 점 말하기', pinned: false },
    { roomId: '402', label: '생각난 사람에게 안부 연락하기', pinned: false }
  ],
  '5F': [
    { roomId: '501', label: '검색 전 5분 스스로 생각해보기', pinned: false },
    { roomId: '502', label: '배운 내용 책 덮고 내 말로 3줄 정리', pinned: false }
  ],
  '6F': [
    { roomId: '601', label: '오늘 가장 중요한 업무 1가지 끝내기', pinned: false },
    { roomId: '601', label: '퇴근 전 내일 우선순위 3줄 적기', pinned: false }
  ],
  '7F': [
    { roomId: '701', label: '오늘 소비 1분 기록하기', pinned: false },
    { roomId: '701', label: '무지출 데이 / 예산 점검', pinned: false }
  ],
  '8F': [
    { roomId: '801', label: '나를 위한 즐거운 취미 15분', pinned: false }
  ],
  'B1': [
    { roomId: 'B101', label: '영상·SNS 목표 시간 지키기', pinned: false },
    { roomId: 'B101', label: '밥 먹을 때 폰 내려놓기', pinned: false }
  ],
  'RF': [
    { roomId: 'RF1', label: '옥상 화분에 물 주고 하늘 1분 보기', pinned: false }
  ]
};

export const ROUTINE_EXAMPLES = {
  '201': ['오늘 감사한 일 1줄', '감정우체통에 마음 넣기', '5분 조용히 숨 고르기'],
  '202': ['독서 15분', '기억할 문장 1줄 적기', '책 덮고 3줄 요약'],
  '203': ['오늘 말씀 1구절 필사', '감사 기도 1분', '기도 제목 응답 돌아보기'],
  '301': ['걷기 6,000보', '스트레칭 10분', '계단 오르기'],
  '302': ['아침 따뜻한 물(음양탕)', '채소·과일 챙기기', '유산균·비타민', '디카페인 차 마시기'],
  '303': ['제시간에 잠들기', '오후 카페인 줄이기', '눈 휴식 10분'],
  '401': ['매일 10분 정리', '싱크대 비우기', '안 쓰는 물건 1개 비우기', '환기 10분'],
  '402': ['고마운 점 먼저 말하기', '생각난 사람 안부 연락', '상대 이야기 끝까지 듣기'],
  '501': ['검색 전 5분 생각하기', '질문 1개 스스로 품기'],
  '502': ['책 덮고 3줄 정리', '목차 훑고 구조 잡기', '소리 내어 5분 읽기'],
  '601': ['오늘 핵심 업무 1가지', '출근 전 할 일 3줄 정리', '반복 업무 체크'],
  '701': ['오늘 소비 기록', '무지출 데이', '고정비·구독 점검'],
  '801': ['피아노·노래 15분', '산책·등산', '영화·음악 감상', '테니스·요가', '그림·게임 즐기기'],
  'B101': ['숏폼·유튜브 줄이기', '식사 중 폰 내려놓기', '알림 정리하기'],
  'RF1': ['정원 물 주기', '새 모이 주기', '하늘 보며 기지개 켜기']
};

export const floorLabel = (id, lang = detectLang(), devotionOn = false) => {
  const f = FLOOR_MAP[id];
  if (!f) return { name: id, desc: '' };
  if (id === '2F' && devotionOn) return { name: lang === 'en' ? 'Mind & Devotion' : '마음 · 말씀', desc: lang === 'en' ? f.descEn : '감정우체통 · 책장 · 말씀/기도실' };
  return { name: lang === 'en' ? f.en : f.ko, desc: lang === 'en' ? f.descEn : f.descKo };
};
export const weatherObj = (id) => WEATHERS.find(w => w.id === id) || WEATHERS[0];
export const itemObj = (id) => DECOR_ITEMS.find(d => d.id === id) || null;
export const roofItemObj = (id) => ROOF_ITEMS.find(d => d.id === id) || null;
export const plantTypeObj = (id) => PLANT_TYPES.find(p => p.id === id) || PLANT_TYPES[0];
export const petTypeObj = (id) => PET_TYPES.find(p => p.id === id) || PET_TYPES[0];
export const getPlantStage = (water = 0) => { let cur = PLANT_STAGES[0]; for (const s of PLANT_STAGES) if (water >= s.need) cur = s; return cur; };

export function makeDefaultRoom(floorId) {
  const slots = { ceiling: null, wallL: null, wallR: null, large: null, sub: null, center: null, lamp: null, rug: null };
  if (floorId === '1F') slots.rug = { itemId: 'mat_welcome', flip: false };
  if (floorId === '2F') { slots.large = { itemId: 'bookshelf_wood', flip: false }; slots.center = { itemId: 'table_tea', flip: false }; slots.wallL = { itemId: 'frame_hanging', flip: false }; }
  if (floorId === '3F') slots.center = { itemId: 'yoga_set', flip: false };
  if (floorId === '4K') slots.center = { itemId: 'tent_kids', flip: false };
  if (floorId === '5F' || floorId === '6F') slots.sub = { itemId: 'desk_study', flip: false };
  if (floorId === 'B1') slots.lamp = { itemId: 'lantern_camp', flip: false };
  return { mood: floorId === 'B1' ? 'night_cottage' : null, slots };
}

export function buildPreset({ bundle = 'health', extraFloors = [], devotionOn = false, children = [], houseMood = 'french_wood', hobbies = ['독서', '음악감상'], readingGenres = ['essay', 'health'], fontScale = 'md', simpleMode = false } = {}) {
  const base = ['RF', '1F', '2F', '3F', 'B1'];
  if (bundle === 'study') base.push('5F', '8F');
  else if (bundle === 'balance') base.push('4F', '6F', '7F');
  const enabledFloors = Array.from(new Set([...base, ...extraFloors, ...(children.length ? ['4K'] : [])]));

  const routines = [];
  let seq = 1;
  enabledFloors.forEach(fid => {
    (DEFAULT_ROUTINES_BY_FLOOR[fid] || []).forEach(r => routines.push({ id: `rt_${fid}_${seq++}`, floorId: fid, ...r }));
    if (fid === '2F' && devotionOn) (DEFAULT_ROUTINES_BY_FLOOR['2F_devotion'] || []).forEach(r => routines.push({ id: `rt_dev_${seq++}`, floorId: '2F', ...r }));
  });

  const rooms = {};
  FLOOR_ORDER.forEach(fid => { rooms[fid] = makeDefaultRoom(fid); });

  return {
    config: {
      bundle, enabledFloors, devotionOn, children, houseMood, hobbies, readingGenres,
      fontScale, simpleMode, favFloor: '2F', bedtimeStandard: 'charge30',
      showWisdom: true, soundOn: true, onboarded: false,
      gcalEnabled: false, gcalCalendars: ['primary'], gcalWriteCalendar: 'primary',
      seenGuides: {}, lastReportKey: ''
    },
    routines,
    digitalRules: { altActions: ['종이책 5쪽', '따뜻한 차 한 잔', '창밖 밤하늘 3분', '목·어깨 스트레칭 5분'] },
    prayers: [],
    decor: {
      coins: 120, waterDrops: 4, seeds: 3, dailyEarnedCoins: 0, dailyCoinDate: '',
      claimedBoxes: {}, bonusClaims: {}, counts: {},
      unlockedItems: DECOR_ITEMS.filter(d => d.starter).map(d => d.id),
      unlockedRoof: ROOF_ITEMS.filter(d => d.starter).map(d => d.id),
      unlockedPets: ['calico_cat'],
      activePetByFloor: { '2F': 'calico_cat' },
      plants: { '2F': { type: 'monstera', water: 3 }, '3F': { type: 'olive', water: 1 } },
      rooftop: { water: 2, birdVisits: 1, slots: { left: 'rf_planter_flower', center: 'rf_planter_veggie', right: null, frontL: null, frontR: null, bird: 'rf_bird_feeder' } },
      rooms
    }
  };
}
