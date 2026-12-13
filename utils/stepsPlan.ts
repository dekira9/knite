/**
 * Counter "by the pattern": stages written the way patterns say them, e.g.
 * "increase 2 sts every 4th row 6 times", "decrease 1 st every 6th row 8 times"
 * or "knit 10 rows straight". Pure math, no UI.
 */

export type StepsStageKind = 'increase' | 'decrease' | 'plain';

export type StepsStage = {
  kind: StepsStageKind;
  /** Stitches added or removed on each shaping row (0 for `plain`). */
  stitches: number;
  /** Shaping every N rows; for `plain` the number of rows. */
  every: number;
  /** Repeats; always 1 for `plain`. */
  times: number;
};

export type StepsPlanSource = {
  version: 1;
  /** Stitches on the needle before the first stage; null when not given. */
  startStitches: number | null;
  /**
   * true: "on the next and every Nth row" (shaping on rows 1, N+1, …);
   * false: "every Nth row" (shaping on rows N, 2N, …).
   */
  firstOnFirstRow: boolean;
  stages: StepsStage[];
};

export type StepsPlanError =
  | 'noStages'
  | 'stageInvalid'
  | 'startInvalid'
  | 'stitchesRunOut'
  | 'tooManyRows';

export type StepsPlan = {
  rows: number;
  /** Signed stitch change per row: index i is row i + 1 of the whole plan. */
  changes: number[];
  /** Stage index of each row. */
  stageOfRow: number[];
  /** First plan row (1-based) of each stage. */
  stageStarts: number[];
  stageRows: number[];
  startStitches: number | null;
  endStitches: number | null;
};

export type StepsRowInfo = {
  row: number;
  stageIndex: number;
  stage: StepsStage;
  /** 1-based row inside the stage, and the stage length. */
  stageRow: number;
  stageRows: number;
  change: number;
  isChangeRow: boolean;
  /** Shaping rows of this stage up to and including this row, out of `times`. */
  repeatDone: number;
  repeatTotal: number;
  /** Rows from this one to the next shaping row of the plan; null if none. */
  rowsToNextChange: number | null;
  stitchesAfter: number | null;
};

export const STEPS_MAX_ROWS = 5000;

function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

/** Rows a stage takes. */
export function stageRowCount(stage: StepsStage): number {
  return stage.kind === 'plain' ? stage.every : stage.every * stage.times;
}

export function isStageValid(stage: StepsStage): boolean {
  if (stage.kind === 'plain') {
    return isPositiveInt(stage.every);
  }
  return (
    isPositiveInt(stage.stitches) &&
    isPositiveInt(stage.every) &&
    isPositiveInt(stage.times)
  );
}

export function buildStepsPlan(
  source: StepsPlanSource,
):
  | { ok: true; plan: StepsPlan }
  | { ok: false; error: StepsPlanError; stageIndex?: number } {
  if (source.stages.length === 0) {
    return { ok: false, error: 'noStages' };
  }
  const start = source.startStitches;
  if (start !== null && !(Number.isInteger(start) && start >= 0)) {
    return { ok: false, error: 'startInvalid' };
  }

  let total = 0;
  for (let i = 0; i < source.stages.length; i++) {
    if (!isStageValid(source.stages[i])) {
      return { ok: false, error: 'stageInvalid', stageIndex: i };
    }
    total += stageRowCount(source.stages[i]);
  }
  if (total > STEPS_MAX_ROWS) {
    return { ok: false, error: 'tooManyRows' };
  }

  const changes: number[] = [];
  const stageOfRow: number[] = [];
  const stageStarts: number[] = [];
  const stageRows: number[] = [];
  let stitches = start;

  source.stages.forEach((stage, index) => {
    stageStarts.push(changes.length + 1);
    const rows = stageRowCount(stage);
    stageRows.push(rows);
    const sign = stage.kind === 'increase' ? 1 : -1;
    for (let r = 1; r <= rows; r++) {
      const isChange =
        stage.kind !== 'plain' &&
        (source.firstOnFirstRow
          ? (r - 1) % stage.every === 0
          : r % stage.every === 0);
      changes.push(isChange ? sign * stage.stitches : 0);
      stageOfRow.push(index);
    }
  });

  if (stitches !== null) {
    for (let i = 0; i < changes.length; i++) {
      stitches += changes[i];
      if (stitches < 0) {
        return {
          ok: false,
          error: 'stitchesRunOut',
          stageIndex: stageOfRow[i],
        };
      }
    }
  }

  return {
    ok: true,
    plan: {
      rows: total,
      changes,
      stageOfRow,
      stageStarts,
      stageRows,
      startStitches: start,
      endStitches: stitches,
    },
  };
}

/** What happens on `row` (1-based, clamped to the plan). */
export function getStepsRowInfo(
  source: StepsPlanSource,
  plan: StepsPlan,
  row: number,
): StepsRowInfo {
  const r = Math.min(Math.max(1, Math.floor(row)), plan.rows);
  const stageIndex = plan.stageOfRow[r - 1];
  const stage = source.stages[stageIndex];
  const stageStart = plan.stageStarts[stageIndex];
  const change = plan.changes[r - 1];

  let repeatDone = 0;
  for (let i = stageStart; i <= r; i++) {
    if (plan.changes[i - 1] !== 0) {
      repeatDone++;
    }
  }

  let rowsToNextChange: number | null = null;
  for (let i = r + 1; i <= plan.rows; i++) {
    if (plan.changes[i - 1] !== 0) {
      rowsToNextChange = i - r;
      break;
    }
  }

  let stitchesAfter: number | null = null;
  if (plan.startStitches !== null) {
    stitchesAfter = plan.startStitches;
    for (let i = 0; i < r; i++) {
      stitchesAfter += plan.changes[i];
    }
  }

  return {
    row: r,
    stageIndex,
    stage,
    stageRow: r - stageStart + 1,
    stageRows: plan.stageRows[stageIndex],
    change,
    isChangeRow: change !== 0,
    repeatDone,
    repeatTotal: stage.kind === 'plain' ? 0 : stage.times,
    rowsToNextChange,
    stitchesAfter,
  };
}
