/**
 * Colours World Data & Pure Colour Math.
 * - Perceptual OKLab colour naming (~52 kid-friendly chromatic shades + strict neutral gate)
 * - Painterly RYB mixing (Gossett & Chen trilinear interpolation) across 16 rich pigments
 * - 7 Rainbow bands
 * - 24 Tap-to-fill colouring templates + 24 Crayola-style drawing swatches
 * - 16 RGB Light Lab presets + 20 Copy-Me light targets
 */

export type RgbTuple = [number, number, number];

export interface PaintPigment {
  name: string;
  hex: string;
  ryb: [number, number, number];
  white: number;
  black: number;
}

export function clamp255(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbCss(c: RgbTuple): string {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function hexToRgb(hex: string): RgbTuple {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

export function textOn(rgb: RgbTuple): string {
  const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return lum > 160 ? '#141B3D' : '#FFF6E5';
}

/* ---- Perceptual OKLab Conversion (Björn Ottosson) ---- */
function srgbToLinear(channel: number): number {
  const v = clamp255(channel) / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function rgbToOklab(rgb: RgbTuple): [number, number, number] {
  const r = srgbToLinear(rgb[0]);
  const g = srgbToLinear(rgb[1]);
  const b = srgbToLinear(rgb[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

/**
 * Curated kid-friendly chromatic dictionary spanning the full 360° hue wheel
 * across bright, light/pastel, soft, and deep/dark shades.
 * Neutrals (Black, Dark Grey, Grey, Light Grey, White) are gated separately
 * by OKLab chroma so greenish, bluish, or pastel hues NEVER misclassify as Grey or White.
 */
const CHROMATIC_PALETTE: ReadonlyArray<[string, RgbTuple]> = [
  // Reds & Corals
  ['Red', [238, 36, 40]],
  ['Bright Red', [255, 45, 45]],
  ['Dark Red', [140, 20, 26]],
  ['Maroon', [96, 18, 32]],
  ['Coral', [255, 107, 94]],
  ['Salmon', [250, 148, 124]],

  // Oranges, Peaches & Browns
  ['Red Orange', [255, 82, 24]],
  ['Orange', [255, 138, 0]],
  ['Dark Orange', [200, 92, 0]],
  ['Light Orange', [255, 176, 86]],
  ['Peach', [255, 198, 156]],
  ['Gold', [255, 196, 36]],
  ['Amber', [230, 152, 16]],
  ['Tan', [214, 176, 130]],
  ['Light Brown', [182, 128, 78]],
  ['Brown', [140, 86, 46]],
  ['Dark Brown', [84, 50, 28]],

  // Yellows & Olives
  ['Yellow', [255, 222, 0]],
  ['Light Yellow', [255, 238, 124]],
  ['Cream Yellow', [252, 244, 196]],
  ['Mustard', [204, 164, 24]],
  ['Olive Green', [122, 144, 42]],
  ['Dark Olive', [74, 88, 28]],

  // Greens (vivid, yellow-green, lime, light/pastel, sage, sea, forest, dark)
  ['Yellow Green', [176, 232, 32]],
  ['Chartreuse Green', [156, 196, 36]],
  ['Lime Green', [120, 230, 32]],
  ['Green', [46, 204, 64]],
  ['Light Green', [152, 236, 148]],
  ['Pale Green', [204, 246, 200]],
  ['Sage Green', [140, 182, 142]],
  ['Soft Green', [106, 162, 112]],
  ['Forest Green', [32, 128, 52]],
  ['Dark Green', [18, 86, 34]],
  ['Deep Green', [12, 54, 22]],
  ['Emerald', [16, 172, 106]],
  ['Sea Green', [54, 176, 136]],

  // Mints, Cyans & Teals
  ['Mint', [94, 220, 198]],
  ['Light Mint', [176, 242, 228]],
  ['Light Teal', [118, 196, 190]],
  ['Aqua', [64, 232, 240]],
  ['Cyan', [0, 212, 240]],
  ['Turquoise', [36, 194, 196]],
  ['Teal', [16, 136, 140]],
  ['Dark Teal', [14, 86, 94]],

  // Blues
  ['Pale Blue', [190, 226, 255]],
  ['Light Blue', [124, 178, 255]],
  ['Sky Blue', [72, 168, 255]],
  ['Blue', [42, 118, 255]],
  ['Royal Blue', [44, 78, 220]],
  ['Dark Blue', [24, 52, 156]],
  ['Navy Blue', [18, 30, 96]],
  ['Slate Blue', [92, 122, 178]],
  ['Periwinkle', [152, 142, 248]],

  // Indigos, Purples & Lavenders
  ['Indigo', [84, 64, 224]],
  ['Violet', [138, 44, 240]],
  ['Purple', [155, 86, 228]],
  ['Soft Purple', [162, 112, 168]],
  ['Lavender', [202, 164, 252]],
  ['Light Purple', [186, 138, 244]],
  ['Dark Purple', [88, 34, 140]],
  ['Plum', [118, 46, 108]],

  // Magentas, Pinks & Roses
  ['Magenta', [236, 42, 186]],
  ['Hot Pink', [255, 62, 152]],
  ['Pink', [255, 124, 162]],
  ['Warm Pink', [255, 130, 142]],
  ['Light Pink', [255, 188, 214]],
  ['Pale Pink', [255, 218, 232]],
  ['Rose', [214, 78, 126]],
  ['Dark Pink', [176, 36, 96]],
];

const CHROMATIC_OKLAB: ReadonlyArray<{ name: string; lab: [number, number, number] }> =
  CHROMATIC_PALETTE.map(([name, rgb]) => ({
    name:
      name === 'Bright Red'
        ? 'Red'
        : name === 'Warm Pink'
          ? 'Pink'
          : name === 'Chartreuse Green'
            ? 'Yellow Green'
            : name,
    lab: rgbToOklab(rgb),
  }));

export function nearestColourName(rgb: RgbTuple): string {
  const c: RgbTuple = [clamp255(rgb[0]), clamp255(rgb[1]), clamp255(rgb[2])];
  const maxC = Math.max(c[0], c[1], c[2]);
  const minC = Math.min(c[0], c[1], c[2]);
  const spread = maxC - minC;
  const [L, a, b] = rgbToOklab(c);
  const chroma = Math.hypot(a, b);

  // Strict achromatic gate: ONLY truly neutral or near-pitch-black/pure-white colours
  // can be named Black, Dark Grey, Grey, Light Grey, or White.
  const isNearPitchBlack = maxC <= 22;
  const isCharcoalBlack = maxC <= 66 && chroma < 0.036 && spread <= 20;
  const isPureNeutral = chroma < 0.024 && spread <= 26;
  const isWarmCreamWhite = L >= 0.955 && chroma < 0.028 && spread <= 30;

  if (isNearPitchBlack || isCharcoalBlack) return 'Black';
  if (isWarmCreamWhite) return 'White';
  if (isPureNeutral) {
    if (L < 0.30) return 'Black';
    if (L < 0.50) return 'Dark Grey';
    if (L < 0.76) return 'Grey';
    if (L < 0.935) return 'Light Grey';
    return 'White';
  }

  // Perceptual match in OKLab space with extra weight on hue/chroma (a, b)
  // so light/dark shades always stay true to their hue family.
  let best = 'Colour';
  let bestDist = Infinity;
  for (const entry of CHROMATIC_OKLAB) {
    const dL = L - entry.lab[0];
    const da = a - entry.lab[1];
    const db = b - entry.lab[2];
    const d = dL * dL + 1.55 * (da * da + db * db);
    if (d < bestDist) {
      bestDist = d;
      best = entry.name;
    }
  }
  return best;
}

const RYB_CORNERS: Record<string, RgbTuple> = {
  '000': [255, 246, 229],
  '100': [255, 42, 54],
  '010': [255, 218, 0],
  '001': [42, 114, 255],
  '110': [255, 138, 0],
  '101': [155, 76, 232],
  '011': [46, 204, 64],
  '111': [108, 66, 38],
};

export function rybToRgb(r: number, y: number, b: number): RgbTuple {
  const mix = (a: number, c: number, t: number) => a + (c - a) * t;
  const out: RgbTuple = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const x00 = mix(RYB_CORNERS['000'][i], RYB_CORNERS['100'][i], r);
    const x10 = mix(RYB_CORNERS['010'][i], RYB_CORNERS['110'][i], r);
    const x01 = mix(RYB_CORNERS['001'][i], RYB_CORNERS['101'][i], r);
    const x11 = mix(RYB_CORNERS['011'][i], RYB_CORNERS['111'][i], r);
    out[i] = mix(mix(x00, x10, y), mix(x01, x11, y), b);
  }
  return out;
}

/** 4 primary + secondary paints (Red, Yellow, Blue, Green) for crystal-clear 2-paint mixing */
export const PAINTS: readonly PaintPigment[] = [
  { name: 'Red', hex: '#EE2428', ryb: [1, 0, 0], white: 0, black: 0 },
  { name: 'Yellow', hex: '#FFDE00', ryb: [0, 1, 0], white: 0, black: 0 },
  { name: 'Blue', hex: '#2A76FF', ryb: [0, 0, 1], white: 0, black: 0 },
  { name: 'Green', hex: '#2ECC40', ryb: [0, 1, 1], white: 0, black: 0 },
];

/** Exact painterly lookup table for all 6 two-paint mixes of Red, Yellow, Blue, and Green */
const EXACT_TWO_PAINT_MIX: Record<string, { name: string; rgb: RgbTuple }> = {
  'Red+Yellow': { name: 'Orange', rgb: [255, 138, 0] },
  'Blue+Red': { name: 'Purple', rgb: [155, 86, 228] },
  'Blue+Yellow': { name: 'Green', rgb: [46, 204, 64] },
  'Green+Red': { name: 'Brown', rgb: [140, 86, 46] },
  'Green+Yellow': { name: 'Lime Green', rgb: [120, 230, 32] },
  'Blue+Green': { name: 'Teal', rgb: [16, 136, 140] },
};

export function mixPaintsNamed(list: readonly PaintPigment[]): { rgb: RgbTuple; name: string } | null {
  if (!list.length) return null;
  if (list.length === 1) return { rgb: hexToRgb(list[0].hex), name: list[0].name };
  const key = [list[0].name, list[1].name].sort().join('+');
  const exact = EXACT_TWO_PAINT_MIX[key];
  if (exact) return { rgb: exact.rgb, name: exact.name };
  const rgb = mixPaints(list);
  return rgb ? { rgb, name: nearestColourName(rgb) } : null;
}

export function mixPaints(list: readonly PaintPigment[]): RgbTuple | null {
  if (!list.length) return null;
  if (list.length === 1) return hexToRgb(list[0].hex);
  if (list.length === 2) {
    const key = [list[0].name, list[1].name].sort().join('+');
    const exact = EXACT_TWO_PAINT_MIX[key];
    if (exact) return exact.rgb;
  }

  let r = 0, y = 0, b = 0, w = 0, k = 0;
  for (const p of list) {
    r += p.ryb[0]; y += p.ryb[1]; b += p.ryb[2]; w += p.white; k += p.black;
  }
  const n = list.length;
  r /= n; y /= n; b /= n; w /= n; k /= n;

  const mx = Math.max(r, y, b);
  if (mx > 0) {
    r /= mx; y /= mx; b /= mx;
  }

  let rgb = rybToRgb(r, y, b);
  if (Math.min(r, y, b) > 0.18) {
    const mud = Math.min(1, (Math.min(r, y, b) - 0.12) * 1.15);
    const brown: RgbTuple = [144, 88, 48];
    rgb = [
      rgb[0] * (1 - mud * 0.55) + brown[0] * (mud * 0.55),
      rgb[1] * (1 - mud * 0.55) + brown[1] * (mud * 0.55),
      rgb[2] * (1 - mud * 0.55) + brown[2] * (mud * 0.55),
    ];
  }
  if (w > 0) {
    const t = Math.min(0.82, w * 0.78);
    rgb = [
      rgb[0] + (255 - rgb[0]) * t,
      rgb[1] + (255 - rgb[1]) * t,
      rgb[2] + (255 - rgb[2]) * t,
    ];
  }
  if (k > 0) {
    const t = Math.min(0.84, k * 0.78);
    rgb = [rgb[0] * (1 - t), rgb[1] * (1 - t), rgb[2] * (1 - t)];
  }
  return [clamp255(rgb[0]), clamp255(rgb[1]), clamp255(rgb[2])];
}

export const RAINBOW_BANDS: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Red', hex: '#FF2D2D' },
  { name: 'Orange', hex: '#FF8A00' },
  { name: 'Yellow', hex: '#FFD500' },
  { name: 'Green', hex: '#2ECC40' },
  { name: 'Blue', hex: '#2D7DFF' },
  { name: 'Indigo', hex: '#4B1CC9' },
  { name: 'Violet', hex: '#8F00FF' },
];

/** 12 joyful Crayola-style Draw & Colour swatches (chunky, kid-friendly single row) */
export const DRAW_PALETTE: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: '#EE2428', name: 'Red' },
  { hex: '#FF8A00', name: 'Orange' },
  { hex: '#FFDE00', name: 'Yellow' },
  { hex: '#78E620', name: 'Lime Green' },
  { hex: '#2ECC40', name: 'Green' },
  { hex: '#10888C', name: 'Teal' },
  { hex: '#48A8FF', name: 'Sky Blue' },
  { hex: '#2A76FF', name: 'Blue' },
  { hex: '#9B56E4', name: 'Purple' },
  { hex: '#FF80B2', name: 'Pink' },
  { hex: '#8C562E', name: 'Brown' },
  { hex: '#2C2938', name: 'Black' },
];

/** 16 vibrant RGB Light Lab quick-tap presets (2 clean rows of 8) */
export const RGB_PRESETS: readonly RgbTuple[] = [
  [255, 45, 45], [255, 138, 0], [255, 196, 36], [255, 222, 0],
  [120, 230, 32], [46, 204, 64], [94, 220, 198], [0, 212, 240],
  [72, 168, 255], [42, 118, 255], [78, 42, 206], [155, 86, 228],
  [236, 42, 186], [255, 128, 178], [255, 246, 229], [44, 41, 56],
];

/** 20 diverse RGB Copy-Me targets covering primaries, secondaries, pastels & jewel tones */
export const RGB_TARGETS: readonly RgbTuple[] = [
  [255, 45, 45], [255, 107, 107], [255, 138, 0], [255, 198, 156],
  [255, 222, 0], [120, 230, 32], [46, 204, 64], [152, 236, 148],
  [32, 128, 52], [94, 220, 198], [0, 212, 240], [16, 136, 140],
  [72, 168, 255], [42, 118, 255], [78, 42, 206], [155, 86, 228],
  [202, 164, 252], [236, 42, 186], [255, 128, 178], [140, 86, 46],
];

export interface ColouringPage {
  id: string;
  name: string;
  path: string;
}

/**
 * 12 real kids' colouring book lineart pages (MIT-licensed Pastelki illustrations,
 * cleaned into 1000×750 solid #141B3D transparent-alpha lineart PNGs).
 * Drop-in ready: replace any PNG in public/assets/colouring/<id>.png with Flow art later!
 */
export const COLOURING_PAGES: readonly ColouringPage[] = [
  { id: 'astronaut-dog', name: 'Space Dog', path: 'assets/colouring/astronaut-dog.png' },
  { id: 'space-cat', name: 'Space Cat', path: 'assets/colouring/space-cat.png' },
  { id: 'rocket', name: 'Rocket', path: 'assets/colouring/rocket.png' },
  { id: 'dinosaur', name: 'Dinosaur', path: 'assets/colouring/dinosaur.png' },
  { id: 'unicorn', name: 'Unicorn', path: 'assets/colouring/unicorn.png' },
  { id: 'puppy', name: 'Puppy', path: 'assets/colouring/puppy.png' },
  { id: 'butterfly', name: 'Butterfly', path: 'assets/colouring/butterfly.png' },
  { id: 'turtle', name: 'Turtle', path: 'assets/colouring/turtle.png' },
  { id: 'dolphin', name: 'Dolphin', path: 'assets/colouring/dolphin.png' },
  { id: 'elephant', name: 'Elephant', path: 'assets/colouring/elephant.png' },
  { id: 'lion', name: 'Lion', path: 'assets/colouring/lion.png' },
  { id: 'train', name: 'Train', path: 'assets/colouring/train.png' },
];
