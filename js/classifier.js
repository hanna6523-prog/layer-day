window.CC = window.CC || {};

window.CC.Classifier = (() => {
  const Hangul = window.CC.Hangul;

  // 1. 부정 / 미래 의지 가드 (문장 조각별로 개별 적용)
  const NEGATIVE_OR_FUTURE_RE =
    /(^|\s)(안|못)\s+[가-힣]|(안|못)(함|했|해|감|갔|봄|봤|먹|읽|걸|돌|치|씻|잤|자|됨|됐)|않았|않고|않음|말고|포기|패스|건너뜀|건너뛰|싶다|싶어|할까|예정|해야\s?(지|겠|함|됨|돼|돼요)|내일은|내일\s|다음엔|다음에/;

  // 2. 할 일 분리 규칙 (완료 가드 + 실무 의무 구분)
  const DONE_END_RE =
    /(완료|끝|클리어|했음|했어|했다|함|됐음|됐어|됐다|갔음|갔다|봤음|봤다|샀음|샀다|보냈음|보냈다|냈음|냈다|받았음|받았다)\.?$/;
  const TODO_OBLIG_RE =
    /(사야|가야|내야|보내야|챙겨야|맡겨야|들러야|취소해야|예약해야|신청해야|제출해야|확인해야|연락해야|결제해야|이체해야|받아야|물어봐야|해야)\s?(함|됨|돼|돼요)\.?$/;
  const TODO_ACTION_END_RE =
    /(하기|사기|보내기|챙기기|맡기기|들르기|가기|내기|받기|확인|취소|예약|신청|제출|결제|이체|문의|등록|갱신|반품|교환|주문)\.?$/;
  const PRACTICAL_CUE_RE =
    /(치과|병원|은행|약국|마트|택배|세탁|우체국|주민센터|미용실|구독|결제|이체|취소|예약|신청|제출|반품|교환|주문|우유|생필품|서류|안경|관리비|공과금|세금)/;
  const NON_TODO_MIND_RE =
    /(행복|감사|사랑|다짐|생각|마음|살기|웃기|건강하기)/;

  // 3. 책 본문 승격 & 건조 단문 판별
  const STRONG_BOOK_RE =
    /(좋다|좋아|좋았|좋네|고맙|감사|힘들|피곤|지침|위로|다짐|생각|느꼈|느낌|기분|행복|속상|걱정|마음|웃었|웃음|울었|눈물|예쁘|예뻐|예쁨|기억|후회|다행|뿌듯|설레|아쉽|미안|사랑|용기|편안|편해|평온|감동|반갑|멋지|최고|숨통|신기|재밌|재미있|즐거|따뜻|시원|아름답)/;
  const DRY_LOG_END_RE =
    /(완료|끝|클리어|체크|마감|함|했음|먹음|돌림|다녀옴|갔음|읽음|마심|봄|봤음|삼|샀음|걸음|걷기|산책|운동|스트레칭|청소|빨래|환기|장보기|가계부|독서|공부)\.?$/;
  const SENTENCE_END_RE = /(다|요|네|군|구나|더라|어|아|지)\.?$/;

  // 4. 보편 행동 리듬 사전 (정규식 + 오타 허용 키워드 병행)
  const RHYTHM_LEXICON = [
    { label: "산책",     re: /산책/, fuzzy: "산책" },
    { label: "걷기",     re: /(걷기|걸었|걸음|만보)/, fuzzy: "걷기" },
    { label: "운동",     re: /(운동|러닝|달리기|헬스|요가|필라테스|홈트|수영|자전거|테니스|등산|스쿼트|플랭크)/, fuzzy: "운동" },
    { label: "스트레칭", re: /스트레칭/, fuzzy: "스트레칭" },
    { label: "환기",     re: /환기/, fuzzy: "환기" },
    { label: "청소",     re: /(청소|청소기|물걸레|쓸고|닦았)/, fuzzy: "청소" },
    { label: "빨래",     re: /(빨래|세탁기|건조기)/, fuzzy: "빨래" },
    { label: "장보기",   re: /(장보기|장\s?봄|장\s?봤|마트\s?다녀)/, fuzzy: "장보기" },
    { label: "가계부",   re: /가계부/, fuzzy: "가계부" },
    { label: "설거지",   re: /설거지/, fuzzy: "설거지" },
    { label: "독서",     re: /(독서|완독|책\s*\d+\s*(쪽|페이지|장|권)|책\s*읽)/, fuzzy: "독서" },
    { label: "공부",     re: /(공부|인강|강의\s*들|복습|예습|문제\s*풀|단어\s*외)/, fuzzy: "공부" },
    { label: "명상",     re: /명상/, fuzzy: "명상" }
  ];

  // 5. 가중치 주제 판별 사전
  const TOPIC_WEIGHTS = {
    talk: [
      { w: 2, re: /(엄마|아빠|부모님|가족|아이|딸|아들|남편|아내|배우자|언니|오빠|누나|동생|친구|지인|선배|후배|동료|연인|남친|여친)/g },
      { w: 2, re: /(^|\s)형(이랑|하고|이|은|한테|과)/g },
      { w: 2, re: /(대화|얘기|이야기|수다|만남|만났|외식|모임|데이트|선물|축하|생일|안부|전화|통화|카톡|약속)/g }
    ],
    study: [
      { w: 2, re: /(독서|완독|강의|인강|공부|시험|자격증|영어|단어|문장|필기|요약|복습|예습|배움|배웠|수업|연습|피아노|악보|독학)/g },
      { w: 2, re: /(^|\s)책(\s|을|이|은|도|한|권|\d)/g },
      { w: 1, re: /(읽었|읽음|읽다|읽기)/g }
    ],
    work: [
      { w: 2, re: /(회사|업무|회의|미팅|보고서|보고|기획|프로젝트|발표|메일|서류|계약|거래|마감|출장|면접|팀장|부장|과장|대리|사수|거래처|클라이언트|민원|결재|야근|월급|연차)/g }
    ],
    mind: [
      { w: 2, re: /(고민|불안|후회|다짐|성찰|위로|외롭|우울|슬프|눈물|울었|기도|감사|나답게|목표|방향|가치관|진심|속마음|자존감|번아웃|멘탈|스트레스)/g },
      { w: 2, re: /(^|\s)꿈(이|을|꾸|꿨|은)/g },
      { w: 1, re: /(마음|생각|감정|느낌|느꼈|기분|행복|좋다|좋았|좋네|속상|피곤|지침|뿌듯|다행|아쉽|설레|평온|편해|편안|예쁘|예뻐|예쁨|숨통)/g }
    ],
    life: [
      { w: 2, re: /(산책|걷기|걸었|걸음|운동|스트레칭|러닝|헬스|요가|필라테스|청소|빨래|설거지|장보기|환기|가계부|요리|식사|점심|저녁|아침|커피|카페|병원|치과|약국|은행|마트|택배|날씨|하늘|비\s?오|빗소리|첫눈|눈\s?오|꿀잠|낮잠|수면|잠들)/g }
    ]
  };

  const STOPWORDS = new Set([
    "오늘", "어제", "내일", "모레", "방금", "아까", "요즘", "진짜", "정말",
    "너무", "그냥", "약간", "조금", "오전", "오후", "아침", "점심", "저녁",
    "주말", "지금", "이번", "다음", "계속", "다시", "혼자", "같이", "함께",
    "다녀옴", "완료"
  ]);

  // 구형 Safari 호환 문장 분리 (lookbehind 미사용, 10,000원 쉼표 보존)
  function splitSegments(text) {
    if (!text) return [];
    return text
      .replace(/([.!?])\s+/g, "$1\n")
      .replace(/\s+\/\s+/g, "\n")
      .replace(/,\s+/g, "\n")
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function isTodoSegment(seg) {
    if (!seg || seg.length > 42) return false;
    if (STRONG_BOOK_RE.test(seg) || NON_TODO_MIND_RE.test(seg)) return false;
    if (TODO_OBLIG_RE.test(seg)) return true;
    if (PRACTICAL_CUE_RE.test(seg) && /해야\s?지\.?$/.test(seg)) return true;
    if (DONE_END_RE.test(seg)) return false;
    if (TODO_ACTION_END_RE.test(seg)) return true;
    return false;
  }

  function scoreTopic(text, state, rhythmSet) {
    const dict = (state.personalDict && state.personalDict.keywordToTopic) || {};
    for (const kw of Object.keys(dict)) {
      if (Hangul.fuzzyContainsKeyword(text, kw)) {
        return { topic: dict[kw], topicSource: "dict" };
      }
    }

    const scores = { talk: 0, study: 0, work: 0, life: 0, mind: 0 };
    Object.keys(TOPIC_WEIGHTS).forEach((key) => {
      TOPIC_WEIGHTS[key].forEach((rule) => {
        const matches = text.match(rule.re);
        if (matches) scores[key] += matches.length * rule.w;
      });
    });

    // 오타 보정으로 잡힌 배움 리듬 보강 (예: '독서ㅓ', '공부ㅜ')
    if (rhythmSet && (rhythmSet.has("독서") || rhythmSet.has("공부"))) {
      scores.study += 2;
    }

    if (/["'“”‘’]/.test(text) && scores.talk > 0) {
      scores.talk += 2;
    }

    const priority = ["talk", "study", "work", "life", "mind"];
    let bestTopic = "life";
    let bestScore = 0;

    priority.forEach((key) => {
      if (scores[key] > bestScore) {
        bestScore = scores[key];
        bestTopic = key;
      }
    });

    return { topic: bestTopic, topicSource: "rule" };
  }

  function classifyMemo(rawInput, opts, state) {
    const options = opts || {};
    const inputType = options.inputType || "text";
    let text = (rawInput || "").trim();

    let forcedBook = null;
    if (text.startsWith("*")) {
      forcedBook = true;
      text = text.slice(1).trim();
    } else if (text.startsWith("-")) {
      forcedBook = false;
      text = text.slice(1).trim();
    }

    if (inputType === "wordChip" || inputType === "chip") {
      return {
        cleanText: text,
        topic: options.topic || "life",
        topicSource: "rule",
        rhythmTags: options.tag ? [options.tag] : [text],
        extractedTodos: [],
        inBook: false,
        matchedWordChips: []
      };
    }

    const hasPhoto = Boolean(options.photoId);
    const hasQuestion = Boolean(options.question);

    // 1. 복합 메모 분리 (할 일 조각 vs 서사 조각)
    const segments = splitSegments(text);
    const extractedTodos = [];
    const nonTodoSegments = [];

    segments.forEach((seg) => {
      if (isTodoSegment(seg)) {
        extractedTodos.push(seg.replace(/\.$/, ""));
      } else {
        nonTodoSegments.push(seg);
      }
    });

    const narrativeText = nonTodoSegments.join(" ").trim();
    const onlyTodos = extractedTodos.length > 0 && narrativeText.length === 0;

    // 2. 리듬 태그 추출 (조각별 부정/미래 가드 + 오타 허용)
    const rhythmSet = new Set();
    const matchedWordChips = [];

    nonTodoSegments.forEach((seg) => {
      if (NEGATIVE_OR_FUTURE_RE.test(seg)) return;

      RHYTHM_LEXICON.forEach((item) => {
        if (item.re.test(seg) || (item.fuzzy && Hangul.fuzzyContainsKeyword(seg, item.fuzzy))) {
          rhythmSet.add(item.label);
        }
      });

      (state.wordChips || []).forEach((chip) => {
        if (Hangul.fuzzyContainsKeyword(seg, chip.label)) {
          rhythmSet.add(chip.label);
          if (!matchedWordChips.includes(chip.id)) matchedWordChips.push(chip.id);
        }
      });
    });

    // 짧은 단문 3회 반복 시 자동 리듬 승격
    if (
      rhythmSet.size === 0 &&
      narrativeText &&
      narrativeText.length <= 16 &&
      !NEGATIVE_OR_FUTURE_RE.test(narrativeText) &&
      !STRONG_BOOK_RE.test(narrativeText) &&
      !options.isEdit
    ) {
      const candidate = narrativeText
        .split(/\s+/)
        .map((w) => w.replace(/[^가-힣A-Za-z]/g, ""))
        .find((w) => w.length >= 2 && !STOPWORDS.has(w));
      if (candidate) {
        const freq = (state.personalDict.autoRhythmFreq[candidate] || 0) + 1;
        state.personalDict.autoRhythmFreq[candidate] = freq;
        if (freq >= 3) rhythmSet.add(candidate);
      }
    }

    // 3. 기록집 본문(`🔖`) 판정
    let inBook = false;
    if (forcedBook !== null) {
      inBook = forcedBook;
    } else if (hasPhoto || hasQuestion) {
      inBook = true;
    } else if (onlyTodos) {
      inBook = false;
    } else {
      const hasEmotion = STRONG_BOOK_RE.test(narrativeText);
      const hasQuoteOrPunct = /["'“”‘’?!]/.test(narrativeText);
      const hasParenThought = /\([^)]{3,}\)/.test(narrativeText);
      const isLongNarrative = narrativeText.length >= 28 || nonTodoSegments.length >= 2;
      const isDryShort = narrativeText.length <= 22 && DRY_LOG_END_RE.test(narrativeText);

      if (hasEmotion || hasQuoteOrPunct || hasParenThought || isLongNarrative) {
        inBook = true;
      } else if (rhythmSet.size > 0 || isDryShort) {
        inBook = false;
      } else {
        inBook = narrativeText.length >= 9 && SENTENCE_END_RE.test(narrativeText);
      }
    }

    // 4. 주제 배정
    const { topic, topicSource } = scoreTopic(narrativeText || text, state, rhythmSet);

    return {
      cleanText: text,
      topic,
      topicSource,
      rhythmTags: Array.from(rhythmSet),
      extractedTodos,
      inBook,
      matchedWordChips
    };
  }

  function trackCorrection(state, memo, newTopic) {
    memo.topic = newTopic;
    memo.topicSource = "user";

    const rawWords = (memo.rawText || "").trim().split(/\s+/).filter(Boolean);
    if (rawWords.length === 0 || rawWords.length > 4) return null;

    const token = rawWords
      .map((w) => w.replace(/[^가-힣A-Za-z]/g, ""))
      .find((w) => w.length >= 2 && !STOPWORDS.has(w));

    if (!token) return null;
    if (state.personalDict.keywordToTopic[token] === newTopic) return null;

    const key = `${token}::${newTopic}`;
    const count = (state.personalDict.correctionCounts[key] || 0) + 1;
    state.personalDict.correctionCounts[key] = count;

    if (count >= 2) {
      return { token, topic: newTopic };
    }
    return null;
  }

  function confirmPersonalDict(state, token, topic) {
    state.personalDict.keywordToTopic[token] = topic;
  }

  return {
    classifyMemo,
    trackCorrection,
    confirmPersonalDict
  };
})();
