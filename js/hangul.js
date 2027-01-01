const STOP_WORDS = new Set([
  '오늘','내일','어제','모레','그냥','너무','정말','진짜','우리','이번','다음','지금','아침','점심','저녁',
  '그리고','하지만','그래서','조금','많이','매우','항상','가끔','여기','저기','이거','저거','무슨','어떤',
  'today','tomorrow','yesterday','just','very','really','this','that','with','from','about','have',
]);

// 모바일 축약어·반복 연타 정규화
function normalizeForClassify(raw = '') {
  let s = String(raw).trim();
  // 반복 글자 축약 (고마워어어 -> 고마워)
  s = s.replace(/([가-힣a-zA-Z])\1{2,}/g, '$1$1');
  // URL 마스킹 (시간/날짜 오탐 방지)
  const urls = s.match(/https?:\/\/\S+/gi) || [];
  const noUrl = s.replace(/https?:\/\/\S+/gi, ' ');
  // 모바일 줄임말 보정
  const expanded = noUrl
    .replace(/(^|\s)낼(?=\s|$|[0-9오아점저])/g, '$1내일')
    .replace(/(^|\s)담주/g, '$1다음주')
    .replace(/금욜/g, '금요일').replace(/토욜/g, '토요일').replace(/일욜/g, '일요일')
    .replace(/월욜/g, '월요일').replace(/화욜/g, '화요일').replace(/수욜/g, '수요일').replace(/목욜/g, '목요일')
    .replace(/유튭|유투브/g, '유튜브')
    .replace(/고마웡|고맙당|고맙네|감사행|감사해용/g, '감사')
    .replace(/독셔/g, '독서').replace(/생갓/g, '생각');
  return { raw: s, clean: expanded, compact: expanded.replace(/\s+/g, ''), urls };
}

const ROOM_WEIGHTS = {
  talk: [
    [/["“”'‘’][^"“”'‘’]{2,}["“”'‘’]/, 3],
    [/라고\s?했|said|told me/i, 3],
    [/대화|어록|통화|카톡|톡했|문자|엄마|아빠|아이|남편|친구|언니|동료|말씀|💬/i, 2],
  ],
  study: [
    [/p\.\s?\d+|\d+\s?쪽/i, 3],
    [/책|독서|밑줄|문장|강의|배움|공부|요약|유튜브|인강|아티클|논문|📚|book|study|lesson/i, 2],
  ],
  workshop: [
    [/프로젝트|작업|기획|업무|개발|디자인|마감|회의|레슨|출력|준비|제출|결제|예약|치과|병원|약속|📅|☑️/i, 2],
    [/할\s?일|해야\s?돼|해야\s?지|사야\s?됨|챙겨야|까먹지|todo|task|meeting|deadline/i, 2],
  ],
  thought: [
    [/글감|에세이|아이디어|영감|다짐|회고|문득|고민|💭|💡|essay|idea|reflect/i, 3],
    [/생각|질문|왜\s|wonder|thought|\?$/i, 1.5],
  ],
  daily: [
    [/산책|카페|점심|저녁|날씨|외식|기분|운동|차\s?한\s?잔|노을|커피|간식|🙏|walk|coffee|sunset/i, 2],
  ],
};

const DATE_PATTERNS = [
  /(\d{1,2}\s*월\s*\d{1,2}\s*일(?:\s*(?:오전|오후)?\s*\d{1,2}\s*시(?:\s*\d{1,2}\s*분|반)?)?)/,
  /(?<!\d)(\d{1,2}\/\d{1,2})(?!\/\d|\s*박자)(?:\s*\d{1,2}:\d{2})?/,
  /((?:내일|모레|글피|이번\s*주|다음\s*주)\s*(?:[월화수목금토일]요일?)?\s*(?:아침|점심|저녁|오전|오후)?\s*(?:(?:\d{1,2}|[한두세네다여일여아열]{1,2})\s*시(?:\s*\d{1,2}\s*분|\s*반)?)?)/,
  /([월화수목금토일]요일\s*(?:오전|오후|아침|점심|저녁)?\s*(?:(?:\d{1,2}|[한두세네다여일여아열]{1,2})\s*시(?:\s*반)?)?)/,
  /((?:오전|오후)?\s*(?:\d{1,2}|[한두세네다여일여아열]{1,2})\s*시(?:\s*\d{1,2}\s*분|\s*반)?)/,
  /\b(tomorrow|next week|mon|tue|wed|thu|fri|sat|sun)(?:\s+\d{1,2}(?::\d{2})?\s?(?:am|pm)?)?\b/i,
  /\b(\d{1,2}(?::\d{2})?\s?(?:am|pm))\b/i,
];

