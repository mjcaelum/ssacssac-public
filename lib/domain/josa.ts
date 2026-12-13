/** 받침이 있으면 a, 없으면 b (은/는, 을/를). 한글이 아니면 b */
export function josa(word: string, a: string, b: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  return word + (code >= 0 && code <= 11171 && code % 28 !== 0 ? a : b)
}
