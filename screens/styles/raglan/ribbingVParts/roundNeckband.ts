// Round-neck neckband geometry for the ribbing chart: the front band is a chain of rigid blocks
// along the neck curve, like the sleeve, back and raglan line blocks. Neighbouring row pairs with
// the same neck-edge increases (`increases`, raglan → centre) form one block of their stitches
// (one straight curve section); every cell is one stitch wide and one row high
// (`stitchWidth` × `rowHeight`). Each block is turned to its section (k stitches across per
// 2 rows down; the last pair is the flat bottom, always its own block). The first block's cast-on
// corner sits on the `edgeX` line, neighbours touch at their cast-on corners where the curve turns
// and keep a gap toward the body, and the whole chain is made a bit steeper or flatter so the left
// half ends at the front centre line. The right half mirrors the left.

export type Point = { x: number; y: number };

/** One stitch cell: closed outline (body-side edge, then the cast-on-side edge back) and its chart row. */
export type NeckbandCell = { outline: Point[]; row: number };

export type NeckbandPieceLabel = { at: Point; stitches: number };

export type RoundNeckbandGeometry = {
  cells: NeckbandCell[];
  labels: NeckbandPieceLabel[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
};

export type RoundNeckbandInput = {
  /** Stitches per curve section of one front half, from the raglan toward the centre. */
  increases: number[];
  /** Body-side corner of the left raglan line's front edge (px); the right half mirrors about `centreX`. */
  start: Point;
  /**
   * Vertical line (px) the first block's cast-on corner sits on: the cast-on corner of the left
   * raglan line, so the front band lines up with it. Defaults to `start.x`.
   */
  edgeX?: number;
  /** Front centre line (px): the left half ends half a gap before it. */
  centreX: number;
  /**
   * Unit direction of the left raglan line block's front edge (body → cast-on). With it the band
   * keeps `raglanGap` px clear of that edge (and of its mirror on the right).
   */
  raglanAcross?: Point;
  /** Gap to the raglan line, also the smallest gap between blocks on the body side (px). */
  raglanGap?: number;
  /** Neckband rows without the cast-on row (`NRrezV`). */
  rows: number;
  /** Row height of one cell (px). */
  rowHeight: number;
  /** Stitch width of one cell (px). */
  stitchWidth: number;
  labelOffset?: number;
};

/** One placed block: body-side start corner, direction along the band and toward the neck hole. */
export type NeckbandBlock = { origin: Point; along: Point; across: Point; stitches: number };

/** Steepest block the fitting may turn to (rad). */
const MAX_ANGLE = (80 * Math.PI) / 180;
const FIT_STEPS = 40;
/** Deepest neck the fitting tries (every non-flat block is then at `MAX_ANGLE`). */
const MAX_STEEPNESS = 1024;

function add(a: Point, b: Point, s = 1): Point {
  return { x: a.x + b.x * s, y: a.y + b.y * s };
}

/** A straight curve section: `pairs` row pairs with `perPair` neck-edge increases each. */
export type NeckSection = { perPair: number; pairs: number; stitches: number };

/** Runs of equal increases, raglan → centre; the last row pair (flat bottom) stays on its own. */
export function neckSections(increases: number[]): NeckSection[] {
  const pieces = increases.filter((k) => k > 0);
  const sections: NeckSection[] = [];
  pieces.forEach((k, i) => {
    const prev = sections[sections.length - 1];
    if (prev && prev.perPair === k && i < pieces.length - 1) {
      prev.pairs += 1;
      prev.stitches += k;
    } else {
      sections.push({ perPair: k, pairs: 1, stitches: k });
    }
  });
  return sections;
}

/** Real slope of each section: k stitches across per 2 rows down; the last one is flat. */
export function sectionAngles(input: Pick<RoundNeckbandInput, 'increases' | 'rowHeight' | 'stitchWidth'>): number[] {
  const sections = neckSections(input.increases);
  return sections.map(({ perPair }, i) =>
    i === sections.length - 1 ? 0 : Math.atan2(2 * input.rowHeight, perPair * input.stitchWidth),
  );
}

function gapOf(input: RoundNeckbandInput): number {
  return input.raglanGap ?? Math.max(4, input.stitchWidth / 2);
}

/**
 * Left half with the neck made `steepness` times deeper (every section's rise over run scaled;
 * 1 = the real front neck shape). The flat centre section stays flat.
 */
function chainLeft(input: RoundNeckbandInput, steepness: number): NeckbandBlock[] {
  const pieces = neckSections(input.increases).map((section) => section.stitches);
  const angles = sectionAngles(input).map((a) =>
    Math.min(Math.atan(Math.tan(a) * steepness), MAX_ANGLE),
  );
  const thickness = (input.rows + 1) * input.rowHeight;
  const gap = gapOf(input);
  const dirs = angles.map((a) => ({
    along: { x: Math.cos(a), y: Math.sin(a) },
    // Screen y grows down: toward the neck hole.
    across: { x: Math.sin(a), y: -Math.cos(a) },
  }));

  let origin = input.start;
  if (dirs.length > 0) {
    // First cast-on corner on the edge line, as high as the raglan line edge allows.
    const first = dirs[0];
    const width = pieces[0] * input.stitchWidth;
    const fromCastOn = [
      { x: 0, y: 0 },
      { x: first.along.x * width, y: first.along.y * width },
      { x: -first.across.x * thickness, y: -first.across.y * thickness },
      add({ x: first.along.x * width, y: first.along.y * width }, first.across, -thickness),
    ];
    const edgeX = input.edgeX ?? input.start.x;
    let castOnY = input.start.y + gap;
    const raglan = input.raglanAcross;
    // Away from the raglan line block, across its front edge (through `start`).
    const away = raglan ? { x: -raglan.y, y: raglan.x } : null;
    if (away && away.y > 1e-3) {
      const nearest = Math.min(...fromCastOn.map((p) => p.x * away.x + p.y * away.y));
      castOnY = input.start.y + (gap - nearest - (edgeX - input.start.x) * away.x) / away.y;
    }
    origin = add({ x: edgeX, y: castOnY }, first.across, -thickness);
  }

  return pieces.map((k, i) => {
    const block = { origin, ...dirs[i], stitches: k };
    const next = dirs[i + 1];
    if (next) {
      // Touch the next block at the cast-on corner; open it along when the body-side gap is too small.
      const castOnEnd = add(add(origin, dirs[i].along, k * input.stitchWidth), dirs[i].across, thickness);
      const turn = Math.abs(angles[i] - angles[i + 1]);
      const bodyGap = 2 * thickness * Math.sin(turn / 2);
      origin = add(add(castOnEnd, next.across, -thickness), next.along, Math.max(0, gap - bodyGap));
    }
    return block;
  });
}

function chainEndX(blocks: NeckbandBlock[], stitchWidth: number): number {
  const last = blocks[blocks.length - 1];
  return last.origin.x + last.along.x * last.stitches * stitchWidth;
}

/**
 * Left-half blocks with the depth fitted so the flat centre block ends half a gap before
 * `centreX` (deeper → narrower). A band too short even when flat leaves a wider centre gap;
 * one too long even at the steepest angle runs past the centre.
 */
export function buildRoundNeckBlocks(input: RoundNeckbandInput): NeckbandBlock[] {
  if (!input.increases.some((k) => k > 0)) return [];
  const target = input.centreX - gapOf(input) / 2;
  const endAt = (steepness: number) => chainEndX(chainLeft(input, steepness), input.stitchWidth);
  let lo = 0;
  let hi = 1;
  if (endAt(lo) <= target) return chainLeft(input, lo);
  while (endAt(hi) > target && hi < MAX_STEEPNESS) {
    lo = hi;
    hi *= 2;
  }
  if (endAt(hi) > target) return chainLeft(input, hi);
  for (let i = 0; i < FIT_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (chainEndX(chainLeft(input, mid), input.stitchWidth) > target) lo = mid;
    else hi = mid;
  }
  return chainLeft(input, hi);
}

export function buildRoundNeckband(input: RoundNeckbandInput): RoundNeckbandGeometry {
  const left = buildRoundNeckBlocks(input);
  const cells: NeckbandCell[] = [];
  const labels: NeckbandPieceLabel[] = [];
  if (left.length === 0) {
    return { cells, labels, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } };
  }

  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const grow = (p: Point) => {
    bounds.minX = Math.min(bounds.minX, p.x);
    bounds.minY = Math.min(bounds.minY, p.y);
    bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.maxY = Math.max(bounds.maxY, p.y);
  };
  const { stitchWidth: w, rowHeight: h, centreX } = input;
  const levels = input.rows + 1;
  const labelOffset = input.labelOffset ?? 8;
  const mirror = (p: Point): Point => ({ x: 2 * centreX - p.x, y: p.y });

  const drawBlock = (block: NeckbandBlock, mirrored: boolean) => {
    const at = (s: number, level: number) =>
      add(add(block.origin, block.along, s * w), block.across, level * h);
    const place = mirrored ? mirror : (p: Point) => p;
    for (let level = 0; level < levels; level++) {
      for (let c = 0; c < block.stitches; c++) {
        const corners = [at(c, level), at(c + 1, level), at(c + 1, level + 1), at(c, level + 1)].map(place);
        // Mirroring flips the winding: reverse it so every cell keeps one orientation.
        const outline = mirrored ? corners.reverse() : corners;
        outline.forEach(grow);
        // Level 0 is the row that joins the body (last chart row), the top level is the cast-on row.
        cells.push({ outline, row: input.rows - 1 - level });
      }
    }
    const mid = at(block.stitches / 2, 0);
    const labelAt = place(add(mid, block.across, -labelOffset));
    grow(labelAt);
    labels.push({ at: labelAt, stitches: block.stitches });
  };

  left.forEach((block) => drawBlock(block, false));
  [...left].reverse().forEach((block) => drawBlock(block, true));

  return { cells, labels, bounds };
}
