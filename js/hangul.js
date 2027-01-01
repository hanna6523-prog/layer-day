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
  const q = String(query).trim().toLowerCase();
  if (!q) return true;
  const target = String(text).toLowerCase();
  return target.includes(q) || getChosung(target).includes(q);
}
