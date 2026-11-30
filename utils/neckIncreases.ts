// Neck-edge increases per row pair for the shaped front neck (v-neck family).
// `v-neck` spreads them evenly (`resultStringV` from the raglan math). `round-neck`
// follows a curve: few stitches near the raglan, more toward the centre, so the
// edge bends (concave) instead of running straight.

/** Share of the extra stitches added by fraction `t` of the neck depth (0..1). */
type NeckCurve = (t: number) => number;

/** Smooth U shape, no big jump at the bottom (tried, looked worse on the phone). */
export const parabolaCurve: NeckCurve = (t) => t * t;

/** Quarter ellipse: flat bottom, many stitches cast on in the last pair (current choice). */
export const ellipseCurve: NeckCurve = (t) => 1 - Math.sqrt(1 - t * t);

const ROUND_NECK_CURVE: NeckCurve = ellipseCurve;

import type { RaglanStyleId } from '@/constants/samplePresets';

/**
 * Splits `total` stitches over `pairs` row pairs along `curve`.
 * Every pair gets at least one stitch when there are enough; the values never
 * decrease and always sum to `total`.
 */
export function concaveNeckIncreases(
  total: number,
  pairs: number,
  curve: NeckCurve = ROUND_NECK_CURVE,
): number[] {
  const n = Math.max(0, Math.floor(pairs));
  const sum = Math.max(0, Math.round(total));
  if (n === 0) {
    return [];
  }
  const base = sum >= n ? 1 : 0;
  const rest = sum - base * n;
  const cumulative = (k: number) => Math.round(rest * curve(k / n));
  const steps = Array.from({ length: n }, (_, i) => base + cumulative(i + 1) - cumulative(i));
  return steps.sort((a, b) => a - b);
}

/** Row-pair increases string (`'1, 2, 4'`) for a style, from the even v-neck one. */
export function neckIncreasesStringForStyle(
  style: RaglanStyleId | string | undefined,
  evenString: string,
  totalStitches: number,
  neckDepthRows: number,
): string {
  if (style !== 'round-neck') {
    return evenString;
  }
  return concaveNeckIncreases(totalStitches, neckDepthRows / 2).join(', ');
}
