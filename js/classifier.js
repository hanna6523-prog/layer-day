const BASE_RULES = {
  talk: [
    /"[^"]+"/, /'[^']+'/, /라고\s?했/, /said|told me/i,
    /대화|어록|엄마|아빠|아이|남편|친구|언니|동료|말씀|family|friend|talk/i,
  ],
  study: [
    /p\.\d+|\d+쪽/,
    /책|독서|밑줄|문장|강의|배움|공부|요약|유튜브|인강|book|read|study|lesson|quote/i,
  ],
  workshop: [
    /^(\[\s?\]|☐|☑|할\s?일|todo)/i,
    /프로젝트|작업|기획|업무|개발|디자인|마감|완료|할\s?일|일정|약속|치과|병원|회의|레슨|work|task|project|meeting|deadline/i,
  ],
  thought: [
    /\?$/,
    /생각|고민|아이디어|문득|왜|에세이|글감|영감|질문|회고|thought|idea|wonder|essay|reflect/i,
  ],
  daily: [
    /감사|고마워|고맙|산책|카페|점심|저녁|날씨|외식|기분|오늘|운동|차|grateful|thankful|walk|coffee|today/i,
  ],
};

const DATE_PATTERNS = [
  /(\d{1,2}\s?월\s?\d{1,2}\s?일(?:\s?(?:오전|오후)?\s?\d{1,2}\s?시(?:\s?\d{1,2}분)?)?)/,
  /(\d{1,2}\/\d{1,2}(?:\s?\d{1,2}:\d{2})?)/,
  /((?:오늘|내일|모레|글피|이번\s?주|다음\s?주)\s*(?:[월화수목금토일]요일?)?\s*(?:아침|점심|저녁|오전|오후)?\s*(?:\d{1,2}\s?시(?:\s?\d{1,2}분)?)?)/,
  /([월화수목금토일]요일\s*(?:오전|오후|아침|점심|저녁)?\s*(?:\d{1,2}\s?시)?)/,
  /((?:오전|오후)\s?\d{1,2}\s?시(?:\s?\d{1,2}분)?)/,
  /\b(tomorrow|today|next week|mon|tue|wed|thu|fri|sat|sun)(?:\s+\d{1,2}(?::\d{2})?\s?(?:am|pm)?)?\b/i,
  /\b(\d{1,2}(?::\d{2})?\s?(?:am|pm))\b/i,
];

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

export function detectScheduleDate(text = '') {
  for (const rx of DATE_PATTERNS) {
    const m = String(text).match(rx);
    if (m && m[0].trim().length >= 2) {
      // '오늘' 단독 단어는 일반 일기와 구분하기 위해 시간·요일이 붙거나 일정 키워드가 있을 때만 추출
      const hit = m[0].trim();
      if (hit === '오늘' || hit.toLowerCase() === 'today') continue;
      return hit;
    }
  }
  return '';
}

export function parseLine(rawLine = '', learnedMap = {}) {
  const original = String(rawLine).trim();
  let content = original;
  let entryType = 'note';
  let isDone = false;
  let explicit = false;
  let forcedRoom = null;

  // 1) 할 일 감지 ([], [x], ☐, 할일:, todo:)
  const todoPrefix = /^(?:(\[\s?\]|☐|☑️?|할\s?일\s*[:：]|todo\s*[:：]|to-do\s*[:：])|(\[[xX]\]|☑))\s*/i;
  const todoMatch = original.match(todoPrefix);
  if (todoMatch) {
    entryType = 'todo';
    explicit = true;
    isDone = Boolean(todoMatch[2]);
    content = original.replace(todoPrefix, '').trim() || original;
    forcedRoom = 'workshop';
  }
  // 2) 감사 감지 (감사:, 🙏, grateful:, 고마워/감사해)
  else if (/^(🙏|감사\s*[:：]|gratitude\s*[:：]|grateful\s*[:：])/i.test(original)) {
    entryType = 'gratitude';
    explicit = true;
    content = original.replace(/^(🙏|감사\s*[:：]|gratitude\s*[:：]|grateful\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'daily';
  }
  // 3) 일정 명시 감지 (일정:, 📅, schedule:)
  else if (/^(📅|일정\s*[:：]|약속\s*[:：]|schedule\s*[:：])/i.test(original)) {
    entryType = 'schedule';
    explicit = true;
    content = original.replace(/^(📅|일정\s*[:：]|약속\s*[:：]|schedule\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'workshop';
  }
  // 4) 어록/대화 명시 감지 (어록:, 💬, quote:)
  else if (/^(💬|어록\s*[:：]|대화\s*[:：]|quote\s*[:：])/i.test(original)) {
    entryType = 'quote';
    explicit = true;
    content = original.replace(/^(💬|어록\s*[:：]|대화\s*[:：]|quote\s*[:：])\s*/i, '').trim() || original;
    forcedRoom = 'talk';
  }

  const scheduledText = detectScheduleDate(content);

  // 명시적 말머리가 없어도 자연어 문맥으로 감사 · 일정 · 어록 자동 감지
  if (entryType === 'note') {
    if (/감사|고마워|고맙다|고맙네|행복했|grateful|thankful/i.test(content)) {
      entryType = 'gratitude';
      forcedRoom = 'daily';
    } else if (scheduledText && (/약속|치과|병원|회의|모임|상담|마감|예약|수업|레슨|방문|출발|만나|meeting|appt|dentist|call/i.test(content) || /\d{1,2}\s?시|\d{1,2}\/\d{1,2}|\d{1,2}\s?월/.test(scheduledText))) {
      entryType = 'schedule';
      forcedRoom = 'workshop';
    } else if (/"[^"]+"/.test(content) || /라고\s?했/.test(content)) {
      entryType = 'quote';
      forcedRoom = 'talk';
    }
  }

  const roomId = forcedRoom || predictRoom(content, learnedMap);

  return {
    content,
    roomId,
    entryType,
    scheduledText: entryType === 'schedule' ? (scheduledText || '') : '',
    isDone,
    explicit,
  };
}

/**
 * 여러 줄을 한꺼번에 입력했을 때,
 * 감사·일정·할 일·어록처럼 서로 다른 구조가 2줄 이상 섞여 있으면 자동 분리.
 * 일반 여러 줄 일기/감상은 1장의 카드로 자연스럽게 유지.
 */
export function parseSmartInput(fullText = '', learnedMap = {}, allowMultiSplit = true) {
  const cleaned = String(fullText).trim();
  if (!cleaned) return [];

  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1 || !allowMultiSplit) {
    return [parseLine(cleaned, learnedMap)];
  }

  const parsedLines = lines.map((l) => parseLine(l, learnedMap));
  const structuredCount = parsedLines.filter((p) => p.explicit || p.entryType !== 'note').length;
  const distinctTypes = new Set(parsedLines.map((p) => p.entryType)).size;

  if (structuredCount >= 2 || (structuredCount >= 1 && distinctTypes >= 2)) {
    return parsedLines;
  }

  return [parseLine(cleaned, learnedMap)];
}
