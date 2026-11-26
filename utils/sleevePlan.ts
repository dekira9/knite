/**
 * Sleeve knitted top-down from the underarm to the cuff, narrowing with paired
 * decreases (2 sts per decrease row, one on each side of the underarm marker).
 *
 * The knitter gives the stitches now on the sleeve, the cuff circumference, the
 * sleeve length (underarm to cuff, cuff not included) and two straight zones:
 * below the underarm and above the cuff. The decrease rows are spread over the
 * zone between them in at most two intervals, the way patterns write it:
 * "dec every (k + 1)th row x times, then every kth row y times" (the longer gaps
 * near the elbow, the shorter ones near the wrist). The result is a steps plan,
 * so the sleeve runs on the steps counter.
 */

import { densitySpan } from './shapePlan';
import type { StepsPlanSource, StepsStage } from './stepsPlan';

export type SleevePlanSource = {
  version: 1;
  measurementSystem: 'metric' | 'imperial';
  /** Stitches per density span (10 cm / 4 in). */
  stitchDensity: number;
  /** Rows per density span. */
  rowDensity: number;
  /** Stitches on the sleeve at the underarm. */
  topStitches: number;
  /** Cuff circumference (wrist plus ease). */
  cuffWidth: number;
  /** Underarm to cuff, cuff not included. */
  length: number;
  /** Straight part right below the underarm. */
  straightTop: number;
  /** Straight part right above the cuff. */
  straightBottom: number;
};

export type SleevePlanError =
  | 'densityInvalid'
  | 'sizeInvalid'
  | 'topInvalid'
  | 'cuffTooWide'
  | 'straightTooLong'
  | 'tooSteep';

export const SLEEVE_DECREASE_STITCHES = 2;

export type SleevePlan = {
  topStitches: number;
  cuffStitches: number;
  rows: number;
  straightTopRows: number;
  straightBottomRows: number;
  shapingRows: number;
  /** Decrease rows (2 sts each). */
  decreaseRows: number;
  steps: StepsPlanSource;
};

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function isNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

export function buildSleevePlan(
  source: SleevePlanSource,
): { ok: true; plan: SleevePlan } | { ok: false; error: SleevePlanError } {
  if (!isPositive(source.stitchDensity) || !isPositive(source.rowDensity)) {
    return { ok: false, error: 'densityInvalid' };
  }
  if (
    !isPositive(source.cuffWidth) ||
    !isPositive(source.length) ||
    !isNonNegative(source.straightTop) ||
    !isNonNegative(source.straightBottom)
  ) {
    return { ok: false, error: 'sizeInvalid' };
  }
  const top = source.topStitches;
  if (!(Number.isInteger(top) && top > 0)) {
    return { ok: false, error: 'topInvalid' };
  }

  const span = densitySpan(source.measurementSystem);
  const toStitches = (size: number) => Math.round((size * source.stitchDensity) / span);
  const toRows = (size: number) => Math.round((size * source.rowDensity) / span);

  let cuff = toStitches(source.cuffWidth);
  // Paired decreases: keep the cuff count of the same parity as the top.
  if ((top - cuff) % 2 !== 0) {
    cuff += 1;
  }
  if (cuff > top) {
    return { ok: false, error: 'cuffTooWide' };
  }

  const rows = toRows(source.length);
  const straightTopRows = toRows(source.straightTop);
  const straightBottomRows = toRows(source.straightBottom);
  const shapingRows = rows - straightTopRows - straightBottomRows;
  const decreaseRows = (top - cuff) / SLEEVE_DECREASE_STITCHES;

  if (rows <= 0 || shapingRows <= 0) {
    return { ok: false, error: 'straightTooLong' };
  }
  if (decreaseRows > shapingRows) {
    return { ok: false, error: 'tooSteep' };
  }

  const stages: StepsStage[] = [];
  const plain = (n: number) => {
    if (n > 0) {
      stages.push({ kind: 'plain', stitches: 0, every: n, times: 1 });
    }
  };

  if (decreaseRows === 0) {
    plain(rows);
  } else {
    const base = Math.floor(shapingRows / decreaseRows);
    const longer = shapingRows - base * decreaseRows;
    plain(straightTopRows);
    if (longer > 0) {
      stages.push({
        kind: 'decrease',
        stitches: SLEEVE_DECREASE_STITCHES,
        every: base + 1,
        times: longer,
      });
    }
    stages.push({
      kind: 'decrease',
      stitches: SLEEVE_DECREASE_STITCHES,
      every: base,
      times: decreaseRows - longer,
    });
    plain(straightBottomRows);
  }

  return {
    ok: true,
    plan: {
      topStitches: top,
      cuffStitches: cuff,
      rows,
      straightTopRows,
      straightBottomRows,
      shapingRows,
      decreaseRows,
      steps: {
        version: 1,
        startStitches: top,
        firstOnFirstRow: false,
        stages,
      },
    },
  };
}
