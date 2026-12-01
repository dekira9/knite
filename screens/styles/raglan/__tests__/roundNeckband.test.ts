import { concaveNeckIncreases } from '@/utils/neckIncreases';
import {
  buildRoundNeckBlocks,
  buildRoundNeckband,
  neckSections,
  sectionAngles,
  type NeckbandBlock,
  type Point,
  type RoundNeckbandInput,
} from '../ribbingVParts/roundNeckband';

const base = {
  start: { x: 0, y: 0 },
  centreX: 120,
  raglanGap: 4,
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

const len = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

function corners(block: NeckbandBlock, input: RoundNeckbandInput): Point[] {
  const w = block.stitches * input.stitchWidth;
  const t = (input.rows + 1) * input.rowHeight;
  const at = (s: number, l: number) => ({
    x: block.origin.x + block.along.x * s + block.across.x * l,
    y: block.origin.y + block.along.y * s + block.across.y * l,
  });
  return [at(0, 0), at(w, 0), at(w, t), at(0, t)];
}

/** Separating-axis test for two rectangles (touching edges do not count as overlap). */
function overlaps(a: Point[], b: Point[]): boolean {
  const axes = [a, b].flatMap((r) =>
    [0, 1].map((i) => ({ x: -(r[i + 1].y - r[i].y), y: r[i + 1].x - r[i].x })),
  );
  return axes.every((ax) => {
    const proj = (r: Point[]) => r.map((p) => p.x * ax.x + p.y * ax.y);
    const pa = proj(a);
    const pb = proj(b);
    const eps = 1e-6 * Math.hypot(ax.x, ax.y) * 100;
    return Math.max(...pa) > Math.min(...pb) + eps && Math.max(...pb) > Math.min(...pa) + eps;
  });
}

describe('round-neck neckband blocks', () => {
  const increases = concaveNeckIncreases(30, 8);
  const input = { ...base, increases };

  it('row pairs with equal increases form one block; the flat bottom stays apart', () => {
    expect(neckSections([1, 1, 1, 2, 2, 4, 4, 4]).map((s) => s.stitches)).toEqual([3, 4, 8, 4]);
    const { labels } = buildRoundNeckband(input);
    const half = neckSections(increases).map((s) => s.stitches);
    expect(labels.map((l) => l.stitches)).toEqual([...half, ...[...half].reverse()]);
    expect(half.reduce((a, b) => a + b, 0)).toBe(30);
  });

  it('every row has the same stitch count (2 × front half)', () => {
    const { cells } = buildRoundNeckband(input);
    for (let row = -1; row < base.rows; row++) {
      expect(cells.filter((c) => c.row === row)).toHaveLength(60);
    }
  });

  it('every cell is one stitch wide and one row high', () => {
    const { cells } = buildRoundNeckband(input);
    cells.forEach(({ outline: [a, b, c, d] }) => {
      expect(len(a, b)).toBeCloseTo(base.stitchWidth);
      expect(len(b, c)).toBeCloseTo(base.rowHeight);
      expect(len(c, d)).toBeCloseTo(base.stitchWidth);
      expect(len(d, a)).toBeCloseTo(base.rowHeight);
    });
  });

  it('cells keep one orientation in both halves', () => {
    const { cells } = buildRoundNeckband(input);
    const sign = Math.sign(signedArea(cells[0].outline));
    expect(cells.every((c) => Math.sign(signedArea(c.outline)) === sign)).toBe(true);
  });

  it('blocks are steep at the raglan and flat at the centre', () => {
    const blocks = buildRoundNeckBlocks(input);
    expect(blocks[0].along.y).toBeGreaterThan(0.3);
    expect(blocks[blocks.length - 1].along.y).toBeCloseTo(0);
    const angles = sectionAngles(input);
    expect(angles[0]).toBeGreaterThan(angles[angles.length - 2]);
  });

  it('blocks never overlap and keep a gap on the body side', () => {
    const blocks = buildRoundNeckBlocks(input);
    const rects = blocks.map((b) => corners(b, input));
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(overlaps(rects[i], rects[j])).toBe(false);
      }
    }
    for (let i = 1; i < rects.length; i++) {
      // Body-side end of the previous block → body-side start of this one.
      expect(len(rects[i - 1][1], rects[i][0])).toBeGreaterThanOrEqual(base.raglanGap - 1e-6);
    }
  });

  it('blocks touch at the cast-on corners where the curve turns enough', () => {
    const rects = buildRoundNeckBlocks(input).map((b) => corners(b, input));
    const touching = rects.slice(1).filter((r, i) => len(rects[i][2], r[3]) < 1e-6);
    expect(touching.length).toBeGreaterThan(0);
  });

  it('the left half ends half a gap before the centre line', () => {
    // Women's M sample: 24 front stitches per half, 6 rows, front half 23 stitches wide.
    const sample = { ...input, increases: [1, 2, 2, 4, 4, 11], centreX: 23 * base.stitchWidth };
    const blocks = buildRoundNeckBlocks(sample);
    const last = corners(blocks[blocks.length - 1], sample);
    expect(last[1].x).toBeCloseTo(sample.centreX - base.raglanGap / 2, 1);
  });

  it('first cast-on corner on the edge line, clear of the raglan line edge', () => {
    const across = { x: 0.6, y: -0.8 };
    const start = { x: -30, y: 40 };
    const sample = { ...input, start, edgeX: 0, raglanAcross: across };
    const rect = corners(buildRoundNeckBlocks(sample)[0], sample);
    expect(rect[3].x).toBeCloseTo(0);
    const away = { x: -across.y, y: across.x };
    const dist = (p: Point) => (p.x - start.x) * away.x + (p.y - start.y) * away.y;
    expect(Math.min(...rect.map(dist))).toBeCloseTo(base.raglanGap);
  });

  it('a deep narrow neck still gives open, non-overlapping blocks', () => {
    // 19 cm neck depth in the app: 27 row pairs, 46 stitches per front half.
    const deep: RoundNeckbandInput = {
      increases: concaveNeckIncreases(46, 27),
      start: { x: 0, y: 0 },
      centreX: 160,
      raglanAcross: { x: 0.95, y: -0.31 },
      raglanGap: 4,
      rows: 6,
      rowHeight: 7,
      stitchWidth: 7,
    };
    const rects = buildRoundNeckBlocks(deep).map((b) => corners(b, deep));
    for (let i = 1; i < rects.length; i++) {
      expect(overlaps(rects[i - 1], rects[i])).toBe(false);
    }
    // The left half stays left of the centre line (no clash with the mirrored right half).
    expect(Math.max(...rects.flat().map((p) => p.x))).toBeLessThanOrEqual(deep.centreX + 1e-6);
    const { cells } = buildRoundNeckband(deep);
    const sign = Math.sign(signedArea(cells[0].outline));
    expect(cells.every((c) => Math.sign(signedArea(c.outline)) === sign)).toBe(true);
  });

  it('draws nothing without curve data', () => {
    expect(buildRoundNeckband({ ...base, increases: [] }).cells).toHaveLength(0);
  });
});
