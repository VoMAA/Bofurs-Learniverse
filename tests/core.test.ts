import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ASSETS, getPendingFlowAssets } from '../src/data/assets';
import { BOFUR_LINES, POSE_ASSET_MAP, type BofurPose } from '../src/data/bofurVoice';
import {
  PUCK_CLIPS,
  puckClipUrl,
  resolvePuckClipSequence,
  STYLE_BOFUR_BLEND,
  STYLE_BOFUR_ROUND_O,
} from '../src/data/puckCatalog';
import { PHONICS_BLEND_TIMINGS } from '../src/data/phonicsBlendTimings';
import {
  ALPHABET_ORDER,
  DEFAULT_TRACE_WORDS,
  LETTER_STROKES,
  LESSON_ORDER,
  PHONICS_LETTERS,
  PHONICS_WORDS,
} from '../src/data/phonicsData';
import {
  COLOURING_PAGES,
  DRAW_PALETTE,
  hexToRgb,
  mixPaints,
  mixPaintsNamed,
  nearestColourName,
  PAINTS,
  RAINBOW_BANDS,
  RGB_PRESETS,
  RGB_TARGETS,
  type RgbTuple,
} from '../src/data/coloursData';
import { ROLL_SOLIDS, STAMP_SOLIDS, stampSolidSVG } from '../src/data/shapesData';
import { SPACE_PLANETS } from '../src/data/spaceData';
import { advanceFrontier, evaluateStrokeStats, FRONTIER_LOOK, guideCells } from '../src/worlds/phonics/Tracer';
import { parseHash, formatRoute, router } from '../src/core/router';
import { hitTestTargets, type DropTarget } from '../src/core/drag';
import { audio, normalizeSpokenText } from '../src/core/audio';
import { ALL_SKILLS, sanitizeTraceName, storage } from '../src/core/storage';
import { numberToWords } from '../src/core/utils';
import { makeMultiplicationGate } from '../src/ui/TopBar';

