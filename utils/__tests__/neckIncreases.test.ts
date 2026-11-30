import {
  concaveNeckIncreases,
  parabolaCurve,
  neckIncreasesStringForStyle,
} from '../neckIncreases';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('concaveNeckIncreases', () => {
  it('keeps the total and the number of row pairs', () => {
    for (const [total, pairs] of [[24, 6], [7, 10], [40, 9], [13, 13], [0, 4]]) {
      const values = concaveNeckIncreases(total, pairs);
      expect(values).toHaveLength(pairs);
      expect(sum(values)).toBe(total);
    }
  });

  it('grows toward the centre and never goes down', () => {
    const values = concaveNeckIncreases(24, 6);
    expect(values).toEqual([1, 2, 2, 4, 4, 11]);
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]);
    }
    expect(values[values.length - 1]).toBeGreaterThan(values[0]);
  });

  it('can follow a parabola instead', () => {
    expect(concaveNeckIncreases(24, 6, parabolaCurve)).toEqual([2, 2, 4, 4, 6, 6]);
  });

  it('gives every pair a stitch when there are enough', () => {
    expect(Math.min(...concaveNeckIncreases(30, 12))).toBeGreaterThanOrEqual(1);
  });

  it('handles no pairs', () => {
    expect(concaveNeckIncreases(10, 0)).toEqual([]);
  });
});

describe('neckIncreasesStringForStyle', () => {
  it('keeps the even v-neck string', () => {
    expect(neckIncreasesStringForStyle('v-neck', '4, 4, 4, 4, 4, 4', 24, 12)).toBe(
      '4, 4, 4, 4, 4, 4',
    );
  });

  it('redistributes for the round neck', () => {
    expect(neckIncreasesStringForStyle('round-neck', '4, 4, 4, 4, 4, 4', 24, 12)).toBe(
      '1, 2, 2, 4, 4, 11',
    );
  });
});
