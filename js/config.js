export const LANG_KEY = 'layer_day_lang';
export const ASSET_BASE = './assets/items/';
export const IMG_VER = '37';
export const assetUrl = (file) => (file ? `${ASSET_BASE}${file}?v=${IMG_VER}` : '');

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

export const APP_MODES = [
  { id: 'family', ko: '우리 가족용', desc: '모든 기능 무료 · 0단계부터 시작하거나 언제든 전체 방 열기' },
  { id: 'public', ko: '체험·공개용', desc: '0단계부터 차근차근 집 넓히기 · 플러스 미리보기 표시' }
];

export const HOUSE_STAGES = [
  {
    stage: 0,
    ko: '작은 방 1칸',
    short: '0단계 · 작은 방',
    desc: '잠깐 쉬기·걱정 비우기·오늘 1가지와 화분 1개로 가볍게 시작해요.',
    unlockFloors: ['1F'],
    needTiles: 9,
    needActions: 0,
    nextTip: '방 안 먼지 9칸을 닦으면 옥상 텃밭과 방 꾸미기가 열려요!'
  },
  {
    stage: 1,
    ko: '옥상 텃밭 & 꾸미기',
    short: '1단계 · 옥상 텃밭',
    desc: '옥상 5칸 화분에서 꽃·채소를 키우고 방을 내 마음대로 꾸며요.',
    unlockFloors: ['1F', 'RF'],
    needActions: 6,
    nextTip: '쉬기·비우기·세우기를 6번 쌓으면 마음방과 밤 쉼터가 열려요!'
  },
  {
    stage: 2,
    ko: '마음방 & 밤 쉼터',
    short: '2단계 · 마음·밤',
    desc: '감사·책장·편지함과 잠들기 전 밤 쉼터가 새로 생겨요.',
    unlockFloors: ['1F', 'RF', '2F', 'B1'],
    needActions: 12,
    nextTip: '12번 기록이 쌓이면 건강방·살림방과 우리 집 전체 보기가 열려요!'
  },
  {
    stage: 3,
    ko: '건강방 & 살림방',
    short: '3단계 · 건강·살림',
    desc: '몸 돌보기(303호)·식단·살림방과 우리 집 전체 층 보기가 열려요.',
    unlockFloors: ['1F', 'RF', '2F', 'B1', '3F', '4F'],
    needActions: 20,
    nextTip: '20번 쌓이면 공부·알뜰·취미·아이방까지 우리 집이 모두 완성돼요!'
  },
  {
    stage: 4,
    ko: '모든 방 완성',
    short: '4단계 · 우리 집 완성',
    desc: '공부·알뜰·취미·아이방까지 층층일기의 모든 방이 열려 있어요.',
    unlockFloors: ['RF', '8F', '5F', '7F', '9F', '4F', '3F', '2F', '1F', 'B1'],
    needActions: 20,
    nextTip: '우리 집 모든 방이 완성되었어요! 안 쓰는 방은 설정에서 끄고 켤 수 있어요.'
  }
];

export const COZY_REST_MESSAGES = [
  '오늘은 아무것도 안 해도 괜찮은 날이에요. 따뜻한 불빛 아래서 푹 쉬어요.',
  '잠깐 멈춰 쉬는 것도 내일을 위한 소중한 시간이에요.',
  '어깨에 힘을 툭 빼고, 따뜻한 물이나 차 한 잔 천천히 마셔봐요.'
];

export const BODY_FATIGUE_PARTS = ['목', '어깨', '허리', '다리·발', '눈', '손목'];
export const BODY_RECOVERY_CHIPS = [
  { id: 'stretch', icon: '🙆', ko: '스트레칭' },
  { id: 'warm', icon: '♨️', ko: '따뜻한 찜질' },
  { id: 'foam', icon: '🧘', ko: '폼롤러 풀기' },
  { id: 'foot', icon: '🦶', ko: '족욕·발 주무르기' },
  { id: 'eye', icon: '👀', ko: '눈 감고 쉬기' },
  { id: 'posture', icon: '🪑', ko: '허리 펴고 앉기' }
];

export const AWARD_FRAMES = [
  { id: 'burgundy', ko: '버건디 월계수', bg: '#F7EFE6', border: '#7A2838', accent: '#7A2838', sub: '#6A584F', plus: false },
  { id: 'cream', ko: '크림 그림책', bg: '#FFFBF2', border: '#4A403A', accent: '#A66B36', sub: '#70635A', plus: false },
  { id: 'matcha', ko: '초록 숲길', bg: '#EFF5EE', border: '#4A6B4F', accent: '#3F5A45', sub: '#586A5B', plus: true }
];

export const AWARD_ROUNDS = [
  { id: 'r1', num: 1, title: '취향 · 문화상', ko: '재밌게 본 드라마·영화·노래·책' },
  { id: 'r2', num: 2, title: '먹거리 · 소비상', ko: '맛있던 한 끼·잘 산 물건·아까웠던 소비' },
  { id: 'r3', num: 3, title: '추억 · 장면상', ko: '좋았던 곳·기억에 남는 사진과 사람' },
  { id: 'r4', num: 4, title: '멈춤·비움·세움상', ko: '가장 잘 쉰 날·비운 걱정·나를 세운 한 줄' }
];

export const QNA_40_LIST = [
  { id: 'q01', round: 'r1', q: '가장 재미있게 본 드라마는?', award: true, autoFrom: 'hobby' },
  { id: 'q02', round: 'r1', q: '가장 재미있게 본 영화는?', award: true, autoFrom: 'hobby' },
  { id: 'q03', round: 'r1', q: '가장 많이 들었던 노래는?', award: true, autoFrom: 'hobby' },
  { id: 'q04', round: 'r1', q: '가장 인상 깊었던 책은?', award: true, autoFrom: 'book' },
  { id: 'q05', round: 'r1', q: '마음에 오래 남은 대사나 한 문장은?', autoFrom: 'bookQuote' },
  { id: 'q06', round: 'r1', q: '새로 알게 되어 좋았던 취미나 놀이 활동은?', autoFrom: 'hobby' },
  { id: 'q07', round: 'r1', q: '자주 찾아본 영상이나 채널이 있다면?' },
  { id: 'q08', round: 'r1', q: '나를 웃게 해 준 재미있는 이야기는?' },
  { id: 'q09', round: 'r1', q: '다시 보고 싶거나 다시 읽고 싶은 작품은?' },
  { id: 'q10', round: 'r1', q: '요즘 내가 가장 좋아하는 색이나 분위기는?' },

  { id: 'q11', round: 'r2', q: '가장 맛있게 먹었던 한 끼는?', award: true, autoFrom: 'meal' },
  { id: 'q12', round: 'r2', q: '가장 비싸게 먹었던 한 끼는?', award: true, autoFrom: 'expense' },
  { id: 'q13', round: 'r2', q: '가장 잘 산 물건은?', award: true, autoFrom: 'expenseGood' },
  { id: 'q14', round: 'r2', q: '가장 돈이 아까웠던 소비는?', award: true, autoFrom: 'expenseMeh' },
  { id: 'q15', round: 'r2', q: '자주 마셨던 최애 음료나 차는?', autoFrom: 'drink' },
  { id: 'q16', round: 'r2', q: '집에서 만들어 먹어 뿌듯했던 음식은?', autoFrom: 'meal' },
  { id: 'q17', round: 'r2', q: '버리거나 비워서 속이 시원했던 물건은?', autoFrom: 'declutter' },
  { id: 'q18', round: 'r2', q: '누군가에게 받아서 참 고마웠던 선물은?' },
  { id: 'q19', round: 'r2', q: '누군가에게 건네서 뿌듯했던 선물은?' },
  { id: 'q20', round: 'r2', q: '돈 쓰지 않고도 참 행복했던 순간은?' },

  { id: 'q21', round: 'r3', q: '가장 좋았던 여행지나 나들이 장소는?', award: true },
  { id: 'q22', round: 'r3', q: '가장 기억에 남는 사진이나 장면은?', award: true },
  { id: 'q23', round: 'r3', q: '가장 자주 머물렀던 편안한 공간은?' },
  { id: 'q24', round: 'r3', q: '가장 고마웠던 사람은 누구인가요?' },
  { id: 'q25', round: 'r3', q: '가족이나 친구와 나눈 대화 중 기억에 남는 말은?' },
  { id: 'q26', round: 'r3', q: '계절이 바뀌는 걸 느꼈던 예쁜 날씨는?' },
  { id: 'q27', round: 'r3', q: '예상 밖으로 기분 좋았던 작은 행운은?' },
  { id: 'q28', round: 'r3', q: '가장 크게 웃었던 순간은 언제인가요?' },
  { id: 'q29', round: 'r3', q: '조금 힘들었지만 잘 견뎌낸 순간은?' },
  { id: 'q30', round: 'r3', q: '다시 돌아가 하루만 보내고 싶은 날이 있다면?' },

  { id: 'q31', round: 'r4', q: '가장 잘 멈추고 푹 쉬었던 날은?', award: true },
  { id: 'q32', round: 'r4', q: '시원하게 털어내고 비운 걱정은?', award: true, autoFrom: 'clear' },
  { id: 'q33', round: 'r4', q: '나를 다시 일으켜 세워 준 한 문장은?', award: true, autoFrom: 'gratitude' },
  { id: 'q34', round: 'r4', q: '몸이 가벼워졌던 나만의 건강 습관은?' },
  { id: 'q35', round: 'r4', q: '작지만 꾸준히 지켜서 뿌듯한 습관은?' },
  { id: 'q36', round: 'r4', q: '내가 전보다 조금 더 단단해진 점은?' },
  { id: 'q37', round: 'r4', q: '지금의 나에게 해 주고 싶은 칭찬 한 마디는?' },
  { id: 'q38', round: 'r4', q: '내년에 꼭 가볍게 비워내고 싶은 습관은?' },
  { id: 'q39', round: 'r4', q: '2027년에 꼭 해 보고 싶은 작은 소원은?' },
  { id: 'q40', round: 'r4', q: '나의 하루에 어울리는 따뜻한 제목을 붙인다면?' }
];