describe('Phonics & Tracing Data', () => {
  it('defines all 26 phonics lessons in pure alphabetical A–Z LESSON_ORDER and ALPHABET_ORDER', () => {
    expect(ALPHABET_ORDER).toHaveLength(26);
    expect(ALPHABET_ORDER.slice(0, 6)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(LESSON_ORDER).toEqual(ALPHABET_ORDER);
    expect(new Set(LESSON_ORDER).size).toBe(26);
    for (const ch of LESSON_ORDER) {
      expect(PHONICS_LETTERS[ch]).toBeDefined();
      expect(PHONICS_LETTERS[ch].word.length).toBeGreaterThan(0);
    }
    expect(PHONICS_LETTERS.a.sound).toBe('aa');
    expect(PHONICS_LETTERS.g.word).toBe('goat');
    expect(PHONICS_LETTERS.i.word).toBe('insect');
    expect(PHONICS_LETTERS.o.sound).toBe('ah');
    expect(PHONICS_LETTERS.o.word).toBe('octopus');
    expect(PHONICS_LETTERS.w.word).toBe('watermelon');
    expect(PHONICS_LETTERS.x.say).toBe('ks, at the end of box');
    // Every 3-box Elkonin CVC word must have 3 true single phonemes (never 4-phoneme -x words)
    for (const w of PHONICS_WORDS) {
      expect(w.sounds).toHaveLength(3);
      expect(w.sounds.includes('x')).toBe(false);
    }
  });

  it('defines authored stroke paths for all 52 A–Z and a–z glyphs', () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    for (const ch of alphabet) {
      const strokes = LETTER_STROKES[ch];
      expect(strokes, `missing LETTER_STROKES for '${ch}'`).toBeDefined();
      expect(strokes.length, `empty strokes for '${ch}'`).toBeGreaterThan(0);
      for (const stroke of strokes) {
        const minPts = ch === 'i' || ch === 'j' ? 1 : 2;
        expect(stroke.length, `stroke too short for '${ch}'`).toBeGreaterThanOrEqual(minPts);
        for (const [x, y] of stroke) {
          expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
          expect(x).toBeGreaterThanOrEqual(-5);
          expect(x).toBeLessThanOrEqual(105);
          expect(y).toBeGreaterThanOrEqual(-5);
          expect(y).toBeLessThanOrEqual(155);
        }
      }
    }
  });

  it('traces capital T vertical stem first, then horizontal top bar', () => {
    const strokes = LETTER_STROKES.T;
    expect(strokes).toHaveLength(2);
    // Stroke 1: vertical top-to-bottom stem
    expect(strokes[0][0][0]).toBe(strokes[0][1][0]);
    expect(strokes[0][1][1]).toBeGreaterThan(strokes[0][0][1]);
    // Stroke 2: horizontal left-to-right top bar
    expect(strokes[1][0][1]).toBe(strokes[1][1][1]);
    expect(strokes[1][1][0]).toBeGreaterThan(strokes[1][0][0]);
  });

  it('keeps privacy-safe default trace words with valid glyphs', () => {
    expect(DEFAULT_TRACE_WORDS).toEqual(['Bofur', 'Mom', 'Dad', 'Star']);
    for (const word of DEFAULT_TRACE_WORDS) {
      for (const ch of word) {
        expect(LETTER_STROKES[ch], `default word char '${ch}' missing strokes`).toBeDefined();
      }
    }
    expect(PHONICS_WORDS.length).toBeGreaterThanOrEqual(40);
  });

  it('enforces 80% stroke coverage + 60% per-zone and rejects partial or gapped traces', () => {
    const strokes = guideCells('A');
    const first = strokes[0];
    const span = { start: 0, count: first.length, gi: 0 };

    // Tracing directly along the full stroke passes
    const fullCovered = new Uint8Array(first.length).fill(1);
    const fullStats = evaluateStrokeStats(span, first, fullCovered);
    expect(fullStats.cov).toBe(1);
    expect(fullStats.maxGap).toBe(0);
    expect(fullStats.done).toBe(true);

    // Tracing ~75% fails the 80% sweet-spot requirement
    const threeQuarters = new Uint8Array(first.length);
    for (let i = 0; i < first.length; i++) {
      if (i % 4 !== 3) threeQuarters[i] = 1;
    }
    const qStats = evaluateStrokeStats(span, first, threeQuarters);
    expect(qStats.cov).toBeLessThan(0.8);
    expect(qStats.done).toBe(false);

    // A small finger-wobble gap (3 dots) is forgiven for 4–5 year olds
    const wobble = new Uint8Array(first.length).fill(1);
    const mid = Math.floor(first.length / 2);
    for (let i = mid - 1; i <= mid + 1; i++) wobble[i] = 0;
    expect(evaluateStrokeStats(span, first, wobble).done).toBe(true);

    // A real gap (longer than the length-scaled limit) still rejects completion
    const gapLimit = Math.max(4, Math.ceil(first.length * 0.12));
    const gappedCovered = new Uint8Array(first.length).fill(1);
    for (let i = mid - 4; i < mid - 4 + gapLimit + 2 && i < first.length; i++) gappedCovered[i] = 0;
    const gapStats = evaluateStrokeStats(span, first, gappedCovered);
    expect(gapStats.maxGap).toBeGreaterThan(gapLimit);
    expect(gapStats.done).toBe(false);
  });

  it('only fills strokes in school writing direction (top-down l, counter-clockwise O)', () => {
    const traceAlong = (pts: Array<[number, number]>, reverse: boolean) => {
      const span = { start: 0, count: pts.length, gi: 0 };
      const covered = new Uint8Array(pts.length);
      let f = -1;
      let stray = 0;
      const path = reverse ? [...pts].reverse() : pts;
      for (let i = 1; i < path.length; i++) {
        const [x1, y1] = path[i - 1];
        const [x2, y2] = path[i];
        const r = advanceFrontier(pts, span, covered, f, x1, y1, x2, y2, 46, true);
        f = r.frontier;
        stray += r.stray;
      }
      return { stats: evaluateStrokeStats(span, pts, covered), stray };
    };
    const l = guideCells('l')[0];
    expect(traceAlong(l, false).stats.done).toBe(true);
    const lUp = traceAlong(l, true);
    expect(lUp.stats.done).toBe(false);
    expect(lUp.stray).toBeGreaterThan(0);

    const O = guideCells('O')[0];
    expect(traceAlong(O, false).stats.done).toBe(true);
    expect(traceAlong(O, true).stats.done).toBe(false);

    // Retrace letters (a, u) still complete when traced up-and-back-down in order
    expect(traceAlong(guideCells('a')[0], false).stats.done).toBe(true);
    expect(traceAlong(guideCells('u')[0], false).stats.done).toBe(true);
    expect(FRONTIER_LOOK).toBeGreaterThanOrEqual(3);
  });

  it('uses Canadian school manuscript formation (Magic C, straight t, N ends going up)', () => {
    // Magic-C letters are ONE stroke starting near 2 o'clock on the x-height
    for (const ch of ['a', 'd', 'g', 'q']) {
      expect(LETTER_STROKES[ch]).toHaveLength(1);
      const [sx, sy] = LETTER_STROKES[ch][0][0];
      expect(sx).toBeGreaterThan(55);
      expect(sy).toBeGreaterThanOrEqual(60);
      expect(sy).toBeLessThan(75);
    }
    // t: straight stem with no curly foot, crossbar on the x-height line
    expect(LETTER_STROKES.t[0].every(([x]) => x === 46)).toBe(true);
    expect(LETTER_STROKES.t[1].every(([, y]) => y === 60)).toBe(true);
    // N: down, slant down, then UP the right side
    expect(LETTER_STROKES.N).toHaveLength(2);
    const nLast = LETTER_STROKES.N[1][LETTER_STROKES.N[1].length - 1];
    expect(nLast[1]).toBe(10);
    // m: 2 strokes (down, then up-and-over twice without lifting)
    expect(LETTER_STROKES.m).toHaveLength(2);
    // u: cusp at the x-height doubled so smoothing keeps the retrace reaching the line
    expect(JSON.stringify(LETTER_STROKES.u[0])).toContain('[64,60],[64,60]');
  });

  it('gives early-alphabet learners real decodable words with clear, unique pictures', () => {
    const aToI = new Set(ALPHABET_ORDER.slice(0, 9));
    const known = PHONICS_WORDS.filter((w) => w.sounds.every((s) => aToI.has(s)));
    expect(known.length).toBeGreaterThanOrEqual(6);
    expect(new Set(known.map((w) => w.sounds[0])).size).toBeGreaterThanOrEqual(4);
    // No two words share a picture (a child names the picture to find the first sound)
    const glyphs = PHONICS_WORDS.map((w) => w.glyph);
    expect(new Set(glyphs).size).toBe(glyphs.length);
    expect(new Set(PHONICS_WORDS.map((w) => w.word)).size).toBe(PHONICS_WORDS.length);
    // h keyword picture is a hat (not a cap, which is the word "cap")
    expect(PHONICS_LETTERS.h.glyph).toBe('🎩');
    expect(PHONICS_LETTERS.e.word).toBe('elephant');
  });
});

