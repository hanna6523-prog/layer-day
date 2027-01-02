const STOP_WORDS = new Set([
  '오늘','내일','어제','모레','그냥','너무','정말','진짜','우리','이번','다음','지금','아침','점심','저녁',
  '그리고','하지만','그래서','조금','많이','매우','항상','가끔','여기','저기','이거','저거','무슨','어떤',
  '오전','오후','시간','하루','정도','약간','다시','계속','바로','먼저','나중','그때',
  'today','tomorrow','yesterday','just','very','really','this','that','with','from','about','have','been',
]);

const KW_STOP_WORDS = new Set([
  '도착','입장','퇴장','출발','귀가','탑승','하차','이동','시작','완료','끝남','예약','방문','진행','확인','정리','준비','기록','메모',
]);

const KO_HOURS = {
  한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12,
};

const KO_WEEKDAYS = { 일: 0, 월: 1, 화: 2, 수: 3, 목: 4, 금: 5, 토: 6 };

export function toIsoDate(tsOrDate = Date.now()) {
  const d = tsOrDate instanceof Date ? tsOrDate : new Date(tsOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseIsoToTimestamp(isoStr = '', timeRefTs = Date.now()) {
  const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return timeRefTs;
  const ref = new Date(timeRefTs);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), ref.getHours(), ref.getMinutes(), ref.getSeconds()).getTime();
}

export function resolveScheduleIsoDate(rawStr = '', baseTs = Date.now()) {
  const s = String(rawStr || '').trim();
  if (!s) return '';

  // 1) YYYY-MM-DD / YYYY.M.D / YYYY년 M월 D일
  const full = s.match(/(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/);
  if (full) {
    const d = new Date(Number(full[1]), Number(full[2]) - 1, Number(full[3]));
    if (!Number.isNaN(d.getTime())) return toIsoDate(d);
  }

  const base = new Date(baseTs);
  base.setHours(0, 0, 0, 0);

  // 2) M월 D일 또는 M/D
  const md = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/) || s.match(/(?:^|[^\d/])(\d{1,2})\/(\d{1,2})(?!\/\d|\s*박자)/);
  if (md) {
    const mo = Number(md[1]);
    const dy = Number(md[2]);
    if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
      let yr = base.getFullYear();
      const baseMo = base.getMonth() + 1;
      // 11~12월에 1~3월 일정을 적으면 다음 해로 인식 (단, 1월에 1/1 적으면 올해 과거 날짜 유지)
      if (baseMo >= 10 && mo <= 3) yr += 1;
      return toIsoDate(new Date(yr, mo - 1, dy));
    }
  }

  // 3) 내일 / 모레 / 글피 / tomorrow
  if (/내일|tomorrow/i.test(s)) {
    const d = new Date(base); d.setDate(d.getDate() + 1); return toIsoDate(d);
  }
  if (/모레/.test(s)) {
    const d = new Date(base); d.setDate(d.getDate() + 2); return toIsoDate(d);
  }
  if (/글피/.test(s)) {
    const d = new Date(base); d.setDate(d.getDate() + 3); return toIsoDate(d);
  }

  // 4) 다음주/이번주/요일
  const wk = s.match(/(다음\s*주|이번\s*주)?\s*([일월화수목금토])요일?/);
  if (wk && KO_WEEKDAYS[wk[2]] !== undefined) {
    const targetDay = KO_WEEKDAYS[wk[2]];
    const curDay = base.getDay();
    let diff = targetDay - curDay;
    if (wk[1] && /다음/.test(wk[1])) {
      diff = (7 - curDay) + targetDay;
      if (diff <= 0) diff += 7;
    } else if (diff < 0) {
      diff += 7;
    }
    const d = new Date(base); d.setDate(d.getDate() + diff);
    return toIsoDate(d);
  }

  // 5) 시각만 있는 경우 기준일 반환
  if (/(?:\d{1,2}|열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시|\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/i.test(s)) {
    return toIsoDate(base);
  }

  return '';
}

