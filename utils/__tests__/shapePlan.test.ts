import {
  buildShapePlan,
  convertShapeDraft,
  distributeIncreases,
  getShapeRowInfo,
  parseShapeNumber,
  type ShapePlanSource,
} from '../shapePlan';

const SAMPLE: ShapePlanSource = {
  version: 1,
  measurementSystem: 'metric',
  stitchDensity: 22,
  rowDensity: 30,
  backTop: 16,
  backBottom: 50,
  raglanLength: 28,
  sleeveTop: 8,
  sleeveBottom: 32,
  raglanStitches: 2,
};

describe('distributeIncreases', () => {
  it('spreads fewer stitches than rows, starting on row 1', () => {
    expect(distributeIncreases(3, 6)).toEqual([1, 0, 1, 0, 1, 0]);
  });

  it('puts several stitches in a row when there are more stitches than rows', () => {
    const out = distributeIncreases(7, 3);
    expect(out.reduce((s, v) => s + v, 0)).toBe(7);
    expect(Math.max(...out) - Math.min(...out)).toBeLessThanOrEqual(1);
  });

  it('gives no increases for zero stitches', () => {
    expect(distributeIncreases(0, 4)).toEqual([0, 0, 0, 0]);
  });
});

describe('buildShapePlan', () => {
  it('follows the drawing: h = √(L² − d²), R = h·ρ1/10', () => {
    const result = buildShapePlan(SAMPLE);
    if (!result.ok) {
      throw new Error(result.error);
    }
    const { plan } = result;
    // d = (50 − 16) / 2 = 17, h = √(784 − 289) ≈ 22.25 cm, R ≈ 66.7 → 67
    expect(plan.height).toBeCloseTo(Math.sqrt(495), 5);
    expect(plan.rows).toBe(67);
    expect(plan.backTopStitches).toBe(35);
    expect(plan.sleeveTopStitches).toBe(18);
    expect(plan.backIncreases).toHaveLength(67);
    expect(plan.sleeveIncreases).toHaveLength(67);
    const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
    expect(sum(plan.backIncreases)).toBe(plan.backIncreasesPerSide);
    expect(sum(plan.sleeveIncreases)).toBe(plan.sleeveIncreasesPerSide);
    expect(plan.backBottomStitches).toBe(
      plan.backTopStitches + 2 * plan.backIncreasesPerSide,
    );
    expect(plan.startStitches).toBe(2 * 35 + 2 * 18 + 8);
    expect(plan.endStitches).toBe(
      2 * plan.backBottomStitches + 2 * plan.sleeveBottomStitches + 8,
    );
  });

  it('uses 4-inch densities for imperial sizes', () => {
    const result = buildShapePlan({
      ...SAMPLE,
      measurementSystem: 'imperial',
      stitchDensity: 20,
      rowDensity: 28,
      backTop: 6,
      backBottom: 20,
      raglanLength: 11,
    });
    if (!result.ok) {
      throw new Error(result.error);
    }
    // h = √(121 − 49) ≈ 8.49 in, R = 8.49 · 28 / 4 ≈ 59.4 → 59
    expect(result.plan.rows).toBe(59);
    expect(result.plan.backTopStitches).toBe(30);
  });

  it.each([
    [{ stitchDensity: 0 }, 'densityInvalid'],
    [{ backTop: Number.NaN }, 'sizeInvalid'],
    [{ raglanStitches: -1 }, 'sizeInvalid'],
    [{ backBottom: 10 }, 'backNarrowing'],
    [{ sleeveBottom: 4 }, 'sleeveNarrowing'],
    [{ raglanLength: 17 }, 'raglanTooShort'],
    [{ raglanLength: 17.01, rowDensity: 0.1 }, 'noRows'],
  ] as const)('rejects %o with %s', (patch, error) => {
    expect(buildShapePlan({ ...SAMPLE, ...patch })).toEqual({ ok: false, error });
  });
});

describe('getShapeRowInfo', () => {
  const result = buildShapePlan(SAMPLE);
  if (!result.ok) {
    throw new Error(result.error);
  }
  const { plan } = result;

  it('ends with the bottom stitch counts on the last row', () => {
    const last = getShapeRowInfo(plan, plan.rows);
    expect(last.backAfter).toBe(plan.backBottomStitches);
    expect(last.sleeveAfter).toBe(plan.sleeveBottomStitches);
    expect(last.totalStitchesAfter).toBe(plan.endStitches);
    expect(last.rowsToNextIncrease).toBeNull();
  });

  it('describes row 1 as an increase row', () => {
    const first = getShapeRowInfo(plan, 1);
    expect(first.isIncreaseRow).toBe(true);
    expect(first.backPerSide).toBeGreaterThan(0);
  });

  it('counts rows to the next increase', () => {
    const small = buildShapePlan({ ...SAMPLE, backBottom: 18, sleeveBottom: 8 });
    if (!small.ok) {
      throw new Error(small.error);
    }
    const info = getShapeRowInfo(small.plan, 1);
    expect(info.isIncreaseRow).toBe(true);
    const second = getShapeRowInfo(small.plan, 2);
    expect(second.isIncreaseRow).toBe(false);
    expect(second.rowsToNextIncrease).toBeGreaterThan(0);
  });
});

describe('parseShapeNumber', () => {
  it('accepts a comma as the decimal separator', () => {
    expect(parseShapeNumber(' 12,5 ')).toBe(12.5);
    expect(parseShapeNumber('')).toBeNaN();
    expect(parseShapeNumber('abc')).toBeNaN();
  });
});

describe('convertShapeDraft', () => {
  it('converts sizes between cm and inches', () => {
    expect(convertShapeDraft('50', 'length', 'metric', 'imperial')).toBe('19.7');
    expect(convertShapeDraft('10', 'length', 'imperial', 'metric')).toBe('25.4');
  });

  it('converts gauge per 10 cm to per 4 in and back', () => {
    expect(convertShapeDraft('22', 'density', 'metric', 'imperial')).toBe('22.4');
    expect(convertShapeDraft('22.4', 'density', 'imperial', 'metric')).toBe('22');
  });

  it('keeps empty, invalid and same-system text', () => {
    expect(convertShapeDraft('', 'length', 'metric', 'imperial')).toBe('');
    expect(convertShapeDraft('abc', 'length', 'metric', 'imperial')).toBe('abc');
    expect(convertShapeDraft('12,5', 'length', 'metric', 'metric')).toBe('12,5');
  });
});
