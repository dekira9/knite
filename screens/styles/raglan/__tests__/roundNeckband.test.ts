import { concaveNeckIncreases } from '@/utils/neckIncreases';
import {
  buildRoundNeckPolyline,
  buildRoundNeckband,
  type Point,
} from '../ribbingVParts/roundNeckband';

const base = {
  start: { x: 0, y: 0 },
  centreX: 120,
  rows: 8,
  rowHeight: 5,
  stitchWidth: 6,
};

function signedArea(pts: Point[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    sum += p.x * q.y - q.x * p.y;
  }
  return sum / 2;
}

describe('round-neck neckband geometry', () => {
  const increases = concaveNeckIncreases(30, 8);

  it('pieces hold the front curve stitches, mirrored for the right half', () => {
    const { stitches, points } = buildRoundNeckPolyline({ ...base, increases });
    expect(stitches).toEqual([...increases, ...[...increases].reverse()]);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[increases.length].x).toBeCloseTo(base.centreX);
    expect(points[points.length - 1].x).toBeCloseTo(2 * base.centreX);
    // Same proportions as the front neck: k stitches across, 2 rows down per piece.
    const across = increases.reduce((s, k) => s + k, 0) * base.stitchWidth;
    const down = (increases.length - 1) * 2 * base.rowHeight;
    expect(points[increases.length].y / points[increases.length].x).toBeCloseTo(down / across);
    // Flat bottom: the centre pieces of both halves lie on one horizontal line.
    const n = increases.length;
    expect(points[n - 1].y).toBeCloseTo(points[n].y);
    expect(points[n + 1].y).toBeCloseTo(points[n].y);
    expect(points[points.length - 1].y).toBeCloseTo(0);
  });

  it('every row has the same stitch count (2 × front half)', () => {
    const { cells } = buildRoundNeckband({ ...base, increases });
    for (let row = -1; row < base.rows; row++) {
      expect(cells.filter((c) => c.row === row)).toHaveLength(60);
    }
  });

  it('the curve is steep at the raglan and flat at the centre', () => {
    const { points } = buildRoundNeckPolyline({ ...base, increases });
    const slope = (i: number) => (points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x);
    expect(slope(0)).toBeGreaterThan(slope(increases.length - 1));
  });

  it('cells keep their orientation (no folded quads)', () => {
    const { cells } = buildRoundNeckband({ ...base, increases });
    const sign = Math.sign(signedArea(cells[0].outline));
    expect(cells.every((c) => Math.sign(signedArea(c.outline)) === sign)).toBe(true);
  });

  it('end pieces widen evenly toward the body like the inner ones', () => {
    const { separators } = buildRoundNeckband({ ...base, increases });
    const width = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
    // First piece: body edge (level 0) longer than the cast-on edge.
    const [b0, t0] = separators[0];
    const [b1, t1] = separators[1];
    expect(width(b0, b1)).toBeGreaterThan(width(t0, t1));
  });

  it('keeps a gap from the raglan line edge', () => {
    const across = { x: 0.6, y: -0.8 };
    const gap = 4;
    const { separators } = buildRoundNeckband({ ...base, increases, raglanAcross: across, raglanGap: gap });
    const along = { x: -across.y, y: across.x };
    const dist = (p: Point) => p.x * along.x + p.y * along.y;
    const [a, b] = separators[0];
    expect(Math.min(dist(a), dist(b))).toBeGreaterThanOrEqual(gap - 0.5);
    expect(Math.min(dist(a), dist(b))).toBeLessThan(gap + 2);
  });

  it('joins between pieces are smooth (no corner in the body edge)', () => {
    const { cells } = buildRoundNeckband({ ...base, increases });
    const bodyRow = cells.filter((c) => c.row === base.rows - 1);
    // Body edge of consecutive pieces: direction change across a join stays small.
    const edge = bodyRow.flatMap((c) => c.outline.slice(0, c.outline.length / 2));
    let maxTurn = 0;
    for (let i = 2; i < edge.length; i++) {
      const a = Math.atan2(edge[i - 1].y - edge[i - 2].y, edge[i - 1].x - edge[i - 2].x);
      const b = Math.atan2(edge[i].y - edge[i - 1].y, edge[i].x - edge[i - 1].x);
      if (Math.hypot(edge[i].x - edge[i - 1].x, edge[i].y - edge[i - 1].y) < 1e-6) continue;
      if (Math.hypot(edge[i - 1].x - edge[i - 2].x, edge[i - 1].y - edge[i - 2].y) < 1e-6) continue;
      maxTurn = Math.max(maxTurn, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))));
    }
    expect(maxTurn).toBeLessThan(0.2);
  });

  it('a deep narrow neck keeps every cell open at the centre (no fan to a point)', () => {
    // 19 cm neck depth in the app: 27 row pairs, 46 stitches per front half.
    const deep = concaveNeckIncreases(46, 27);
    const { cells } = buildRoundNeckband({
      increases: deep,
      start: { x: 0, y: 0 },
      centreX: 160,
      raglanAcross: { x: 0.95, y: -0.31 },
      raglanGap: 4,
      rows: 6,
      rowHeight: 7,
      stitchWidth: 7,
    });
    const sign = Math.sign(signedArea(cells[0].outline));
    expect(cells.every((c) => Math.sign(signedArea(c.outline)) === sign)).toBe(true);
    const castOnRow = cells.filter((c) => c.row === -1).map((c) => Math.abs(signedArea(c.outline)));
    const typical = castOnRow.slice().sort((a, b) => a - b)[Math.floor(castOnRow.length / 2)];
    expect(Math.min(...castOnRow)).toBeGreaterThan(typical * 0.1);
  });

  it('the centre pieces are drawn flat (horizontal body edge)', () => {
    const { cells } = buildRoundNeckband({ ...base, increases });
    const bodyRow = cells.filter((c) => c.row === base.rows - 1);
    const last = increases[increases.length - 1];
    const firstCentre = increases.reduce((s, k) => s + k, 0) - last;
    const centreCells = bodyRow.slice(firstCentre, firstCentre + 2 * last);
    const ys = centreCells.flatMap((c) => c.outline.slice(0, c.outline.length / 2).map((p) => p.y));
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(1e-6);
  });

  it('draws nothing without curve data', () => {
    expect(buildRoundNeckband({ ...base, increases: [] }).cells).toHaveLength(0);
  });
});
