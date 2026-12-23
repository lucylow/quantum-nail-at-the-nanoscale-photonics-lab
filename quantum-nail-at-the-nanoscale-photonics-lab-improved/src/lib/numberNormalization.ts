/**
 * Converts an untrusted numeric input into a finite value within an inclusive range.
 * Invalid values such as strings, NaN, and infinities use the supplied fallback,
 * which is clamped to the same range.
 */
export function normalizeFiniteNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const lower = Math.min(min, max);
  const upper = Math.max(min, max);
  const clamp = (candidate: number): number => Math.min(upper, Math.max(lower, candidate));

  if (typeof value === "number" && Number.isFinite(value)) return clamp(value);
  return typeof fallback === "number" && Number.isFinite(fallback) ? clamp(fallback) : lower;
}
