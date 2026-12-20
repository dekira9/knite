/**
 * Raglan "by the drawing" counter: back/front and sleeve are trapezoids knitted
 * top-down. Back/front grows from top `a` to bottom `n`, sleeve from `b` to `m`,
 * the slanted side of the back is the raglan line `L` (neck to underarm).
 *
 *   d(n) = (n − a) / 2,  h = √(L² − d(n)²),  R = h · ρ1 / span
 *
 * Every raglan side of the back/front adds d(n) stitches over R rows; the sleeve
 * takes R from the back and adds d(m) = (m − b) / 2 stitches per side. `c` stitches
 * of each of the four raglan lines are knitted on top and never change.
 * Sizes are in cm with densities per 10 cm, or in inches with densities per 4 in.
 */

export type ShapePlanSource = {
  version: 1;
  measurementSystem: 'metric' | 'imperial';
  /** ρ: stitches per density span (10 cm / 4 in). */
  stitchDensity: number;
  /** ρ1: rows per density span. */
  rowDensity: number;
  /** a: back/front top width. */
  backTop: number;
  /** n: back/front bottom width. */
  backBottom: number;
  /** L: raglan line length, neck to underarm. */
  raglanLength: number;
  /** b: sleeve top width. */
  sleeveTop: number;
  /** m: sleeve bottom width. */
  sleeveBottom: number;
  /** c: stitches of one raglan line. */
  raglanStitches: number;
};

export type ShapePlanError =
  | 'densityInvalid'
  | 'sizeInvalid'
  | 'backNarrowing'
  | 'sleeveNarrowing'
  | 'raglanTooShort'
  | 'noRows';

export type ShapePlan = {
  /** Height h of the back trapezoid, in the source units. */
  height: number;
  /** R: rows from neck to underarm. */
  rows: number;
  backTopStitches: number;
  backBottomStitches: number;
  sleeveTopStitches: number;
  sleeveBottomStitches: number;
  /** Stitches added on one side of the back/front (and of the sleeve) over R rows. */
  backIncreasesPerSide: number;
  sleeveIncreasesPerSide: number;
  /** Per row 1..R (index 0 = row 1): stitches added on each side of the piece. */
  backIncreases: number[];
  sleeveIncreases: number[];
  startStitches: number;
  endStitches: number;
};

export type ShapePlanResult =
  | { ok: true; plan: ShapePlan }
  | { ok: false; error: ShapePlanError };

export type ShapeRowInfo = {
  row: number;
  backPerSide: number;
  sleevePerSide: number;
  isIncreaseRow: boolean;
  /** Rows from this one to the next increase row, null when none is left. */
  rowsToNextIncrease: number | null;
  totalStitchesAfter: number;
  backAfter: number;
  sleeveAfter: number;
};

export function densitySpan(system: ShapePlanSource['measurementSystem']): number {
  return system === 'imperial' ? 4 : 10;
}

/**
 * Re-expresses a typed size (`length`) or gauge (`density`, per 10 cm / per 4 in)
 * in another measurement system, rounded to one decimal. Empty or invalid text
 * is returned as is.
 */
export function convertShapeDraft(
  text: string,
  kind: 'length' | 'density',
  from: ShapePlanSource['measurementSystem'],
  to: ShapePlanSource['measurementSystem'],
): string {
  const value = parseShapeNumber(text);
  if (from === to || !isPositive(value)) {
    return text;
  }
  const cmPerUnit = (system: ShapePlanSource['measurementSystem']) =>
    system === 'imperial' ? 2.54 : 1;
  const converted =
    kind === 'length'
      ? (value * cmPerUnit(from)) / cmPerUnit(to)
      : (value / (densitySpan(from) * cmPerUnit(from))) * densitySpan(to) * cmPerUnit(to);
  return String(Math.round(converted * 10) / 10);
}

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/**
 * Spreads `total` stitches over `rows` rows as evenly as possible, starting on
 * row 1 (the first row after the neck). A row may get more than one stitch when
 * there are more stitches than rows.
 */
export function distributeIncreases(total: number, rows: number): number[] {
  const out: number[] = [];
  if (rows <= 0) {
    return out;
  }
  for (let row = 1; row <= rows; row += 1) {
    out.push(
      Math.ceil((row * total) / rows) - Math.ceil(((row - 1) * total) / rows),
    );
  }
  return out;
}