export const FONT_OPTIONS = [
  { id: 'dodum', ko: '포근한 고운돋움', desc: '동글고 따뜻한 추천 돋움체' },
  { id: 'batang', ko: '따뜻한 고운바탕', desc: '단정한 책·일기 느낌 명조체' },
  { id: 'sunflower', ko: '산뜻한 해바라기체', desc: '깔끔하고 편안한 가독성 글씨체' },
  { id: 'poor', ko: '귀여운 동화체', desc: '또박또박 읽히는 아기자기한 글씨체' }
];

export const FLOOR_ORDER = ['RF', '8F', '5F', '7F', '9F', '4F', '3F', '2F', '1F', 'B1'];
const STACK_BOTTOM_TO_TOP = ['1F', '2F', '3F', '4F', '9F', '7F', '5F', '8F'];

export const isAlwaysOnFloor = (id) => ['RF', '1F', '2F', '3F', 'B1'].includes(id);

export function getDisplayFloorNum(id, enabledFloors = FLOOR_ORDER) {
  if (id === 'RF') return 'RF';
  if (id === 'B1') return 'B1';
  const enabledSet = new Set([...(enabledFloors || []), 'RF', '1F', '2F', '3F', 'B1']);
  const activeStack = STACK_BOTTOM_TO_TOP.filter((fid) => enabledSet.has(fid));
  const idx = activeStack.indexOf(id);
  return idx >= 0 ? `${idx + 1}F` : id;
}

export function getRoomPrefix(id, enabledFloors = FLOOR_ORDER) {
  const d = getDisplayFloorNum(id, enabledFloors);
  if (d === 'RF' || d === 'B1') return d;
  return String(parseInt(d, 10) || 1);
}