describe('RYB 2-Paint Mixing & Perceptual OKLab Colour Naming', () => {
  const byName = (name: string) => {
    const p = PAINTS.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!p) throw new Error(`Missing paint ${name}`);
    return p;
  };

  it('provides focused palettes for Mix (4), Draw (12), Colouring Pages (8), RGB presets (8) and targets (16)', () => {
    expect(PAINTS).toHaveLength(4);
    expect(PAINTS.map((p) => p.name)).toEqual(['Red', 'Yellow', 'Blue', 'Green']);
    expect(DRAW_PALETTE).toHaveLength(12);
    expect(COLOURING_PAGES).toHaveLength(8);
    expect(RGB_PRESETS).toHaveLength(8);
    expect(RGB_PRESETS).toContainEqual([0, 0, 0]);
    expect(RGB_PRESETS).toContainEqual([255, 255, 255]);
    expect(RGB_TARGETS).toHaveLength(16);
  });

  it('mixes all 6 two-paint pairs of Red, Yellow, Blue, and Green accurately', () => {
    const pairs: Array<[string, string, string]> = [
      ['Red', 'Yellow', 'Orange'],
      ['Blue', 'Red', 'Purple'],
      ['Blue', 'Yellow', 'Green'],
      ['Green', 'Red', 'Brown'],
      ['Green', 'Yellow', 'Lime Green'],
      ['Blue', 'Green', 'Teal'],
    ];
    for (const [a, b, expected] of pairs) {
      const resAB = mixPaintsNamed([byName(a), byName(b)])!;
      const resBA = mixPaintsNamed([byName(b), byName(a)])!;
      expect(resAB.name).toBe(expected);
      expect(resBA.name).toBe(expected);
      expect(nearestColourName(mixPaints([byName(a), byName(b)])!)).toBe(expected);
    }
  });

  it('keeps canonical hex values and exact self-naming consistent across PAINTS, DRAW_PALETTE, RAINBOW_BANDS, and RGB_PRESETS', () => {
    const drawByName = new Map(DRAW_PALETTE.map((d) => [d.name, d.hex]));
    const paintByName = new Map(PAINTS.map((p) => [p.name, p.hex]));
    for (const shared of ['Red', 'Yellow', 'Green', 'Blue']) {
      expect(paintByName.get(shared)).toBe(drawByName.get(shared));
    }
    expect(drawByName.get('Orange')).toBe('#FF8A00');
    const expectedRgbNames = ['Red', 'Green', 'Blue', 'Yellow', 'Cyan', 'Magenta', 'White', 'Black'];
    RGB_PRESETS.forEach((rgb, i) => {
      expect(nearestColourName(rgb)).toBe(expectedRgbNames[i]);
    });
    for (const p of PAINTS) expect(nearestColourName(hexToRgb(p.hex))).toBe(p.name);
    for (const d of DRAW_PALETTE) expect(nearestColourName(hexToRgb(d.hex))).toBe(d.name);
    for (const c of RAINBOW_BANDS) {
      if (['Red', 'Orange', 'Yellow', 'Green', 'Blue'].includes(c.name)) {
        expect(c.hex).toBe(drawByName.get(c.name));
      }
      expect(nearestColourName(hexToRgb(c.hex))).toBe(c.name);
    }
  });

  it('bundles all 8 storybook colouring book PNGs on disk', () => {
    for (const page of COLOURING_PAGES) {
      const diskPath = join(process.cwd(), 'public', page.path);
      expect(existsSync(diskPath), `missing colouring page PNG: ${diskPath}`).toBe(true);
      expect(statSync(diskPath).size, `colouring page too small: ${diskPath}`).toBeGreaterThanOrEqual(5000);
    }
  });

  it('never misnames greenish, pastel, or dark chromatic RGB colours as Grey, White, or Black', () => {
    const greenishCases: RgbTuple[] = [
      [185, 245, 185], // pastel pale green (previously "White"!)
      [215, 250, 215], // very pale green
      [140, 200, 140], // soft sage green (previously "Grey"!)
      [165, 205, 165], // muted sage green (previously "Grey"!)
      [120, 165, 125], // dusty soft green
      [90, 140, 95],   // muted forest/soft green
      [40, 120, 50],   // forest green (previously "Black"!)
      [15, 85, 25],    // dark pine green (previously "Black"!)
      [10, 60, 18],    // deep green
      [170, 255, 60],  // bright lime green
      [130, 155, 65],  // olive green
      [85, 195, 165],  // sea green / mint
      [155, 235, 220], // light mint
      [18, 130, 132],  // teal
    ];

    for (const rgb of greenishCases) {
      const name = nearestColourName(rgb);
      expect(name, `RGB(${rgb.join(',')}) was misnamed '${name}'`).not.toMatch(/Grey|White|Black/);
      expect(name, `RGB(${rgb.join(',')}) got non-green/teal name '${name}'`).toMatch(/Green|Mint|Teal|Turquoise|Emerald|Olive|Aqua|Cyan/);
    }

    // Exact additive RGB primary/secondary corners for school light science
    expect(nearestColourName([255, 0, 0])).toBe('Red');
    expect(nearestColourName([0, 255, 0])).toBe('Green');
    expect(nearestColourName([0, 0, 255])).toBe('Blue');
    expect(nearestColourName([0, 255, 255])).toBe('Cyan');
    expect(nearestColourName([255, 255, 0])).toBe('Yellow');

    // Tricky non-green pastels & darks must also keep their hue
    expect(nearestColourName([195, 220, 255])).toMatch(/Blue/);
    expect(nearestColourName([210, 185, 250])).toMatch(/Lavender|Purple/);
    expect(nearestColourName([255, 205, 220])).toMatch(/Pink/);
    expect(nearestColourName([255, 210, 170])).toMatch(/Peach|Orange|Tan/);
    expect(nearestColourName([18, 30, 96])).toMatch(/Blue/);
    expect(nearestColourName([95, 18, 28])).toMatch(/Red|Maroon/);
    expect(nearestColourName([255, 0, 255])).toMatch(/Magenta|Pink/);
  });

  it('sweeps 729 points across the 3D RGB cube with zero chromatic-as-neutral and zero green misfires', () => {
    const steps = [0, 32, 64, 96, 128, 160, 192, 224, 255];
    for (const r of steps) {
      for (const g of steps) {
        for (const b of steps) {
          const name = nearestColourName([r, g, b]);
          const maxC = Math.max(r, g, b);
          const spread = maxC - Math.min(r, g, b);
          if (spread >= 32 && maxC > 22) {
            expect(name, `RGB(${r},${g},${b}) misnamed neutral '${name}'`).not.toMatch(/Grey|White|Black/);
          }
          if (g - Math.max(r, b) >= 32) {
            expect(name, `Greenish RGB(${r},${g},${b}) misnamed '${name}'`).toMatch(/Green|Mint|Teal|Turquoise|Emerald|Olive|Aqua/);
          }
        }
      }
    }
  });

  it('accurately identifies true neutrals only when genuinely low-chroma', () => {
    expect(nearestColourName([0, 0, 0])).toBe('Black');
    expect(nearestColourName([40, 36, 52])).toBe('Black');
    expect(nearestColourName([80, 80, 84])).toBe('Dark Grey');
    expect(nearestColourName([135, 135, 140])).toBe('Grey');
    expect(nearestColourName([205, 205, 210])).toBe('Light Grey');
    expect(nearestColourName([255, 246, 229])).toBe('White');
    expect(nearestColourName([255, 255, 255])).toBe('White');
  });
});

