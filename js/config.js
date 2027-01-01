
window.CC = window.CC || {};

window.CC.CONFIG = {
  VERSION: "40.0",
  STORAGE_KEY: "layer_record_v40",
  LEGACY_KEY: "layer_day_v10",
  PHOTO_DB_NAME: "layer_photos_v40",
  PHOTO_STORE: "photos",

  // 빈 첫 책 방지: 조각 수 + 책 본문(🔖) 최소 편수 동시 충족 시 제본
  FIRST_BOOK_PIECES: 10,
  FIRST_BOOK_MIN_BODY: 3,
  NEXT_BOOK_PIECES: 30,
  NEXT_BOOK_MIN_BODY: 8,
  LETTER_INTERVAL: 10,

  ASSETS: {
    mailboxClosed: "assets/items/mailbox_closed.png",
    mailboxOpen: "assets/items/mailbox_open.png",
    mascotWink: "assets/items/mascot_cheung_wink.png",
    mascotLetter: "assets/items/mascot_cheung_letter.png",
    mascotCheer: "assets/items/mascot_cheung_cheer.png",
    seasonProps: {
      spring: { label: "봄", src: "assets/items/sn_spring_blossom_vase.png" },
      summer: { label: "여름", src: "assets/items/sn_summer_lemonade_tray.png" },
      autumn: { label: "가을", src: "assets/items/sn_autumn_candle_warmer.png" },
      winter: { label: "겨울", src: "assets/items/sn_winter_mini_tree.png" }
    }
  },

  TOPICS: {
    life:  { id: "life",  label: "일상", color: "#7B9076" },
    talk:  { id: "talk",  label: "대화", color: "#C2846B" },
    mind:  { id: "mind",  label: "생각", color: "#74839E" },
    study: { id: "study", label: "배움", color: "#A2865E" },
    work:  { id: "work",  label: "일",   color: "#6C777A" }
  },

  // O/X가 명확한 보편 단어 칩 8개
  DEFAULT_WORD_CHIPS: [
    "산책", "운동", "스트레칭",
    "환기", "청소", "빨래",
    "독서", "공부"
  ],

  QUICK_CHIPS: [
    { id: "q_good",  label: "😊 좋음",        topic: "mind", tag: "좋음" },
    { id: "q_okay",  label: "😐 보통",        topic: "life", tag: "보통" },
    { id: "q_tired", label: "😮‍💨 피곤",      topic: "life", tag: "피곤" },
    { id: "q_rest",  label: "☕ 휴식",        topic: "life", tag: "휴식" },
    { id: "q_meal",  label: "🍽️ 맛있는 식사", topic: "life", tag: "맛있는 식사" }
  ],

  PLACEHOLDERS: [
    "할 일, 생각, 한 줄 메모 입력",
    "예: 20분 산책, 책 15쪽 읽음",
    "예: 우유 사기, 치과 예약",
    "사진이나 짧은 한 마디도 바로 기록"
  ],

  QUESTIONS: [
    "오늘 가장 기억에 남는 장면은 무엇인가요?",
    "오늘 누군가와 나눈 말 중 떠오르는 한 마디가 있나요?",
    "지금 머릿속에서 가장 신경 쓰이는 일은 무엇인가요?",
    "오늘 하루 중 잠깐이라도 기분이 좋았던 순간은?",
    "요즘 자주 미루고 있는 일 하나만 적어볼까요?",
    "최근에 새로 알게 되거나 인상 깊었던 문장이 있나요?",
    "오늘 나에게 수고했다고 말해주고 싶은 일은?",
    "이번 주 안에 꼭 처리해야 할 일은 무엇인가요?"
  ],

  SAMPLE_BUBBLES: [
    {
      label: "예시 · 반복",
      text: "퇴근길 20분 산책",
      badges: ["일상", "✓ 산책", "횟수 집계"],
      hint: "반복 일상은 기록집 1쪽에 횟수로만 묶여요."
    },
    {
      label: "예시 · 글",
      text: "요즘 좀 바빴는데 오랜만에 마음이 편해졌다.",
      badges: ["생각", "🔖 책 수록"],
      hint: "생각·대화·느낌은 기록집 본문에 실려요."
    },
    {
      label: "예시 · 사진",
      text: "오늘 잘 나온 사진 한 장",
      badges: ["일상", "🖼️ 벽 액자", "🔖 책 수록"],
      hint: "사진은 서재 위 벽면에 걸어둘 수 있어요."
    }
  ],

  getCurrentSeason() {
    const m = new Date().getMonth() + 1;
    if (m >= 3 && m <= 5) return "spring";
    if (m >= 6 && m <= 8) return "summer";
    if (m >= 9 && m <= 11) return "autumn";
    return "winter";
  }
};
