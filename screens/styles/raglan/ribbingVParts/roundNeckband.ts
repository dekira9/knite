// Round-neck neckband geometry for the ribbing chart: the front band is drawn as pieces that
// follow the neck curve on the front chart. Piece i holds `increases[i]` stitches (the
// neck-edge increases of row pair i, raglan → centre) and lies along that curve section.
// Both band edges run smoothly through the piece joins (centripetal Catmull-Rom), so the band
// bends without corners, except the flat bottom (the last pair, cast on in one row), which stays
// straight; the joins stay where the front chart changes its increases. The
// cast-on edge goes through the mitred join points (never folds); rows lie between the edges.

export type Point = { x: number; y: number };

/** One stitch cell: closed outline (body-side edge, then the cast-on-side edge back) and its chart row. */
export type NeckbandCell = { outline: Point[]; row: number };

export type NeckbandPieceLabel = { at: Point; stitches: number };

export type RoundNeckbandGeometry = {
  cells: NeckbandCell[];
  /** Piece borders, from the body edge to the cast-on edge. */
  separators: [Point, Point][];
  labels: NeckbandPieceLabel[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
};

export type RoundNeckbandInput = {
  /** Stitches per curve section of one front half, from the raglan toward the centre. */
  increases: number[];
  /** Body-side corner of the left raglan join (px); the right half mirrors it about `centreX`. */
  start: Point;
  /**
   * Front centre line (px). The curve keeps the front neck's own proportions (k stitches across,
   * 2 rows down per piece) scaled evenly to reach it, so its depth follows from the shape.
   */
  centreX: number;
  /**
   * Unit direction of the left raglan line block's front edge (body → cast-on). With it the band
   * keeps `raglanGap` px clear of that edge (and of its mirror on the right).
   */
  raglanAcross?: Point;
  raglanGap?: number;
  /** Neckband rows without the cast-on row (`NRrezV`). */
  rows: number;
  /** Row thickness (px). */
  rowHeight: number;
  /** Real stitch width / pair height (px) to keep the curve proportions before fitting. */
  stitchWidth: number;
  labelOffset?: number;
};

/** Dense samples per curve section (for arc length and smooth cell edges). */
const SECTION_SAMPLES = 32;
/** Minimum outline points along one piece, so short pieces still bend smoothly. */
const MIN_POINTS_PER_PIECE = 8;

const MAX_MITER = 4;

function unitNormal(a: Point, b: Point): Point {
  const len = dist(a, b) || 1;
  // Screen y grows down: (dy, -dx) points to the neck-hole side of the curve.
  return { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
}

function miter(n1: Point, n2: Point): Point {
  const denom = 1 + n1.x * n2.x + n1.y * n2.y;
  if (denom < 1 / (MAX_MITER * MAX_MITER)) {
    return n1;
  }
  return { x: (n1.x + n2.x) / denom, y: (n1.y + n2.y) / denom };
}

/**
 * Direction across the band at each join: miter inside, and at both ends the inner miter
 * mirrored over the end section's normal, so end pieces widen evenly like the others.
 */
function vertexOffsets(points: Point[]): Point[] {
  const normals = points.slice(1).map((p, i) => unitNormal(points[i], p));
  const inner = points.map((_, i) =>
    i === 0 || i === points.length - 1 ? null : miter(normals[i - 1], normals[i]),
  );
  const mirrored = (m: Point | null, n: Point): Point => {
    if (!m) return n;
    const dot = m.x * n.x + m.y * n.y;
    return { x: 2 * dot * n.x - m.x, y: 2 * dot * n.y - m.y };
  };
  return points.map((_, i) => {
    if (i === 0) return mirrored(inner[1], normals[0]);
    if (i === points.length - 1) return mirrored(inner[i - 1], normals[normals.length - 1]);
    return inner[i] as Point;
  });
}

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Curve vertices of the whole front (left half, then the mirrored right half). */
export function buildRoundNeckPolyline(input: RoundNeckbandInput): { points: Point[]; stitches: number[] } {
  const pieces = input.increases.filter((k) => k > 0);
  if (pieces.length === 0) {
    return { points: [], stitches: [] };
  }
  const { start, centreX } = input;
  const rawWidth = pieces.reduce((sum, k) => sum + k * input.stitchWidth, 0);
  // Same scale on both axes: the band has the shape of the neck on the front chart.
  const sx = rawWidth > 0 ? (centreX - start.x) / rawWidth : 0;
  const sy = sx;

  const left: Point[] = [{ x: start.x, y: start.y }];
  pieces.forEach((k, i) => {
    const last = left[left.length - 1];
    // The last pair is cast on in one row at the bottom of the front neck: a flat piece.
    const down = i === pieces.length - 1 ? 0 : 2 * input.rowHeight * sy;
    left.push({ x: last.x + k * input.stitchWidth * sx, y: last.y + down });
  });
  const right = left
    .slice(0, -1)
    .reverse()
    .map((p) => ({ x: 2 * centreX - p.x, y: p.y }));

  return { points: [...left, ...right], stitches: [...pieces, ...[...pieces].reverse()] };
}

/** Centripetal Catmull-Rom between p1 and p2 at t ∈ [0, 1] (no loops or overshoot on uneven spans). */
function catmullRom(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const knot = (a: Point, b: Point) => Math.max(Math.sqrt(dist(a, b)), 1e-6);
  const t1 = knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const a1 = lerp(p0, p1, u / t1);
  const a2 = lerp(p1, p2, (u - t1) / (t2 - t1));
  const a3 = lerp(p2, p3, (u - t2) / (t3 - t2));
  const b1 = lerp(a1, a2, u / t2);
  const b2 = lerp(a2, a3, (u - t1) / (t3 - t1));
  return lerp(b1, b2, (u - t1) / (t2 - t1));
}

/** One curve section between two piece joins, addressed by arc-length fraction. */
type Section = {
  pointAt: (f: number) => Point;
  /** Unit normal toward the neck hole (screen y grows down). */
  normalAt: (f: number) => Point;
};

/** `straight`: section indices drawn as straight lines (the flat bottom of the neck). */
function buildSections(points: Point[], straight: Set<number> = new Set()): Section[] {
  const n = points.length;
  const get = (i: number): Point => {
    if (i < 0) return lerp(points[0], points[1], -1);
    if (i >= n) return lerp(points[n - 1], points[n - 2], -1);
    return points[i];
  };

  return points.slice(0, -1).map((_, i) => {
    const samples = Array.from({ length: SECTION_SAMPLES + 1 }, (__, s) =>
      straight.has(i)
        ? lerp(points[i], points[i + 1], s / SECTION_SAMPLES)
        : catmullRom(get(i - 1), get(i), get(i + 1), get(i + 2), s / SECTION_SAMPLES),
    );
    const lengths = [0];
    for (let s = 1; s < samples.length; s++) {
      lengths.push(lengths[s - 1] + dist(samples[s - 1], samples[s]));
    }
    const total = lengths[lengths.length - 1] || 1;

    const pointAt = (f: number): Point => {
      const target = Math.min(Math.max(f, 0), 1) * total;
      let s = 1;
      while (s < lengths.length - 1 && lengths[s] < target) s++;
      const span = lengths[s] - lengths[s - 1] || 1;
      return lerp(samples[s - 1], samples[s], (target - lengths[s - 1]) / span);
    };
    const normalAt = (f: number): Point => {
      const eps = 1 / (SECTION_SAMPLES * 4);
      const a = pointAt(Math.max(0, f - eps));
      const b = pointAt(Math.min(1, f + eps));
      const len = dist(a, b) || 1;
      return { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
    };
    return { pointAt, normalAt };
  });
}

/**
 * Moves the start along the raglan → centre direction until the first piece (body edge to
 * cast-on edge) stays `gap` px clear of the raglan line edge through the original start.
 */
function startClearOfRaglan(input: RoundNeckbandInput): Point {
  const across = input.raglanAcross;
  if (!across) return input.start;
  const gap = input.raglanGap ?? 0;
  const along = { x: -across.y, y: across.x };
  const thickness = (input.rows + 1) * input.rowHeight;
  const shifted = (shift: number) => ({
    x: input.start.x + along.x * shift,
    y: input.start.y + along.y * shift,
  });
  let shift = gap;
  for (let i = 0; i < 3; i++) {
    const { points } = buildRoundNeckPolyline({ ...input, start: shifted(shift) });
    if (points.length < 2) break;
    const dir = vertexOffsets(points)[0];
    shift = gap - Math.min(0, thickness * (dir.x * along.x + dir.y * along.y));
  }
  return shifted(shift);
}

/** Narrowest cast-on cell near the centre, as a share of the average cast-on stitch width. */
const MIN_CENTRE_CELL_SHARE = 0.6;

/**
 * In a narrow, deep neck the cast-on edges of the two halves run past the centre line into
 * each other, and the pieces there would fold to nothing. Cut the left cast-on edge where it
 * first reaches the centre line, then spread the last pieces evenly by stitch count over the
 * end of that edge, starting early enough that no cast-on cell gets much narrower than
 * average. The right half mirrors the left.
 */
function untangleAtCentre(castOn: Point[], stitches: number[]): Point[] {
  const centreIndex = (castOn.length - 1) / 2;
  if (!Number.isInteger(centreIndex) || centreIndex < 1) return castOn;
  const centreX = castOn[centreIndex].x;

  // Usable left edge: points before the first reach of the centre line, then that crossing.
  let cut = centreIndex - 1;
  let end = castOn[centreIndex];
  for (let i = 0; i < centreIndex; i++) {
    const a = castOn[i];
    const b = castOn[i + 1];
    if (a.x >= centreX) {
      cut = Math.max(0, i - 1);
      end = { x: centreX, y: castOn[cut].y };
      break;
    }
    if (b.x >= centreX - 1e-9 || b.x < a.x) {
      const t = b.x > a.x ? (centreX - a.x) / (b.x - a.x) : 1;
      cut = i;
      end = { x: centreX, y: a.y + (b.y - a.y) * Math.min(Math.max(t, 0), 1) };
      break;
    }
  }
  const path = [...castOn.slice(0, cut + 1), end];
  const along = [0];
  for (let i = 1; i < path.length; i++) along.push(along[i - 1] + dist(path[i - 1], path[i]));
  const pathLength = along[along.length - 1];
  const half = stitches.slice(0, centreIndex);
  const halfStitches = half.reduce((sum, k) => sum + k, 0) || 1;
  const minPerStitch = (MIN_CENTRE_CELL_SHARE * pathLength) / halfStitches;

  const stitchesFrom = (s: number) => half.slice(s).reduce((sum, k) => sum + k, 0);
  let from = cut;
  while (from > 0 && pathLength - along[from] < minPerStitch * stitchesFrom(from)) from--;

  const pointAtLength = (len: number): Point => {
    let i = 1;
    while (i < along.length - 1 && along[i] < len) i++;
    const span = along[i] - along[i - 1] || 1;
    return lerp(path[i - 1], path[i], (len - along[i - 1]) / span);
  };

  const left = castOn.slice(0, centreIndex + 1);
  const room = pathLength - along[from];
  const spread = stitchesFrom(from) || 1;
  let done = 0;
  for (let i = from + 1; i <= centreIndex; i++) {
    done += half[i - 1];
    left[i] = i === centreIndex ? end : pointAtLength(along[from] + (room * done) / spread);
  }
  const right = left
    .slice(0, -1)
    .reverse()
    .map((p) => ({ x: 2 * centreX - p.x, y: p.y }));
  return [...left, ...right];
}

export function buildRoundNeckband(input: RoundNeckbandInput): RoundNeckbandGeometry {
  const { points, stitches } = buildRoundNeckPolyline({ ...input, start: startClearOfRaglan(input) });
  const levels = input.rows + 1;
  const cells: NeckbandCell[] = [];
  const separators: [Point, Point][] = [];
  const labels: NeckbandPieceLabel[] = [];
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const grow = (p: Point) => {
    bounds.minX = Math.min(bounds.minX, p.x);
    bounds.minY = Math.min(bounds.minY, p.y);
    bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.maxY = Math.max(bounds.maxY, p.y);
  };

  if (points.length < 2) {
    return { cells, separators, labels, bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 } };
  }

  const thickness = levels * input.rowHeight;
  const offsets = vertexOffsets(points);
  const castOnPoints = untangleAtCentre(
    points.map((p, i) => ({
      x: p.x + offsets[i].x * thickness,
      y: p.y + offsets[i].y * thickness,
    })),
    stitches,
  );
  // Centre pieces of both halves: the flat bottom, kept straight (no bulge from the smoothing).
  const centreIndex = (points.length - 1) / 2;
  const flatBottom = new Set([centreIndex - 1, centreIndex]);
  const bodyEdge = buildSections(points, flatBottom);
  const castOnEdge = buildSections(castOnPoints, flatBottom);
  const labelOffset = input.labelOffset ?? 8;

  stitches.forEach((k, seg) => {
    const { pointAt, normalAt } = bodyEdge[seg];
    const steps = Math.max(1, Math.ceil(MIN_POINTS_PER_PIECE / k));
    const at = (f: number, level: number): Point =>
      lerp(pointAt(f), castOnEdge[seg].pointAt(f), level / levels);

    for (let level = 0; level < levels; level++) {
      for (let c = 0; c < k; c++) {
        const fractions = Array.from({ length: steps + 1 }, (_, s) => (c + s / steps) / k);
        const outline = [
          ...fractions.map((f) => at(f, level)),
          ...[...fractions].reverse().map((f) => at(f, level + 1)),
        ];
        outline.forEach(grow);
        // Level 0 is the row that joins the body (last chart row), the top level is the cast-on row.
        cells.push({ outline, row: input.rows - 1 - level });
      }
    }

    const mid = pointAt(0.5);
    const nrm = normalAt(0.5);
    const labelAt = { x: mid.x - nrm.x * labelOffset, y: mid.y - nrm.y * labelOffset };
    grow(labelAt);
    labels.push({ at: labelAt, stitches: k });

    separators.push([at(0, 0), at(0, levels)]);
    if (seg === stitches.length - 1) {
      separators.push([at(1, 0), at(1, levels)]);
    }
  });

  return { cells, separators, labels, bounds };
}
