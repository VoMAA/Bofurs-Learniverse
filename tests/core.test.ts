import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ASSETS, getPendingFlowAssets } from '../src/data/assets';
import { BOFUR_LINES, POSE_ASSET_MAP, type BofurPose } from '../src/data/bofurVoice';
import { PUCK_CLIPS, puckClipUrl, resolvePuckClipSequence } from '../src/data/puckCatalog';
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
  mixPaints,
  mixPaintsNamed,
  nearestColourName,
  PAINTS,
  RGB_PRESETS,
  RGB_TARGETS,
  type RgbTuple,
} from '../src/data/coloursData';
import { evaluateStrokeStats, guideCells } from '../src/worlds/phonics/Tracer';
import { parseHash, formatRoute } from '../src/core/router';
import { hitTestTargets, type DropTarget } from '../src/core/drag';
import { normalizeSpokenText } from '../src/core/audio';
import { sanitizeTraceName, storage } from '../src/core/storage';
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
    expect(PHONICS_LETTERS.o.sound).toBe('aw');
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

    // Leaving a >3-point gap in the middle rejects completion even with high overall coverage
    const gappedCovered = new Uint8Array(first.length).fill(1);
    const mid = Math.floor(first.length / 2);
    for (let i = mid - 2; i <= mid + 2 && i < first.length; i++) gappedCovered[i] = 0;
    const gapStats = evaluateStrokeStats(span, first, gappedCovered);
    expect(gapStats.maxGap).toBeGreaterThan(3);
    expect(gapStats.done).toBe(false);
  });
});

