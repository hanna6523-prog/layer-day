window.CC = window.CC || {};

window.CC.Hangul = (() => {
  const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];

  const SPLIT_MAP = {
    "ㅘ":"ㅗㅏ","ㅙ":"ㅗㅐ","ㅚ":"ㅗㅣ","ㅝ":"ㅜㅓ","ㅞ":"ㅜㅔ","ㅟ":"ㅜㅣ","ㅢ":"ㅡㅣ",
    "ㄳ":"ㄱㅅ","ㄵ":"ㄴㅈ","ㄶ":"ㄴㅎ","ㄺ":"ㄹㄱ","ㄻ":"ㄹㅁ","ㄼ":"ㄹㅂ","ㄽ":"ㄹㅅ","ㄾ":"ㄹㅌ","ㄿ":"ㄹㅍ","ㅀ":"ㄹㅎ","ㅄ":"ㅂㅅ"
  };

  const FUZZY_EXCLUDE = new Set([
    "빨리","공기","공구","공연","공짜","독감","독소","독립",
    "운전","환승","환율","청춘","산소","산성","산수"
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
        out += CHO[c] + (SPLIT_MAP[JUNG[j]] || JUNG[j]);
        if (f > 0) out += SPLIT_MAP[JONG[f]] || JONG[f];
      } else {
        out += SPLIT_MAP[text[i]] || text[i];
      }
    }
    return out;
  }

  function getChoseong(str) {
    let out = "";
    const text = String(str || "");
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      out += (code >= 0xAC00 && code <= 0xD7A3)
        ? CHO[Math.floor((code - 0xAC00) / 588)]
        : text[i].toLowerCase();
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
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    const prev = new Array(n + 1);
    const curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      for (let j = 0; j <= n; j++) prev[j] = curr[j];
    }
    return prev[n];
  }

  function stripJosa(token) {
    return token.replace(/(이랑|하고|에서|에게|한테|으로|부터|까지|은|는|이|가|을|를|도|에|로|과|와)$/, "");
  }

  function fuzzyContainsKeyword(text, keyword) {
    const cleanKey = String(keyword || "").replace(/\s+/g, "");
    if (!cleanKey) return false;
    const compactText = String(text || "").replace(/\s+/g, "");
    if (compactText.includes(cleanKey)) return true;

    const keyJamo = decompose(cleanKey);
    if (keyJamo.length < 4) return false;
    if (decompose(compactText).includes(keyJamo)) return true;

    const maxDist = cleanKey.length >= 4 ? 2 : 1;
    const tokens = String(text || "")
      .split(/[\s,.!?/()]+/)
      .map((t) => stripJosa(t.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/g, "")))
      .filter((t) => t.length >= 2);

    for (const tok of tokens) {
      if (FUZZY_EXCLUDE.has(tok)) continue;
      if (Math.abs(tok.length - cleanKey.length) > 1) continue;
      if (levenshtein(decompose(tok), keyJamo) <= maxDist) return true;
    }
    return false;
  }

  function getSearchableText(m) {
    return `${m.question || ""} ${m.rawText || ""} ${m.reflection || ""}`;
  }

  // 오타 자동 보정 + 초성 검색 (내 생각 reflection 포함)
  function searchMemos(memos, rawQuery) {
    const q = String(rawQuery || "").trim();
    if (!q) return { items: [], correctedTerm: null, mode: "empty" };

    const qLower = q.toLowerCase();
    const qCompact = qLower.replace(/\s+/g, "");
    const qJamo = decompose(qCompact);

    const exact = [];
    for (let i = memos.length - 1; i >= 0; i--) {
      const m = memos[i];
      const txt = getSearchableText(m).toLowerCase();
      const compact = txt.replace(/\s+/g, "");
      if (txt.includes(qLower) || compact.includes(qCompact) || (qJamo.length >= 3 && decompose(compact).includes(qJamo))) {
        exact.push(m);
      }
    }
    if (exact.length > 0) return { items: exact.slice(0, 40), correctedTerm: null, mode: "exact" };

    if (isAllChoseong(qCompact) && qCompact.length >= 2) {
      const choMatched = [];
      for (let i = memos.length - 1; i >= 0; i--) {
        const choText = getChoseong(getSearchableText(memos[i])).replace(/\s+/g, "");
        if (choText.includes(qCompact)) choMatched.push(memos[i]);
      }
      if (choMatched.length > 0) return { items: choMatched.slice(0, 40), correctedTerm: null, mode: "choseong" };
    }

    if (qJamo.length < 4) return { items: [], correctedTerm: null, mode: "none" };

    const maxDist = qCompact.length >= 4 ? 2 : 1;
    let bestTerm = null;
    let bestDist = Infinity;
    const candidateMap = new Map();

    memos.forEach((m) => {
      const tokens = getSearchableText(m)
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
        if (getSearchableText(memos[i]).includes(bestTerm)) fuzzyItems.push(memos[i]);
      }
      return { items: fuzzyItems.slice(0, 40), correctedTerm: bestTerm, mode: "corrected" };
    }

    return { items: [], correctedTerm: null, mode: "none" };
  }

  return { decompose, getChoseong, levenshtein, fuzzyContainsKeyword, searchMemos };
})();