describe('Router, Parental Gate, Storage, Geometry & Utilities', () => {
  it('parses and formats SPA hash routes cleanly', () => {
    expect(parseHash('')).toEqual({ world: 'home', view: 'hub' });
    expect(parseHash('#home')).toEqual({ world: 'home', view: 'hub' });
    expect(parseHash('#phonics/letter/m')).toEqual({ world: 'phonics', view: 'letter', param: 'm' });
    expect(parseHash('#unknown/foo')).toEqual({ world: 'home', view: 'foo', param: undefined });
    expect(formatRoute({ world: 'counting', view: 'hub' })).toBe('#counting');
    expect(formatRoute({ world: 'counting', view: 'hop', param: 'compare' })).toBe('#counting/hop/compare');
  });

  it('models accurate multi-property 3D solid physics, 3-vertex triangular prism, planet sizes, and active skills', () => {
    expect(ROLL_SOLIDS.sphere.behaviours).toEqual(['ROLL']);
    expect(ROLL_SOLIDS.cube.behaviours).toEqual(['STACK', 'SLIDE']);
    expect(ROLL_SOLIDS.cylinder.behaviours).toEqual(['ROLL', 'STACK', 'SLIDE']);
    expect(ROLL_SOLIDS.cone.behaviours).toEqual(['SLIDE', 'ROLL']);
    expect(new Set(STAMP_SOLIDS.map((s) => s.face))).toEqual(
      new Set(['circle', 'square', 'rectangle', 'triangle']),
    );
    // Triangular prism top face must have exactly 3 vertices (never a 4-sided cube top!)
    const tpPolys = Array.from(stampSolidSVG('triangular-prism').matchAll(/points="([^"]+)"/g)).map((m) =>
      m[1].trim().split(/\s+/).length,
    );
    expect(tpPolys).toEqual([4, 4, 3]);

    // Calibrated planet sizeD order: Mercury < Mars < Venus < Earth < Neptune < Uranus < Saturn < Jupiter
    const bySize = SPACE_PLANETS.slice().sort((a, b) => a.sizeD - b.sizeD).map((p) => p.id);
    expect(bySize).toEqual(['mercury', 'mars', 'venus', 'earth', 'neptune', 'uranus', 'saturn', 'jupiter']);

    // RGB presets include true 0/255 additive primaries, secondaries, White [255,255,255], and Black [0,0,0]
    expect(RGB_PRESETS).toContainEqual([255, 0, 0]);
    expect(RGB_PRESETS).toContainEqual([0, 255, 0]);
    expect(RGB_PRESETS).toContainEqual([0, 0, 255]);
    expect(RGB_PRESETS).toContainEqual([255, 255, 255]);
    expect(RGB_PRESETS).toContainEqual([0, 0, 0]);

    // Dedicated place_value_skip and colour_mixing skills exist, with zero dead ghost skills
    expect('place_value_skip' in ALL_SKILLS).toBe(true);
    expect('colour_mixing' in ALL_SKILLS).toBe(true);
    expect('space_objects' in ALL_SKILLS).toBe(false);
    expect('spatial_positions' in ALL_SKILLS).toBe(false);
    expect('sun_earth_moon' in ALL_SKILLS).toBe(false);
    expect('rocky_vs_giant' in ALL_SKILLS).toBe(false);
  });

  it('generates simple single-question multiplication parental gate (2..5 × 2..5) with 4 unique choices', () => {
    for (let i = 0; i < 40; i++) {
      const g = makeMultiplicationGate();
      expect(g.a).toBeGreaterThanOrEqual(2);
      expect(g.a).toBeLessThanOrEqual(5);
      expect(g.b).toBeGreaterThanOrEqual(2);
      expect(g.b).toBeLessThanOrEqual(5);
      expect(g.answer).toBe(g.a * g.b);
      expect(g.choices).toHaveLength(4);
      expect(new Set(g.choices).size).toBe(4);
      expect(g.choices).toContain(g.answer);
    }
  });

  it('stores voice speed, calm mode, and caps offline My Art Shelf at 6 items', () => {
    expect(storage.getVoiceSpeed()).toBe('normal');
    storage.setVoiceSpeed('slow');
    expect(storage.getVoiceSpeed()).toBe('slow');
    storage.setVoiceSpeed('normal');
    expect(storage.getVoiceSpeed()).toBe('normal');

    storage.setCalmMode(true);
    expect(storage.getCalmMode()).toBe(true);
    storage.setCalmMode(false);
    expect(storage.getCalmMode()).toBe(false);

    for (let i = 1; i <= 8; i++) {
      storage.saveArtwork(`data:image/jpeg;base64,test${i}`, `Drawing ${i}`);
    }
    const shelf = storage.getArtShelf();
    expect(shelf).toHaveLength(6);
    expect(shelf[0].title).toBe('Drawing 8');
    storage.deleteArtwork(shelf[0].id);
    expect(storage.getArtShelf()).toHaveLength(5);
    storage.resetAllProgress();
    expect(storage.getVoiceSpeed()).toBe('normal');

    audio.resetSessionIntros();
    expect(audio.shouldSpeakIntro('phonics.sounds')).toBe(true);
    expect(audio.shouldSpeakIntro('phonics.sounds')).toBe(false);
    audio.resetSessionIntros();
    expect(audio.shouldSpeakIntro('phonics.sounds')).toBe(true);
  });

  it('sanitizes optional custom trace names safely up to 14 letters', () => {
    expect(sanitizeTraceName('  sam! 123 ')).toBe('Sam');
    expect(sanitizeTraceName('  christopher ')).toBe('Christopher');
    expect(sanitizeTraceName('bofur-the-super-pup')).toBe('Bofurthesuperp');
    expect(sanitizeTraceName('12345')).toBe('');
  });

  it('isolates Daycare Space Cubbies cleanly while sharing device-wide mute/intro and supporting educator scaffolding & clean exports', () => {
    expect('phonics_sound_match' in ALL_SKILLS).toBe(true);
    expect('phonics_cvc_words' in ALL_SKILLS).toBe(true);

    // Start cleanly on primary cubby-1
    storage.selectCubby('cubby-1');
    storage.resetAllProgress();
    storage.setMuted(true);
    storage.markIntroSeen();
    storage.setTaughtLetters(['a', 'b', 'c']);
    storage.setSkillLevel('phonics_cvc_words', 3);
    storage.setCustomTraceName('Anya');
    storage.saveArtwork('data:image/jpeg;base64,VERY_LONG_BASE64_PAYLOAD', 'Rocket');

    // Add a second daycare cubby and verify clean isolated learner state + shared device mute/intro
    const second = storage.addCubby();
    expect(second).not.toBeNull();
    storage.selectCubby(second!.id);
    expect(storage.getMuted()).toBe(true);
    expect(storage.isIntroSeen()).toBe(true);
    expect(storage.getPhonics().taught).toEqual([]);
    expect(storage.levelOf('phonics_cvc_words')).toBe(1);
    expect(storage.getCustomTraceName()).toBe('');
    expect(storage.getArtShelf()).toHaveLength(0);

    // Educator controls on second cubby
    expect(storage.toggleLetterTaught('m')).toBe(true);
    expect(storage.getPhonics().taught).toEqual(['m']);
    expect(storage.toggleLetterTaught('m')).toBe(false);
    expect(storage.getPhonics().taught).toEqual([]);
    storage.setAllSkillLevels(2);
    expect(storage.levelOf('correspondence_10')).toBe(2);
    storage.recordSkill('teens_11_20', false);
    storage.recordSkill('teens_11_20', false);
    storage.clearMissStreak('teens_11_20');
    expect(storage.getSkill('teens_11_20').missStreak).toBe(0);

    // Permanent Class Free Play cubby also isolates cleanly
    storage.selectCubby('free-play');
    expect(storage.getPhonics().taught).toEqual([]);

    // Switch back to cubby-1: original Anya progress + art shelf intact
    storage.selectCubby('cubby-1');
    expect(storage.getPhonics().taught).toEqual(['a', 'b', 'c']);
    expect(storage.levelOf('phonics_cvc_words')).toBe(3);
    expect(storage.getCustomTraceName()).toBe('Anya');
    expect(storage.getArtShelf()).toHaveLength(1);

    const obs = storage.buildObservationSummary();
    expect(obs).toContain('Phonics Letters Learned (3/26): A, B, C');
    expect(obs).toContain('Anya');

    const backup = storage.getBackupJson();
    expect(backup).not.toContain('VERY_LONG_BASE64_PAYLOAD');
    expect(JSON.parse(backup).savedArtCount).toBe(1);

    // Cap learner cubbies at 8 (+ permanent free-play = 9 total entries)
    while (storage.getCubbies().filter((c) => !c.isFreePlay).length < 8) {
      expect(storage.addCubby()).not.toBeNull();
    }
    expect(storage.addCubby()).toBeNull();

    // Cleanup for subsequent tests
    storage.selectCubby('cubby-1');
    storage.setCustomTraceName('');
    storage.setMuted(false);
    storage.resetAllProgress();
  });

  it('enforces one-time Grown-Ups parental gate token, keeps errorless recordPractice at L1, and preserves horizon Space Station stickers', () => {
    expect(router.consumeGrownupsAccess()).toBe(false);
    router.grantGrownupsAccess();
    expect(router.consumeGrownupsAccess()).toBe(true);
    // Second consumption without re-solving parental gate must fail (blocks browser Back / #grownups bypass)
    expect(router.consumeGrownupsAccess()).toBe(false);

    storage.selectCubby('cubby-1');
    storage.resetAllProgress();
    for (let i = 0; i < 6; i++) {
      storage.recordPractice('phonics_cvc_words');
      storage.recordPractice('colour_mixing');
      storage.recordPractice('compose_shapes');
    }
    expect(storage.levelOf('phonics_cvc_words')).toBe(1);
    expect(storage.levelOf('colour_mixing')).toBe(1);
    expect(storage.levelOf('compose_shapes')).toBe(1);
    expect(storage.getSkill('phonics_cvc_words').attempts).toBe(6);

    // Horizon ground sticker at y = 89 must persist across cubby round-trip without clamping to 82
    storage.getStation().placed = [{ kind: 'rover', x: 93.5, y: 89.2 }];
    storage.save();
    storage.selectCubby('free-play');
    storage.selectCubby('cubby-1');
    expect(storage.getStation().placed).toEqual([{ kind: 'rover', x: 93.5, y: 89.2 }]);

    // Distinguish teacher-scoped letters from child-completed 3-step mastery in Observation Note
    storage.setTaughtLetters(['a', 'b', 'c']);
    storage.markLetterSkill('a', 'traced');
    const obs = storage.buildObservationSummary();
    expect(obs).toContain('Phonics Letters Learned (3/26): A, B, C');
    expect(obs).toContain('Letters Completed All 3 Steps — Hear + Word + Trace (1/26): A');
    expect(obs).toContain('[Early Literacy & Phonics]');
    expect(obs).toContain('[Numeracy & Place Value]');

    storage.resetAllProgress();
  });

  it('converts numbers 0–999 to friendly hyphenated words', () => {
    expect(numberToWords(0)).toBe('zero');
    expect(numberToWords(7)).toBe('seven');
    expect(numberToWords(14)).toBe('fourteen');
    expect(numberToWords(20)).toBe('twenty');
    expect(numberToWords(21)).toBe('twenty-one');
    expect(numberToWords(45)).toBe('forty-five');
    expect(numberToWords(134)).toBe('one hundred thirty-four');
  });
});