export function getItemScheduleIso(item) {
  if (!item) return '';
  if (item.scheduledDate && /^\d{4}-\d{2}-\d{2}$/.test(item.scheduledDate)) return item.scheduledDate;
  if (item.scheduledText) {
    const fromText = resolveScheduleIsoDate(item.scheduledText, item.createdAt || Date.now());
    if (fromText) return fromText;
  }
  if (item.entryType === 'schedule') {
    const fromBody = resolveScheduleIsoDate(item.content || '', item.createdAt || Date.now());
    if (fromBody) return fromBody;
    return toIsoDate(item.createdAt || Date.now());
  }
  return '';
}

export function getDdayInfo(isoStr = '') {
  const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { diffDays: null, label: '' };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  let label = '';
  if (diffDays === 0) label = 'D-Day';
  else if (diffDays > 0) label = `D-${diffDays}`;
  else label = `D+${Math.abs(diffDays)}`;
  return { diffDays, label };
}

export function isUpcomingSchedule(item) {
  if (!item || item.entryType !== 'schedule' || item.isDone) return false;
  const iso = getItemScheduleIso(item);
  if (!iso) return false;
  return iso >= toIsoDate(Date.now());
}

function normalizeForClassify(raw = '') {
  let s = String(raw).trim();
  s = s.replace(/([가-힣a-zA-Z])\1{2,}/g, '$1$1');
  const urls = s.match(/https?:\/\/\S+/gi) || [];
  const noUrl = s.replace(/https?:\/\/\S+/gi, ' ');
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
    [/프로젝트|작업|기획|업무|개발|웹앱|웹사이트|코딩|배포|출시|업데이트|테스트|디자인|마감|회의|레슨|출력|제출|결제|완성|가동|버그|수정|📅|☑️/i, 2],
    [/(?:^|\s)(?:웹|앱)(?=$|\s|앱|사이트|페이지|으로|에서|을|이|은)/, 2],
    [/할\s?일|해야\s?돼|해야\s?지|사야\s?됨|챙겨야|까먹지|todo|task|meeting|deadline/i, 2],
  ],
  thought: [
    [/글감|에세이|아이디어|영감|다짐|회고|문득|고민|💭|💡|essay|idea|reflect/i, 3],
    [/생각|질문|왜\s|wonder|thought|\?$/i, 1.5],
  ],
  daily: [
    [/산책|카페|점심|저녁|날씨|외식|기분|운동|차\s?한\s?잔|노을|커피|간식|짜장면|브런치|디저트|맛집|🙏|walk|coffee|sunset/i, 2],
    [/롯데월드|롯데몰|에버랜드|나들이|놀이공원|퍼레이드|동화극장|키즈토리아|신밧드|어트랙션|놀이기구|키즈카페|아쿠아리움|동물원|식물원|여행|소풍|공원|캠핑|도착|입장|퇴장|귀가|탑승/i, 2.5],
  ],
};

