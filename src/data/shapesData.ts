/**
 * Shapes World Data & Educational Geometry Helpers.
 * Geometric shapes are mathematically generated with clean, friendly proportions
 * and zero distracting blank faces.
 */

export const SHAPE_FILLS = {
  sunny: '#FFC93C',
  coral: '#FF6B6B',
  mint: '#4ECDC4',
  grape: '#9B5DE5',
  sky: '#4EA8FF',
  starlight: '#FFF6E5',
} as const;

export type ShapeKind = 'circle' | 'square' | 'rectangle' | 'triangle' | 'star' | 'heart';

export const CORE_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'rectangle', 'triangle'];

export interface ShapeDef {
  name: string;
  straight: number;
  corners: number;
  curved?: boolean;
}

export const SHAPE_DEFS: Record<ShapeKind, ShapeDef> = {
  circle: { name: 'circle', straight: 0, corners: 0, curved: true },
  square: { name: 'square', straight: 4, corners: 4 },
  rectangle: { name: 'rectangle', straight: 4, corners: 4 },
  triangle: { name: 'triangle', straight: 3, corners: 3 },
  star: { name: 'star', straight: 10, corners: 10 },
  heart: { name: 'heart', straight: 0, corners: 1, curved: true },
};

export type Point2D = [number, number];

export function basePoints(kind: ShapeKind, lean?: '' | 'right'): Point2D[] {
  switch (kind) {
    case 'square': return [[52, 52], [148, 52], [148, 148], [52, 148]];
    case 'rectangle': return [[28, 62], [172, 62], [172, 138], [28, 138]];
    case 'triangle':
      if (lean === 'right') return [[54, 48], [154, 152], [54, 152]];
      return [[100, 38], [166, 154], [34, 154]];
    case 'star': {
      const pts: Point2D[] = [];
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 74 : 34;
        pts.push([
          Math.round((100 + Math.cos(ang) * r) * 10) / 10,
          Math.round((104 + Math.sin(ang) * r) * 10) / 10,
        ]);
      }
      return pts;
    }
    default: return [];
  }
}

export function xformPoints(points: Point2D[], rotDeg = 0, sx = 1, sy = 1): Point2D[] {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return points.map(([px, py]) => {
    const x = (px - 100) * sx;
    const y = (py - 100) * sy;
    return [
      Math.round((100 + x * cos - y * sin) * 10) / 10,
      Math.round((100 + x * sin + y * cos) * 10) / 10,
    ];
  });
}

