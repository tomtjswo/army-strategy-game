// 연결 코드: 헷갈리는 글자(0 O 1 I L)를 뺀 12자
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const clean = (s) => s.toUpperCase().replace(/[^0-9A-Z]/g, '');
export const valid = (s) => s.length === 12 && [...s].every((c) => ABC.includes(c));
export const pretty = (s) => s.replace(/(.{4})(?=.)/g, '$1-');
export function make() {
  let s = '';
  while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && s.length < 12) s += ABC[b % 31];
  return s;
}
export async function room(code) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ldremote:' + code));
  return [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}
