/** Rough token estimate (~4 characters per token). Good enough for a block list;
 *  it is not an exact count for any specific model. */
export function estimateTokens(text: string): number {
  return text.length === 0 ? 0 : Math.ceil(text.length / 4)
}

/** 850 -> "850", 1234 -> "1.2k", 12500 -> "13k" */
export function formatTokens(n: number): string {
  if (n < 1000) return String(n)
  const k = n / 1000
  return `${k >= 10 ? Math.round(k) : Number(k.toFixed(1))}k`
}