const PAST_TENSE_RX = /(어제|그제|지난\s?주|다녀옴|다녀왔|갔다옴|갔다왔|끝남|끝났|완료함|마쳤|했음|했어|였다|이었|went|finished|done)/i;
const HOMONYM_AUDIT_RX = /(감사팀|감사원|감사실|세무\s?감사|회계\s?감사|내부\s?감사|외부\s?감사)/;
const NEGATIVE_GRATITUDE_RX = /(안\s?고마|안\s?감사|감사하지\s?않|고맙지\s?않)/;
const CANCEL_SCHEDULE_RX = /(취소됨|취소됐|취소함|미뤄짐|미뤄졌|cancelled|canceled)/i;
const HOMONYM_FRAUD_RX = /(보이스\s?피싱|사기꾼|사기\s?당|사기\s?주의|전세\s?사기)/;

export function detectScheduleDate(rawText = '') {
  const { clean } = normalizeForClassify(rawText);
  // 전화번호·금액 제거
  const safe = clean.replace(/\d{2,4}-\d{3,4}-\d{4}/g, ' ').replace(/\d{1,3}(,\d{3})+원?/g, ' ');
  for (const rx of DATE_PATTERNS) {
    const m = safe.match(rx);
    if (m && m[0].trim().length >= 2) {
      const hit = m[0].trim();
      if (hit === '오늘' || hit.toLowerCase() === 'today') continue;
      return hit;
    }
  }
  return '';
}

export function extractKeyword(text = '') {
  const words = String(text)
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[^\s가-힣a-zA-Z0-9]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && w.length <= 7 && !STOP_WORDS.has(w.toLowerCase()) && !/^\d+$/.test(w));
  return words[0] || null;
}

export function predictRoom(text = '', learnedMap = {}) {
  return parseLine(text, learnedMap).roomId;
}

