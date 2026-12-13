/** Example measurements (~women's M, metric) for first-time preview. */
export const SAMPLE_MEASUREMENTS = {
  headCircumference: '58',
  neckCircumference: '36',
  chestCircumference: '92',
  stitchDensity: '24',
  rowDensity: '32',
  fitType: 'fitted',
  ribbingWidth: 2,
  ribbingWidthV: 2,
  raglanLineWidth: 2,
  raglanLineWidthV: 1,
  depthNeckV: 4,
} as const;

/**
 * Persisted style ids. `round-neck` is a front neck shaped like `v-neck` (same fields,
 * screens and charts) whose neck-edge increases grow toward the centre (concave curve)
 * instead of being spread evenly.
 */
export type RaglanStyleId = 'regular' | 'v-neck' | 'round-neck';

/** Field set and screens a style uses (`*O` vs `*V`, `Sgor` vs `SgorV`). */
export type RaglanLayoutStyle = 'regular' | 'v-neck';

export function isRaglanStyleId(style: unknown): style is RaglanStyleId {
  return style === 'regular' || style === 'v-neck' || style === 'round-neck';
}

/** Known style id, or `regular` for an empty / unknown one (analytics, labels). */
export function toRaglanStyleId(style: unknown): RaglanStyleId {
  return isRaglanStyleId(style) ? style : 'regular';
}

export function raglanLayoutStyle(style: string | null | undefined): RaglanLayoutStyle {
  return style === 'v-neck' || style === 'round-neck' ? 'v-neck' : 'regular';
}

/** True for every style built on the v-neck screens and `*V` fields. */
export function usesVNeckLayout(style: string | null | undefined): boolean {
  return raglanLayoutStyle(style) === 'v-neck';
}

/**
 * Neckband knit straight with a constant stitch count (`round-neck`): no corner
 * increases at the front like the `v-neck` collar; the front starts at `SVfront`.
 */
export function hasStraightNeckband(style: string | null | undefined): boolean {
  return style === 'round-neck';
}
