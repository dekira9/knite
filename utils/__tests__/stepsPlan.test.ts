import {
  buildStepsPlan,
  getStepsRowInfo,
  type StepsPlanSource,
} from '../stepsPlan';

const sleeve: StepsPlanSource = {
  version: 1,
  startStitches: 60,
  firstOnFirstRow: false,
  stages: [
    { kind: 'plain', stitches: 0, every: 4, times: 1 },
    { kind: 'decrease', stitches: 2, every: 6, times: 3 },
    { kind: 'increase', stitches: 1, every: 2, times: 2 },
  ],
};

function plan(source: StepsPlanSource) {
  const result = buildStepsPlan(source);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.plan;
}

describe('buildStepsPlan', () => {
  it('lays out the stages row by row', () => {
    const p = plan(sleeve);
    expect(p.rows).toBe(4 + 18 + 4);
    expect(p.stageStarts).toEqual([1, 5, 23]);
    expect(p.endStitches).toBe(60 - 6 + 2);
    // "every 6th row": rows 6, 12, 18 of the stage = plan rows 10, 16, 22.
    const changeRows = p.changes
      .map((c, i) => (c !== 0 ? i + 1 : null))
      .filter((r) => r !== null);
    expect(changeRows).toEqual([10, 16, 22, 24, 26]);
  });

  it('starts shaping on the first row when asked', () => {
    const p = plan({ ...sleeve, firstOnFirstRow: true });
    const changeRows = p.changes
      .map((c, i) => (c !== 0 ? i + 1 : null))
      .filter((r) => r !== null);
    expect(changeRows).toEqual([5, 11, 17, 23, 25]);
  });

  it('works without a stitch count', () => {
    const p = plan({ ...sleeve, startStitches: null });
    expect(p.endStitches).toBeNull();
  });

  it('rejects bad input', () => {
    expect(buildStepsPlan({ ...sleeve, stages: [] })).toEqual({
      ok: false,
      error: 'noStages',
    });
    expect(
      buildStepsPlan({
        ...sleeve,
        stages: [sleeve.stages[0], { kind: 'increase', stitches: 0, every: 2, times: 3 }],
      }),
    ).toEqual({ ok: false, error: 'stageInvalid', stageIndex: 1 });
    expect(buildStepsPlan({ ...sleeve, startStitches: 4 })).toEqual({
      ok: false,
      error: 'stitchesRunOut',
      stageIndex: 1,
    });
    expect(
      buildStepsPlan({
        ...sleeve,
        stages: [{ kind: 'plain', stitches: 0, every: 6000, times: 1 }],
      }),
    ).toEqual({ ok: false, error: 'tooManyRows' });
  });
});

describe('getStepsRowInfo', () => {
  const p = plan(sleeve);

  it('describes a plain row', () => {
    const info = getStepsRowInfo(sleeve, p, 2);
    expect(info.stageIndex).toBe(0);
    expect(info.stageRow).toBe(2);
    expect(info.isChangeRow).toBe(false);
    expect(info.rowsToNextChange).toBe(8);
    expect(info.stitchesAfter).toBe(60);
  });

  it('describes a shaping row and its repeat', () => {
    const info = getStepsRowInfo(sleeve, p, 16);
    expect(info.stageIndex).toBe(1);
    expect(info.stageRow).toBe(12);
    expect(info.change).toBe(-2);
    expect(info.repeatDone).toBe(2);
    expect(info.repeatTotal).toBe(3);
    expect(info.stitchesAfter).toBe(56);
  });

  it('has no next change on the last row', () => {
    const info = getStepsRowInfo(sleeve, p, p.rows);
    expect(info.rowsToNextChange).toBeNull();
    expect(info.stitchesAfter).toBe(56);
  });
});