describe('Asset Registry & Bofur Voice Catalog', () => {
  it('keeps unique paths and valid fallback references in ASSETS', () => {
    const paths = new Set<string>();
    for (const [key, spec] of Object.entries(ASSETS)) {
      expect(spec.id).toBe(key);
      expect(paths.has(spec.path), `duplicate asset path ${spec.path}`).toBe(false);
      paths.add(spec.path);
      if ('fallbackId' in spec && spec.fallbackId) {
        expect(ASSETS[spec.fallbackId as keyof typeof ASSETS]).toBeDefined();
      }
      if (spec.ready) {
        const diskPath = join(process.cwd(), 'public', spec.path);
        expect(existsSync(diskPath), `ready asset ${key} missing on disk at ${diskPath}`).toBe(true);
      }
    }
    expect(getPendingFlowAssets()).toHaveLength(0);

    const storeGraphics = [
      'play-store-icon.png',
      'android-icon-foreground.png',
      'android-icon-background.png',
      'play-store-feature-graphic.png',
      'android-splash.png',
    ];
    for (const file of storeGraphics) {
      expect(existsSync(join(process.cwd(), 'store-assets', file)), `missing store-assets/${file}`).toBe(true);
    }
  });

  it('maps every Bofur pose and voice line cleanly', () => {
    const poses: BofurPose[] = ['idle', 'waving', 'happy', 'listening', 'thinking', 'try-again'];
    for (const pose of poses) {
      expect(ASSETS[POSE_ASSET_MAP[pose]]).toBeDefined();
    }
    for (const [id, line] of Object.entries(BOFUR_LINES)) {
      expect(line.id).toBe(id);
      expect(line.text.trim().length).toBeGreaterThan(0);
      expect(line.audioPath).toMatch(/^assets\/audio\/bofur\/.+\.mp3$/);
      expect(line.audioReady).toBe(true);
    }
  });

  it('resolves all Bofur utterances across all 6 worlds to single-take offline Voice E MP3 clips on disk (zero multi-clip stitching, zero orphans)', () => {
    const ids = new Set(PUCK_CLIPS.map((c) => c.id));
    expect(ids.size).toBe(PUCK_CLIPS.length);

    const audioDir = join(process.cwd(), 'public', 'assets', 'audio', 'bofur');
    const diskMp3s = readdirSync(audioDir).filter((f) => f.endsWith('.mp3'));
    expect(diskMp3s.length).toBe(PUCK_CLIPS.length);
    for (const f of diskMp3s) {
      expect(ids.has(f.slice(0, -4)), `orphan MP3 on disk: ${f}`).toBe(true);
    }

    for (const clip of PUCK_CLIPS) {
      const diskPath = join(process.cwd(), 'public', puckClipUrl(clip.id));
      expect(existsSync(diskPath), `missing Voice E clip on disk: ${diskPath}`).toBe(true);
      expect(statSync(diskPath).size, `Voice E clip too small: ${diskPath}`).toBeGreaterThanOrEqual(600);
    }

    // Every static BOFUR_LINES entry must resolve to 1 single clip
    for (const [lineId, entry] of Object.entries(BOFUR_LINES)) {
      const seq = resolvePuckClipSequence(entry.spoken ?? entry.text, lineId);
      expect(seq, `failed static line ${lineId}`).toHaveLength(1);
      expect(ids.has(seq![0])).toBe(true);
    }

    // Every runtime utterance across Home, Grown-Ups, and all 6 Worlds must resolve to 1 single clip (zero stitching!)
    const singleTakeChecks: Array<[string, string?]> = [
      ['Hi friend! Pick a planet and let’s explore!', 'home.hello'],
      ['Slow and clear voice is on!', 'gu-slow-on'],
      ['Normal voice speed is on!', 'gu-normal-on'],
      // Phonics
      ['This is the letter A! Tap the planet to hear it!', 'ph-intro-a'],
      ['Way to go! Beautiful big Z and little z!', 'ph-done-lesson-z'],
      ['Beautiful! Big M and little m!', 'ph-done-trace-m'],
      ['aa, as in apple!', 'ph-say-a'],
      ['guh, as in goat!', 'ph-say-g'],
      ['ih, as in insect!', 'ph-say-i'],
      ['lll, as in lion!', 'ph-say-l'],
      ['rrr, as in rabbit!', 'ph-say-r'],
      ['ah, as in octopus!', 'ph-say-o'],
      ['wuh, as in watermelon!', 'ph-say-w'],
      ['ks, at the end of box!', 'ph-say-x'],
      ['Cat!', 'ph-w-cat'],
      ['Bed!', 'ph-w-bed'],
      ['Fog!', 'ph-w-fog'],
      ['Cob!', 'ph-w-cob'],
      ['Spell cat! The cat says meow.', 'ph-spell-ask-cat'],
      ['Awesome! You spelled cat!', 'ph-spell-win-cat'],
      ['Let’s write Bofur! Start with B!', 'ph-tw-start-bofur'],
      ['Yay! You wrote Bofur!', 'ph-tw-win-bofur'],
      ['Let’s trace your special name!', 'ph-tw-custom-start'],
      ['Hooray! You wrote your whole name!', 'ph-tw-custom-win'],
      ['Pop the sound: aa!', 'ph-pop-ask-a'],
      ['Pop the sound: ah!', 'ph-pop-ask-o'],
      ['What starts cat?', 'ph-first-ask-cat'],
      // Counting
      ['Yes, 5!', 'cnt-win-5'],
      ['Yes, 14!', 'cnt-win-14'],
      ['Look for 3! Tap 3!'],
      ['Look for 12! Tap 12!', 'mk-tap-12'],
      ['Let’s make 5! How many spaceships are in the glowing red box?'],
      ['2 in the red box! Now how many are in the glowing blue box?'],
      ['Hooray! 3 and 2 make 5!'],
      ['Hooray! 7 and 3 make 10!'],
      ['There are 5 altogether! We see 2. How many are hiding behind the question mark?'],
      ['There are 10 altogether! We see 6. How many are hiding behind the question mark?'],
      ['We see 2, and altogether there are 5. How many are hiding?'],
      ['We see 6, and altogether there are 10. How many are hiding?'],
      ['Give me 5!', 'give-ask-5'],
      ['Thank you! That’s 5!', 'give-win-5'],
      ['I need a few more! Check my number!', 'give-need-more'],
      ['That’s a few too many! Take some out!', 'give-too-many'],
      ['Hop forward 3 stones!', 'hop-fwd-3'],
      ['Hop back 2 stones!', 'hop-back-2'],
      ['Yes! They are the exact same!', 'cnt-exact-same'],
      ['Yes! That side has more!', 'st-side-more'],
      ['Yes! That side has fewer!', 'st-side-fewer'],
      ['Use the plus buttons to match the target!', 'cnt-up-target-ask'],
      ['Hooray! You matched the number!', 'cnt-up-target-win'],
      // Space
      ['Mercury!', 'sp-name-mercury'],
      ['Yay! You built the whole solar system!', 'sp-built-solar'],
      ['Try a ring farther out!', 'sp-ring-farther'],
      ['Try a ring closer to the Sun!', 'sp-ring-closer'],
      ['Make it nighttime!', 'sp-make-night'],
      ['Make it daytime!', 'sp-make-day'],
      ['Look for giant sparkling icy rings!', 'sp-det-hint-saturn'],
      ['All sorted! Small rocky planets close in, giant planets far out!', 'sp-all-sorted'],
      ['Awesome! Smallest to biggest!', 'sp-line-up-win'],
      // Colours
      ['Lime Green!', 'col-lime-green'],
      ['Red and Yellow make Orange!', 'col-mix-orange'],
      ['Red and Blue make Purple!', 'col-mix-purple'],
      ['Yellow and Blue make Green!', 'col-mix-green'],
      ['Red and Green make Brown!', 'col-mix-brown'],
      ['Yellow and Green make Lime Green!', 'col-mix-lime-green'],
      ['Blue and Green make Teal!', 'col-mix-teal'],
      ['Yay! You matched the colour!', 'col-rgb-win'],
      // Shapes
      ['Triangle!', 'sh-name-triangle'],
      ['A triangle has 3 sides and 3 corners!', 'sh-hint-triangle'],
      ['Yes! That’s a triangle!', 'sh-det-win-triangle'],
      ['Build a triangle!', 'sh-sticks-ask-triangle'],
      ['Yay! A triangle has 3 sides and 3 corners!', 'sh-sticks-win-triangle'],
      ['Drag each shape into its matching spot!', 'sh-puzzle-intro'],
      ['Yay! You built the sailboat!', 'sh-puz-win-sailboat'],
      ['Will it roll, stack, or slide?', 'sh-roll-stack-slide'],
      ['Blocks can’t stack on a cone’s pointy top — try another button!', 'sh-roll-try-cone-stack'],
      ['Yes! Stamping a cylinder makes a circle!', 'sh-stamp-win-cylinder'],
      ['Yes! Stamping a rectangular prism makes a rectangle!', 'sh-stamp-win-cuboid'],
      ['Yes! Stamping a triangular prism makes a triangle!', 'sh-stamp-win-triangular-prism'],
      // Memory
      ['Zed!', 'ltr-z'],
      ['6!', 'num-6'],
      ['Heart!', 'sh-name-heart'],
    ];

    for (const ch of ALPHABET_ORDER) {
      singleTakeChecks.push([`${ch.toUpperCase()}!`, `ltr-${ch}`]);
      singleTakeChecks.push([`${PHONICS_LETTERS[ch].sound}!`, `ph-snd-${ch}`]);
      singleTakeChecks.push([`${PHONICS_LETTERS[ch].say}!`, `ph-say-${ch}`]);
      singleTakeChecks.push([PHONICS_LETTERS[ch].action, `ph-act-${ch}`]);
    }

    for (const [phrase, lineId] of singleTakeChecks) {
      const seq = resolvePuckClipSequence(phrase, lineId);
      expect(seq, `expected single Voice E clip for "${phrase}" (${lineId ?? 'exact'})`).toHaveLength(1);
      expect(ids.has(seq![0]), `unknown clip id ${seq![0]} for "${phrase}"`).toBe(true);
    }
  });

  it('provides 4 strictly ordered coarticulated cue timings and rounded Canadian short-o styles for all 52 Blend It CVC words', () => {
    const clipById = new Map(PUCK_CLIPS.map((c) => [c.id, c]));
    expect(Object.keys(PHONICS_BLEND_TIMINGS)).toHaveLength(PHONICS_WORDS.length);

    for (const w of PHONICS_WORDS) {
      const blendClip = clipById.get(`ph-blend-${w.word}`);
      expect(blendClip, `missing ph-blend-${w.word} in PUCK_CLIPS`).toBeDefined();
      expect(blendClip!.style).toBe(STYLE_BOFUR_BLEND);

      const timings = PHONICS_BLEND_TIMINGS[w.word];
      expect(timings, `missing PHONICS_BLEND_TIMINGS for ${w.word}`).toBeDefined();
      expect(timings).toHaveLength(4);

      let prevEnd = 0;
      timings.forEach(([start, end], idx) => {
        expect(start, `${w.word}[${idx}] start < prevEnd`).toBeGreaterThanOrEqual(prevEnd);
        expect(end, `${w.word}[${idx}] end <= start`).toBeGreaterThan(start);
        const dur = end - start;
        if (idx < 3) {
          expect(dur, `${w.word} phoneme[${idx}] dur=${dur}`).toBeGreaterThanOrEqual(0.04);
          expect(dur, `${w.word} phoneme[${idx}] dur=${dur}`).toBeLessThanOrEqual(1.1);
        } else {
          expect(dur, `${w.word} word[3] dur=${dur}`).toBeGreaterThanOrEqual(0.24);
          expect(dur, `${w.word} word[3] dur=${dur}`).toBeLessThanOrEqual(1.3);
        }
        prevEnd = end;
      });

      if (w.sounds[1] === 'o') {
        expect(clipById.get(`ph-w-${w.word}`)?.style).toBe(STYLE_BOFUR_ROUND_O);
        expect(clipById.get(`ph-first-ask-${w.word}`)?.style).toBe(STYLE_BOFUR_ROUND_O);
      }
    }
  });
});

