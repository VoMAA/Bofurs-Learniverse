/**
 * Touch-First Authored Letter Tracer Engine.
 *
 * - 3 stacked canvases: guide (ruled lines + dotted road + numbered start badges + direction arrows),
 *   draw (child's crayon ink, preserved across WATCH demos), demo (Bofur paw animation overlay)
 * - Uses authored centreline paths (`LETTER_STROKES` A–Z, a–z) — never font outlines
 * - Chaikin corner-preserving smoothing + 9px resampling
 * - Strict 3-zone + length-scaled maxGap + closed-loop join gap verification so letters never pass with missing strokes
 * - School-direction forward frontier: strokes fill only from their start badge in writing order
 *   (top-to-bottom, counter-clockwise Magic C, retrace up-and-over), with a 2-try any-direction fallback
 * - Android touch hardened: single `activePointerId` lock, `setPointerCapture`, `getCoalescedEvents()`,
 *   proper `pointercancel` / `lostpointercapture` cleanup, and AbortSignal teardown
 */
import { audio } from '../../core/audio';
import { prefersReducedMotion, spawnBurst } from '../../core/feedback';
import { getAsset } from '../../data/assets';
import { LETTER_STROKES, type StrokePoint } from '../../data/phonicsData';

export interface GuideCell {
  glyph: string;
  gi: number;
  si: number;
  pts: StrokePoint[];
}

export interface StrokeSpan {
  start: number;
  count: number;
  gi: number;
}

export interface StrokeStats {
  cov: number;
  minZone: number;
  maxGap: number;
  done: boolean;
  progress: number;
}

export const TRACE_LAYOUT = {
  scale: 3.6,
  ox: (560 - 100 * 3.6) / 2,
  oy: (620 - 150 * 3.6) / 2,
  cap: 10,
  xHeight: 60,
  base: 110,
  desc: 140,
} as const;