export function ptsAttr(points: Point2D[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

export function shapeSVG(
  kind: ShapeKind,
  fill: string,
  opts: { rot?: number; lean?: '' | 'right' } = {},
): string {
  const rot = opts.rot ?? 0;
  let inner: string;
  if (kind === 'circle') {
    inner = `<circle cx="100" cy="100" r="70" fill="${fill}" stroke="#141B3D" stroke-width="8"/>`;
  } else if (kind === 'heart') {
    inner = `<path d="M100 164 C46 126 28 84 52 54 C70 32 96 42 100 62 C104 42 130 32 148 54 C172 84 154 126 100 164 Z" fill="${fill}" stroke="#141B3D" stroke-width="8" stroke-linejoin="round" transform="rotate(${rot} 100 100)"/>`;
  } else {
    const pts = xformPoints(basePoints(kind, opts.lean), rot, 1, 1);
    inner = `<polygon points="${ptsAttr(pts)}" fill="${fill}" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/>`;
  }
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${inner}</svg>`;
}

export interface PuzzlePieceSpec {
  id: string;
  pts?: Point2D[];
  circle?: number;
  fill: string;
  slot: [number, number];
  rot: number;
  start: [number, number];
  srot: number;
}

export interface PuzzleSpec {
  name: string;
  pieces: PuzzlePieceSpec[];
}

export const SHAPE_PUZZLES: readonly PuzzleSpec[] = [
  {
    name: 'house',
    pieces: [
      { id: 'base', pts: [[-58, -58], [58, -58], [58, 58], [-58, 58]], fill: SHAPE_FILLS.sky, slot: [320, 205], rot: 0, start: [120, 356], srot: 0 },
      { id: 'roof', pts: [[-85, 42], [85, 42], [0, -62]], fill: SHAPE_FILLS.coral, slot: [320, 92], rot: 0, start: [315, 360], srot: 0 },
      { id: 'door', pts: [[-23, -40], [23, -40], [23, 40], [-23, 40]], fill: SHAPE_FILLS.sunny, slot: [320, 222], rot: 0, start: [510, 356], srot: 0 },
    ],
  },
  {
    name: 'rocket',
    pieces: [
      { id: 'nose', pts: [[0, -58], [-50, 36], [50, 36]], fill: SHAPE_FILLS.coral, slot: [320, 72], rot: 0, start: [105, 355], srot: 0 },
      { id: 'body', pts: [[-48, -66], [48, -66], [48, 66], [-48, 66]], fill: SHAPE_FILLS.sky, slot: [320, 178], rot: 0, start: [265, 358], srot: 0 },
      { id: 'finL', pts: [[-6, -38], [-58, 38], [-6, 38]], fill: SHAPE_FILLS.grape, slot: [252, 240], rot: 0, start: [425, 356], srot: 0 },
      { id: 'finR', pts: [[6, -38], [6, 38], [58, 38]], fill: SHAPE_FILLS.mint, slot: [388, 240], rot: 0, start: [545, 356], srot: 0 },
      { id: 'window', circle: 24, fill: SHAPE_FILLS.starlight, slot: [320, 160], rot: 0, start: [185, 362], srot: 0 },
    ],
  },
  {
    name: 'sailboat',
    pieces: [
      { id: 'hull', pts: [[-92, -26], [92, -26], [62, 34], [-62, 34]], fill: SHAPE_FILLS.coral, slot: [320, 228], rot: 0, start: [148, 360], srot: 0 },
      { id: 'sailBig', pts: [[-6, -86], [-6, 46], [84, 46]], fill: SHAPE_FILLS.sunny, slot: [328, 146], rot: 0, start: [360, 356], srot: 0 },
      { id: 'sailSmall', pts: [[6, -60], [6, 46], [-62, 46]], fill: SHAPE_FILLS.mint, slot: [306, 146], rot: 0, start: [528, 356], srot: 0 },
    ],
  },
];

export type SolidKind = 'sphere' | 'cube' | 'cylinder' | 'cone' | 'cuboid' | 'triangular-prism';

export function solidSVG(kind: SolidKind): string {
  if (kind === 'sphere') {
    return (
      `<clipPath id="sph-clip"><circle r="54"/></clipPath>` +
      `<circle class="solid-face" r="54" fill="${SHAPE_FILLS.coral}"/>` +
      `<g clip-path="url(#sph-clip)" pointer-events="none">` +
      `<path d="M-58 -8 Q0 28 58 -8 L58 14 Q0 48 -58 14 Z" fill="${SHAPE_FILLS.sunny}" opacity="0.92"/>` +
      `<circle cx="-18" cy="-22" r="14" fill="rgba(255,246,229,0.45)"/>` +
      `</g>` +
      `<circle r="54" fill="none" stroke="#141B3D" stroke-width="6"/>`
    );
  }
  if (kind === 'cube') {
    return (
      `<polygon class="solid-face" points="0,-58 50,-29 50,29 0,58 -50,29 -50,-29" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="0,-58 50,-29 0,0 -50,-29" fill="${SHAPE_FILLS.mint}"/>` +
      `<polygon class="solid-face" points="0,0 50,-29 50,29 0,58" fill="${SHAPE_FILLS.grape}"/>`
    );
  }
  if (kind === 'cuboid') {
    return (
      `<polygon class="solid-face" points="-28,-52 60,-24 60,26 -28,54 -78,26 -78,-24" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="-28,-52 60,-24 -28,4 -78,-24" fill="${SHAPE_FILLS.sunny}"/>` +
      `<polygon class="solid-face" points="-28,4 60,-24 60,26 -28,54" fill="${SHAPE_FILLS.mint}"/>`
    );
  }
  if (kind === 'triangular-prism') {
    return (
      `<polygon class="solid-face" points="-8,-54 44,44 -60,44" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="-8,-54 16,-70 68,28 44,44" fill="${SHAPE_FILLS.mint}"/>`
    );
  }
  if (kind === 'cylinder') {
    return (
      `<path class="solid-face" d="M-48 -42 L-48 42 A48 16 0 0 0 48 42 L48 -42 Z" fill="${SHAPE_FILLS.grape}"/>` +
      `<rect x="-46" y="-8" width="92" height="18" fill="${SHAPE_FILLS.sunny}" opacity="0.92"/>` +
      `<ellipse class="solid-face" cx="0" cy="-42" rx="48" ry="16" fill="${SHAPE_FILLS.mint}"/>`
    );
  }
  return (
    `<polygon class="solid-face" points="0,-64 52,38 -52,38" fill="${SHAPE_FILLS.sunny}"/>` +
    `<polygon points="-24,-14 24,-14 34,8 -34,8" fill="${SHAPE_FILLS.sky}" opacity="0.82"/>` +
    `<ellipse class="solid-face" cx="0" cy="38" rx="52" ry="14" fill="${SHAPE_FILLS.coral}"/>`
  );
}

/** Flat-bottomed front-3/4 table-view 3D solids so each block's bottom clearly matches its 2D stamp */
export function stampSolidSVG(kind: SolidKind): string {
  if (kind === 'cube') {
    return (
      `<rect class="solid-face" x="-42" y="-26" width="84" height="84" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="-42,-26 -20,-48 64,-48 42,-26" fill="${SHAPE_FILLS.mint}"/>` +
      `<polygon class="solid-face" points="42,-26 64,-48 64,36 42,58" fill="${SHAPE_FILLS.grape}"/>`
    );
  }
  if (kind === 'cuboid') {
    return (
      `<rect class="solid-face" x="-72" y="-14" width="144" height="66" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="-72,-14 -52,-36 92,-36 72,-14" fill="${SHAPE_FILLS.sunny}"/>` +
      `<polygon class="solid-face" points="72,-14 92,-36 92,30 72,52" fill="${SHAPE_FILLS.mint}"/>`
    );
  }
  if (kind === 'triangular-prism') {
    // Upright triangular prism standing on its flat 3-sided triangular base (true 3-vertex top triangle + 2 rectangular front faces)
    return (
      `<polygon class="solid-face" points="-52,48 -52,-24 12,-4 12,60" fill="${SHAPE_FILLS.sky}"/>` +
      `<polygon class="solid-face" points="12,60 12,-4 52,-34 52,38" fill="${SHAPE_FILLS.grape}"/>` +
      `<polygon class="solid-face" points="-52,-24 12,-4 52,-34" fill="${SHAPE_FILLS.sunny}"/>`
    );
  }
  if (kind === 'cylinder') {
    return (
      `<path class="solid-face" d="M-46 -40 L-46 42 A46 15 0 0 0 46 42 L46 -40 Z" fill="${SHAPE_FILLS.grape}"/>` +
      `<rect x="-44" y="-8" width="88" height="18" fill="${SHAPE_FILLS.sunny}" opacity="0.92"/>` +
      `<ellipse class="solid-face" cx="0" cy="-40" rx="46" ry="15" fill="${SHAPE_FILLS.mint}"/>`
    );
  }
  return (
    `<polygon class="solid-face" points="0,-62 50,40 -50,40" fill="${SHAPE_FILLS.sunny}"/>` +
    `<polygon points="-24,-12 24,-12 34,10 -34,10" fill="${SHAPE_FILLS.sky}" opacity="0.82"/>` +
    `<ellipse class="solid-face" cx="0" cy="40" rx="50" ry="14" fill="${SHAPE_FILLS.coral}"/>`
  );
}

/** Side-view SVG for realistic rolling or sliding on a ramp (ball, sideways cylinder, square block, upright/rolling cone) */
export function rampSolidSVG(kind: 'sphere' | 'cube' | 'cylinder' | 'cone', coneRolling = false): string {
  if (kind === 'sphere') {
    return (
      `<circle r="40" fill="${SHAPE_FILLS.coral}" stroke="#141B3D" stroke-width="6"/>` +
      `<path d="M-38 0 A38 38 0 0 0 38 0 L38 -6 A38 38 0 0 1 -38 -6 Z" fill="${SHAPE_FILLS.sunny}"/>` +
      `<line x1="0" y1="-39" x2="0" y2="39" stroke="#141B3D" stroke-width="5"/>` +
      `<circle cx="0" cy="0" r="10" fill="${SHAPE_FILLS.starlight}" stroke="#141B3D" stroke-width="5"/>`
    );
  }
  if (kind === 'cylinder') {
    // Round end facing viewer so rolling rotation is unmistakably clear!
    return (
      `<circle r="38" fill="${SHAPE_FILLS.mint}" stroke="#141B3D" stroke-width="6"/>` +
      `<circle r="28" fill="${SHAPE_FILLS.grape}" stroke="#141B3D" stroke-width="4"/>` +
      `<line x1="-26" y1="0" x2="26" y2="0" stroke="${SHAPE_FILLS.sunny}" stroke-width="8" stroke-linecap="round"/>` +
      `<line x1="0" y1="-26" x2="0" y2="26" stroke="${SHAPE_FILLS.sunny}" stroke-width="8" stroke-linecap="round"/>` +
      `<circle r="8" fill="${SHAPE_FILLS.starlight}" stroke="#141B3D" stroke-width="4"/>`
    );
  }
  if (kind === 'cube') {
    return (
      `<rect x="-36" y="-36" width="72" height="72" rx="6" fill="${SHAPE_FILLS.sky}" stroke="#141B3D" stroke-width="6"/>` +
      `<rect x="-22" y="-22" width="44" height="44" rx="4" fill="${SHAPE_FILLS.mint}" stroke="#141B3D" stroke-width="4"/>`
    );
  }
  if (coneRolling) {
    // Cone lying on its curved side viewed end-on as it rolls down the ramp (never cartwheeling over its sharp tip!)
    return (
      `<circle r="36" fill="${SHAPE_FILLS.coral}" stroke="#141B3D" stroke-width="6"/>` +
      `<circle r="23" fill="${SHAPE_FILLS.sunny}" stroke="#141B3D" stroke-width="4"/>` +
      `<line x1="-32" y1="0" x2="32" y2="0" stroke="#141B3D" stroke-width="4" stroke-linecap="round"/>` +
      `<circle r="9" fill="${SHAPE_FILLS.starlight}" stroke="#141B3D" stroke-width="4"/>`
    );
  }
  return (
    `<polygon points="0,-54 42,30 -42,30" fill="${SHAPE_FILLS.sunny}" stroke="#141B3D" stroke-width="6" stroke-linejoin="round"/>` +
    `<polygon points="-18,-14 18,-14 28,8 -28,8" fill="${SHAPE_FILLS.coral}" opacity="0.9"/>` +
    `<ellipse cx="0" cy="30" rx="42" ry="10" fill="${SHAPE_FILLS.coral}" stroke="#141B3D" stroke-width="5"/>`
  );
}

export type SolidBehaviour = 'ROLL' | 'STACK' | 'SLIDE';

export const ROLL_SOLIDS: Record<
  'sphere' | 'cube' | 'cylinder' | 'cone',
  {
    name: string;
    behaviour: SolidBehaviour;
    behaviours: readonly SolidBehaviour[];
    why: string;
  }
> = {
  sphere: {
    name: 'sphere',
    behaviour: 'ROLL',
    behaviours: ['ROLL'],
    why: 'A sphere is curved all over, so it rolls right down!',
  },
  cube: {
    name: 'cube',
    behaviour: 'STACK',
    behaviours: ['STACK', 'SLIDE'],
    why: 'A cube has flat faces, so it can stack and slide!',
  },
  cylinder: {
    name: 'cylinder',
    behaviour: 'ROLL',
    behaviours: ['ROLL', 'STACK', 'SLIDE'],
    why: 'A cylinder can roll on its curved side, and stack or slide on its flat ends!',
  },
  cone: {
    name: 'cone',
    behaviour: 'SLIDE',
    behaviours: ['SLIDE', 'ROLL'],
    why: 'A cone slides on its flat base and rolls on its curved side!',
  },
};

export const STAMP_SOLIDS: ReadonlyArray<{
  solid: SolidKind;
  label: string;
  face: 'square' | 'circle' | 'rectangle' | 'triangle';
  colour: string;
}> = [
  { solid: 'cube', label: 'cube', face: 'square', colour: SHAPE_FILLS.coral },
  { solid: 'cylinder', label: 'cylinder', face: 'circle', colour: SHAPE_FILLS.grape },
  { solid: 'cone', label: 'cone', face: 'circle', colour: SHAPE_FILLS.sunny },
  { solid: 'cuboid', label: 'rectangular prism', face: 'rectangle', colour: SHAPE_FILLS.mint },
  { solid: 'triangular-prism', label: 'triangular prism', face: 'triangle', colour: SHAPE_FILLS.sky },
];

export interface CityPieceDef {
  id: string;
  name: string;
  svg: string;
}

export const CITY_PIECES: readonly CityPieceDef[] = [
  { id: 'tower', name: 'tower', svg: '<svg viewBox="0 0 200 200"><rect x="55" y="30" width="90" height="150" fill="#4EA8FF" stroke="#141B3D" stroke-width="8"/><rect x="78" y="58" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="108" y="58" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="78" y="94" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/><rect x="108" y="94" width="20" height="20" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>' },
  { id: 'roof', name: 'roof', svg: '<svg viewBox="0 0 200 200"><polygon points="100,28 182,150 18,150" fill="#FF6B6B" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
  { id: 'dome', name: 'dome', svg: '<svg viewBox="0 0 200 200"><path d="M22 158 A78 78 0 0 1 178 158 Z" fill="#4ECDC4" stroke="#141B3D" stroke-width="8"/><circle cx="100" cy="62" r="13" fill="#FFC93C" stroke="#141B3D" stroke-width="6"/></svg>' },
  { id: 'arch', name: 'arch', svg: '<svg viewBox="0 0 200 200"><path d="M28 180 L28 96 A72 68 0 0 1 172 96 L172 180 L126 180 L126 108 A26 26 0 0 0 74 108 L74 180 Z" fill="#9B5DE5" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
  { id: 'window', name: 'window', svg: '<svg viewBox="0 0 200 200"><rect x="38" y="38" width="124" height="124" fill="#FFC93C" stroke="#141B3D" stroke-width="8"/><line x1="100" y1="38" x2="100" y2="162" stroke="#141B3D" stroke-width="8"/><line x1="38" y1="100" x2="162" y2="100" stroke="#141B3D" stroke-width="8"/></svg>' },
  { id: 'house', name: 'house', svg: '<svg viewBox="0 0 200 200"><rect x="38" y="78" width="124" height="96" fill="#4EA8FF" stroke="#141B3D" stroke-width="8"/><polygon points="28,82 100,22 172,82" fill="#FF6B6B" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/><rect x="84" y="118" width="32" height="56" fill="#FFF6E5" stroke="#141B3D" stroke-width="6"/></svg>' },
];