describe('Touch-First Drag Hit-Testing (Pass 1)', () => {
  const mockTarget = (id: string, left: number, top: number, right: number, bottom: number, pad = 16): DropTarget => ({
    id,
    pad,
    el: {
      getBoundingClientRect: () => ({
        left,
        top,
        right,
        bottom,
        width: right - left,
        height: bottom - top,
        x: left,
        y: top,
        toJSON: () => ({}),
      }),
    } as unknown as Element,
  });

  it('prefers strict inside-rect hits over padded neighbours', () => {
    const leftBin = mockTarget('left', 0, 0, 100, 100, 24);
    const rightBin = mockTarget('right', 108, 0, 208, 100, 24);
    // Point at x=112 is strictly inside rightBin (108..208) AND inside leftBin's padded edge (<=124)
    expect(hitTestTargets(112, 50, [leftBin, rightBin])?.id).toBe('right');
  });

  it('picks nearest center when overlapping padded edges', () => {
    const binA = mockTarget('a', 0, 0, 100, 100, 24);
    const binB = mockTarget('b', 120, 0, 220, 100, 24);
    // Point at x=114 is in the 20px gap, padded by both, closer to binB (center 170 vs 50)
    expect(hitTestTargets(114, 50, [binA, binB])?.id).toBe('b');
    // Point at x=106 is closer to binA
    expect(hitTestTargets(106, 50, [binA, binB])?.id).toBe('a');
  });

  it('ignores hidden zero-size targets and honours touch extraPad', () => {
    const hidden = mockTarget('hidden', 50, 50, 50, 50, 30);
    const visible = mockTarget('visible', 100, 100, 180, 180, 10);
    expect(hitTestTargets(50, 50, [hidden, visible])).toBeNull();
    // 15px outside visible rect misses mouse (pad=10) but hits touch (pad=10 + extraPad=8)
    expect(hitTestTargets(85, 140, [visible], 0)).toBeNull();
    expect(hitTestTargets(85, 140, [visible], 8)?.id).toBe('visible');
  });
});