export function smoothStroke(pts: StrokePoint[]): StrokePoint[] {
  let out = pts;
  for (let pass = 0; pass < 2; pass++) {
    if (out.length < 3) break;
    const next: StrokePoint[] = [out[0]];
    for (let i = 0; i < out.length - 1; i++) {
      const a = out[i];
      const b = out[i + 1];
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    next.push(out[out.length - 1]);
    out = next;
  }
  return out;
}

export function resamplePts(pts: StrokePoint[], spacing: number): StrokePoint[] {
  if (pts.length < 2) return pts.slice();
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  if (!total) return [pts[0]];
  const out: StrokePoint[] = [];
  let seg = 1;
  for (let s = 0; s <= total; s += spacing) {
    while (seg < cum.length - 1 && cum[seg] < s) seg++;
    const t = (s - cum[seg - 1]) / Math.max(1e-6, cum[seg] - cum[seg - 1]);
    out.push([
      pts[seg - 1][0] + (pts[seg][0] - pts[seg - 1][0]) * t,
      pts[seg - 1][1] + (pts[seg][1] - pts[seg - 1][1]) * t,
    ]);
  }
  const last = pts[pts.length - 1];
  if (Math.hypot(out[out.length - 1][0] - last[0], out[out.length - 1][1] - last[1]) > 1) {
    out.push(last);
  }
  return out;
}

export function guideCells(ch: string): StrokePoint[][] {
  const L = TRACE_LAYOUT;
  const strokes = LETTER_STROKES[ch] ?? LETTER_STROKES.A;
  return strokes.map((stroke) => {
    const pts: StrokePoint[] = stroke.map((p) => [L.ox + p[0] * L.scale, L.oy + p[1] * L.scale]);
    return resamplePts(smoothStroke(pts), 9);
  });
}

export function pairCells(glyphs: string[]): GuideCell[] {
  const out: GuideCell[] = [];
  glyphs.forEach((g, gi) => {
    guideCells(g).forEach((pts, si) => {
      out.push({
        glyph: g,
        gi,
        si,
        pts: pts.map((p) => [p[0] + gi * 560, p[1]]),
      });
    });
  });
  return out;
}

export function evaluateStrokeStats(
  sp: StrokeSpan,
  points: StrokePoint[],
  covered: Uint8Array,
  ratio = 0.8,
  zoneNeed = 0.6,
): StrokeStats {
  if (sp.count === 1) {
    const hit = covered[sp.start] ? 1 : 0;
    return { cov: hit, minZone: hit, maxGap: hit ? 0 : 1, done: hit === 1, progress: hit };
  }
  const zoneCov = [0, 0, 0];
  const zoneN = [0, 0, 0];
  let got = 0;
  let maxGap = 0;
  let run = 0;
  for (let i = 0; i < sp.count; i++) {
    const z = Math.min(2, Math.floor((i * 3) / sp.count));
    zoneN[z]++;
    const c = covered[sp.start + i];
    zoneCov[z] += c;
    got += c;
    if (c) run = 0;
    else {
      run++;
      if (run > maxGap) maxGap = run;
    }
  }
  const first = points[sp.start];
  const lastP = points[sp.start + sp.count - 1];
  if (Math.hypot(first[0] - lastP[0], first[1] - lastP[1]) < 18 && got > 0) {
    let pre = 0;
    let suf = 0;
    while (pre < sp.count && !covered[sp.start + pre]) pre++;
    while (suf < sp.count && !covered[sp.start + sp.count - 1 - suf]) suf++;
    if (pre + suf > maxGap) maxGap = pre + suf;
  }
  let minZone = 1;
  for (let k = 0; k < 3; k++) {
    if (zoneN[k]) minZone = Math.min(minZone, zoneCov[k] / zoneN[k]);
  }
  const cov = got / sp.count;
  // Forgiving for 4–5 year old finger wobble: the gap allowance scales with
  // stroke length, and a near-complete trace (90%+) tolerates a double gap.
  const gapLimit = Math.max(4, Math.ceil(sp.count * 0.12));
  const gapOk = maxGap <= gapLimit || (cov >= 0.9 && maxGap <= gapLimit * 2);
  return {
    cov,
    minZone,
    maxGap,
    done: cov >= ratio && minZone >= zoneNeed && gapOk,
    progress: Math.min(1, cov / ratio, minZone / zoneNeed) * (gapOk ? 1 : 0.85),
  };
}

/** How many resampled dots (~9 canvas px each) ahead of the frontier a finger may fill in one move. */
export const FRONTIER_LOOK = 4;

function segDist2(p: StrokePoint, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / len2));
  const ex = x1 + t * dx - p[0];
  const ey = y1 + t * dy - p[1];
  return ex * ex + ey * ey;
}

/**
 * Forgiving school-direction coverage for one stroke.
 * Dots only fill forward from the stroke's start badge, in its authored writing
 * direction (top-to-bottom, left-to-right, counter-clockwise Magic C, retrace
 * up-and-over). Small wobble gaps inside the look-ahead window are filled in.
 * Tracing backwards (bottom-up `l`, clockwise `O`) does not advance; those
 * out-of-order hits are reported as `stray` so the caller can show the start badge.
 */
export function advanceFrontier(
  points: StrokePoint[],
  sp: StrokeSpan,
  covered: Uint8Array,
  frontier: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  R: number,
  canStart: boolean,
  look = FRONTIER_LOOK,
): { frontier: number; stray: number } {
  const R2 = R * R;
  const near = (i: number) => segDist2(points[sp.start + i], x1, y1, x2, y2) < R2;
  let f = frontier;
  if (f < 0) {
    if (!canStart) return { frontier: f, stray: 0 };
    let k0 = -1;
    for (let k = 0; k <= Math.min(sp.count - 1, look); k++) if (near(k)) k0 = k;
    if (k0 < 0) {
      let stray = 0;
      for (let i = look + 1; i < sp.count; i++) if (near(i)) stray++;
      return { frontier: f, stray };
    }
    for (let j = 0; j <= k0; j++) covered[sp.start + j] = 1;
    f = k0;
  }
  let moved = true;
  while (moved) {
    moved = false;
    for (let k = Math.min(sp.count - 1, f + look); k > f; k--) {
      if (near(k)) {
        for (let j = f + 1; j <= k; j++) covered[sp.start + j] = 1;
        f = k;
        moved = true;
        break;
      }
    }
  }
  let stray = 0;
  for (let i = f + look + 1; i < sp.count; i++) if (!covered[sp.start + i] && near(i)) stray++;
  return { frontier: f, stray };
}