export const FLOORS = [
  { id: 'RF', icon: '🌻', badge: 'badge_sunflower.png', roomImg: 'roof_bg.png', altRoomImg: 'room_rf_rooftop.png', mascot: 'mascot_cheung_cheer.png', mascotMsg: '씨앗을 텃밭 안으로 끌어 놓거나 톡 눌러 심어봐! 물을 주면 쑥쑥 자라고, 새 친구도 놀러 와!', accent: '#5E7A61', alwaysOn: true, ko: '옥상 텃밭', en: 'Rooftop Garden', descKo: '5칸 화분 키우기 & 새 친구 방문', descEn: 'Living garden & birds', tipKo: '화분 안에 꽃·채소 씨앗을 심고 물과 햇살로 키워 수확해 보세요!', actKo: '화분에 씨앗 심기 · 물 주기 · 새 모이', rewKo: '꽃·열매 수확(+20✦) & 새 방문(+10✦)' },
  { id: '8F', icon: '🎈', badge: 'badge_balloon.png', roomImg: 'room_8f_hobby.png', mascot: 'mascot_cheung_cheer.png', mascotMsg: '취미 카페에 어서 와! 오늘 뭐 할지 고민되면 뽑기를 누르고, 음료 한 잔과 가볍게 즐겨봐.', accent: '#B86E79', alwaysOn: false, ko: '취미방', en: 'Hobby Cafe', descKo: '취미 카페 · 뽑기 · 오늘의 취미 한 잔', descEn: 'Hobby cafe & log', tipKo: '잘하려고 애쓰지 않고 온전히 즐거운 시간을 카페처럼 즐겨요.', actKo: '취미 1개 체크 또는 오늘의 한 잔 기록', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '5F', icon: '🐰', badge: 'badge_rabbit.png', roomImg: 'room_5f_study.png', altRoomImg: 'room_6f_work.png', mascot: 'mascot_cheung_elev.png', mascotMsg: '궁금한 주제를 하나 고르고, 5분 생각한 뒤 책 덮고 내 말로 3줄만 적어봐!', accent: '#4A6984', alwaysOn: false, ko: '공부·배움방', en: 'Study Room', descKo: '스스로 배우기 · 책 덮고 3줄 · 학습 계획', descEn: 'Self-study & deep learning', tipKo: '일상 속 궁금증에서 배움을 시작하고, 즐거운 주제는 취미방으로 보내보세요.', actKo: '질문 품기 또는 책 덮고 3줄 적기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '7F', icon: '🪐', badge: 'badge_saturn.png', roomImg: 'room_7f_money.png', mascot: 'mascot_cheung_wink.png', mascotMsg: '분류를 누르고 금액만 3초 톡! 원하는 분류도 직접 추가할 수 있어. 우편함에서 소비 흐름을 알려줄게.', accent: '#5A7696', alwaysOn: false, ko: '알뜰방', en: 'Budget Room', descKo: '3초 가계부 & 소비 흐름 보기', descEn: 'Quick expense log', tipKo: '분류를 누르고 금액만 적으면 이번 달 소비 흐름을 쉽게 보여줘요.', actKo: '오늘 쓴 돈 1건 적기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '9F', icon: '🧒', badge: 'floor_icon_kids.png', roomImg: 'room_9f_kids.png', mascot: 'mascot_cheung_letter.png', mascotMsg: '아이 방 제목을 톡 눌러 펼치고, 함께 책 읽고 질문 하나를 나눠봐! 아이가 선생님처럼 설명하면 더 잘 기억해.', accent: '#C97B63', alwaysOn: false, ko: '아이방', en: 'Kids Room', descKo: '4가지 도장 · 책 읽기 · 생각 질문 나누기', descEn: 'Kids reading & talk', tipKo: '책 읽기·새 낱말·생각 질문·자기 말로 설명하기로 즐겁게 자라요.', actKo: '책 읽기 또는 질문 1줄', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '4F', icon: '🧤', badge: 'badge_mitten.png', roomImg: 'room_4f_home.png', mascot: 'mascot_cheung_wink.png', mascotMsg: '오늘 할 집안일만 가볍게 체크하고, 서랍이나 옷장 한 칸만 비우기 안내를 참고해 봐!', accent: '#8A6A3E', alwaysOn: false, ko: '살림방', en: 'Home Room', descKo: '오늘 집안일 · 구역별 정리·비우기 · 살림 팁', descEn: 'Chores & declutter guide', tipKo: '매일 하는 집안일과 구역별 정리·비우기를 나누어 부담 없이 챙겨요.', actKo: '집안일 1개 또는 한 칸 정리 체크', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '3F', icon: '🐻', badge: 'badge_bear.png', roomImg: 'room_3f_health.png', mascot: 'mascot_cheung_cheer.png', mascotMsg: '따로 운동 시간 내기 힘들 땐 1분 틈새 운동만 해봐! 303호에서 뻐근한 몸 돌보기도 챙길 수 있어.', accent: '#5D7A64', alwaysOn: true, ko: '건강방', en: 'Health Room', descKo: '걷기·틈새 운동 · 식단 분석 · 303호 몸 돌보기', descEn: 'Workout, meals & recovery', tipKo: '생활 속 1분 움직임과 균형 잡힌 한 끼, 뻐근한 부위 풀기로 몸을 돌봐요.', actKo: '걷기·식단 또는 303호 몸 돌보기', rewKo: '💧 물방울 + ✦ 코인' },
  { id: '2F', icon: '🩷', badge: 'nav_mind.png', roomImg: 'room_2f_mind.png', mascot: 'mascot_cheung_letter.png', mascotMsg: '감사 1줄과 편지함으로 마음을 가볍게 비우고, 책장에서 제목이나 작가로 책을 찾아 꽂아봐!', accent: '#4A5D4E', alwaysOn: true, ko: '마음방', en: 'Mind Room', descKo: '마음 기록·감사 · 책 1문장 · 책장 · 말씀', descEn: 'Mind, gratitude & books', tipKo: '감사 한 줄과 가벼운 일상 질문, 그리고 책 1문장으로 마음을 채워요.', actKo: '감사 1줄 또는 책 1문장 남기기', rewKo: '✦ 코인 + 💧 물방울' },
  { id: '1F', icon: '🏠', badge: 'floor_icon_lobby.png', roomImg: 'room_1f_lobby.png', mascot: 'mascot_cheung_wink.png', mascotMsg: '잠깐 쉬고, 걱정을 비우고, 오늘 1가지를 세워봐! 쌓일수록 우리 집이 한 층씩 넓어져.', accent: '#3F5A45', alwaysOn: true, ko: '내 집 로비', en: 'My Home', descKo: '멈춤·비움·세움 · 일정 · 우리 집 전체 보기', descEn: 'Rest, clear, build & home', tipKo: '부담 없이 쉬고 비우며 하루 1가지를 챙기는 우리 집 첫 화면이에요.', actKo: '쉬기 · 비우기 · 오늘 1가지 기록', rewKo: '🕯️ 온기 + 💧 물 + 🎁 선물' },
  { id: 'B1', icon: '🌙', badge: 'wx_night.png', roomImg: 'room_b1_night.png', mascot: 'mascot_cheung_letter.png', mascotMsg: '오늘 하루도 참 애썼어. 따뜻한 한 줄 읽고 폰을 내려놓아 푹 쉬어가자!', accent: '#4F5D73', alwaysOn: true, ko: '밤 쉼터', en: 'Night Rest', descKo: '잠자기 전 쉼 · 꿀잠 · 폰 내려놓기 · 오늘의 한 줄', descEn: 'Bedtime & daily quote', tipKo: '조용한 밤, 좋은 글 한 줄 읽고 폰을 내려놓아 푹 쉬세요.', actKo: '정해둔 대로 폰 내려놓기', rewKo: '🕯️ 온기 + ✦ 코인 + 💧 물' }
];
export const FLOOR_MAP = Object.fromEntries(FLOORS.map((f) => [f.id, f]));

export const ROOF_PLOTS = [
  { idx: 0, label: '왼쪽 텃밭', left: 13, bottom: 45 },
  { idx: 1, label: '가운데 왼쪽', left: 34.5, bottom: 56 },
  { idx: 2, label: '중앙 화분', left: 50, bottom: 56 },
  { idx: 3, label: '가운데 오른쪽', left: 65.5, bottom: 56 },
  { idx: 4, label: '오른쪽 텃밭', left: 87, bottom: 45 }
];

export const ROOF_PLANTS = [
  { id: 'tomato', ko: '방울토마토', icon: '🍅', stages: ['🫘', '🌱', '🌿', '🍅'], stageNames: ['씨앗', '새싹', '잎 무성', '빨간 열매!'], harvestCoins: 20, desc: '햇살 받고 달콤하게 익는 텃밭 토마토' },
  { id: 'tulip', ko: '튤립 꽃밭', icon: '🌷', stages: ['🌰', '🌱', '🌿', '🌷'], stageNames: ['구근', '새싹', '꽃봉오리', '튤립 만개!'], harvestCoins: 20, desc: '알록달록 봄빛을 부르는 튤립' },
  { id: 'basil', ko: '바질·허브', icon: '🌿', stages: ['🫘', '🌱', '🪴', '🌿'], stageNames: ['씨앗', '새싹', '어린 잎', '향긋한 허브!'], harvestCoins: 18, desc: '요리에 바로 따 쓰는 향긋한 바질' },
  { id: 'sunflower', ko: '해바라기', icon: '🌻', stages: ['🫘', '🌱', '🌿', '🌻'], stageNames: ['씨앗', '새싹', '쑥쑥 성장', '해바라기 활짝!'], harvestCoins: 22, desc: '옥상에 햇살을 모아주는 해바라기' },
  { id: 'hydrangea', ko: '수국 꽃화분', icon: '💐', stages: ['🌰', '🌱', '🌿', '💐'], stageNames: ['새 뿌리', '새싹', '꽃망울', '풍성한 수국!'], harvestCoins: 22, desc: '몽글몽글 탐스럽게 피는 수국' },
  { id: 'lemon', ko: '미니 레몬나무', icon: '🍋', stages: ['🫘', '🌱', '🌳', '🍋'], stageNames: ['씨앗', '묘목', '초록 나무', '노란 레몬 주렁!'], harvestCoins: 25, desc: '상큼한 레몬이 열리는 미니 나무' },
  { id: 'strawberry', ko: '달콤 딸기', icon: '🍓', stages: ['🫘', '🌱', '🌼', '🍓'], stageNames: ['씨앗', '새싹', '하얀 꽃', '딸기 수확!'], harvestCoins: 20, desc: '하얀 꽃 뒤로 빨간 딸기가 열려요' }
];
export const roofPlantObj = (id) => ROOF_PLANTS.find((p) => p.id === id) || ROOF_PLANTS[0];

export const REFLECTION_CATS = [
  { id: 'all', ko: '전체' },
  { id: 'smile', ko: '😊 소소한 기쁨' },
  { id: 'me', ko: '🩷 다정한 나' },
  { id: 'day', ko: '☕ 오늘의 장면' }
];

export const SELF_REFLECTION_PROMPTS = [
  { id: 'rf_s1', cat: 'smile', q: '오늘 나를 살짝 웃게 만든 작은 순간은 무엇이었나요?' },
  { id: 'rf_s2', cat: 'smile', q: '오늘 먹거나 마신 것 중 가장 맛있었던 것은 무엇인가요?' },
  { id: 'rf_s3', cat: 'smile', q: '오늘 들은 말이나 본 풍경 중 기분 좋았던 한 장면은요?' },
  { id: 'rf_s4', cat: 'smile', q: '요즘 사소하지만 자꾸 손이 가는 좋아하는 것이 있나요?' },
  { id: 'rf_m1', cat: 'me', q: '오늘 하루 애쓴 나에게 건네고 싶은 칭찬 한 마디는?' },
  { id: 'rf_m2', cat: 'me', q: '지금 딱 15분의 여유가 생긴다면 가장 하고 싶은 일은요?' },
  { id: 'rf_m3', cat: 'me', q: '오늘 내 기분을 날씨나 음료에 비유한다면 어떤 느낌인가요?' },
  { id: 'rf_m4', cat: 'me', q: '내일 아침 조금 더 기분 좋게 일어나기 위해 지금 내려놓을 한 가지는?' },
  { id: 'rf_d1', cat: 'day', q: '오늘 가장 고마웠던 사람이나 순간을 하나만 떠올려 본다면요?' },
  { id: 'rf_d2', cat: 'day', q: '오늘 하루를 사진 한 장으로 남긴다면 어떤 장면을 찍고 싶나요?' },
  { id: 'rf_d3', cat: 'day', q: '오늘 예상보다 잘 넘겼거나 다행이었던 일이 있었나요?' },
  { id: 'rf_d4', cat: 'day', q: '오늘 하루에 어울리는 귀여운 제목을 붙여 본다면?' }
];

export const MICRO_WORKOUTS = [
  { id: 'mw_stairs', icon: '🪜', ko: '계단 2~3층 오르기', cat: '이동' },
  { id: 'mw_heel', icon: '🦶', ko: '양치하며 까치발 20회', cat: '집안' },
  { id: 'mw_stretch', icon: '🙆', ko: '목·어깨 기지개 1분', cat: '집안' },
  { id: 'mw_squat', icon: '🦵', ko: '물 끓는 동안 스쿼트 10회', cat: '집안' },
  { id: 'mw_walk10', icon: '🚶', ko: '식후 10분 동네 산책', cat: '이동' },
  { id: 'mw_stop', icon: '🚌', ko: '한 정거장 먼저 내려 걷기', cat: '이동' },
  { id: 'mw_wall', icon: '💪', ko: '벽 짚고 팔굽혀펴기 10회', cat: '집안' },
  { id: 'mw_march', icon: '🏃', ko: '제자리 걷기 5분', cat: '집안' }
];

export const MEAL_RECOMMENDATIONS = [
  { id: 'light', icon: '🥗', ko: '가벼운 날', meals: ['아침: 그릭요거트·사과·견과류 한 줌', '점심: 닭가슴살·달걀 샐러드 + 현미주먹밥', '저녁: 두부구이·데친 브로콜리·미역국'] },
  { id: 'hearty', icon: '🍚', ko: '든든한 날', meals: ['아침: 잡곡밥 + 달걀후라이 + 나물 반찬', '점심: 보쌈·불고기 쌈밥 (채소 듬뿍)', '저녁: 생선구이 + 된장찌개 + 시금치나물'] },
  { id: 'lowsugar', icon: '🍵', ko: '저당·저염', meals: ['아침: 양배추·당근·사과 주스 + 삶은 달걀 2개', '점심: 현미밥 반 공기 + 버섯들깨탕 + 나물', '저녁: 샤브샤브(채소·소고기·두부) + 따뜻한 차'] }
];

export const MEAL_TAGS = [
  { id: 'veg', icon: '🥦', ko: '채소·과일' },
  { id: 'protein', icon: '🥚', ko: '단백질' },
  { id: 'grain', icon: '🍚', ko: '통곡물·밥' },
  { id: 'water', icon: '🍵', ko: '물·허브차' },
  { id: 'carb', icon: '🍞', ko: '면·빵' },
  { id: 'sweet', icon: '🍰', ko: '단 음식·야식' }
];

export const CHORE_CATS = [
  { id: 'floor', icon: '🧹', ko: '바닥·먼지', items: ['청소기 돌리기', '물걸레질', '선반·가구 먼지 닦기'] },
  { id: 'kitchen', icon: '🍽️', ko: '주방·배출', items: ['설거지 끝내기', '싱크대 물기·거름망 정리', '식탁·조리대 닦기', '분리수거·음식물 비우기'] },
  { id: 'laundry', icon: '🧺', ko: '빨래', items: ['세탁기 돌리기', '빨래 널기·건조기', '빨래 개서 제자리 두기'] },
  { id: 'bath', icon: '🪟', ko: '욕실·환기', items: ['아침 10분 맞바람 환기', '화장실 세면대·거울 닦기', '수건·욕실 매트 갈기'] }
];

export const DECLUTTER_ZONES = [
  { id: 'closet', icon: '👕', ko: '옷장 · 드레스룸', method: '① 1년 안 입은 옷부터 비우기 → ② 계절·종류별 묶기 → ③ 한눈에 보이는 세로 수납', tools: '논슬립 통일 옷걸이 · 리빙박스 · 서랍 칸막이 · 계절 압축팩' },
  { id: 'kitchen_drawer', icon: '🍽️', ko: '주방 서랍 · 냉장고', method: '① 유통기한 지난 소스·식품 비우기 → ② 자주 쓰는 도구는 손 닿는 곳에 → ③ 빨리 먹을 재료는 앞쪽 바구니', tools: '확장형 서랍 칸막이 · 투명 밀폐용기 · 회전 트레이 · 네임택 라벨' },
  { id: 'living_drawer', icon: '🗄️', ko: '거실 · 서랍장', method: '① 서랍 80%만 채워 여백 남기기 → ② 서류·약·충전기·문구류 끼리끼리 묶기 → ③ 안 쓰는 전선·영수증 버리기', tools: '서랍 정리함 · A4 파일박스 · 전선 정리함 · 투명 파우치' },
  { id: 'entry', icon: '👟', ko: '현관 · 신발장', method: '① 바닥에는 자주 신는 신발 1~2켤레만 → ② 계절 지난 신발은 위칸 보관 → ③ 택배 칼·열쇠 제자리 두기', tools: '2단 신발 정리대 · 자석 열쇠걸이 · 소품 트레이 · 제습제' },
  { id: 'bath_laundry', icon: '🛁', ko: '욕실 · 세탁실', method: '① 다 쓴 샘플·낡은 수건 비우기 → ② 바닥 물건 띄워 물때 막기 → ③ 세제·리필류 한 칸에 모으기', tools: '벽 선반 · 물기 제거기 · 세제 소분통 · 틈새 선반' },
  { id: 'kids_shelf', icon: '🧸', ko: '아이방 · 책장', method: '① 아이 눈높이 칸에 자주 읽는 책·교구 두기 → ② 장난감은 종류별 한 바구니씩 → ③ 망가진 부품·안 보는 책 정리', tools: '오픈형 수납 바구니 · 3단 카트 · 이름표 스티커 · 북엔드' }
];

export const STUDY_FIELDS = [
  { id: 'human', icon: '🏛️', ko: '인문·철학', hobbies: ['카페 가서 책 읽기', '필사·일기 쓰기'] },
  { id: 'lang', icon: '✍️', ko: '언어·글쓰기', hobbies: ['필사·일기 쓰기', '노래·작곡'] },
  { id: 'art', icon: '🎨', ko: '예술·음악', hobbies: ['피아노 연주', '그림·일러스트', '전시·공연'] },
  { id: 'science', icon: '🌿', ko: '과학·자연', hobbies: ['식물 가꾸기', '산책·동네 마실'] },
  { id: 'history', icon: '🗺️', ko: '역사·세계', hobbies: ['전시·공연', '사진 찍기'] },
  { id: 'life', icon: '🍳', ko: '실용·생활', hobbies: ['요리·베이킹', '만들기·공예', '뜨개질'] },
  { id: 'mind', icon: '🧠', ko: '심리·관계', hobbies: ['영화·드라마', '보드게임'] },
  { id: 'econ', icon: '📊', ko: '경제·사회', hobbies: ['카페 가서 책 읽기', '산책·동네 마실'] }
];

export const STUDY_TOPIC_IDEAS = [
  '뉴스에서 스쳐 지나간 낯선 단어 1개 찾아보기',
  '내가 잘 안다고 생각한 내용을 초등학생 눈높이로 설명해 보기',
  '관심 있는 분야의 새로운 글 1편 찾아 읽기',
  '좋아하는 노래·영화·그림이 만들어진 이야기 찾아보기',
  '평소 자주 쓰는 물건이 왜 이렇게 생겼는지 궁금해하기',
  '책 목차만 훑고 내가 궁금한 질문 3개 먼저 적어보기'
];

export const KID_HAVRUTA_CHIPS = [
  '주인공은 왜 그런 선택을 했을까?',
  '네가 주인공이라면 어떻게 했을까?',
  '오늘 제일 신기하거나 궁금했던 일은?',
  '이 이야기를 친구에게 3문장으로 들려준다면?'
];

export const HOBBY_CAFE_DRINKS = ['☕ 따뜻한 커피', '🍵 허브차·녹차', '🍋 에이드·주스', '🥛 라떼·코코아', '💧 시원한 물'];

export const HOBBY_LIST = [
  '카페 가서 책 읽기', '하고 싶은 거 하기', '산책·동네 마실', '필사·일기 쓰기', '음악 감상',
  '피아노 연주', '기타·악기', '노래·작곡', '그림·일러스트', '만들기·공예',
  '뜨개질', '사진 찍기', '영화·드라마', '전시·공연', '요리·베이킹',
  '등산', '러닝', '수영', '필라테스', '요가',
  '홈트', '댄스', '테니스', '자전거', '식물 가꾸기',
  '보드게임', '게임', '야구·스포츠'
];

export const GOAL_BUCKET_TEMPLATES = [
  { id: 'gb_1', cat: '버킷리스트', title: '조용한 카페에서 책 한 권 완독하기', milestones: ['읽고 싶은 책 1권 고르기', '분위기 좋은 카페 2곳 저장', '주말 2시간 앉아 끝까지 읽기'] },
  { id: 'gb_2', cat: '여행', title: '1박 2일 힐링 여행 떠나기', milestones: ['여행지·날짜·예산 정하기', '숙소·교통 예약 완료', '맛집·동선 정리 & 짐 챙기기'] },
  { id: 'gb_3', cat: '성장 목표', title: '시험·자격증 1회독 완주하기', milestones: ['과목·목차별 분량 나누기', '주 4일 고정 공부 시간 확보', '오답·3줄 요약 노트 완성'] },
  { id: 'gb_4', cat: '프로젝트', title: '우리 집 가장 아늑한 휴식 코너 만들기', milestones: ['안 쓰는 물건 5개 비우기', '조명·러그·화분 조합 고르기', '저녁 15분 휴식 습관 연결'] }
];

export const HOUSE_MOODS = [
  { id: 'french_wood', ko: '햇살 입체 우드', en: 'French Wood', desc: '아치 창문 · 따뜻한 나무 마루', tint: 'rgba(255,248,230,0.04)', wall: '#FAF6EE', floor: '#C49A67', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' },
  { id: 'modern_white', ko: '밝은 화이트 우드', en: 'Minimal White', desc: '깨끗한 밝은 벽 · 포근한 빛', tint: 'rgba(255,255,255,0.18)', wall: '#FCFBF8', floor: '#DECBA9', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' },
  { id: 'cozy_plant', ko: '초록 식물방', en: 'Planterior', desc: '연한 풀빛 · 싱그러운 채광', tint: 'rgba(182,222,186,0.14)', wall: '#EAF2E9', floor: '#BFA074', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' },
  { id: 'night_cottage', ko: '따뜻한 밤 조명방', en: 'Night Cottage', desc: '은은한 노란 불빛 · 아늑한 밤', tint: 'rgba(34,32,64,0.22)', wall: '#2B3447', floor: '#7D5B39', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' }
];

export const HOME_TIP_CATS = [
  { id: 'clean', icon: '🧹', ko: '청소' },
  { id: 'tidy', icon: '🧺', ko: '정리·수납' },
  { id: 'interior', icon: '🛋️', ko: '가구 배치' },
  { id: 'life', icon: '💡', ko: '살림 팁' }
];

export const DEFAULT_HOME_TIPS = [
  { id: 'ht_1', cat: 'clean', text: '싱크대는 밤에 세제 거품 한 번만 내고 물기 닦아 두면 다음 날 아침이 훨씬 상쾌해요.', fav: false },
  { id: 'ht_2', cat: 'clean', text: '물때·유리창은 과탄산소다나 구연산을 묽게 탄 물을 뿌려 닦으면 깔끔해요.', fav: false },
  { id: 'ht_3', cat: 'clean', text: '하루 10분 타이머를 켜고 눈에 보이는 한 구역만 치우면 부담 없이 꾸준히 유지돼요.', fav: false },
  { id: 'ht_4', cat: 'tidy', text: '자주 쓰는 물건은 눈높이~허리 높이에, 계절 물건은 맨 위·맨 아래로 보내요.', fav: false },
  { id: 'ht_5', cat: 'tidy', text: '새 물건이 하나 들어오면 1년 넘게 안 쓴 물건 하나를 비우는 규칙을 지켜보세요.', fav: false },
  { id: 'ht_6', cat: 'tidy', text: '바구니를 80%만 채우고 20% 빈 공간을 남겨두면 다시 넣기 편해 어질러지지 않아요.', fav: false },
  { id: 'ht_7', cat: 'interior', text: '방의 가장 큰 가구(침대·소파·책장)를 창문과 반대 벽에 두면 동선이 넓고 아늑해져요.', fav: false },
  { id: 'ht_8', cat: 'interior', text: '바닥이 많이 보일수록 집이 넓어 보여요. 바닥 위 잔짐은 수납함이나 선반으로 올려 보세요.', fav: false },
  { id: 'ht_9', cat: 'interior', text: '집 색상은 바탕(밝은 톤 70%) · 나무/가구(25%) · 포인트(5%)로 맞추면 편안해요.', fav: false },
  { id: 'ht_10', cat: 'life', text: '아침에 일어나자마자 창문을 10분만 열어 맞바람 환기를 하면 공기가 금방 좋아져요.', fav: false },
  { id: 'ht_11', cat: 'life', text: '빨래 색이 섞였을 때는 말리기 전에 찬물에 헹군 뒤 과탄산소다 온수에 담가 보세요.', fav: false },
  { id: 'ht_12', cat: 'life', text: '냉장고는 빨리 먹을 재료를 앞쪽 바구니에 모아두면 버리는 게 줄어요.', fav: false }
];

export const READING_GENRES = [
  { id: 'essay', ko: '에세이 · 심리', rec: ['쇼펜하우어 인생수업', '달러구트 꿈 백화점'] },
  { id: 'human', ko: '인문 · 철학', rec: ['사피엔스', '자유론', '데미안'] },
  { id: 'health', ko: '건강 · 습관', rec: ['원씽', '아주 작은 습관의 힘'] },
  { id: 'money', ko: '경제 · 살림', rec: ['돈의 심리학', '작은 습관의 힘'] },
  { id: 'novel', ko: '소설 · 문학', rec: ['어린왕자', '토지', '전쟁과 평화'] },
  { id: 'parent', ko: '자녀교육 · 대화', rec: ['초등읽기 독립의 힘', '공부머리 독서법'] },
  { id: 'study', ko: '공부법 · 몰입', rec: ['몰입 확장판', '완전학습바이블'] }
];

export function computePersonality(cfg) {
  const fs = cfg.enabledFloors || [];
  if (fs.includes('9F')) return { code: '포근 가족형', desc: '집의 온기와 가족의 하루를 다정하게 가꾸는 타입' };
  if (fs.includes('5F')) return { code: '차분한 몰입형', desc: '생각을 깊게 품고 차근차근 배워가는 타입' };
  if (fs.includes('8F')) return { code: '햇살 취미형', desc: '좋아하는 것 속에서 나만의 속도를 지키는 타입' };
  return { code: '건강한 균형형', desc: '몸·마음·쉼의 리듬을 차곡차곡 쌓는 타입' };
}

export const BEDTIME_STANDARDS = [
  { id: 'charge30', ko: '잠들기 30분 전 충전기에 꽂아두기', en: 'Plug phone 30m before bed' },
  { id: 'outside', ko: '침대 밖(거실·책상)에 두고 눕기', en: 'Keep phone outside bed' },
  { id: 'mode_off', ko: '취침 모드 켜고 영상·SNS 안 열기', en: 'Sleep mode & no feeds' }
];

export const SLOW_THINKING_CHIPS = [
  { tag: '이유', text: '이 내용은 왜 생겼을까? 가장 중요한 한 가지만 꼽는다면?' },
  { tag: '예외', text: '이 규칙이 잘 안 맞는 경우는 언제일까?' },
  { tag: '중요도', text: '지금 당장 안 해도 되는 일은 무엇일까?' },
  { tag: '한 달 뒤', text: '한 달 뒤에 돌아봐도 똑같이 중요할까?' },
  { tag: '쉬운 말', text: '어려운 말 다 빼고 초등학생에게 설명한다면?' }
];

export const EMOTION_STAMPS = [
  { id: 'joy', icon: '😊', ko: '기쁨', reply: '오늘 환하게 웃은 순간을 꼭 기억해 둘게! 정말 잘 보냈어.' },
  { id: 'calm', icon: '😌', ko: '평온', reply: '잔잔하고 편안한 하루였구나. 이 고요함이 내일까지 이어지길!' },
  { id: 'grateful', icon: '🥹', ko: '감사', reply: '고마움을 알아채는 마음이 참 따뜻해. 우편함에 곱게 담아둘게.' },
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
  { id: 'study', icon: '📖', ko: '읽기·생각', cls: 'pill-blue', ex: '매일 책 읽기 15분 · 새 낱말 나누기' },
  { id: 'art', icon: '🎨', ko: '예체능·손놀이', cls: 'pill-amber', ex: '피아노 · 그림 · 체육 · 만들기' },
  { id: 'heart', icon: '💛', ko: '마음 대화', cls: 'pill-accent', ex: '눈 맞추고 대화 · 꼭 안아주기 · 칭찬' }
];

export const WISDOM_LOCATIONS = [
  { id: 'B1', ko: '밤 쉼터 (추천·가장 차분함)' },
  { id: 'RF', ko: '옥상 텃밭' },
  { id: '2F', ko: '마음방' },
  { id: '1F', ko: '내 집 로비' },
  { id: 'off', ko: '숨기기' }
];

export const WISDOM_QUOTES = {
  common: [
    { ko: '매일의 작은 습관이 결국 나를 어디로 데려갈지 결정한다.', src: '아주 작은 습관의 힘' },
    { ko: '오늘 쓰러뜨릴 첫 번째 도미노 하나만 고르면 하루가 훨씬 가벼워진다.', src: '원씽' },
    { ko: '천천히 자라는 것을 두려워하지 말고, 멈춰 서는 것만 두려워하라.', src: '오래된 지혜' },
    { ko: '나만의 속도에 맞추어 살아가도록 나를 내버려 두라.', src: '느리게 산다는 것' },
    { ko: '휴식은 게으름이 아니라 다음 걸음을 위해 숨을 고르는 일이다.', src: '쉼의 철학' },
    { ko: '조급하게 답을 찾기보다 질문을 오래 품을 때 비로소 깊어진다.', src: '몰입 확장판' },
    { ko: '생각하고, 탐구하고, 깨닫는 일은 스스로를 지켜내는 조용한 힘이다.', src: '쇼펜하우어 인생수업' },
    { ko: '책을 덮고 내 말로 세 줄만 꺼내 적을 때 진짜 내 지식이 된다.', src: '완전학습바이블' },
    { ko: '잠들기 전 마음에 남긴 따뜻한 여운 한 줄이 내일을 버티는 힘이 된다.', src: '달러구트 꿈 백화점' },
    { ko: '완벽하게 해내는 하루보다, 오늘도 돌아와 문을 여는 하루가 더 귀하다.', src: '층층일기' },
    { ko: '오늘 한 일이 적다고 자책하지 말자. 나무도 겨울엔 뿌리를 키운다.', src: '계절의 지혜' },
    { ko: '비교는 기쁨을 훔치고, 기록은 내가 얼마나 걸어왔는지 비추어 준다.', src: '오늘의 문장' }
  ],
  devotion: [
    { ko: '항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라.', src: '데살로니가전서 5:16-18' },
    { ko: '여호와는 나의 목자시니 내게 부족함이 없으리로다.', src: '시편 23:1' },
    { ko: '수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라.', src: '마태복음 11:28' }
  ]
};

export const SELF_CHECK_5 = {
  ko: ['지금 내 마음과 몸이 너무 급하지는 않나요?', '오늘 내가 지키고 싶은 단 한 가지는 무엇인가요?', '오늘 나에게 건네고 싶은 다정한 한마디는?', '잠깐 숨을 고르고 물 한 잔 마실까요?'],
  en: ['Am I rushing too much right now?', 'What is my focus today?', 'One kind word for myself today?', 'Ready for a slow breath and water?']
};

export const TICKET_SUGGESTIONS = {
  ko: ['내 속도대로 가는', '잠깐 쉬어가는', '마음을 비우는'],
  en: ['my own pace', 'soft rest', 'clear & calm']
};

export const WEATHERS = [
  { id: 'sun', icon: '☀️', file: 'wx_sun.png', ko: '맑음', en: 'Sunny' },
  { id: 'cloud', icon: '⛅', file: 'wx_cloud.png', ko: '구름', en: 'Cloudy' },
  { id: 'rain', icon: '🌧️', file: 'wx_rain.png', ko: '비', en: 'Rain' },
  { id: 'rainbow', icon: '🌈', file: 'wx_rainbow.png', ko: '갬', en: 'Clearing' },
  { id: 'night', icon: '🌙', file: 'wx_night.png', ko: '고요', en: 'Night' }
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

export const DECOR_CATS = [
  { id: 'all', ko: '전체' },
  { id: 'large', ko: '큰 가구' },
  { id: 'sub', ko: '책상·식탁' },
  { id: 'center', ko: '소품' },
  { id: 'rug', ko: '러그' },
  { id: 'lamp', ko: '조명' },
  { id: 'wall', ko: '벽·천장' }
];

export const DECOR_ITEMS = [
  { id: 'bookshelf_wood', zone: 'large', season: 'all', price: 0, starter: true, icon: '📚', file: 'bookshelf_wood.png', ko: '원목 책장', baseW: 24 },
  { id: 'bed_wood', zone: 'large', season: 'all', price: 20, icon: '🛏️', file: 'bed_wood.png', ko: '원목 침대', baseW: 32 },
  { id: 'armchair_cream', zone: 'large', season: 'all', price: 15, icon: '🪑', file: 'armchair_cream.png', ko: '크림 안락의자', baseW: 22 },
  { id: 'beanbag_sage', zone: 'large', season: 'all', price: 15, icon: '🛋️', file: 'beanbag_sage.png', ko: '세이지 빈백', baseW: 21 },
  { id: 'desk_study', zone: 'sub', season: 'all', price: 0, starter: true, icon: '🖥️', file: 'desk_study.png', ko: '원목 책상 세트', baseW: 26 },
  { id: 'piano_wood', zone: 'sub', season: 'all', price: 25, unlock: { type: 'habits', need: 5, label: '습관 체크 5회' }, icon: '🎹', file: 'piano_wood.png', ko: '미니 피아노', baseW: 25 },
  { id: 'dining_set', zone: 'sub', season: 'all', price: 20, icon: '🍽️', file: 'dining_set.png', ko: '원목 식탁', baseW: 30 },
  { id: 'lp_player', zone: 'sub', season: 'all', price: 20, unlock: { type: 'habits', need: 8, label: '습관 체크 8회' }, icon: '💿', file: 'lp_player.png', ko: 'LP 플레이어', anim: 'glow', baseW: 19 },
  { id: 'easel_art', zone: 'sub', season: 'all', price: 15, icon: '🎨', file: 'easel_art.png', ko: '원목 이젤', baseW: 19 },
  { id: 'rocking_chair', zone: 'sub', season: 'all', price: 20, unlock: { type: 'days', need: 3, label: '불 켜진 날 3일' }, icon: '🪑', file: 'rocking_chair.png', ko: '흔들의자', anim: 'sway', baseW: 22 },
  { id: 'juice_cart', zone: 'sub', season: 'all', price: 15, icon: '🧃', file: 'juice_cart.png', ko: '주스 카트', baseW: 18 },
  { id: 'plant_monstera_stand', zone: 'sub', season: 'all', price: 15, unlock: { type: 'water', need: 3, label: '물 주기 3회' }, icon: '🪴', file: 'plant_monstera_stand.png', ko: '스탠드 몬스테라', baseW: 16 },
  { id: 'table_tea', zone: 'center', season: 'all', price: 0, starter: true, icon: '🍵', file: 'table_tea.png', ko: '찻잔 티테이블', baseW: 20 },
  { id: 'yoga_set', zone: 'center', season: 'all', price: 0, starter: true, icon: '🧘', file: 'yoga_set.png', ko: '요가매트 세트', baseW: 26 },
  { id: 'tent_kids', zone: 'center', season: 'all', price: 0, starter: true, icon: '⛺', file: 'tent_kids.png', ko: '아이 인디언 텐트', baseW: 27 },
  { id: 'toy_box', zone: 'center', season: 'all', price: 15, icon: '🧸', file: 'toy_box.png', ko: '장난감 상자', baseW: 19 },
  { id: 'lamp_floor', zone: 'lamp', season: 'all', price: 15, icon: '🪔', file: 'lamp_floor.png', ko: '플로어 램프', anim: 'glow', baseW: 15 },
  { id: 'lantern_camp', zone: 'lamp', season: 'all', price: 0, starter: true, icon: '🏮', file: 'lantern_camp.png', ko: '캠핑 랜턴', anim: 'glow', baseW: 13 },
  { id: 'mat_welcome', zone: 'rug', season: 'all', price: 0, starter: true, icon: '🟫', file: 'mat_welcome.png', ko: '현관 매트', baseW: 26 },
  { id: 'rug_cream', zone: 'rug', season: 'all', price: 15, icon: '⭕', file: 'rug_cream.png', ko: '크림 원형 러그', baseW: 36 },
  { id: 'mobile_star', zone: 'wall', season: 'all', price: 15, icon: '✨', file: 'mobile_star.png', ko: '별·달 모빌', anim: 'sway', baseW: 18 },
  { id: 'frame_hanging', zone: 'wall', season: 'all', price: 0, starter: true, icon: '🖼️', file: 'frame_hanging.png', ko: '액자 & 행잉 화분', baseW: 20 },
  { id: 'clock_wall', zone: 'wall', season: 'all', price: 15, icon: '🕰️', file: 'clock_wall.png', ko: '벽시계 & 선반', baseW: 18 },
  { id: 'bed_bunk_kids', zone: 'large', season: 'all', price: 30, unlock: { type: 'days', need: 3, label: '불 켜진 날 3일' }, icon: '🛏️', file: 'bed_bunk_kids.png', ko: '아이 2층 침대', baseW: 28 },
  { id: 'bed_loft_desk', zone: 'large', season: 'all', price: 35, unlock: { type: 'days', need: 5, label: '불 켜진 날 5일' }, icon: '🛏️', file: 'bed_loft_desk.png', ko: '책상 벙커 침대', baseW: 28 },
  { id: 'bed_family_king', zone: 'large', season: 'all', price: 35, unlock: { type: 'days', need: 7, label: '불 켜진 날 7일' }, icon: '🛏️', file: 'bed_family_king.png', ko: '패밀리 킹 침대', baseW: 34 },
  { id: 'bed_canopy_day', zone: 'large', season: 'all', price: 35, unlock: { type: 'days', need: 10, label: '불 켜진 날 10일' }, icon: '🛏️', file: 'bed_canopy_day.png', ko: '캐노피 데이베드', baseW: 30 },
  { id: 'sofa_family_l', zone: 'large', season: 'all', price: 30, unlock: { type: 'days', need: 5, label: '불 켜진 날 5일' }, icon: '🛋️', file: 'sofa_family_l.png', ko: '가족 L자 소파', baseW: 34 },
  { id: 'sofa_cream_3', zone: 'large', season: 'all', price: 25, icon: '🛋️', file: 'sofa_cream_3.png', ko: '크림 3인 소파', baseW: 30 },
  { id: 'bed_check_single', zone: 'large', season: 'all', price: 25, icon: '🛏️', file: 'bed_check_single.png', ko: '체크 이불 침대', baseW: 28 },
  { id: 'armchair_sage_set', zone: 'large', season: 'all', price: 25, unlock: { type: 'habits', need: 10, label: '습관 체크 10회' }, icon: '🪑', file: 'armchair_sage_set.png', ko: '세이지 윙백 체어', baseW: 22 },
  { id: 'desk_walnut_study', zone: 'sub', season: 'all', price: 30, unlock: { type: 'habits', need: 12, label: '습관 체크 12회' }, icon: '📚', file: 'desk_walnut_study.png', ko: '월넛 서재 책상', baseW: 28 },
  { id: 'desk_gaming_dual', zone: 'sub', season: 'all', price: 35, unlock: { type: 'habits', need: 20, label: '습관 체크 20회' }, icon: '🎮', file: 'desk_gaming_dual.png', ko: '게이밍 듀얼 책상', baseW: 28 },
  { id: 'desk_kids_oak', zone: 'sub', season: 'all', price: 25, icon: '✏️', file: 'desk_kids_oak.png', ko: '아이용 책상', baseW: 22 },
  { id: 'dining_table_4', zone: 'sub', season: 'all', price: 30, unlock: { type: 'days', need: 4, label: '불 켜진 날 4일' }, icon: '🍽️', file: 'dining_table_4.png', ko: '4인 원목 식탁', baseW: 32 },
  { id: 'lobby_shoe_bench', zone: 'sub', season: 'all', price: 20, icon: '👟', file: 'lobby_shoe_bench.png', ko: '신발장 벤치', baseW: 22 },
  { id: 'mirror_arch_floor', zone: 'sub', season: 'all', price: 20, unlock: { type: 'habits', need: 6, label: '습관 체크 6회' }, icon: '🪞', file: 'mirror_arch_floor.png', ko: '아치 전신거울', baseW: 16 },
  { id: 'lobby_umbrella_stand', zone: 'center', season: 'all', price: 15, icon: '☂️', file: 'lobby_umbrella_stand.png', ko: '황동 우산꽂이', baseW: 13 },
  { id: 'hobby_headset_cat', zone: 'center', season: 'all', price: 20, unlock: { type: 'habits', need: 6, label: '습관 체크 6회' }, icon: '🎧', file: 'hobby_headset_cat.png', ko: '고양이 귀 헤드셋', baseW: 13 },
  { id: 'hobby_skateboard', zone: 'center', season: 'all', price: 20, icon: '🛹', file: 'hobby_skateboard.png', ko: '스케이트보드', baseW: 16 },
  { id: 'light_chandelier', zone: 'lamp', season: 'all', price: 30, unlock: { type: 'days', need: 7, label: '불 켜진 날 7일' }, icon: '💡', file: 'light_chandelier.png', ko: '황동 샹들리에', anim: 'glow', baseW: 18 },
  { id: 'lamp_mushroom', zone: 'lamp', season: 'all', price: 20, icon: '🍄', file: 'lamp_mushroom.png', ko: '버섯 램프', anim: 'glow', baseW: 13 },
  { id: 'lamp_arch_floor', zone: 'lamp', season: 'all', price: 20, unlock: { type: 'days', need: 3, label: '불 켜진 날 3일' }, icon: '🪔', file: 'lamp_arch_floor.png', ko: '아치 플로어 스탠드', anim: 'glow', baseW: 16 },
  { id: 'lamp_candle_lantern', zone: 'lamp', season: 'all', price: 20, icon: '🕯️', file: 'lamp_candle_lantern.png', ko: '황금 촛불 랜턴', anim: 'glow', baseW: 13 },
  { id: 'rug_jute_round', zone: 'rug', season: 'all', price: 15, icon: '⭕', file: 'rug_jute_round.png', ko: '황마 원형 러그', baseW: 36 },
  { id: 'lobby_board', zone: 'wall', season: 'all', price: 15, icon: '📌', file: 'lobby_board.png', ko: '로비 알림 게시판', baseW: 20 },
  { id: 'wall_wreath_star', zone: 'wall', season: 'all', price: 15, unlock: { type: 'days', need: 3, label: '불 켜진 날 3일' }, icon: '⭐', file: 'wall_wreath_star.png', ko: '황금 별 리스', baseW: 15 },
  { id: 'sn_spring_blossom_vase', zone: 'center', season: 'spring', price: 20, icon: '🌸', file: 'sn_spring_blossom_vase.png', ko: '벚꽃 도자기 화병', baseW: 15 },
  { id: 'sn_spring_cushion_blanket', zone: 'large', season: 'spring', price: 20, icon: '💐', file: 'sn_spring_cushion_blanket.png', ko: '잔꽃 쿠션 & 민트 담요', baseW: 20 },
  { id: 'sn_spring_wreath', zone: 'wall', season: 'spring', price: 15, icon: '🌼', file: 'sn_spring_wreath.png', ko: '데이지·튤립 봄 리스', baseW: 15 },
  { id: 'sn_spring_picnic_basket', zone: 'center', season: 'spring', price: 20, unlock: { type: 'water', need: 4, label: '물 주기 4회' }, icon: '🧺', file: 'sn_spring_picnic_basket.png', ko: '피크닉 라탄 바구니', baseW: 17 },
  { id: 'sn_spring_tea_tray', zone: 'center', season: 'spring', price: 20, icon: '🫖', file: 'sn_spring_tea_tray.png', ko: '봄 티 & 스콘 트레이', baseW: 16 },
  { id: 'sn_spring_ivy_hanging', zone: 'wall', season: 'spring', price: 15, unlock: { type: 'water', need: 6, label: '물 주기 6회' }, icon: '🌿', file: 'sn_spring_ivy_hanging.png', ko: '흰 꽃 행잉 아이비', anim: 'sway', baseW: 18 },
  { id: 'sn_summer_rattan_chair', zone: 'large', season: 'summer', price: 25, unlock: { type: 'days', need: 4, label: '불 켜진 날 4일' }, icon: '🪑', file: 'sn_summer_rattan_chair.png', ko: '라탄 여름 체어', baseW: 22 },
  { id: 'sn_summer_retro_fan', zone: 'sub', season: 'summer', price: 20, icon: '🌀', file: 'sn_summer_retro_fan.png', ko: '레트로 민트 선풍기', baseW: 16 },
  { id: 'sn_summer_wind_chime', zone: 'wall', season: 'summer', price: 15, icon: '🎐', file: 'sn_summer_wind_chime.png', ko: '유리 풍경', anim: 'sway', baseW: 13 },
  { id: 'sn_summer_lemonade_tray', zone: 'center', season: 'summer', price: 20, icon: '🍋', file: 'sn_summer_lemonade_tray.png', ko: '아이스 레모네이드', baseW: 16 },
  { id: 'sn_summer_ocean_frame', zone: 'wall', season: 'summer', price: 15, icon: '🌊', file: 'sn_summer_ocean_frame.png', ko: '바다 수채화 액자', baseW: 18 },
  { id: 'sn_summer_seashell_bowl', zone: 'rug', season: 'summer', price: 15, icon: '🐚', file: 'sn_summer_seashell_bowl.png', ko: '조개 볼 & 여름 매트', baseW: 20 },
  { id: 'sn_autumn_blanket_cushion', zone: 'large', season: 'autumn', price: 20, icon: '🧶', file: 'sn_autumn_blanket_cushion.png', ko: '테라코타 담요 & 쿠션', baseW: 20 },
  { id: 'sn_autumn_maple_vase', zone: 'center', season: 'autumn', price: 20, icon: '🍁', file: 'sn_autumn_maple_vase.png', ko: '단풍·밀 도자기 화병', baseW: 15 },
  { id: 'sn_autumn_pumpkin_tray', zone: 'center', season: 'autumn', price: 20, icon: '🎃', file: 'sn_autumn_pumpkin_tray.png', ko: '미니 호박 & 시나몬', baseW: 16 },
  { id: 'sn_autumn_candle_warmer', zone: 'lamp', season: 'autumn', price: 20, unlock: { type: 'days', need: 4, label: '불 켜진 날 4일' }, icon: '🕯️', file: 'sn_autumn_candle_warmer.png', ko: '캔들 워머 램프', anim: 'glow', baseW: 14 },
  { id: 'sn_autumn_leaf_garland', zone: 'wall', season: 'autumn', price: 15, icon: '🍂', file: 'sn_autumn_leaf_garland.png', ko: '가을 낙엽 가랜드', baseW: 24 },
  { id: 'sn_autumn_woven_rug', zone: 'rug', season: 'autumn', price: 15, icon: '🟫', file: 'sn_autumn_woven_rug.png', ko: '캐러멜 프린지 러그', baseW: 34 },
  { id: 'sn_winter_mini_tree', zone: 'sub', season: 'winter', price: 25, unlock: { type: 'days', need: 3, label: '불 켜진 날 3일' }, icon: '🎄', file: 'sn_winter_mini_tree.png', ko: '미니 크리스마스 트리', anim: 'glow', baseW: 20 },
  { id: 'sn_winter_stove_heater', zone: 'large', season: 'winter', price: 30, unlock: { type: 'days', need: 6, label: '불 켜진 날 6일' }, icon: '🔥', file: 'sn_winter_stove_heater.png', ko: '빈티지 난로', anim: 'glow', baseW: 20 },
  { id: 'sn_winter_fur_rug_slippers', zone: 'rug', season: 'winter', price: 20, icon: '🐑', file: 'sn_winter_fur_rug_slippers.png', ko: '양모 러그 & 실내화', baseW: 32 },
  { id: 'sn_winter_cocoa_cushion', zone: 'center', season: 'winter', price: 20, icon: '☕', file: 'sn_winter_cocoa_cushion.png', ko: '핫초코 & 니트 쿠션', baseW: 17 },
  { id: 'sn_winter_pine_wreath', zone: 'wall', season: 'winter', price: 15, icon: '🎄', file: 'sn_winter_pine_wreath.png', ko: '솔방울 겨울 리스', baseW: 16 },
  { id: 'sn_winter_star_lantern', zone: 'lamp', season: 'winter', price: 20, unlock: { type: 'habits', need: 10, label: '습관 체크 10회' }, icon: '🌟', file: 'sn_winter_star_lantern.png', ko: '별 종이 펜던트 조명', anim: 'glow', baseW: 16 }
];

export const ROOF_ITEMS = [];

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
  { id: 'calico_cat', file: 'cat_cushion.png', price: 0, starter: true, icon: '🐱', ko: '삼색 고양이', msg: '오늘도 내 속도로 잘 왔어. 잠깐 숨 고르자!', baseW: 16 },
  { id: 'cheese_cat', file: 'cat_cheese.png', price: 20, icon: '🐈', ko: '치즈 고양이', msg: '포근하게 쉬어가는 시간도 건강한 습관이야.', baseW: 16 },
  { id: 'cheese_dog', file: 'pet_dog.png', price: 20, unlock: { type: 'habits', need: 6, label: '습관 체크 6회' }, icon: '🐶', ko: '치즈 강아지', msg: '잠깐 걸을까? 물 한 잔 마셔도 좋아!', baseW: 17 },
  { id: 'bunny', file: 'pet_bunny.png', price: 20, unlock: { type: 'days', need: 3, label: '불 켜진 날 3일' }, icon: '🐰', ko: '작은 토끼', msg: '책 몇 쪽 읽고 한 줄 남겨볼까?', baseW: 13 },
  { id: 'fishbowl', file: 'pet_fish.png', price: 20, unlock: { type: 'water', need: 5, label: '물 주기 5회' }, icon: '🐠', ko: '미니 어항', msg: '물결처럼 천천히 머물러도 괜찮아.', baseW: 14 }
];

export const DEFAULT_ROUTINES_BY_FLOOR = {
  '2F': [
    { roomId: '201', label: '오늘 감사한 일 1줄 남기기', pinned: true },
    { roomId: '202_book', label: '책 15분 읽기 & 마음에 남은 1문장', pinned: true }
  ],
  '2F_devotion': [{ roomId: '202_dev', label: '오늘의 말씀 묵상 · 순간 기도', pinned: false }],
  '3F': [
    { roomId: '301', label: '엘리베이터 대신 2~3층 계단 이용하기', pinned: true },
    { roomId: '302', label: '아침 기상 직후 미지근한 물 한 잔 마시기', pinned: false }
  ],
  '4F': [
    { roomId: '401', label: '자기 전 눈에 보이는 물건 3개 제자리 두기', pinned: false },
    { roomId: '401', label: '아침 창문 열어 10분 환기하기', pinned: false }
  ],
  '5F': [
    { roomId: '501', label: '검색 전 5분 스스로 생각해보기', pinned: false },
    { roomId: '502', label: '배운 내용 책 덮고 내 말로 3줄 정리', pinned: false }
  ],
  '7F': [
    { roomId: '701', label: '오늘 쓴 돈 1분 기록하기', pinned: false },
    { roomId: '701', label: '무지출 데이 / 구독 점검', pinned: false }
  ],
  '8F': [{ roomId: '801', label: '카페 가서 책 읽기 · 하고 싶은 취미 15분', pinned: false }],
  '9F': [{ roomId: '901', label: '아이와 눈 맞추고 10분 이야기하기', pinned: false }],
  'B1': [
    { roomId: 'B101', label: '영상·SNS 목표 시간 지키기', pinned: false },
    { roomId: 'B101', label: '밥 먹을 때 폰 내려놓기', pinned: false },
    { roomId: 'B101', label: '잠들기 전 5분 눈 감고 목·어깨 풀기', pinned: false }
  ],
  'RF': [{ roomId: 'RF1', label: '옥상 화분에 물 주고 하늘 1분 보기', pinned: false }]
};

export const ROUTINE_EXAMPLES = {
  '201': ['오늘 감사한 일 1줄 남기기', '편지함에 마음 넣기', '5분 조용히 숨 고르기', '독서 15분', '기억할 문장 1줄 적기', '오늘 말씀 1구절 필사', '순간 기도 1분'],
  '301': ['엘리베이터 대신 2~3층 계단 이용하기', '식사 후 10분 산책하기', '스트레칭 10분', '아침 미지근한 물 한 잔', '채소·과일 한 접시 챙기기'],
  '401': ['자기 전 물건 3개 제자리 두기', '아침 10분 환기', '밤에 싱크대 물기 닦기', '안 쓰는 물건 1개 비우기'],
  '501': ['검색 전 5분 생각하기', '질문 1개 스스로 품기', '책 덮고 3줄 정리', '낯선 낱말 1개 찾아 정리'],
  '701': ['오늘 소비 기록', '무지출 데이', '고정비·구독 점검'],
  '801': ['카페 가서 책 읽기', '하고 싶은 거 하기', '피아노·노래 15분', '산책·러닝', '그림·공예·베이킹'],
  '901': ['잠자리 책 읽기', '오늘 학교·유치원 이야기 나누기', '바깥놀이·그림 그리기'],
  'B101': ['짧은 영상 줄이기', '식사 중 폰 내려놓기', '잠들기 전 5분 목·어깨 풀기', '제시간에 눕기'],
  'RF1': ['텃밭 물 주기', '새 모이 주기', '하늘 보며 기지개 켜기']
};

export const floorLabel = (id, lang = detectLang(), devotionOn = false) => {
  const f = FLOOR_MAP[id];
  if (!f) return { name: id, desc: '' };
  if (id === '2F' && devotionOn) return { name: lang === 'en' ? 'Mind & Devotion' : '마음·말씀방', desc: lang === 'en' ? f.descEn : '마음 기록·감사 · 말씀·기도 · 책장' };
  return { name: lang === 'en' ? f.en : f.ko, desc: lang === 'en' ? f.descEn : f.descKo };
};
export const weatherObj = (id) => WEATHERS.find((w) => w.id === id) || WEATHERS[0];
export const itemObj = (id) => DECOR_ITEMS.find((d) => d.id === id) || null;
export const roofItemObj = () => null;
export const plantTypeObj = (id) => PLANT_TYPES.find((p) => p.id === id) || PLANT_TYPES[0];
export const petTypeObj = (id) => PET_TYPES.find((p) => p.id === id) || PET_TYPES[0];
export const getPlantStage = (water = 0) => { let cur = PLANT_STAGES[0]; for (const s of PLANT_STAGES) if (water >= s.need) cur = s; return cur; };

export function makeDefaultRoom(floorId) {
  return { mood: floorId === 'B1' ? 'night_cottage' : null, bgMode: 'wide', placed: [] };
}

export function makeDefaultRoofPlots() {
  return [
    { plantId: 'tulip', growth: 1 },
    null,
    { plantId: 'tomato', growth: 1 },
    null,
    null
  ];
}

export function buildPreset({
  enabledFloors = [...FLOOR_ORDER], devotionOn = false, children = [{ id: 'k1', name: '첫째' }],
  houseMood = 'french_wood', hobbies = ['카페 가서 책 읽기', '하고 싶은 거 하기'], readingGenres = ['essay', 'health'],
  fontScale = 'md', fontFamily = 'dodum', simpleMode = false, houseStage = 0, appMode = 'family'
} = {}) {
  const cleaned = (enabledFloors || []).filter((f) => f !== '6F' && FLOOR_ORDER.includes(f));
  const finalFloors = Array.from(new Set(['RF', '1F', '2F', '3F', 'B1', ...cleaned]));
  const routines = [];
  let seq = 1;
  finalFloors.forEach((fid) => {
    (DEFAULT_ROUTINES_BY_FLOOR[fid] || []).forEach((r) => routines.push({ id: `rt_${fid}_${seq++}`, floorId: fid, ...r }));
    if (fid === '2F' && devotionOn) (DEFAULT_ROUTINES_BY_FLOOR['2F_devotion'] || []).forEach((r) => routines.push({ id: `rt_dev_${seq++}`, floorId: '2F', ...r }));
  });

  const rooms = {};
  FLOOR_ORDER.forEach((fid) => { rooms[fid] = makeDefaultRoom(fid); });

  return {
    config: {
      enabledFloors: finalFloors, devotionOn, children, houseMood, hobbies, readingGenres,
      fontScale, fontFamily, simpleMode, bedtimeStandard: 'charge30',
      wisdomLocation: 'B1', soundOn: true, onboarded: false,
      showDecorTut: true, migratedEmptyV9: true, migratedV37Stage: true,
      houseStage: Number.isFinite(Number(houseStage)) ? Number(houseStage) : 0,
      appMode: appMode === 'public' ? 'public' : 'family',
      cozyMode: false,
      yearCompass2027: '',
      gcalEnabled: false, gcalCalendars: [], gcalWriteCalendar: 'primary',
      seenGuides: {}
    },
    routines,
    digitalRules: { altActions: ['종이책 5쪽', '따뜻한 차 한 잔', '창밖 밤하늘 3분', '목·어깨 스트레칭 5분'] },
    prayers: [],
    homeTips: [...DEFAULT_HOME_TIPS],
    customQuotes: [],
    customHobbies: [],
    hobbyFromStudy: [],
    customExpenseCats: [],
    studyCompass: { activeField: 'human', focusTopic: '', curiosities: [] },
    studyPlans: [],
    goalPlanners: [],
    qnaAnswers: {},
    awardPicks: {},
    awardFrame: 'burgundy',
    decor: {
      coins: 120, waterDrops: 4, warmth: 1, seeds: 3, dailyEarnedCoins: 0, dailyCoinDate: '',
      claimedBoxes: {}, bonusClaims: {}, counts: {},
      dustTiles: [false, false, false, false, false, false, false, false, false],
      soloPot: { water: 0, harvests: 0 },
      stageActions: 0,
      unlockedItems: DECOR_ITEMS.filter((d) => d.starter).map((d) => d.id),
      unlockedRoof: [],
      unlockedPets: ['calico_cat'],
      plants: { '2F': { type: 'monstera', water: 3 }, '3F': { type: 'olive', water: 1 } },
      rooftop: { water: 2, birdVisits: 1, plots: makeDefaultRoofPlots(), sunTick: 0, harvested: 0 },
      rooms
    }
  };
}
