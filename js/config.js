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
  const activeStack = STACK_BOTTOM_TO_TOP.filter(fid => enabledSet.has(fid));
  const idx = activeStack.indexOf(id);
  return idx >= 0 ? `${idx + 1}F` : id;
}

export function getRoomPrefix(id, enabledFloors = FLOOR_ORDER) {
  const d = getDisplayFloorNum(id, enabledFloors);
  if (d === 'RF' || d === 'B1') return d;
  return String(parseInt(d, 10) || 1);
}

export const FLOORS = [
  { id: 'RF', icon: '🌻', badge: 'badge_sunflower.png', roomImg: 'room_rf_rooftop.png', mascot: 'mascot_cheung_cheer.png', mascotMsg: '모은 물방울로 정원에 물을 주고, 씨앗으로 새 친구를 불러봐! 아래 아이템함에서 정원 아이템도 자유롭게 놓을 수 있어.', accent: '#6B8E4E', alwaysOn: true, ko: '옥상 정원', en: 'Rooftop Garden', descKo: '꽃·나무·채소 가꾸기 & 새 친구', descEn: 'Plants, veggies & birds', tipKo: '건강방 물방울로 꽃을 키우고, 씨앗으로 새 친구를 불러보세요!', actKo: '물 주기 또는 새 모이 주기', rewKo: '정원 성장 & 새 방문 (+10✦)' },
  { id: '8F', icon: '🎈', badge: 'badge_balloon.png', roomImg: 'room_8f_hobby.png', mascot: 'mascot_cheung_cheer.png', mascotMsg: '카페 가서 책 읽기, 하고 싶은 거 하기처럼 부담 없는 취미도 좋아! 빠진 취미는 직접 추가해 봐.', accent: '#B86E79', alwaysOn: false, ko: '취미방', en: 'Hobby Room', descKo: '카페 독서·놀이·운동·음악·만들기', descEn: 'Fun hobbies', tipKo: '잘하려고 애쓰지 않고 온전히 즐거운 시간을 나에게 선물해요.', actKo: '좋아하는 취미 1개 즐기기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '5F', icon: '🐰', badge: 'badge_rabbit.png', roomImg: 'room_5f_study.png', altRoomImg: 'room_6f_work.png', mascot: 'mascot_cheung_elev.png', mascotMsg: '시험·자격증·회독 학습 플래너로 과목별 목표를 쪼개고, 책 덮고 3줄 적기로 진짜 내 지식을 만들어 봐!', accent: '#4A6984', alwaysOn: false, ko: '공부·배움방', en: 'Study Room', descKo: '학습 플래너·시험·천천히 생각하기', descEn: 'Study planner & growth', tipKo: '과목과 회독 목표를 세우고, 바로 검색하기 전에 질문을 품어보세요.', actKo: '학습 플래너 체크 또는 3줄 정리', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '7F', icon: '🪐', badge: 'badge_saturn.png', roomImg: 'room_7f_money.png', mascot: 'mascot_cheung_wink.png', mascotMsg: '분류를 누르고 금액만 3초 톡! 기록해 두면 우편함에서 소비 성향과 다음 한 걸음까지 분석해 줄게.', accent: '#5A7696', alwaysOn: false, ko: '알뜰방', en: 'Budget Room', descKo: '3초 가계부 & 소비 성향 분석', descEn: 'Quick expense log', tipKo: '분류를 누르고 금액만 적으면 이번 달 소비 흐름과 성향을 분석해줘요.', actKo: '오늘 쓴 돈 1건 적기', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '9F', icon: '🧒', badge: 'floor_icon_kids.png', roomImg: 'room_9f_kids.png', mascot: 'mascot_cheung_letter.png', mascotMsg: '아이별 학습 플래너와 건강·공부·예체능·대화 4대 도장을 함께 챙겨 봐! 짧은 대화가 제일 큰 보물이야.', accent: '#C97B63', alwaysOn: false, ko: '아이방', en: 'Kids Room', descKo: '학습 플래너·건강·예체능·대화', descEn: 'Kids planner & care', tipKo: '아이마다 학습 계획과 건강·공부·예체능·대화를 함께 챙겨요.', actKo: '아이 학습 계획 또는 10분 대화', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '4F', icon: '🧤', badge: 'badge_mitten.png', roomImg: 'room_4f_home.png', mascot: 'mascot_cheung_wink.png', mascotMsg: '자기 전 물건 3개만 제자리에 두고, 이사·인테리어 플래너도 여기서 차근차근 준비해 봐!', accent: '#8A6A3E', alwaysOn: false, ko: '살림방', en: 'Home Room', descKo: '청소·정리·이사·인테리어 플래너', descEn: 'Home & move planner', tipKo: '매일 작게 정리하고, 이사·인테리어 체크리스트도 함께 모아두세요.', actKo: '물건 3개 제자리 두기 또는 플래너 체크', rewKo: '✦ 코인 + 🌱 씨앗' },
  { id: '3F', icon: '🐻', badge: 'badge_bear.png', roomImg: 'room_3f_health.png', mascot: 'mascot_cheung_cheer.png', mascotMsg: '아침 물 한 잔이나 계단 2~3층 오르기만 체크해도 💧 물방울을 2개나 줘! 모은 물방울로 화분과 옥상을 키워봐.', accent: '#5D7A64', alwaysOn: true, ko: '건강방', en: 'Health Room', descKo: '걷기 · 계단 · 물과 밥 · 휴식', descEn: 'Walk, food & rest', tipKo: '몸이 가벼워야 하루가 편안해요. 아침 물 한 잔과 계단 오르기부터!', actKo: '물 한 잔 또는 계단·걷기 체크', rewKo: '💧 물방울 + ✦ 코인' },
  { id: '2F', icon: '🩷', badge: 'nav_mind.png', roomImg: 'room_2f_mind.png', mascot: 'mascot_cheung_letter.png', mascotMsg: '기쁜 일도 속상한 마음도 우체통에 쏙 넣고, 목표·버킷리스트를 단계별 플래너로 키워봐!', accent: '#4A5D4E', alwaysOn: true, ko: '마음방', en: 'Mind Room', descKo: '우체통·생각정리·목표/버킷 플래너', descEn: 'Mailbox & goal planner', tipKo: '마음 우체통에 감정을 비우고, 목표·버킷리스트를 작은 단계로 쪼개보세요.', actKo: '편지 넣기 또는 목표 단계 체크', rewKo: '✦ 코인 + 💧 물방울' },
  { id: '1F', icon: '🏠', badge: 'floor_icon_lobby.png', roomImg: 'room_1f_lobby.png', mascot: 'mascot_cheung_wink.png', mascotMsg: '위에서 오늘 티켓·할 일·플래너를 가볍게 챙기고, 아래 우리 집 층을 눌러 들어가 봐!', accent: '#3F5A45', alwaysOn: true, ko: '오늘 로비', en: 'Today Lobby', descKo: '우리 집 · 일정 · 인생 플래너 · 선물', descEn: 'Home, calendar & planners', tipKo: '우리 집 전체를 한눈에 보고, 오늘 일정과 인생 플래너를 가볍게 챙겨요.', actKo: '하루 티켓 적고 상자 열기', rewKo: '🎁 꾸미기 아이템 선물 상자' },
  { id: 'B1', icon: '🌙', badge: 'wx_night.png', roomImg: 'room_b1_night.png', mascot: 'mascot_cheung_letter.png', mascotMsg: '오늘 하루도 참 애썼어. 따뜻한 한 줄 읽고 폰을 내려놓아 푹 쉬어가자!', accent: '#4F5D73', alwaysOn: true, ko: '밤 쉼터', en: 'Night Rest', descKo: '잠자기 전 쉼 · 폰 내려놓기 · 오늘의 한 줄', descEn: 'Bedtime & daily quote', tipKo: '조용한 밤, 좋은 글 한 줄 읽고 폰을 내려놓아 푹 쉬세요.', actKo: '정해둔 대로 폰 내려놓기', rewKo: '✦ 코인 + 💧 물방울' }
];
export const FLOOR_MAP = Object.fromEntries(FLOORS.map(f => [f.id, f]));

export const HOBBY_LIST = [
  '카페 가서 책 읽기', '하고 싶은 거 하기', '산책·동네 마실', '필사·일기 쓰기', '음악 감상',
  '피아노 연주', '기타·악기', '노래·작곡', '그림·일러스트', '만들기·공예',
  '뜨개질', '사진 찍기', '영화·드라마', '전시·공연', '요리·베이킹',
  '등산', '러닝', '수영', '필라테스', '요가',
  '홈트', '댄스', '테니스', '자전거', '식물 가꾸기',
  '보드게임', '게임', '야구·스포츠'
];

export const LIFE_PLANNER_TEMPLATES = {
  travel: {
    id: 'travel', icon: '✈️', ko: '여행 플래너',
    desc: '숙소·항공·동선·예산·준비물까지 차근차근',
    steps: ['여행지·일정·인원 확정', '항공/교통·숙소 예약', '일차별 동선 & 맛집 리스트', '예산 한도 & 환전/결제 준비', '여권·상비약·짐 체크리스트']
  },
  wedding: {
    id: 'wedding', icon: '💍', ko: '결혼 플래너',
    desc: '예식장·스드메·예산·상견례·신혼 일정 관리',
    steps: ['예산 범위 & 양가 협의', '상견례 & 예식장·날짜 확정', '스튜디오·드레스·메이크업 계약', '청첩장·하객 명단 정리', '본식 체크리스트 & 신혼여행 준비']
  },
  moving: {
    id: 'moving', icon: '📦', ko: '이사·인테리어 플래너',
    desc: '계약·시공·가구 배치·전입·입주 청소 정리',
    steps: ['계약 일정 & 포장이사/용달 예약', '기존 짐 비우기·나눔·중고 정리', '도면·가구 실측 & 도배·시공 확정', '전입신고·공과금·인터넷 이전', '입주 청소 & 방별 짐 풀기']
  },
  business: {
    id: 'business', icon: '🚀', ko: '사업 준비 플래너',
    desc: '아이디어 검증·사업자/세무·초기 세팅·런칭',
    steps: ['타깃 고객·핵심 상품/서비스 정의', '초기 비용·손익분기점 계산', '사업자등록·전용 통장·세무 세팅', '샘플·상세페이지·채널 오픈 준비', '첫 10명 피드백 & 개선 루프']
  }
};

export const GOAL_BUCKET_TEMPLATES = [
  { id: 'gb_1', cat: '버킷리스트', title: '조용한 카페에서 책 한 권 완독하기', milestones: ['읽고 싶은 책 1권 고르기', '분위기 좋은 카페 2곳 저장', '주말 2시간 앉아 끝까지 읽기'] },
  { id: 'gb_2', cat: '성장 목표', title: '시험·자격증 1회독 완주하기', milestones: ['과목·목차별 분량 나누기', '주 4일 고정 공부 시간 확보', '오답·3줄 요약 노트 완성'] },
  { id: 'gb_3', cat: '여행 버킷', title: '사랑하는 사람들과 힐링 여행 떠나기', milestones: ['날짜·예산·여행지 정하기', '숙소·교통 예약 완료', '사진과 한 줄 기록 남기기'] },
  { id: 'gb_4', cat: '공간 목표', title: '우리 집 가장 아늑한 휴식 코너 만들기', milestones: ['안 쓰는 물건 5개 비우기', '조명·러그·화분 조합 고르기', '저녁 15분 휴식 루틴 연결'] }
];

export const REFLECTION_CATS = [
  { id: 'all', ko: '전체' },
  { id: 'words', ko: '💬 말과 표정' },
  { id: 'thoughts', ko: '💭 생각과 시선' },
  { id: 'time', ko: '⏳ 시간과 에너지' },
  { id: 'relation', ko: '🌱 관계와 방향' }
];

export const SELF_REFLECTION_PROMPTS = [
  { id: 'rf_w1', cat: 'words', q: '오늘(최근) 내가 가장 많이 한 말은 무엇인가요?' },
  { id: 'rf_w2', cat: 'words', q: '습관처럼 내뱉는 부정적인 말이나 핑계 한 마디가 있다면요?' },
  { id: 'rf_w3', cat: 'words', q: '오늘 누군가에게, 혹은 나에게 건넨 가장 따뜻한 말은 무엇이었나요?' },
  { id: 'rf_w4', cat: 'words', q: '지금 내 말투가 너무 급하거나 날카로워져 있지는 않나요?' },
  { id: 'rf_t1', cat: 'thoughts', q: '요즘 내 머릿속을 가장 많이 차지하는 생각은 무엇인가요?' },
  { id: 'rf_t2', cat: 'thoughts', q: '그 생각 중 내가 지금 바꿀 수 있는 것과, 내려놓아야 할 것은 무엇인가요?' },
  { id: 'rf_t3', cat: 'thoughts', q: '남과 비교하느라 내 속도를 놓친 순간이 있었나요?' },
  { id: 'rf_t4', cat: 'thoughts', q: '오늘 문득 “왜 그럴까?” 하고 호기심이 생겼던 것이 있나요?' },
  { id: 'rf_e1', cat: 'time', q: '요즘 나는 무엇을 하며 가장 많은 시간을 보내고 있나요?' },
  { id: 'rf_e2', cat: 'time', q: '그 시간 중에서 나를 채워주는 시간과, 나를 지치게 하는 시간은 무엇인가요?' },
  { id: 'rf_e3', cat: 'time', q: '오늘 꼭 하지 않아도 됐는데 관성으로 붙잡고 있던 일이 있나요?' },
  { id: 'rf_e4', cat: 'time', q: '아무 방해 없는 30분이 생긴다면 지금 가장 하고 싶은 일은 무엇인가요?' },
  { id: 'rf_r1', cat: 'relation', q: '오늘 내가 가장 고마웠던 사람(또는 작은 순간)은 누구인가요?' },
  { id: 'rf_r2', cat: 'relation', q: '한 달 뒤의 내가 오늘의 나에게 고마워할 행동 하나는 무엇일까요?' },
  { id: 'rf_r3', cat: 'relation', q: '요즘 내가 가장 지키고 싶은 나만의 기준 한 가지는 무엇인가요?' },
  { id: 'rf_r4', cat: 'relation', q: '오늘 하루를 한 문장의 제목으로 붙인다면 어떻게 짓고 싶나요?' }
];

export const HOUSE_MOODS = [
  { id: 'french_wood', ko: '햇살 입체 우드', en: 'French Wood', desc: '아치 창문 · 헤링본 마루', tint: 'rgba(255,248,230,0.04)', wall: '#FAF6EE', floor: '#C49A67', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' },
  { id: 'modern_white', ko: '밝은 화이트 우드', en: 'Minimal White', desc: '깨끗한 밝은 벽 · 포근한 빛', tint: 'rgba(255,255,255,0.18)', wall: '#FCFBF8', floor: '#DECBA9', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' },
  { id: 'cozy_plant', ko: '초록 식물방', en: 'Planterior', desc: '연한 풀빛 · 싱그러운 채광', tint: 'rgba(182,222,186,0.14)', wall: '#EAF2E9', floor: '#BFA074', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' },
  { id: 'night_cottage', ko: '따뜻한 밤 조명방', en: 'Night Cottage', desc: '은은한 노란 불빛 · 아늑한 밤', tint: 'rgba(34,32,64,0.22)', wall: '#2B3447', floor: '#7D5B39', bgImg: 'room_bg_wide.png', fallbackBg: 'room_bg_iso.png' }
];

export const HOME_TIP_CATS = [
  { id: 'clean', icon: '🧹', ko: '청소' },
  { id: 'tidy', icon: '🧺', ko: '정리·수납' },
  { id: 'interior', icon: '🛋️', ko: '인테리어·가구배치' },
  { id: 'life', icon: '💡', ko: '살림 팁' }
];

export const DEFAULT_HOME_TIPS = [
  { id: 'ht_1', cat: 'clean', text: '싱크대는 밤에 세제 거품 한 번만 내고 물기 닦아 두면 다음 날 아침이 훨씬 상쾌해요.', fav: false },
  { id: 'ht_2', cat: 'clean', text: '물때·유리창은 과탄산소다나 구연산을 묽게 탄 물을 분무기로 뿌려 닦으면 깔끔해요.', fav: false },
  { id: 'ht_3', cat: 'clean', text: '하루 10분 타이머를 켜고 눈에 보이는 한 구역만 치우면 부담 없이 꾸준히 유지돼요.', fav: false },
  { id: 'ht_4', cat: 'tidy', text: '자주 쓰는 물건은 눈높이~허리 높이의 “골든 존”에, 계절 물건은 맨 위·맨 아래로 보내요.', fav: false },
  { id: 'ht_5', cat: 'tidy', text: '새 물건이 하나 들어오면 1년 넘게 안 쓴 물건 하나를 비우는 규칙을 지켜보세요.', fav: false },
  { id: 'ht_6', cat: 'tidy', text: '바구니를 80%만 채우고 20% 빈 공간을 남겨두면 다시 넣기 편해 어질러지지 않아요.', fav: false },
  { id: 'ht_7', cat: 'interior', text: '방의 가장 큰 가구(침대·소파·책장)를 창문과 반대 벽에 두면 동선이 넓고 아늑해져요.', fav: false },
  { id: 'ht_8', cat: 'interior', text: '바닥이 많이 보일수록 집이 넓어 보여요. 바닥 위 잔짐은 수납함이나 벽 선반으로 올려 보세요.', fav: false },
  { id: 'ht_9', cat: 'interior', text: '집 색상은 바탕(밝은 톤 70%) · 나무/가구(25%) · 포인트(5%)로 맞추면 편안한 느낌을 줘요.', fav: false },
  { id: 'ht_10', cat: 'life', text: '아침에 일어나자마자 창문을 10분만 열어 맞바람 환기를 하면 공기 질이 금방 좋아져요.', fav: false },
  { id: 'ht_11', cat: 'life', text: '빨래 색이 섞였을 때는 말리기 전에 찬물에 헹군 뒤 과탄산소다 온수에 담가 보세요.', fav: false },
  { id: 'ht_12', cat: 'life', text: '냉장고는 유통기한이 임박한 재료를 앞쪽 칸에 “먼저 먹기” 바구니로 모아두면 버리는 게 줄어요.', fav: false }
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
  { id: 'study', icon: '📖', ko: '공부·독서', cls: 'pill-blue', ex: '매일 책 읽기 15분 · 스스로 공부' },
  { id: 'art', icon: '🎨', ko: '예체능', cls: 'pill-amber', ex: '피아노 · 그림 · 체육 · 노래 놀이' },
  { id: 'heart', icon: '💛', ko: '함께 대화', cls: 'pill-accent', ex: '눈 맞추고 대화 · 꼭 안아주기 · 칭찬' }
];

export const WISDOM_LOCATIONS = [
  { id: 'B1', ko: '밤 쉼터 (추천·가장 차분함)' },
  { id: 'RF', ko: '옥상 정원' },
  { id: '2F', ko: '마음방' },
  { id: '1F', ko: '오늘 로비' },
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
  ko: ['내 속도대로 가는', '몸과 마음을 챙기는', '여유 있게 쉬어가는'],
  en: ['my own pace', 'healthy & calm', 'soft rest']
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

export const ROOF_ITEMS = [
  { id: 'rf_planter_flower', price: 0, starter: true, icon: '💐', file: 'rf_planter_flower.png', ko: '수국·튤립 꽃 화분', baseW: 24 },
  { id: 'rf_planter_veggie', price: 0, starter: true, icon: '🍅', file: 'rf_planter_veggie.png', ko: '방울토마토·바질 텃밭', baseW: 26 },
  { id: 'rf_bird_feeder', price: 0, starter: true, icon: '🐦', file: 'rf_bird_feeder.png', ko: '새 모이통 & 새 친구들', baseW: 20 },
  { id: 'rf_bench_wood', price: 20, icon: '🪑', file: 'rf_bench_wood.png', ko: '원목 정원 벤치', baseW: 28 },
  { id: 'rf_tree_lemon', price: 20, unlock: { type: 'water', need: 4, label: '물 주기 4회' }, icon: '🍋', file: 'rf_tree_lemon.png', ko: '레몬나무 화분', baseW: 22 },
  { id: 'rf_tree_olive', price: 20, unlock: { type: 'water', need: 6, label: '물 주기 6회' }, icon: '🫒', file: 'rf_tree_olive.png', ko: '올리브나무 화분', baseW: 22 },
  { id: 'rf_parasol', price: 25, unlock: { type: 'birds', need: 3, label: '새 친구 방문 3회' }, icon: '⛱️', file: 'rf_parasol.png', ko: '스트라이프 파라솔', baseW: 30 },
  { id: 'rf_fountain_birdbath', price: 30, unlock: { type: 'water', need: 10, label: '물 주기 10회' }, icon: '⛲', file: 'rf_fountain_birdbath.png', ko: '미니 정원 분수', baseW: 24 }
];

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
    { roomId: '201', label: '오늘 감사한 일 1줄 남기기', pinned: false },
    { roomId: '202', label: '책 15분 읽기 & 마음에 남은 1문장', pinned: false }
  ],
  '2F_devotion': [{ roomId: '203', label: '오늘의 말씀 묵상 · 짧은 기도', pinned: false }],
  '3F': [
    { roomId: '301', label: '엘리베이터 대신 2~3층 계단 이용하기', pinned: true },
    { roomId: '302', label: '아침 기상 직후 미지근한 물 한 잔 마시기', pinned: true },
    { roomId: '303', label: '잠들기 전 5분 눈 감고 목·어깨 풀기', pinned: false }
  ],
  '4F': [
    { roomId: '401', label: '자기 전 눈에 보이는 물건 3개 제자리 두기', pinned: true },
    { roomId: '401', label: '아침 창문 열어 10분 환기하기', pinned: false },
    { roomId: '401', label: '밤에 싱크대 비우고 물기 닦기', pinned: false }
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
    { roomId: 'B101', label: '밥 먹을 때 폰 내려놓기', pinned: false }
  ],
  'RF': [{ roomId: 'RF1', label: '옥상 화분에 물 주고 하늘 1분 보기', pinned: false }]
};

export const ROUTINE_EXAMPLES = {
  '201': ['오늘 감사한 일 1줄', '마음 우체통에 편지 넣기', '5분 조용히 숨 고르기'],
  '202': ['독서 15분', '기억할 문장 1줄 적기', '책 덮고 3줄 요약'],
  '203': ['오늘 말씀 1구절 필사', '감사 기도 1분', '기도 제목 돌아보기'],
  '301': ['엘리베이터 대신 2~3층 계단 이용하기', '식사 후 10분 산책하기', '스트레칭 10분'],
  '302': ['아침 기상 직후 미지근한 물 한 잔 마시기', '채소·과일 한 접시 챙기기', '유산균·비타민', '오후 카페인 대신 허브차'],
  '303': ['잠들기 전 5분 목·어깨 풀기', '제시간에 눕기', '눈 휴식 10분'],
  '401': ['자기 전 눈에 보이는 물건 3개 제자리 두기', '아침 창문 10분 환기', '밤에 싱크대 물기 닦기', '안 쓰는 물건 1개 비우기', '세탁·분리수거'],
  '501': ['검색 전 5분 생각하기', '질문 1개 스스로 품기', '외국어 단어·듣기 15분'],
  '502': ['책 덮고 3줄 정리', '목차 훑고 구조 잡기', '자격증·강의 30분'],
  '701': ['오늘 소비 기록', '무지출 데이', '고정비·구독 점검'],
  '801': ['카페 가서 책 읽기', '하고 싶은 거 하기', '피아노·노래 15분', '산책·등산·러닝', '그림·공예·베이킹'],
  '901': ['잠자리 책 읽기', '오늘 학교·유치원 이야기 나누기', '바깥놀이·그림 그리기'],
  'B101': ['숏폼·유튜브 줄이기', '식사 중 폰 내려놓기', '알림 정리하기'],
  'RF1': ['정원 물 주기', '새 모이 주기', '하늘 보며 기지개 켜기']
};

export const floorLabel = (id, lang = detectLang(), devotionOn = false) => {
  const f = FLOOR_MAP[id];
  if (!f) return { name: id, desc: '' };
  if (id === '2F' && devotionOn) return { name: lang === 'en' ? 'Mind & Devotion' : '마음·말씀방', desc: lang === 'en' ? f.descEn : '마음 우체통 · 생각 정리 · 목표/버킷 · 말씀' };
  return { name: lang === 'en' ? f.en : f.ko, desc: lang === 'en' ? f.descEn : f.descKo };
};
export const weatherObj = (id) => WEATHERS.find(w => w.id === id) || WEATHERS[0];
export const itemObj = (id) => DECOR_ITEMS.find(d => d.id === id) || null;
export const roofItemObj = (id) => ROOF_ITEMS.find(d => d.id === id) || null;
export const plantTypeObj = (id) => PLANT_TYPES.find(p => p.id === id) || PLANT_TYPES[0];
export const petTypeObj = (id) => PET_TYPES.find(p => p.id === id) || PET_TYPES[0];
export const getPlantStage = (water = 0) => { let cur = PLANT_STAGES[0]; for (const s of PLANT_STAGES) if (water >= s.need) cur = s; return cur; };

export function makeDefaultRoom(floorId) {
  return { mood: floorId === 'B1' ? 'night_cottage' : null, bgMode: 'wide', placed: [] };
}

export function buildPreset({
  enabledFloors = [...FLOOR_ORDER], devotionOn = false, children = [{ id: 'k1', name: '첫째' }],
  houseMood = 'french_wood', hobbies = ['카페 가서 책 읽기', '하고 싶은 거 하기'], readingGenres = ['essay', 'health'],
  fontScale = 'md', fontFamily = 'dodum', simpleMode = false
} = {}) {
  const cleaned = (enabledFloors || []).filter(f => f !== '6F' && FLOOR_ORDER.includes(f));
  const finalFloors = Array.from(new Set(['RF', '1F', '2F', '3F', 'B1', ...cleaned]));
  const routines = [];
  let seq = 1;
  finalFloors.forEach(fid => {
    (DEFAULT_ROUTINES_BY_FLOOR[fid] || []).forEach(r => routines.push({ id: `rt_${fid}_${seq++}`, floorId: fid, ...r }));
    if (fid === '2F' && devotionOn) (DEFAULT_ROUTINES_BY_FLOOR['2F_devotion'] || []).forEach(r => routines.push({ id: `rt_dev_${seq++}`, floorId: '2F', ...r }));
  });

  const rooms = {};
  FLOOR_ORDER.forEach(fid => { rooms[fid] = makeDefaultRoom(fid); });

  return {
    config: {
      enabledFloors: finalFloors, devotionOn, children, houseMood, hobbies, readingGenres,
      fontScale, fontFamily, simpleMode, bedtimeStandard: 'charge30',
      wisdomLocation: 'B1', soundOn: true, onboarded: false,
      showDecorTut: true, migratedEmptyV9: true,
      gcalEnabled: false, gcalCalendars: [], gcalWriteCalendar: 'primary',
      seenGuides: {}
    },
    routines,
    digitalRules: { altActions: ['종이책 5쪽', '따뜻한 차 한 잔', '창밖 밤하늘 3분', '목·어깨 스트레칭 5분'] },
    prayers: [],
    homeTips: [...DEFAULT_HOME_TIPS],
    customQuotes: [],
    customHobbies: [],
    studyPlans: [],
    lifePlanners: [],
    goalPlanners: [],
    decor: {
      coins: 120, waterDrops: 4, seeds: 3, dailyEarnedCoins: 0, dailyCoinDate: '',
      claimedBoxes: {}, bonusClaims: {}, counts: {},
      unlockedItems: DECOR_ITEMS.filter(d => d.starter).map(d => d.id),
      unlockedRoof: ROOF_ITEMS.filter(d => d.starter).map(d => d.id),
      unlockedPets: ['calico_cat'],
      plants: { '2F': { type: 'monstera', water: 3 }, '3F': { type: 'olive', water: 1 } },
      rooftop: { water: 2, birdVisits: 1 },
      rooms
    }
  };
}
// === END OF config.js ===