function drawGuideArrow(ctx: CanvasRenderingContext2D, pts: StrokePoint[], frac: number): void {
  const i = Math.max(1, Math.min(pts.length - 2, Math.round(frac * (pts.length - 1))));
  const p = pts[i];
  const q = pts[i + 1];
  const r = pts[i - 1];
  let dx = q[0] - r[0];
  let dy = q[1] - r[1];
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const tipX = p[0] + dx * 21;
  const tipY = p[1] + dy * 21;
  const backX = p[0] - dx * 15;
  const backY = p[1] - dy * 15;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(backX - dy * 14, backY + dx * 14);
  ctx.lineTo(backX + dy * 14, backY - dx * 14);
  ctx.closePath();
  ctx.fillStyle = '#9B5DE5';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#141B3D';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawTraceGuide(
  ctx: CanvasRenderingContext2D,
  glyphs: string[],
  activeStroke: number,
  doneFlags: boolean[],
): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const L = TRACE_LAYOUT;
  const cells = pairCells(glyphs);
  ctx.clearRect(0, 0, W, H);

  const ruler = (designY: number, width: number, alpha: number, dash: number[] = []) => {
    const y = L.oy + designY * L.scale;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(W - 18, y);
    ctx.lineWidth = width;
    ctx.strokeStyle = `rgba(78,168,255,${alpha})`;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  };

  ruler(L.cap, 4, 0.38);
  ruler(L.xHeight, 4, 0.45, [18, 13]);
  ruler(L.base, 5, 0.8);
  ruler(L.desc, 4, 0.3);

  cells.forEach((cell, ci) => {
    const pts = cell.pts;
    const active = ci === activeStroke;
    const done = Boolean(doneFlags[ci]);
    const road = done
      ? 'rgba(78,205,196,0.48)'
      : active
        ? 'rgba(255,201,60,0.44)'
        : 'rgba(78,168,255,0.20)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0][0], pts[0][1], 33, 0, Math.PI * 2);
      ctx.fillStyle = road;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pts[0][0], pts[0][1], 9, 0, Math.PI * 2);
      ctx.fillStyle = '#141B3D';
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = 46;
    ctx.strokeStyle = road;
    ctx.stroke();

    ctx.fillStyle = '#141B3D';
    for (let d = 2; d < pts.length; d += 3) {
      ctx.beginPath();
      ctx.arc(pts[d][0], pts[d][1], 8.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const approxLen = (pts.length - 1) * 9;
    if (approxLen > 340) {
      drawGuideArrow(ctx, pts, 0.4);
      drawGuideArrow(ctx, pts, 0.78);
    } else if (approxLen > 130) {
      drawGuideArrow(ctx, pts, 0.55);
    }
  });

  // Start badges placed without overlap
  const placed: StrokePoint[] = [];
  const spots: Array<{ x: number; y: number; moved: boolean; sx: number; sy: number; num: number }> = [];
  const offsets: StrokePoint[] = [[0, 0], [-54, -46], [54, -46], [-60, 22], [60, 22], [0, -64], [0, 64]];

  cells.forEach((cell) => {
    const start = cell.pts[0];
    let cx = start[0];
    let cy = start[1];
    let off = offsets[0];
    for (const cand of offsets) {
      const tx = start[0] + cand[0];
      const ty = start[1] + cand[1];
      if (tx < 34 || tx > W - 34 || ty < 34 || ty > 586) continue;
      const clash = placed.some((p) => Math.hypot(p[0] - tx, p[1] - ty) < 56);
      cx = tx;
      cy = ty;
      off = cand;
      if (!clash) break;
    }
    placed.push([cx, cy]);
    spots.push({ x: cx, y: cy, moved: off[0] !== 0 || off[1] !== 0, sx: start[0], sy: start[1], num: cell.si + 1 });
  });

  spots.forEach((spot) => {
    if (!spot.moved) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(spot.x, spot.y);
    ctx.lineTo(spot.sx, spot.sy);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(20,27,61,0.55)';
    ctx.setLineDash([2, 8]);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(spot.sx, spot.sy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#141B3D';
    ctx.fill();
    ctx.restore();
  });

  spots.forEach((spot, si) => {
    const active = si === activeStroke;
    const done = Boolean(doneFlags[si]);
    const rad = active ? 32 : 27;
    if (active) {
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, rad + 8, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#FF6B6B';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, rad, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#4ECDC4' : '#FFC93C';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#141B3D';
    ctx.stroke();
    ctx.font = '800 33px "Fredoka", "Comic Sans MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#141B3D';
    ctx.fillText(done ? '✓' : String(spot.num), spot.x, spot.y + 2);
  });
}

export interface TracerOptions {
  ratio?: number;
  crayon?: string;
  signal: AbortSignal;
  onGlyphPass?: (glyph: string, gi: number) => void;
  onPass?: (glyphsJoined: string) => void;
}

export interface TracerController {
  setPair: (ch: string) => void;
  setLetter: (ch: string) => void;
  reset: () => void;
  setCrayon: (hex: string) => void;
  demo: () => void;
  refresh: () => void;
}

let cachedPawImage: HTMLImageElement | null = null;
function getPawImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!cachedPawImage) {
    cachedPawImage = new Image();
    cachedPawImage.src = getAsset('phonics-paw').path;
  }
  return cachedPawImage;
}

