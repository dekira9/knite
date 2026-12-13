import { buildStepsChartModel } from '../stepsChart';
import { buildStepsPlan, type StepsPlanSource } from '../stepsPlan';

function planOf(source: StepsPlanSource) {
  const result = buildStepsPlan(source);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.plan;
}

describe('buildStepsChartModel', () => {
  it('draws each row as wide as its stitches, centred', () => {
    const model = buildStepsChartModel(
      planOf({
        version: 1,
        startStitches: 10,
        firstOnFirstRow: false,
        stages: [
          { kind: 'decrease', stitches: 2, every: 2, times: 2 },
          { kind: 'increase', stitches: 1, every: 1, times: 1 },
        ],
      }),
    );
    expect(model).not.toBeNull();
    expect(model!.maxWidth).toBe(10);
    expect(model!.rows.map((r) => r.width)).toEqual([10, 10, 8, 8, 6, 7]);
    expect(model!.rows.map((r) => r.offset)).toEqual([0, 0, 1, 1, 2, 1]);
    expect(model!.rows[2]).toMatchObject({ change: -2, leftMarks: 1, rightMarks: 1 });
    expect(model!.rows[5]).toMatchObject({ change: 1, leftMarks: 1, rightMarks: 0 });
    expect(model!.rows[1]).toMatchObject({ change: 0, leftMarks: 0, rightMarks: 0 });
  });

  it('needs a starting stitch count', () => {
    expect(
      buildStepsChartModel(
        planOf({
          version: 1,
          startStitches: null,
          firstOnFirstRow: false,
          stages: [{ kind: 'plain', stitches: 0, every: 3, times: 1 }],
        }),
      ),
    ).toBeNull();
  });
});
