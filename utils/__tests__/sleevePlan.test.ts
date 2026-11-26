import { buildSleevePlan, type SleevePlanSource } from '../sleevePlan';
import { buildStepsPlan } from '../stepsPlan';

const sample: SleevePlanSource = {
  version: 1,
  measurementSystem: 'metric',
  stitchDensity: 22,
  rowDensity: 30,
  topStitches: 72,
  cuffWidth: 20,
  length: 40,
  straightTop: 2,
  straightBottom: 5,
};

function plan(source: SleevePlanSource) {
  const result = buildSleevePlan(source);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.plan;
}

describe('buildSleevePlan', () => {
  it('spreads the decreases in two intervals', () => {
    const p = plan(sample);
    // 20 cm × 22 / 10 = 44 sts; 72 − 44 = 28 → 14 decrease rows.
    expect(p.cuffStitches).toBe(44);
    expect(p.decreaseRows).toBe(14);
    // 40 cm = 120 rows, 2 cm = 6, 5 cm = 15 → 99 shaping rows = 13 × 7 + 1 × 8.
    expect(p.rows).toBe(120);
    expect(p.shapingRows).toBe(99);
    expect(p.steps.stages).toEqual([
      { kind: 'plain', stitches: 0, every: 6, times: 1 },
      { kind: 'decrease', stitches: 2, every: 8, times: 1 },
      { kind: 'decrease', stitches: 2, every: 7, times: 13 },
      { kind: 'plain', stitches: 0, every: 15, times: 1 },
    ]);
  });

  it('gives a steps plan with the same rows and the cuff count at the end', () => {
    const p = plan(sample);
    const steps = buildStepsPlan(p.steps);
    expect(steps.ok && steps.plan.rows).toBe(120);
    expect(steps.ok && steps.plan.endStitches).toBe(44);
  });

  it('keeps the cuff count of the same parity as the top', () => {
    const p = plan({ ...sample, topStitches: 71 });
    expect(p.cuffStitches).toBe(45);
    expect(p.decreaseRows).toBe(13);
  });

  it('drops the interval that is not needed', () => {
    const p = plan({ ...sample, straightTop: 0, straightBottom: 0, length: 28 });
    // 84 rows / 14 decreases = every 6th row exactly.
    expect(p.steps.stages).toEqual([
      { kind: 'decrease', stitches: 2, every: 6, times: 14 },
    ]);
  });

  it('knits straight when the cuff equals the top', () => {
    const p = plan({ ...sample, topStitches: 44 });
    expect(p.steps.stages).toEqual([
      { kind: 'plain', stitches: 0, every: 120, times: 1 },
    ]);
  });

  it('rejects bad input', () => {
    const err = (s: SleevePlanSource) => {
      const r = buildSleevePlan(s);
      return r.ok ? null : r.error;
    };
    expect(err({ ...sample, rowDensity: 0 })).toBe('densityInvalid');
    expect(err({ ...sample, length: Number.NaN })).toBe('sizeInvalid');
    expect(err({ ...sample, topStitches: 12.5 })).toBe('topInvalid');
    expect(err({ ...sample, topStitches: 40 })).toBe('cuffTooWide');
    expect(err({ ...sample, straightTop: 20, straightBottom: 20 })).toBe('straightTooLong');
    expect(err({ ...sample, length: 4, straightTop: 0, straightBottom: 0 })).toBe('tooSteep');
  });

  it('uses inches with gauge per 4 in', () => {
    const p = plan({
      ...sample,
      measurementSystem: 'imperial',
      stitchDensity: 22,
      rowDensity: 30,
      cuffWidth: 8,
      length: 16,
      straightTop: 1,
      straightBottom: 2,
    });
    expect(p.cuffStitches).toBe(44);
    expect(p.rows).toBe(120);
  });
});