const DATE_PATTERNS = [
  /(\d{1,2}\s*월\s*\d{1,2}\s*일(?:\s*(?:오전|오후)?\s*\d{1,2}\s*시(?:\s*\d{1,2}\s*분|\s*반)?)?)/,
  /(?:^|[^\d/])(\d{1,2}\/\d{1,2}(?:\s*\d{1,2}:\d{2})?)(?!\/\d|\s*박자)/,
  /((?:내일|모레|글피|이번\s*주|다음\s*주)\s*(?:[월화수목금토일]요일?)?\s*(?:아침|점심|저녁|오전|오후)?\s*(?:(?:\d{1,2}|열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시(?:\s*\d{1,2}\s*분|\s*반)?)?)/,
  /([월화수목금토일]요일\s*(?:오전|오후|아침|점심|저녁)?\s*(?:(?:\d{1,2}|열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시(?:\s*\d{1,2}\s*분|\s*반)?)?)/,
  /((?:오전|오후)?\s*(?:\d{1,2}|열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시(?:\s*\d{1,2}\s*분|\s*반)?)/,
  /\b(tomorrow|next week|mon|tue|wed|thu|fri|sat|sun)(?:\s+\d{1,2}(?::\d{2})?\s?(?:am|pm)?)?\b/i,
  /\b(\d{1,2}(?::\d{2})?\s?(?:am|pm))\b/i,
];

const FUTURE_DATE_RX = /(내일|모레|글피|다음\s*주|이번\s*주|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\/\d{1,2}|[월화수목금토일]요일|tomorrow|next week)/i;
const PAST_OR_LOG_RX = /(어제|그제|지난\s?주|다녀옴|다녀왔|갔다옴|갔다왔|끝남|끝났|완료함|마쳤|했음|했어|였다|이었|도착|입장|퇴장|귀가|탑승|하차|완성|가동|성공|먹음|먹었|마심|마셨|갔음|왔음|went|finished|arrived|done)/i;
const SCHEDULE_INTENT_RX = /(약속|예약|치과|병원|접종|검진|회의|모임|상담|마감|수업|레슨|예비소집일|소집일|입학식|졸업식|참관수업|학부모|방문|만나|출발\s?예정|미팅|면접|meeting|appt|dentist|call|booking)/i;
const OUTING_LOG_RX = /(롯데월드|롯데몰|에버랜드|퍼레이드|동화극장|키즈토리아|신밧드|놀이공원|어트랙션|놀이기구|키즈카페|아쿠아리움|나들이|소풍|동물원|여행)/;
const CLOCK_TIME_GLOBAL_RX = /(?:\d{1,2}|열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시(?:\s*\d{1,2}\s*분|\s*반)?/g;
const HOMONYM_AUDIT_RX = /(감사팀|감사원|감사실|세무\s?감사|회계\s?감사|내부\s?감사|외부\s?감사)/;
const NEGATIVE_GRATITUDE_RX = /(안\s?고마|안\s?감사|감사하지\s?않|고맙지\s?않)/;
const CANCEL_SCHEDULE_RX = /(취소됨|취소됐|취소함|미뤄짐|미뤄졌|cancelled|canceled)/i;
const HOMONYM_FRAUD_RX = /(보이스\s?피싱|사기꾼|사기\s?당|사기\s?주의|전세\s?사기)/;

function isElapsedClockTime(timeStr = '', fullText = '') {
  if (!timeStr || FUTURE_DATE_RX.test(fullText)) return false;
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const koMatch = timeStr.match(/(오전|오후)?\s*(\d{1,2}|열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시(?:\s*(\d{1,2})\s*분|\s*(반))?/);
  if (koMatch) {
    const ampm = koMatch[1] || '';
    let h = /^\d+$/.test(koMatch[2]) ? Number(koMatch[2]) : (KO_HOURS[koMatch[2]] || -1);
    if (h < 0 || h > 24) return false;
    const min = koMatch[4] ? 30 : (koMatch[3] ? Number(koMatch[3]) : 0);

    if (ampm === '오후' && h < 12) h += 12;
    else if (ampm === '오전' && h === 12) h = 0;
    else if (!ampm && h >= 1 && h <= 6 && now.getHours() >= 7) h += 12;

    return h * 60 + min <= nowMins;
  }

  const enMatch = timeStr.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (enMatch) {
    let h = Number(enMatch[1]);
    const min = enMatch[2] ? Number(enMatch[2]) : 0;
    const ap = enMatch[3].toLowerCase();
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    return h * 60 + min <= nowMins;
  }
  return false;
}

export function detectScheduleDate(rawText = '') {
  const { clean } = normalizeForClassify(rawText);
  const safe = clean.replace(/\d{2,4}-\d{3,4}-\d{4}/g, ' ').replace(/\d{1,3}(,\d{3})+원?/g, ' ');
  for (const rx of DATE_PATTERNS) {
    const m = safe.match(rx);
    const hit = ((m && (m[1] || m[0])) || '').trim();
    if (hit.length >= 2) {
      if (hit === '오늘' || hit.toLowerCase() === 'today') continue;
      return hit;
    }
  }
  return '';
}

function stripKoreanJosa(word = '') {
  if (word.length < 3 || !/[가-힣]$/.test(word)) return word;
  return word.replace(/(에서는|으로는|에게는|에서|으로|에게|까지|부터|처럼|보다|하고|이랑|은|는|이|가|을|를|의|에|도|만|로|과|와)$/, '') || word;
}

export function extractKeywords(text = '', max = 4) {
  const cleaned = String(text || '')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\d{1,2}\s*시(?:\s*\d{1,2}\s*분|\s*반)?/g, ' ')
    .replace(/[^\s가-힣a-zA-Z0-9]/g, ' ');

  const seen = new Set();
  const out = [];
  for (const rawWord of cleaned.split(/\s+/)) {
    if (!rawWord) continue;
    const w = stripKoreanJosa(rawWord);
    const low = w.toLowerCase();
    if (w.length < 2 || w.length > 10) continue;
    if (/^\d+$/.test(w) || STOP_WORDS.has(low) || KW_STOP_WORDS.has(low)) continue;
    if (/(했다|한다|였다|이다|있다|없다|같다|됐다|해서|하고|인데|먹었다|갔다|왔다|봤다|보고|했다가)$/.test(w)) continue;
    if (!seen.has(low)) {
      seen.add(low);
      out.push(w);
      if (out.length >= max) break;
    }
  }
  return out;
}

export function extractKeyword(text = '') {
  return extractKeywords(text, 1)[0] || null;
}

export function isLongText(text = '') {
  const s = String(text || '').trim();
  return s.length > 72 || s.split(/\r?\n/).filter((l) => l.trim()).length >= 3;
}

export function buildKeywordSummary(text = '') {
  const kws = extractKeywords(text, 5);
  if (kws.length >= 2) return kws.map((k) => `#${k}`).join(' ');
  const firstLine = String(text || '').trim().split(/\r?\n/)[0] || '';
  if (firstLine.length <= 42) return firstLine;
  return `${firstLine.slice(0, 40)}…`;
}

export function predictRoom(text = '', learnedMap = {}) {
  return parseLine(text, learnedMap).roomId;
}

export function parseLine(rawLine = '', learnedMap = {}, baseTs = Date.now()) {
  const original = String(rawLine).trim();
  const { clean, compact, urls } = normalizeForClassify(original);

  let content = original;
  let entryType = 'note';
  let isDone = false;
  let explicit = false;
  let forcedRoom = null;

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

  const rawDateHit = detectScheduleDate(content);
  const resolvedIso = rawDateHit ? resolveScheduleIsoDate(rawDateHit, baseTs) : '';
  const todayIso = toIsoDate(Date.now());
  const isPastScheduleDate = Boolean(resolvedIso && resolvedIso < todayIso);
  const isPastRecord = toIsoDate(baseTs) < todayIso;

  const isPastOrLog = PAST_OR_LOG_RX.test(clean);
  const isCancelled = CANCEL_SCHEDULE_RX.test(clean);
  const isElapsedToday = isElapsedClockTime(rawDateHit, clean);
  const hasFutureDate = FUTURE_DATE_RX.test(clean);
  const hasScheduleIntent = SCHEDULE_INTENT_RX.test(clean);
  const clockMatches = clean.match(CLOCK_TIME_GLOBAL_RX) || [];
  const isIntraDayTimeline = !hasFutureDate && (clockMatches.length >= 2 || OUTING_LOG_RX.test(clean));
  const bodyNoPunct = clean.replace(/[.!?~]+$/g, '').trim();

  if (entryType === 'note') {
    if (/감사|고마워|고맙|행복했|grateful|thankful/i.test(clean) && !HOMONYM_AUDIT_RX.test(clean) && !NEGATIVE_GRATITUDE_RX.test(clean)) {
      entryType = 'gratitude';
    } else if (
      rawDateHit &&
      !isPastRecord &&
      !isPastScheduleDate &&
      !isPastOrLog &&
      !isCancelled &&
      !isElapsedToday &&
      !isIntraDayTimeline &&
      (hasFutureDate || hasScheduleIntent)
    ) {
      entryType = 'schedule';
    } else if (/["“”][^"“”]{2,}["“”]/.test(content) || /라고\s?했/.test(clean)) {
      entryType = 'quote';
    } else if (!HOMONYM_FRAUD_RX.test(clean) && (/(하기|사기|챙기기|출력|보내기|확인하기|해야\s?돼|해야\s?지|사야\s?됨|챙겨야|까먹지\s?말기)$/.test(bodyNoPunct) && bodyNoPunct.length <= 32)) {
      entryType = 'todo';
    } else if (/글감|아이디어|에세이|영감|\?$|idea|essay|wonder/i.test(clean)) {
      entryType = 'idea';
    }
  }

  const scores = { daily: 0, talk: 0, study: 0, workshop: 0, thought: 0 };

  if (urls.length) {
    const joined = urls.join(' ').toLowerCase();
    if (/youtu|blog|brunch|medium|notion|velog|news|article/.test(joined)) scores.study += 3.5;
    else if (/map|naver\.me|kko\.to|place/.test(joined)) scores.daily += 3;
    else scores.study += 2;
  }

  if (!explicit) {
    for (const [kw, rId] of Object.entries(learnedMap || {})) {
      if (kw.length >= 2 && !STOP_WORDS.has(kw) && !KW_STOP_WORDS.has(kw) && (clean.includes(kw) || compact.includes(kw))) {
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

  const scheduledText = entryType === 'schedule' ? rawDateHit : '';
  const scheduledDate = entryType === 'schedule' ? (resolvedIso || toIsoDate(baseTs)) : '';

  if (forcedRoom) {
    return {
      content, roomId: forcedRoom, entryType,
      scheduledText, scheduledDate, isDone, explicit, confidence: 'high', altRoomId: null,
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
    scheduledText, scheduledDate, isDone, explicit, confidence, altRoomId,
  };
}

export function parseSmartInput(fullText = '', learnedMap = {}, allowMultiSplit = true, baseTs = Date.now()) {
  const cleaned = String(fullText).trim();
  if (!cleaned) return [];
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1 || !allowMultiSplit) return [parseLine(cleaned, learnedMap, baseTs)];

  const parsedLines = lines.map((l) => parseLine(l, learnedMap, baseTs));
  const explicitCount = parsedLines.filter((p) => p.explicit).length;
  const actionTypes = new Set(parsedLines.filter((p) => ['gratitude', 'schedule', 'todo'].includes(p.entryType)).map((p) => p.entryType));
  const allShort = lines.every((l) => l.length <= 38);
  const distinctHighRooms = new Set(parsedLines.filter((p) => p.confidence === 'high').map((p) => p.roomId));

  const shouldSplit = explicitCount >= 2 || actionTypes.size >= 2 || (allShort && distinctHighRooms.size >= 2);
  if (!shouldSplit) return [parseLine(cleaned, learnedMap, baseTs)];

  const merged = [];
  for (const item of parsedLines) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      !prev.explicit &&
      !item.explicit &&
      prev.entryType === 'note' &&
      item.entryType === 'note' &&
      prev.roomId === item.roomId
    ) {
      prev.content = `${prev.content}\n${item.content}`;
    } else {
      merged.push({ ...item });
    }
  }
  return merged;
}
