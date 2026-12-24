export type Point = {
  x: number;
  y: number;
};

export type MarkerPoint = Point & {
  angle: number;
};

export type GrooveRail = {
  basePoints: Point[];
  groovePoints: Point[];
  normals: Point[];
  offsets: number[];
  arcLengths: number[];
  totalLength: number;
};

export const CFG = {
  sampleCount: 1200,
  markerCount: 120,
  h: 0.001,

  shaftEnd: 0.55,
  crookEnd: 0.82,

  shaftOffset: 8,
  crookOffset: 14,
  hookOffset: 10,

  curvatureGain: 25,
  smooth: 0.2,

  scanSteps: 15,
  scanStepSize: 1.0,
  snapStrength: 0.7,
} as const;

export type RailConfig = typeof CFG;

export type DarknessSampler = (x: number, y: number) => number | null;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / Math.max(1e-8, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const smoothstep01 = (x: number): number => smoothstep(0, 1, x);

function getCrookLeftBias(v: number): { normalBias: number; xBias: number } {
  const neckIn = smoothstep(0.54, 0.7, v);
  const neckOut = 1 - smoothstep(0.78, 0.88, v);
  const neckShift = neckIn * neckOut;
  const crookSupport = smoothstep(0.68, 0.8, v) * (1 - smoothstep(0.86, 0.9, v));

  return {
    normalBias: -2.8 * neckShift - 0.8 * crookSupport,
    xBias: -18.0 * neckShift - 3.0 * crookSupport,
  };
}

const toPoint = (p: DOMPoint): Point => ({ x: p.x, y: p.y });

export function getPointAtT(path: SVGPathElement, t: number): Point {
  const length = path.getTotalLength();
  return toPoint(path.getPointAtLength(clamp01(t) * length));
}

export function getTangent(path: SVGPathElement, t: number, h: number): Point {
  const t0 = clamp01(t - h);
  const t1 = clamp01(t + h);
  const p0 = getPointAtT(path, t0);
  const p1 = getPointAtT(path, t1);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const mag = Math.hypot(dx, dy);
  if (mag < 1e-8) return { x: 1, y: 0 };
  return { x: dx / mag, y: dy / mag };
}

export function getNormal(tangent: Point): Point {
  return { x: -tangent.y, y: tangent.x };
}

export function getCurvature(path: SVGPathElement, t: number, h: number): number {
  const tm = clamp01(t - h);
  const tp = clamp01(t + h);
  const p0 = getPointAtT(path, tm);
  const p1 = getPointAtT(path, t);
  const p2 = getPointAtT(path, tp);

  const dx1 = (p2.x - p0.x) / (2 * h);
  const dy1 = (p2.y - p0.y) / (2 * h);
  const ddx = (p2.x - 2 * p1.x + p0.x) / (h * h);
  const ddy = (p2.y - 2 * p1.y + p0.y) / (h * h);

  const num = dx1 * ddy - dy1 * ddx;
  const den = Math.pow(dx1 * dx1 + dy1 * dy1, 1.5);
  if (Math.abs(den) < 1e-8) return 0;
  return num / den;
}

export function computeOffset(
  t: number,
  curvature: number,
  previousOffset: number,
  cfg: RailConfig = CFG,
): number {
  const shaftToCrook = smoothstep(cfg.shaftEnd - 0.08, cfg.shaftEnd + 0.08, t);
  const crookToHook = smoothstep(cfg.crookEnd - 0.08, cfg.crookEnd + 0.08, t);

  const shaftBlend = 1 - shaftToCrook;
  const crookBlend = shaftToCrook * (1 - crookToHook);
  const hookBlend = crookToHook;

  const base =
    cfg.shaftOffset * shaftBlend +
    cfg.crookOffset * crookBlend +
    cfg.hookOffset * hookBlend;

  const raw = base + Math.abs(curvature) * cfg.curvatureGain;
  return previousOffset + (raw - previousOffset) * cfg.smooth;
}

export function computeArcLengths(points: Point[]): { lengths: number[]; totalLength: number } {
  if (points.length === 0) return { lengths: [0], totalLength: 0 };

  const lengths: number[] = [0];
  let totalLength = 0;

  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    totalLength += Math.hypot(b.x - a.x, b.y - a.y);
    lengths.push(totalLength);
  }

  return { lengths, totalLength };
}

export function pointAtArcLength(points: Point[], lengths: number[], distance: number): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];

  const total = lengths[lengths.length - 1] ?? 0;
  const d = Math.max(0, Math.min(total, distance));

  let lo = 0;
  let hi = lengths.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (lengths[mid] < d) lo = mid;
    else hi = mid;
  }

  const i0 = lo;
  const i1 = Math.min(points.length - 1, lo + 1);
  const l0 = lengths[i0];
  const l1 = lengths[i1];
  const t = l1 > l0 ? (d - l0) / (l1 - l0) : 0;

  const p0 = points[i0];
  const p1 = points[i1];
  return {
    x: p0.x + (p1.x - p0.x) * t,
    y: p0.y + (p1.y - p0.y) * t,
  };
}

export function tangentAtArcLength(points: Point[], lengths: number[], distance: number): Point {
  const delta = 3;
  const p0 = pointAtArcLength(points, lengths, distance - delta);
  const p1 = pointAtArcLength(points, lengths, distance + delta);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const mag = Math.hypot(dx, dy);
  if (mag < 1e-8) return { x: 1, y: 0 };
  return { x: dx / mag, y: dy / mag };
}