describe('RYB 2-Paint Mixing & Perceptual OKLab Colour Naming', () => {
  const byName = (name: string) => {
    const p = PAINTS.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!p) throw new Error(`Missing paint ${name}`);
    return p;
  };

  it('provides focused palettes for Mix (4), Draw (12), Colouring Pages (8), RGB presets (16) and targets (20)', () => {
    expect(PAINTS).toHaveLength(4);
    expect(PAINTS.map((p) => p.name)).toEqual(['Red', 'Yellow', 'Blue', 'Green']);
    expect(DRAW_PALETTE).toHaveLength(12);
    expect(COLOURING_PAGES).toHaveLength(8);
    expect(RGB_PRESETS).toHaveLength(16);
    expect(RGB_PRESETS).toContainEqual([0, 0, 0]);
    expect(RGB_PRESETS).toContainEqual([255, 255, 255]);
    expect(RGB_TARGETS).toHaveLength(20);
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

    // Tricky non-green pastels & darks must also keep their hue
    expect(nearestColourName([195, 220, 255])).toMatch(/Blue/);
    expect(nearestColourName([210, 185, 250])).toMatch(/Lavender|Purple/);
    expect(nearestColourName([255, 205, 220])).toMatch(/Pink/);
    expect(nearestColourName([255, 210, 170])).toMatch(/Peach|Orange|Tan/);
    expect(nearestColourName([18, 30, 96])).toMatch(/Blue/);
    expect(nearestColourName([95, 18, 28])).toMatch(/Red|Maroon/);
    expect(nearestColourName([0, 255, 255])).toMatch(/Cyan|Aqua/);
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

describe('Router, Parental Gate, Storage & Utilities', () => {
  it('parses and formats SPA hash routes cleanly', () => {
    expect(parseHash('')).toEqual({ world: 'home', view: 'hub' });
    expect(parseHash('#home')).toEqual({ world: 'home', view: 'hub' });
    expect(parseHash('#phonics/letter/m')).toEqual({ world: 'phonics', view: 'letter', param: 'm' });
    expect(parseHash('#unknown/foo')).toEqual({ world: 'home', view: 'foo', param: undefined });
    expect(formatRoute({ world: 'counting', view: 'hub' })).toBe('#counting');
    expect(formatRoute({ world: 'counting', view: 'hop', param: 'compare' })).toBe('#counting/hop/compare');
  });

  it('generates adult-level multiplication parental gate with 4 unique choices', () => {
    for (let i = 0; i < 20; i++) {
      const g = makeMultiplicationGate();
      expect(g.a).toBeGreaterThanOrEqual(4);
      expect(g.b).toBeGreaterThanOrEqual(4);
      expect(g.answer).toBe(g.a * g.b);
      expect(g.choices).toHaveLength(4);
      expect(new Set(g.choices).size).toBe(4);
      expect(g.choices).toContain(g.answer);
    }
  });

  it('stores voice speed, calm mode, and caps offline My Art Shelf at 6 items', () => {
    storage.setVoiceSpeed('normal');
    expect(storage.getVoiceSpeed()).toBe('normal');
    storage.setVoiceSpeed('slow');
    expect(storage.getVoiceSpeed()).toBe('slow');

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
  });

  it('sanitizes optional custom trace names safely up to 14 letters', () => {
    expect(sanitizeTraceName('  sam! 123 ')).toBe('Sam');
    expect(sanitizeTraceName('  christopher ')).toBe('Christopher');
    expect(sanitizeTraceName('bofur-the-super-pup')).toBe('Bofurthesuperp');
    expect(sanitizeTraceName('12345')).toBe('');
  });

  it('converts numbers 0–20 to friendly words', () => {
    expect(numberToWords(0)).toBe('zero');
    expect(numberToWords(7)).toBe('seven');
    expect(numberToWords(14)).toBe('fourteen');
    expect(numberToWords(20)).toBe('twenty');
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

  it('resolves static and dynamic Bofur utterances across all 6 worlds to offline Voice E MP3 clips on disk', () => {
    const ids = new Set(PUCK_CLIPS.map((c) => c.id));
    expect(ids.size).toBe(PUCK_CLIPS.length);

    for (const clip of PUCK_CLIPS) {
      const diskPath = join(process.cwd(), 'public', puckClipUrl(clip.id));
      expect(existsSync(diskPath), `missing Voice E clip on disk: ${diskPath}`).toBe(true);
      expect(statSync(diskPath).size, `Voice E clip too small: ${diskPath}`).toBeGreaterThanOrEqual(600);
    }

    const dynamicChecks: Array<[string, string?]> = [
      ['Woof! Hi friend! Pick a planet and let’s explore!', 'home.hello'],
      ['Slow and clear voice is on!'],
      ['Normal voice speed is on!'],
      ['Calm mode is on! Everything floats nice and still.'],
      ['Playful floating animations are back on!'],
      ['Cleared custom tracing name!'],
      ['Awesome big S! Now trace little s beside it!'],
      ['Great little a! Now big A!'],
      ['Way to go! Beautiful big Z and little z!'],
      ['That’s A. Listen for sss!'],
      ['Yay! You read it: cat! The cat says meow.'],
      ['Spell cat! The cat says meow.'],
      ['Awesome! You spelled cat!'],
      ['Yay! You wrote cat!'],
      ['Yay! You popped A — ah!'],
      ['Yay! 5! The last number tells how many!'],
      ['Awesome space eyes! It was 4!'],
      ['Hooray! 3 and 2 make 5!'],
      ['Yay! 2 and 3 make 5!'],
      ['There are 5 stars altogether! We see 2. How many are hiding behind the question mark?'],
      ['That’s 3! I need 2 more to make 5!'],
      ['That’s 7! Take 2 back out to make 5!'],
      ['Yay! You landed right on 5!'],
      ['Start on 3 and hop forward 2 stones! Where do we land?'],
      ['Start on 5 and hop back 1 stone! Where do we land?'],
      ['Can you get to 25? Tap +100, +10, +5, and +1!'],
      ['10 ones make a ten! Now it’s thirty!'],
      ['10 tens make a hundred! Now it’s one hundred!'],
      ['10 ones make a ten, and 10 tens make a hundred! one hundred!'],
      ['Yay! You made three hundred forty seven!'],
      ['Yay! You built the whole solar system!'],
      ['Saturn! With giant sparkling rings made of ice and rock! You won a rocket for your Space Station!'],
      ['Mercury is small and rocky!'],
      ['Jupiter is a giant ball of gas and ice!'],
      ['You lined them up: Mercury, Venus, and big Jupiter!'],
      ['Yay! Red and Yellow make Orange!'],
      ['Blue! Pick one more paint to mix!'],
      ['Yay! You matched Lime Green! Tap New Colour for another!'],
      ['Colour the rocket!'],
      ['DRAW!'],
      ['Yay! You built a triangle!'],
      ['Yay! You built the sailboat!'],
      ['Drag each piece into the sailboat!'],
      ['Yes! Stamping it makes a circle!'],
      ['Big A, ah! Find its match!'],
      ['Yay! You matched 3 dots!'],
      ['2 in the red box! Now how many are in the glowing blue box?'],
      ['That is 3. Tap 3!'],
      ['Pop the sound: aw, as in orange!'],
      ['Letter O, aw! Find its match!'],
      ['Letter Z, zzz! Find its match!'],
      ['Yay! You matched letter Z!'],
      ['Added Sam to Phonics Tracing!'],
      ['Added Christopher to Phonics Tracing!'],
      ['Let’s write Christopher! Start with C!'],
      ['Yay! You wrote Christopher!'],
      ['Yay! You wrote Alexandria!'],
    ];

    for (const ch of ALPHABET_ORDER) {
      const upper = ch.toUpperCase();
      dynamicChecks.push([`Letter ${upper}, ${PHONICS_LETTERS[ch].sound}! Find its match!`]);
      dynamicChecks.push([`Yay! You matched letter ${upper}!`]);
    }

    for (const [phrase, lineId] of dynamicChecks) {
      const seq = resolvePuckClipSequence(phrase, lineId);
      expect(seq, `failed to resolve Voice E clip sequence for "${phrase}"`).not.toBeNull();
      expect(seq!.length).toBeGreaterThan(0);
      for (const cid of seq!) {
        expect(ids.has(cid), `unknown clip id ${cid} for "${phrase}"`).toBe(true);
      }
    }

    // Whole-sentence Phonics & Make 5/10 lines must resolve to 1 single clip (zero stitched seams)
    const singleClipChecks = [
      'Awesome big S! Now trace little s beside it!',
      'Great little a! Now big A!',
      'Way to go! Beautiful big Z and little z!',
      'Yay! You read it: cat! The cat says meow.',
      'Spell cat! The cat says meow.',
      'Awesome! You spelled cat!',
      'Let’s write Bofur! Start with B!',
      'Yay! You wrote Bofur!',
      'Let’s make 5! How many spaceships are in the glowing red box?',
      'Hooray! 3 and 2 make 5!',
      'There are 5 altogether! We see 2. How many are hiding behind the question mark?',
      'We see 2, and altogether there are 5. How many are hiding?',
      '2 in the red box! Now how many are in the glowing blue box?',
      'That is 3. Tap 3!',
      'Hooray! 7 and 3 make 10!',
      'There are 10 altogether! We see 6. How many are hiding behind the question mark?',
      'We see 6, and altogether there are 10. How many are hiding?',
    ];
    for (const phrase of singleClipChecks) {
      const seq = resolvePuckClipSequence(phrase);
      expect(seq, `expected single whole-sentence clip for "${phrase}"`).toHaveLength(1);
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
  it('normalizes standalone Z/z to zee and +N to plus N without altering normal words', () => {
    expect(normalizeSpokenText('Big Z and little z!')).toBe('Big zee and little zee!');
    expect(normalizeSpokenText('This is the letter Z!')).toBe('This is the Letter zee!');
    expect(normalizeSpokenText('zzz, as in zebra!')).toBe('zzz, as in zebra!');
    expect(normalizeSpokenText('Tap +1, +10, or +100!')).toBe('Tap plus 1, plus 10, or plus 100!');
  });

  it('keeps every BOFUR_LINES entry warm, non-punitive, legacy-free, and Canadian-spelled', () => {
    const banned = /\b(anya|wrong|incorrect|fail|failed|bad|error|todo|coming soon|color|colors|favorite|cozy|gray|woof-hoo|silly|good look|twinkle)\b/i;
    for (const [id, entry] of Object.entries(BOFUR_LINES)) {
      expect(banned.test(entry.text), `banned/legacy word in ${id}: "${entry.text}"`).toBe(false);
      if (entry.spoken) {
        expect(banned.test(entry.spoken), `banned/legacy word in spoken ${id}: "${entry.spoken}"`).toBe(false);
      }
    }
    const wave1Banned = /\b(woof-hoo|silly|good look|twinkle)\b/i;
    for (const clip of PUCK_CLIPS) {
      expect(wave1Banned.test(clip.spoken), `banned phrase in Puck clip ${clip.id}: "${clip.spoken}"`).toBe(false);
    }
  });
});
