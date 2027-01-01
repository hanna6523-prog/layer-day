const BASE_RULES = {
  talk: [/"[^"]+"/, /'[^']+'/, /라고\s?했/, /대화|엄마|아빠|아이|남편|친구|언니|동료|말씀/],
  study: [/p\.\d+|\d+쪽/, /책|독서|밑줄|문장|강의|배움|공부|요약|유튜브|인강/],
  workshop: [/☐|\[ \]/, /프로젝트|작업|기획|업무|개발|디자인|마감|완료|할\s?일|레슨/],
  thought: [/\?$/, /생각|고민|아이디어|문득|왜|에세이|글감|영감|질문|회고/],
  daily: [/감사|산책|카페|점심|저녁|날씨|외식|기분|오늘|운동|차/],
};

export function predictRoom(text = '', learnedMap = {}) {
  const cleaned = String(text).trim();
  if (!cleaned) return 'daily';

  for (const [kw, roomId] of Object.entries(learnedMap)) {
    if (kw.length >= 2 && cleaned.includes(kw)) return roomId;
  }

  let best = 'daily';
  let maxScore = 0;

  for (const [roomId, patterns] of Object.entries(BASE_RULES)) {
    const score = patterns.reduce((acc, rx) => acc + (rx.test(cleaned) ? 1 : 0), 0);
    if (score > maxScore) {
      maxScore = score;
      best = roomId;
    }
  }
  return best;
}

export function extractKeyword(text = '') {
  const words = String(text)
    .replace(/[^\s가-힣a-zA-Z0-9]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && w.length <= 6);
  return words[0] || null;
}
