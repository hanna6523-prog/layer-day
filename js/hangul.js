window.CC = window.CC || {};

window.CC.Hangul = (() => {
  const CHO = [
    "ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ",
    "ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"
  ];
  const JUNG = [
    "ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ",
    "ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"
  ];
  const JONG = [
    "","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ",
    "ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"
  ];

  // 복모음·겹받침까지 풀어 자모 오타 거리 정확도 향상
  const SPLIT_MAP = {
    "ㅘ": "ㅗㅏ", "ㅙ": "ㅗㅐ", "ㅚ": "ㅗㅣ",
    "ㅝ": "ㅜㅓ", "ㅞ": "ㅜㅔ", "ㅟ": "ㅜㅣ", "ㅢ": "ㅡㅣ",
    "ㄳ": "ㄱㅅ", "ㄵ": "ㄴㅈ", "ㄶ": "ㄴㅎ",
    "ㄺ": "ㄹㄱ", "ㄻ": "ㄹㅁ", "ㄼ": "ㄹㅂ", "ㄽ": "ㄹㅅ",
    "ㄾ": "ㄹㅌ", "ㄿ": "ㄹㅍ", "ㅀ": "ㄹㅎ", "ㅄ": "ㅂㅅ"
  };

  // 자모 1개 차이로 오매칭되기 쉬운 일상어 차단
  const FUZZY_EXCLUDE = new Set([
    "빨리", "공기", "공구", "공연", "공짜", "독감", "독소", "독립",
    "운전", "환승", "환율", "청춘", "산소", "산성", "산수"
  ]);

  const CHO_SET = new Set(CHO);

  function decompose(str) {
    let out = "";
    const text = String(str || "").toLowerCase();
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0xAC00 && code <= 0xD7A3) {
        const diff = code - 0xAC00;
        const c = Math.floor(diff / 588);
        const j = Math.floor((diff % 588) / 28);
        const f = diff % 28;
        out += CHO[c];
        out += SPLIT_MAP[JUNG[j]] || JUNG[j];
        if (f > 0) out += SPLIT_MAP[JONG[f]] || JONG[f];
      } else {
        const ch = text[i];
        out += SPLIT_MAP[ch] || ch;
      }
    }
    return out;
  }

  function getChoseong(str) {
    let out = "";
    const text = String(str || "");
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0xAC00 && code <= 0xD7A3) {
        out += CHO[Math.floor((code - 0xAC00) / 588)];
      } else {
        out += text[i].toLowerCase();
      }
    }
    return out;
  }

  function isAllChoseong(str) {
    const compact = String(str || "").replace(/\s+/g, "");
    if (!compact) return false;
    for (let i = 0; i < compact.length; i++) {
      if (!CHO_SET.has(compact[i])) return false;
    }
    return true;
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const prev = new Array(n + 1);
    const curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= n; j++) prev[j] = curr[j];
    }
    return prev[n];
  }

  // 조사 꼬리 간단 정리 (예: '산채ㄱ을' -> '산채ㄱ')
  function stripJosa(token) {
    return token.replace(/(이랑|하고|에서|에게|한테|으로|부터|까지|은|는|이|가|을|를|도|에|로|과|와)$/, "");
  }

  // 문장 내 단어 중 목표 키워드와 자모 1~2타 이내 일치 여부
  function fuzzyContainsKeyword(text, keyword) {
    const cleanKey = String(keyword || "").replace(/\s+/g, "");
    if (!cleanKey) return false;
    const compactText = String(text || "").replace(/\s+/g, "");
    if (compactText.includes(cleanKey)) return true;

    const keyJamo = decompose(cleanKey);
    if (keyJamo.length < 4) return false; // 1글자 짧은 단어는 오타 허용 차단

    // 자모 결합 불완전 오타 즉시 매칭 (예: '산채ㄱ' === '산책', '운도ㅇ' === '운동')
    if (decompose(compactText).includes(keyJamo)) return true;

    const maxDist = cleanKey.length >= 4 ? 2 : 1;
    const tokens = String(text || "")
      .split(/[\s,.!?/()]+/)
      .map((t) => stripJosa(t.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/g, "")))
      .filter((t) => t.length >= 2);

    for (const tok of tokens) {
      if (FUZZY_EXCLUDE.has(tok)) continue;
      if (Math.abs(tok.length - cleanKey.length) > 1) continue;
      const dist = levenshtein(decompose(tok), keyJamo);
      if (dist <= maxDist) return true;
    }
    return false;
  }

  // 네이버식 오타 자동 보정 + 초성 검색
  function searchMemos(memos, rawQuery) {
    const q = String(rawQuery || "").trim();
    if (!q) return { items: [], correctedTerm: null, mode: "empty" };

    const qLower = q.toLowerCase();
    const qCompact = qLower.replace(/\s+/g, "");
    const qJamo = decompose(qCompact);

    // 1순위: 정확 일치 / 띄어쓰기 무시 / 자모 결합 일치 ('산채ㄱ' -> '산책')
    const exact = [];
    for (let i = memos.length - 1; i >= 0; i--) {
      const m = memos[i];
      const txt = `${m.question || ""} ${m.rawText || ""}`.toLowerCase();
      const compact = txt.replace(/\s+/g, "");
      if (txt.includes(qLower) || compact.includes(qCompact) || (qJamo.length >= 3 && decompose(compact).includes(qJamo))) {
        exact.push(m);
      }
    }
    if (exact.length > 0) {
      return { items: exact.slice(0, 40), correctedTerm: null, mode: "exact" };
    }

    // 2순위: 초성 검색 (예: 'ㅅㅊ', 'ㅊㄱ')
    if (isAllChoseong(qCompact) && qCompact.length >= 2) {
      const choMatched = [];
      for (let i = memos.length - 1; i >= 0; i--) {
        const m = memos[i];
        const choText = getChoseong(`${m.question || ""} ${m.rawText || ""}`).replace(/\s+/g, "");
        if (choText.includes(qCompact)) choMatched.push(m);
      }
      if (choMatched.length > 0) {
        return { items: choMatched.slice(0, 40), correctedTerm: null, mode: "choseong" };
      }
    }

    // 3순위: 오타 보정 검색 (내 메모 단어 중 자모 거리가 가장 가까운 추천어 자동 탐색)
    if (qJamo.length < 4) {
      return { items: [], correctedTerm: null, mode: "none" };
    }

    const maxDist = qCompact.length >= 4 ? 2 : 1;
    let bestTerm = null;
    let bestDist = Infinity;
    const candidateMap = new Map();

    memos.forEach((m) => {
      const tokens = `${m.question || ""} ${m.rawText || ""}`
        .split(/[\s,.!?/()"'“”‘’]+/)
        .map((t) => stripJosa(t.replace(/[^가-힣A-Za-z0-9]/g, "")))
        .filter((t) => t.length >= 2);

      tokens.forEach((tok) => {
        if (Math.abs(tok.length - qCompact.length) > 2) return;
        const d = levenshtein(decompose(tok), qJamo);
        if (d <= maxDist) {
          if (!candidateMap.has(tok)) candidateMap.set(tok, { dist: d, freq: 0 });
          candidateMap.get(tok).freq += 1;
        }
      });
    });

    candidateMap.forEach((info, tok) => {
      if (info.dist < bestDist || (info.dist === bestDist && bestTerm && info.freq > candidateMap.get(bestTerm).freq)) {
        bestDist = info.dist;
        bestTerm = tok;
      }
    });

    if (bestTerm) {
      const fuzzyItems = [];
      for (let i = memos.length - 1; i >= 0; i--) {
        const m = memos[i];
        const txt = `${m.question || ""} ${m.rawText || ""}`;
        if (txt.includes(bestTerm)) fuzzyItems.push(m);
      }
      return { items: fuzzyItems.slice(0, 40), correctedTerm: bestTerm, mode: "corrected" };
    }

    return { items: [], correctedTerm: null, mode: "none" };
  }

  return {
    decompose,
    getChoseong,
    levenshtein,
    fuzzyContainsKeyword,
    searchMemos
  };
})();