export function parseLine(rawLine = '', learnedMap = {}) {
  const original = String(rawLine).trim();
  const { clean, compact, urls } = normalizeForClassify(original);

  let content = original;
  let entryType = 'note';
  let isDone = false;
  let explicit = false;
  let forcedRoom = null;

  // 1단계: 명시적 말머리 또는 목록 기호 (-, *, •, 1.)
  const todoPrefix = /^(?:(\[\s?\]|☐|☑️?|할\s?일\s*[:：]|todo\s*[:：]|to-do\s*[:：])|(\[[xX]\]|☑))\s*/i;
  const bulletPrefix = /^(?:[-*•]|(?:\d{1,2}\.))\s+/;

  const todoMatch = original.match(todoPrefix);
  if (todoMatch) {
    entryType = 'todo'; explicit = true; isDone = Boolean(todoMatch[2]);
    content = original.replace(todoPrefix, '').trim() || original;
    forcedRoom = 'workshop';
  } else if (/^(🙏|감사\s*[:：]|gratitude\s*[:：]|grateful\s*[:：])/i.test(original)) {
    entryType = 'gratitude'; explicit = true;
    content = original.replace(/^(🙏|감사\s*[:：]|gratitude\s*[:：]|grateful\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'daily';
  } else if (/^(📅|일정\s*[:：]|약속\s*[:：]|schedule\s*[:：])/i.test(original)) {
    entryType = 'schedule'; explicit = true;
    content = original.replace(/^(📅|일정\s*[:：]|약속\s*[:：]|schedule\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'workshop';
  } else if (/^(💬|어록\s*[:：]|대화\s*[:：]|quote\s*[:：])/i.test(original)) {
    entryType = 'quote'; explicit = true;
    content = original.replace(/^(💬|어록\s*[:：]|대화\s*[:：]|quote\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'talk';
  } else if (/^(💡|글감\s*[:：]|아이디어\s*[:：]|에세이\s*[:：]|idea\s*[:：])/i.test(original)) {
    entryType = 'idea'; explicit = true;
    content = original.replace(/^(💡|글감\s*[:：]|아이디어\s*[:：]|에세이\s*[:：]|idea\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'thought';
  } else if (bulletPrefix.test(original) && original.length <= 36) {
    entryType = 'todo'; explicit = true;
    content = original.replace(bulletPrefix, '').trim() || original;
    forcedRoom = 'workshop';
  }

  const scheduledText = detectScheduleDate(content);
  const isPast = PAST_TENSE_RX.test(clean);
  const isCancelled = CANCEL_SCHEDULE_RX.test(clean);
  const bodyNoPunct = clean.replace(/[.!?~]+$/g, '').trim();

  // 2단계: 자연어 타입 추론 (동음이의어·부정문·과거시제 방어)
  if (entryType === 'note') {
    if (/감사|고마워|고맙|행복했|grateful|thankful/i.test(clean) && !HOMONYM_AUDIT_RX.test(clean) && !NEGATIVE_GRATITUDE_RX.test(clean)) {
      entryType = 'gratitude';
    } else if (scheduledText && !isPast && !isCancelled && (/약속|치과|병원|회의|모임|상담|마감|예약|수업|레슨|방문|출발|만나|meeting|appt|dentist|call/i.test(clean) || /\d{1,2}\s*시|\d{1,2}\/\d{1,2}|\d{1,2}\s*월|반/.test(scheduledText))) {
      entryType = 'schedule';
    } else if (/["“”][^"“”]{2,}["“”]/.test(content) || /라고\s?했/.test(clean)) {
      entryType = 'quote';
    } else if (!HOMONYM_FRAUD_RX.test(clean) && (/(하기|사기|챙기기|출력|보내기|확인하기|해야\s?돼|해야\s?지|사야\s?됨|챙겨야|까먹지\s?말기)$/.test(bodyNoPunct) && bodyNoPunct.length <= 32)) {
      entryType = 'todo';
    } else if (/글감|아이디어|에세이|영감|\?$|idea|essay|wonder/i.test(clean)) {
      entryType = 'idea';
    }
  }

  // 3단계: 방 점수 계산 (URL + 사용자 학습 + 가중치 규칙)
  const scores = { daily: 0, talk: 0, study: 0, workshop: 0, thought: 0 };

  if (urls.length) {
    const joined = urls.join(' ').toLowerCase();
    if (/youtu|blog|brunch|medium|notion|velog|news|article/.test(joined)) scores.study += 3.5;
    else if (/map|naver\.me|kko\.to|place/.test(joined)) scores.daily += 3;
    else scores.study += 2;
  }

  // 사용자 학습 키워드 (명시적 말머리가 없을 때 최우선 가중치)
  if (!explicit) {
    for (const [kw, rId] of Object.entries(learnedMap || {})) {
      if (kw.length >= 2 && !STOP_WORDS.has(kw) && (clean.includes(kw) || compact.includes(kw))) {
        scores[rId] = (scores[rId] || 0) + 4;
      }
    }
  }

  if (entryType === 'gratitude') scores.daily += 3;
  if (entryType === 'schedule' || entryType === 'todo') scores.workshop += 3;
  if (entryType === 'quote') scores.talk += 3;
  if (entryType === 'idea') scores.thought += 2.5;

  for (const [rId, rules] of Object.entries(ROOM_WEIGHTS)) {
    for (const [rx, w] of rules) {
      if (rx.test(clean) || rx.test(compact)) scores[rId] += w;
    }
  }

  if (forcedRoom) {
    return {
      content, roomId: forcedRoom, entryType,
      scheduledText: entryType === 'schedule' ? scheduledText : '',
      isDone, explicit, confidence: 'high', altRoomId: null,
    };
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topRoom, topScore] = ranked[0];
  const [secRoom, secScore] = ranked[1];

  let roomId = topScore > 0 ? topRoom : 'daily';
  let confidence = 'high';
  let altRoomId = null;

  if (topScore === 0) {
    confidence = 'low';
  } else if (secScore > 0 && topScore - secScore <= 1) {
    confidence = 'tie';
    altRoomId = secRoom;
  }

  return {
    content, roomId, entryType,
    scheduledText: entryType === 'schedule' ? scheduledText : '',
    isDone, explicit, confidence, altRoomId,
  };
}

// 보수적 줄별 분리: 명시적 말머리가 2줄 이상이거나, 실행형(감사/일정/할 일)이 섞일 때만 분리
export function parseSmartInput(fullText = '', learnedMap = {}, allowMultiSplit = true) {
  const cleaned = String(fullText).trim();
  if (!cleaned) return [];
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1 || !allowMultiSplit) return [parseLine(cleaned, learnedMap)];

  const parsedLines = lines.map((l) => parseLine(l, learnedMap));
  const explicitCount = parsedLines.filter((p) => p.explicit).length;
  const actionTypes = new Set(parsedLines.filter((p) => ['gratitude', 'schedule', 'todo'].includes(p.entryType)).map((p) => p.entryType));

  if (explicitCount >= 2 || actionTypes.size >= 2) {
    return parsedLines;
  }
  return [parseLine(cleaned, learnedMap)];
}