export function buildShapePlan(source: ShapePlanSource): ShapePlanResult {
  const span = densitySpan(source.measurementSystem);
  const rho = source.stitchDensity;
  const rho1 = source.rowDensity;
  if (!isPositive(rho) || !isPositive(rho1)) {
    return { ok: false, error: 'densityInvalid' };
  }
  const { backTop, backBottom, raglanLength, sleeveTop, sleeveBottom } = source;
  if (
    ![backTop, backBottom, raglanLength, sleeveTop, sleeveBottom].every(isPositive) ||
    !Number.isInteger(source.raglanStitches) ||
    source.raglanStitches < 0
  ) {
    return { ok: false, error: 'sizeInvalid' };
  }
  if (backBottom < backTop) {
    return { ok: false, error: 'backNarrowing' };
  }
  if (sleeveBottom < sleeveTop) {
    return { ok: false, error: 'sleeveNarrowing' };
  }

  const dBack = (backBottom - backTop) / 2;
  if (raglanLength <= dBack) {
    return { ok: false, error: 'raglanTooShort' };
  }
  const height = Math.sqrt(raglanLength ** 2 - dBack ** 2);
  const rows = Math.round((height * rho1) / span);
  if (rows < 1) {
    return { ok: false, error: 'noRows' };
  }

  const toStitches = (size: number) => Math.round((size * rho) / span);
  const backTopStitches = toStitches(backTop);
  const sleeveTopStitches = toStitches(sleeveTop);
  // Both sides grow by the same count, so the bottom keeps the top's parity.
  const backIncreasesPerSide = Math.round(
    (toStitches(backBottom) - backTopStitches) / 2,
  );
  const sleeveIncreasesPerSide = Math.round(
    (toStitches(sleeveBottom) - sleeveTopStitches) / 2,
  );
  const backBottomStitches = backTopStitches + 2 * backIncreasesPerSide;
  const sleeveBottomStitches = sleeveTopStitches + 2 * sleeveIncreasesPerSide;
  const raglanTotal = 4 * source.raglanStitches;

  return {
    ok: true,
    plan: {
      height,
      rows,
      backTopStitches,
      backBottomStitches,
      sleeveTopStitches,
      sleeveBottomStitches,
      backIncreasesPerSide,
      sleeveIncreasesPerSide,
      backIncreases: distributeIncreases(backIncreasesPerSide, rows),
      sleeveIncreases: distributeIncreases(sleeveIncreasesPerSide, rows),
      startStitches: 2 * backTopStitches + 2 * sleeveTopStitches + raglanTotal,
      endStitches: 2 * backBottomStitches + 2 * sleeveBottomStitches + raglanTotal,
    },
  };
}

/** What to do on `row` (1-based, clamped to 1..R) and the stitch counts after it. */
export function getShapeRowInfo(plan: ShapePlan, row: number): ShapeRowInfo {
  const r = Math.min(Math.max(Math.floor(row), 1), plan.rows);
  let backAdded = 0;
  let sleeveAdded = 0;
  for (let i = 0; i < r; i += 1) {
    backAdded += plan.backIncreases[i] ?? 0;
    sleeveAdded += plan.sleeveIncreases[i] ?? 0;
  }
  const backPerSide = plan.backIncreases[r - 1] ?? 0;
  const sleevePerSide = plan.sleeveIncreases[r - 1] ?? 0;
  let rowsToNextIncrease: number | null = null;
  for (let i = r; i < plan.rows; i += 1) {
    if ((plan.backIncreases[i] ?? 0) + (plan.sleeveIncreases[i] ?? 0) > 0) {
      rowsToNextIncrease = i + 1 - r;
      break;
    }
  }
  const backAfter = plan.backTopStitches + 2 * backAdded;
  const sleeveAfter = plan.sleeveTopStitches + 2 * sleeveAdded;
  const raglanTotal =
    plan.startStitches - 2 * plan.backTopStitches - 2 * plan.sleeveTopStitches;
  return {
    row: r,
    backPerSide,
    sleevePerSide,
    isIncreaseRow: backPerSide + sleevePerSide > 0,
    rowsToNextIncrease,
    totalStitchesAfter: 2 * backAfter + 2 * sleeveAfter + raglanTotal,
    backAfter,
    sleeveAfter,
  };
}

/** Parses a user-typed size or density ("12,5" or "12.5"); NaN when empty or invalid. */
export function parseShapeNumber(text: string): number {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') {
    return Number.NaN;
  }
  return Number(trimmed);
}