describe('Bofur Voice & Clarity (Pass 2)', () => {
  it('normalizes standalone Z/z to Canadian school standard zed and +N to plus N without altering normal words', () => {
    expect(normalizeSpokenText('Big Z and little z!')).toBe('Big zed and little zed!');
    expect(normalizeSpokenText('This is the letter Z!')).toBe('This is the Letter zed!');
    expect(normalizeSpokenText('zzz, as in zebra!')).toBe('zzz, as in zebra!');
    expect(normalizeSpokenText('Tap +1, +10, or +100!')).toBe('Tap plus 1, plus 10, or plus 100!');
  });

  it('keeps every BOFUR_LINES entry warm, non-punitive, legacy-free, and Canadian-spelled', () => {
    const banned = /\b(anya|wrong|incorrect|fail|failed|bad|error|todo|coming soon|color|colors|favorite|cozy|gray|woof-hoo|silly|good look|twinkle|space eyes)\b/i;
    for (const [id, entry] of Object.entries(BOFUR_LINES)) {
      expect(banned.test(entry.text), `banned/legacy word in ${id}: "${entry.text}"`).toBe(false);
      if (entry.spoken) {
        expect(banned.test(entry.spoken), `banned/legacy word in spoken ${id}: "${entry.spoken}"`).toBe(false);
      }
    }
    const wave1Banned = /\b(woof-hoo|silly|good look|twinkle|space eyes)\b/i;
    for (const clip of PUCK_CLIPS) {
      expect(wave1Banned.test(clip.spoken), `banned phrase in Puck clip ${clip.id}: "${clip.spoken}"`).toBe(false);
    }
  });
});