export function buildGrooveRail(
  path: SVGPathElement,
  sampler: DarknessSampler | null,
  cfg: RailConfig = CFG,
): GrooveRail {
  const basePoints: Point[] = [];
  const groovePoints: Point[] = [];
  const normals: Point[] = [];
  const offsets: number[] = [];

  let previousOffset: number = cfg.shaftOffset;

  for (let i = 0; i < cfg.sampleCount; i += 1) {
    const t = i / Math.max(1, cfg.sampleCount - 1);
    const p = getPointAtT(path, t);
    const tangent = getTangent(path, t, cfg.h);
    const normal = getNormal(tangent);
    const curvature = getCurvature(path, t, cfg.h);

    const currentOffset = computeOffset(t, curvature, previousOffset, cfg);

    let bestOffset = currentOffset;
    let bestScore = -Infinity;

    if (sampler) {
      for (let s = -cfg.scanSteps; s <= cfg.scanSteps; s += 1) {
        const candidateOffset = currentOffset + s * cfg.scanStepSize;
        const cx = p.x + normal.x * candidateOffset;
        const cy = p.y + normal.y * candidateOffset;
        const darkness = sampler(cx, cy);
        if (darkness == null) continue;

        const score = darkness - Math.abs(candidateOffset - currentOffset) * 0.1;
        if (score > bestScore) {
          bestScore = score;
          bestOffset = candidateOffset;
        }
      }
    }

    const finalOffset =
      currentOffset * (1 - cfg.snapStrength) + bestOffset * cfg.snapStrength;

    const gx = p.x + normal.x * finalOffset;
    const gy = p.y + normal.y * finalOffset;

    basePoints.push(p);
    groovePoints.push({ x: gx, y: gy });
    normals.push(normal);
    offsets.push(finalOffset);

    previousOffset = finalOffset;
  }

  const { lengths, totalLength } = computeArcLengths(groovePoints);
  return {
    basePoints,
    groovePoints,
    normals,
    offsets,
    arcLengths: lengths,
    totalLength,
  };
}

export function buildMarkersOnRail(
  rail: GrooveRail,
  markerCount: number = CFG.markerCount,
): MarkerPoint[] {
  const markers: MarkerPoint[] = [];
  const count = Math.max(1, markerCount);
  const tipPoint = pointAtArcLength(rail.groovePoints, rail.arcLengths, rail.totalLength);

  for (let i = 0; i < count; i += 1) {
    const v = i / Math.max(1, count - 1);
    const d = (i / Math.max(1, count - 1)) * rail.totalLength;
    let p = pointAtArcLength(rail.groovePoints, rail.arcLengths, d);
    const t = tangentAtArcLength(rail.groovePoints, rail.arcLengths, d);
    const theta = Math.atan2(t.y, t.x);

    const neckStartY = 3450;
    const neckEndY = 940;
    const neckT = smoothstep01((neckStartY - p.y) / (neckStartY - neckEndY));
    const neckFade = 1 - smoothstep01((700 - p.y) / (700 - 380));
    const neckWindow = neckT * neckFade;

    const tipStartY = 760;
    const tipEndY = 260;
    const tipT = smoothstep01((tipStartY - p.y) / (tipStartY - tipEndY));
    const tipFade = 1 - smoothstep01((240 - p.y) / (240 - 150));
    const tipWindow = tipT * tipFade;

    const rightTipYStart = 1750;
    const rightTipYEnd = 300;
    const rightTipY = smoothstep01((rightTipYStart - p.y) / (rightTipYStart - rightTipYEnd));
    const rightTipX = smoothstep01((p.x - 860) / (1040 - 860));
    const rightTipBranch = smoothstep01((v - 0.72) / (1 - 0.72));
    const rightTipWindow = rightTipY * rightTipX * rightTipBranch;

    p = {
      x: p.x - 110 * neckWindow - 22 * tipWindow + 500 * rightTipWindow,
      y: p.y + (tipPoint.y - p.y) * (0.22 * rightTipWindow),
    };

    const normal = { x: -Math.sin(theta), y: Math.cos(theta) };
    const bias = getCrookLeftBias(v);
    const x = p.x + normal.x * bias.normalBias + bias.xBias;
    const y = p.y + normal.y * bias.normalBias;
    const angle = (theta * 180) / Math.PI + 90;
    markers.push({ x, y, angle });
  }

  return markers;
}

export async function createSvgDarknessSampler(
  svg: SVGSVGElement,
  sampleCount: number = CFG.sampleCount,
): Promise<DarknessSampler | null> {
  const viewBox = svg.viewBox.baseVal;
  if (!viewBox || viewBox.width <= 0 || viewBox.height <= 0) return null;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll("[data-staff-markers], [data-staff-debug]").forEach((el) => el.remove());
  clone.setAttribute("width", String(sampleCount));
  clone.setAttribute("height", String(Math.round((viewBox.height / viewBox.width) * sampleCount)));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const xml = new XMLSerializer().serializeToString(clone);
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to rasterize SVG"));
    img.src = src;
  });

  const width = sampleCount;
  const height = Math.round((viewBox.height / viewBox.width) * sampleCount);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(image, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height).data;

  return (x: number, y: number): number | null => {
    const px = Math.round(((x - viewBox.x) / viewBox.width) * width);
    const py = Math.round(((y - viewBox.y) / viewBox.height) * height);

    if (px < 0 || py < 0 || px >= width || py >= height) return null;

    const idx = (py * width + px) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    return 1 - (r + g + b) / 765;
  };
}