export function createTracer(
  mount: HTMLElement,
  meterEl: HTMLElement | null,
  opts: TracerOptions,
): TracerController {
  const ratio = opts.ratio ?? 0.8;
  mount.innerHTML = '';

  const guide = document.createElement('canvas');
  const draw = document.createElement('canvas');
  const demoC = document.createElement('canvas');
  guide.style.pointerEvents = 'none';
  demoC.style.pointerEvents = 'none';
  mount.append(guide, draw, demoC);

  const gctx = guide.getContext('2d')!;
  const dctx = draw.getContext('2d')!;
  const xctx = demoC.getContext('2d')!;

  let glyphs: string[] = ['A'];
  let W = 560;
  let points: StrokePoint[] = [];
  let spans: StrokeSpan[] = [];
  let covered = new Uint8Array(0);
  let passed = false;
  let passedGlyphs: boolean[] = [false];
  let crayon = opts.crayon ?? '#FF6B6B';
  let activePointerId: number | null = null;
  let lastPt: { x: number; y: number } | null = null;
  let lastTouchGi = 0;
  // School-direction frontier per stroke (-1 = not started). After 2 touches that only
  // traced a stroke backwards, that stroke falls back to any-direction so nobody gets stuck.
  let frontier = new Int32Array(0);
  let freeMode = new Uint8Array(0);
  let reverseTries = new Uint8Array(0);
  let sessionStray = new Int32Array(0);
  let sessionStartF = new Int32Array(0);
  const resetFrontier = () => {
    frontier = new Int32Array(spans.length).fill(-1);
    freeMode = new Uint8Array(spans.length);
    reverseTries = new Uint8Array(spans.length);
    sessionStray = new Int32Array(spans.length);
    sessionStartF = new Int32Array(spans.length).fill(-1);
  };
  let animId = 0;
  let drawnKey = '';

  opts.signal.addEventListener('abort', () => {
    animId++;
    activePointerId = null;
  });

  const resizeCanvases = () => {
    W = glyphs.length * 560;
    [guide, draw, demoC].forEach((c) => {
      c.width = W;
      c.height = 620;
    });
    mount.classList.toggle('is-pair', glyphs.length > 1);
  };

  const buildPoints = () => {
    const cells = pairCells(glyphs);
    points = [];
    spans = [];
    cells.forEach((cell) => {
      spans.push({ start: points.length, count: cell.pts.length, gi: cell.gi });
      for (const p of cell.pts) points.push(p);
    });
    covered = new Uint8Array(points.length);
    resetFrontier();
    drawnKey = '';
  };

  const statsOf = (sp: StrokeSpan) => evaluateStrokeStats(sp, points, covered, ratio);
  const doneFlags = () => spans.map((sp) => statsOf(sp).done);
  const activeStrokeIdx = () => spans.findIndex((sp) => !statsOf(sp).done);

  const glyphProgress = (gi: number) => {
    let sum = 0;
    let n = 0;
    for (const sp of spans) {
      if (sp.gi !== gi) continue;
      sum += statsOf(sp).progress;
      n++;
    }
    return n ? sum / n : 0;
  };

  const glyphDone = (gi: number) =>
    spans.every((sp) => sp.gi !== gi || statsOf(sp).done);

  const coverage = () => {
    if (!glyphs.length) return 0;
    let sum = 0;
    for (let gi = 0; gi < glyphs.length; gi++) sum += glyphProgress(gi);
    return sum / glyphs.length;
  };

  const drawGuide = () => {
    const flags = doneFlags();
    const active = activeStrokeIdx();
    drawnKey = `${active}|${flags.map((f) => (f ? '1' : '0')).join('')}`;
    drawTraceGuide(gctx, glyphs, active, flags);
  };

  const guideKey = () =>
    `${activeStrokeIdx()}|${doneFlags().map((f) => (f ? '1' : '0')).join('')}`;

  const updateMeter = () => {
    if (guideKey() !== drawnKey) drawGuide();
    const pct = Math.round(coverage() * 100);
    if (meterEl) meterEl.style.width = `${pct}%`;

    for (let gi = 0; gi < glyphs.length; gi++) {
      if (passedGlyphs[gi] || !glyphDone(gi)) continue;
      passedGlyphs[gi] = true;
      const allDone = passedGlyphs.every(Boolean);
      const r = mount.getBoundingClientRect();
      spawnBurst(r.left + (r.width * (gi + 0.5)) / glyphs.length, r.top + r.height / 2, allDone ? 18 : 12);
      if (allDone) audio.celebrateChime();
      else audio.happyChime();
      opts.onGlyphPass?.(glyphs[gi], gi);
      if (allDone && !passed) {
        passed = true;
        opts.onPass?.(glyphs.join(''));
      }
    }
  };

  /**
   * Forgiving touch corridor scaled dynamically to rendered CSS width so tracing
   * feels smooth on both 390px Android phones and 1280px tablets without cross-triggering
   * neighbouring strokes, while enforcing 80% coverage (60% per zone) with no large gaps.
   */
  const computeHitRadius = (pointerType: string): number => {
    const rectW = Math.max(180, draw.getBoundingClientRect().width || 360);
    const canvasPerCssPx = W / rectW;
    if (pointerType === 'touch') {
      return Math.max(46, Math.min(62, Math.round(23 * canvasPerCssPx)));
    }
    return Math.max(34, Math.min(52, Math.round(17 * canvasPerCssPx)));
  };

  const markCovered = (x1: number, y1: number, x2: number, y2: number, pointerType: string) => {
    const R = computeHitRadius(pointerType);
    const R2 = R * R;
    const minX = Math.min(x1, x2) - R;
    const maxX = Math.max(x1, x2) + R;
    const minY = Math.min(y1, y2) - R;
    const maxY = Math.max(y1, y2) + R;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;

    // The stroke each letter is "on" (first unfinished one) is the only one that may start;
    // Big and little letters in a pair can each be in progress.
    const currentByGlyph = new Map<number, number>();
    spans.forEach((sp, si) => {
      if (!currentByGlyph.has(sp.gi) && !statsOf(sp).done) currentByGlyph.set(sp.gi, si);
    });

    spans.forEach((sp, si) => {
      if (sp.count === 1 || freeMode[si]) {
        // Dots (i, j) and fallback strokes: any-direction forgiving corridor.
        for (let i = sp.start; i < sp.start + sp.count; i++) {
          if (covered[i]) continue;
          const [px, py] = points[i];
          if (px < minX || px > maxX || py < minY || py > maxY) continue;
          const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
          const ex = x1 + t * dx - px;
          const ey = y1 + t * dy - py;
          if (ex * ex + ey * ey < R2) covered[i] = 1;
        }
        return;
      }
      const canStart = currentByGlyph.get(sp.gi) === si;
      const res = advanceFrontier(points, sp, covered, frontier[si], x1, y1, x2, y2, R, canStart);
      frontier[si] = res.frontier;
      if (canStart) sessionStray[si] += res.stray;
    });

    // Gentle end snap: once a stroke is nearly finished in the right direction,
    // finishing right near its end dot snaps it so kids don't stall at 84%.
    const endSnapR2 = (R * 1.18) * (R * 1.18);
    spans.forEach((sp, si) => {
      if (sp.count < 3) return;
      const eIdx = sp.start + sp.count - 1;
      if (covered[eIdx]) return;
      if (!freeMode[si] && frontier[si] < sp.count - 1 - FRONTIER_LOOK * 2) return;
      const [ex, ey] = points[eIdx];
      if ((x2 - ex) * (x2 - ex) + (y2 - ey) * (y2 - ey) < endSnapR2) covered[eIdx] = 1;
    });
  };

  const toCanvasPt = (clientX: number, clientY: number) => {
    const r = draw.getBoundingClientRect();
    return {
      x: ((clientX - r.left) * W) / Math.max(1, r.width),
      y: ((clientY - r.top) * 620) / Math.max(1, r.height),
    };
  };

  const stopDemo = () => {
    animId++;
    xctx.clearRect(0, 0, W, 620);
  };

  draw.addEventListener(
    'pointerdown',
    (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (activePointerId !== null) return;
      audio.ensureAudio();
      ev.preventDefault();
      stopDemo();
      activePointerId = ev.pointerId;
      try {
        draw.setPointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
      lastPt = toCanvasPt(ev.clientX, ev.clientY);
      lastTouchGi = Math.floor(lastPt.x / 560);
      sessionStray.fill(0);
      sessionStartF.set(frontier);
      dctx.lineCap = 'round';
      dctx.lineJoin = 'round';
      dctx.strokeStyle = crayon;
      dctx.lineWidth = 40;
      dctx.beginPath();
      dctx.moveTo(lastPt.x, lastPt.y);
      dctx.lineTo(lastPt.x + 0.1, lastPt.y + 0.1);
      dctx.stroke();
      markCovered(lastPt.x, lastPt.y, lastPt.x, lastPt.y, ev.pointerType);
      updateMeter();
    },
    { signal: opts.signal },
  );

  draw.addEventListener(
    'pointermove',
    (ev: PointerEvent) => {
      if (ev.pointerId !== activePointerId || !lastPt) return;
      ev.preventDefault();
      const events = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : [ev];
      const list = events.length ? events : [ev];
      dctx.lineCap = 'round';
      dctx.lineJoin = 'round';
      dctx.strokeStyle = crayon;
      dctx.lineWidth = 40;
      dctx.beginPath();
      dctx.moveTo(lastPt.x, lastPt.y);
      for (const e2 of list) {
        const p = toCanvasPt(e2.clientX, e2.clientY);
        dctx.lineTo(p.x, p.y);
        markCovered(lastPt.x, lastPt.y, p.x, p.y, ev.pointerType);
        lastPt = p;
      }
      dctx.stroke();
      updateMeter();
    },
    { signal: opts.signal },
  );

  const pulseTargets = (targets: StrokePoint[]) => {
    if (!targets.length) return;
    const myAnim = ++animId;
    const reduced = prefersReducedMotion();
    const duration = 1600;
    const t0 = performance.now();

    const frame = (now: number) => {
      if (myAnim !== animId) return;
      const elapsed = now - t0;
      if (elapsed >= duration) {
        xctx.clearRect(0, 0, W, 620);
        return;
      }
      const p = elapsed / duration;
      const fade = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 1;
      const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(p * Math.PI * 5);

      xctx.clearRect(0, 0, W, 620);
      xctx.save();
      xctx.globalAlpha = Math.max(0, fade);
      for (const [mx, my] of targets) {
        const ringR = 16 + pulse * 12;
        xctx.beginPath();
        xctx.arc(mx, my, ringR, 0, Math.PI * 2);
        xctx.fillStyle = 'rgba(255, 201, 60, 0.34)';
        xctx.fill();
        xctx.lineWidth = 4.5;
        xctx.strokeStyle = '#FF6B6B';
        xctx.stroke();

        xctx.beginPath();
        xctx.arc(mx, my, 8, 0, Math.PI * 2);
        xctx.fillStyle = '#FFC93C';
        xctx.fill();
        xctx.lineWidth = 3;
        xctx.strokeStyle = '#141B3D';
        xctx.stroke();
      }
      xctx.restore();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const pulseMissedDots = () => {
    // Hint on the letter the child last touched (Big/little pairs), not just the first unfinished stroke.
    const lastGi = Math.max(0, Math.min(glyphs.length - 1, lastTouchGi));
    let activeIdx = spans.findIndex((s) => s.gi === lastGi && !statsOf(s).done);
    if (activeIdx < 0) activeIdx = activeStrokeIdx();
    if (activeIdx < 0) return;
    const sp = spans[activeIdx];
    const st = statsOf(sp);
    if (st.done || st.cov < 0.3) return;

    const missed: StrokePoint[] = [];
    for (let i = 0; i < sp.count; i++) {
      if (!covered[sp.start + i]) missed.push(points[sp.start + i]);
    }
    if (!missed.length) return;

    // Sample up to 6 clean target markers spaced across the missed region(s)
    const step = Math.max(1, Math.ceil(missed.length / 6));
    const targets: StrokePoint[] = [];
    for (let i = 0; i < missed.length; i += step) targets.push(missed[i]);
    const lastMissed = missed[missed.length - 1];
    if (targets[targets.length - 1] !== lastMissed) targets.push(lastMissed);
    pulseTargets(targets);
  };

  /**
   * A touch that only traced the current stroke backwards (from the wrong end) gently
   * pulses that stroke's start dot. No sound, no red X. After 2 such tries the stroke
   * accepts any direction so a 4-year-old is never stuck.
   */
  const handleReversedStrokes = (): boolean => {
    let hintSi = -1;
    spans.forEach((sp, si) => {
      if (freeMode[si] || sp.count === 1) return;
      if (sessionStray[si] >= 3 && frontier[si] === sessionStartF[si] && !statsOf(sp).done) {
        reverseTries[si] = Math.min(255, reverseTries[si] + 1);
        if (reverseTries[si] >= 2) freeMode[si] = 1;
        if (hintSi < 0) hintSi = si;
      }
    });
    if (hintSi < 0) return false;
    pulseTargets([points[spans[hintSi].start]]);
    return true;
  };

  const endStroke = (ev: PointerEvent) => {
    if (ev.pointerId !== activePointerId) return;
    try {
      if (draw.hasPointerCapture(ev.pointerId)) draw.releasePointerCapture(ev.pointerId);
    } catch {
      // ignore
    }
    activePointerId = null;
    lastPt = null;
    if (ev.type === 'pointerup' && !passed) {
      if (!handleReversedStrokes()) pulseMissedDots();
    }
  };

  draw.addEventListener('pointerup', endStroke, { signal: opts.signal });
  draw.addEventListener('pointercancel', endStroke, { signal: opts.signal });
  draw.addEventListener('lostpointercapture', endStroke, { signal: opts.signal });

  const loadGlyphs = () => {
    stopDemo();
    passed = false;
    passedGlyphs = glyphs.map(() => false);
    resizeCanvases();
    dctx.clearRect(0, 0, W, 620);
    buildPoints();
    drawGuide();
    updateMeter();
  };

  const runDemo = () => {
    const id = ++animId;
    xctx.clearRect(0, 0, W, 620);
    const cells = pairCells(glyphs);
    const strokes = cells.map((c) => c.pts);
    const ink = '#FF6B6B';
    const SPEED = 300;
    const plan: Array<{ si: number; start: number; dur: number }> = [];
    let cursor = 300;
    for (let si = 0; si < cells.length; si++) {
      const pts = strokes[si];
      const dur = pts.length === 1 ? 420 : Math.max(440, (((pts.length - 1) * 9) / SPEED) * 1000);
      plan.push({ si, start: cursor, dur });
      const nextGi = si + 1 < cells.length ? cells[si + 1].gi : cells[si].gi;
      cursor += dur + (nextGi !== cells[si].gi ? 720 : 340);
    }
    const total = cursor + 420;
    let startTs: number | null = null;
    const announced: Record<number, boolean> = {};

    const drawHead = (x: number, y: number, lifted: boolean) => {
      xctx.beginPath();
      xctx.arc(x, y, lifted ? 13 : 16, 0, Math.PI * 2);
      xctx.fillStyle = ink;
      xctx.fill();
      xctx.lineWidth = 5;
      xctx.strokeStyle = '#141B3D';
      xctx.stroke();
      const pawImg = getPawImage();
      if (pawImg && pawImg.complete && pawImg.naturalWidth) {
        const s = lifted ? 94 : 86;
        xctx.save();
        xctx.globalAlpha = lifted ? 0.82 : 1;
        xctx.drawImage(pawImg, x - s / 2 + 14, y - s - 4, s, s);
        xctx.restore();
      }
    };

    const drawPartial = (pts: StrokePoint[], dist: number): StrokePoint => {
      xctx.beginPath();
      xctx.moveTo(pts[0][0], pts[0][1]);
      let walked = 0;
      let head = pts[0];
      for (let i = 1; i < pts.length; i++) {
        const segLen = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (walked + segLen <= dist) {
          xctx.lineTo(pts[i][0], pts[i][1]);
          head = pts[i];
          walked += segLen;
        } else {
          const t = segLen ? (dist - walked) / segLen : 0;
          head = [
            pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
            pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
          ];
          xctx.lineTo(head[0], head[1]);
          break;
        }
      }
      xctx.lineCap = 'round';
      xctx.lineJoin = 'round';
      xctx.lineWidth = 30;
      xctx.strokeStyle = ink;
      xctx.stroke();
      return head;
    };

    const frame = (ts: number) => {
      if (id !== animId) {
        xctx.clearRect(0, 0, W, 620);
        return;
      }
      if (startTs === null) startTs = ts;
      const t = prefersReducedMotion() ? total : ts - startTs;
      xctx.clearRect(0, 0, W, 620);
      let head: StrokePoint | null = null;
      let lifted = false;
      for (const seg of plan) {
        const pts2 = strokes[seg.si];
        if (t < seg.start) {
          if (!head) {
            head = pts2[0];
            lifted = true;
          }
          break;
        }
        if (!announced[seg.si]) {
          announced[seg.si] = true;
          audio.playNote(523.25 + seg.si * 98, 0.16, 0, 'triangle', 0.11);
        }
        const p = Math.min(1, (t - seg.start) / seg.dur);
        if (pts2.length === 1) {
          xctx.beginPath();
          xctx.arc(pts2[0][0], pts2[0][1], 5 + 12 * p, 0, Math.PI * 2);
          xctx.fillStyle = ink;
          xctx.fill();
          xctx.lineWidth = 4;
          xctx.strokeStyle = '#141B3D';
          xctx.stroke();
          head = pts2[0];
          lifted = false;
        } else {
          head = drawPartial(pts2, p * (pts2.length - 1) * 9);
          lifted = false;
        }
        if (p < 1) break;
      }
      if (!head && strokes.length) {
        const last = strokes[strokes.length - 1];
        head = last[last.length - 1];
      }
      if (head) drawHead(head[0], head[1], lifted);
      if (t < total) {
        requestAnimationFrame(frame);
        return;
      }
      window.setTimeout(() => {
        if (id !== animId) return;
        xctx.clearRect(0, 0, W, 620);
        updateMeter();
      }, prefersReducedMotion() ? 1000 : 620);
    };

    requestAnimationFrame(frame);
  };

  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (!opts.signal.aborted) drawGuide();
    });
  }

  return {
    setPair(ch: string) {
      const low = (ch || 'a').toLowerCase();
      glyphs = LETTER_STROKES[low] && LETTER_STROKES[low.toUpperCase()] ? [low.toUpperCase(), low] : ['A', 'a'];
      loadGlyphs();
    },
    setLetter(ch: string) {
      glyphs = [ch && LETTER_STROKES[ch] ? ch : 'A'];
      loadGlyphs();
    },
    reset() {
      stopDemo();
      passed = false;
      passedGlyphs = glyphs.map(() => false);
      dctx.clearRect(0, 0, W, 620);
      covered = new Uint8Array(points.length);
      resetFrontier();
      drawGuide();
      updateMeter();
    },
    setCrayon(hex: string) {
      crayon = hex;
    },
    demo: runDemo,
    refresh: drawGuide,
  };
}
