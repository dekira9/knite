/**
 * Stitch chart of a steps plan (pattern stages or a sleeve with decreases):
 * row 0 is the start, then one row per knitted row, each as wide as the stitches
 * after it and centred on the widest row. Shaping cells sit on the row edges.
 */

import type { StepsPlan } from './stepsPlan';

export type StepsChartRow = {
  /** 0 = stitches at the start, then plan rows 1..N. */
  row: number;
  width: number;
  /** Empty cells left of the row, to centre it. */
  offset: number;
  /** Signed change of this row (0 on plain rows and row 0). */
  change: number;
  /** Shaping cells on the left and right edge of the row. */
  leftMarks: number;
  rightMarks: number;
};

export type StepsChartModel = {
  maxWidth: number;
  rows: StepsChartRow[];
};

/** Null when the plan has no starting stitch count (nothing to draw). */
export function buildStepsChartModel(plan: StepsPlan): StepsChartModel | null {
  if (plan.startStitches === null) {
    return null;
  }
  const widths = [plan.startStitches];
  for (const change of plan.changes) {
    widths.push(widths[widths.length - 1] + change);
  }
  const maxWidth = Math.max(...widths);

  const rows = widths.map((width, row) => {
    const change = row === 0 ? 0 : plan.changes[row - 1];
    const marks = Math.min(Math.abs(change), width);
    // Odd changes: the extra stitch goes to the left edge.
    const leftMarks = Math.ceil(marks / 2);
    return {
      row,
      width,
      offset: Math.floor((maxWidth - width) / 2),
      change,
      leftMarks,
      rightMarks: marks - leftMarks,
    };
  });

  return { maxWidth, rows };
}
