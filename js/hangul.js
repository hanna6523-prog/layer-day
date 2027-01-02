const CHOSUNG = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

export function getChosung(str = '') {
  let out = '';
  for (const ch of String(str)) {
    const code = ch.charCodeAt(0);
    out += code >= 0xac00 && code <= 0xd7a3 ? CHOSUNG[Math.floor((code - 0xac00) / 588)] : ch.toLowerCase();
  }
  return out;
}

export function matchHangul(text = '', query = '') {
  const tokens = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const target = String(text).toLowerCase();
  const targetCho = getChosung(target);
  return tokens.every((tok) => target.includes(tok) || targetCho.includes(tok));
}
