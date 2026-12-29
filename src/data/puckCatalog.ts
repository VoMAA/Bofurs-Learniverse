/**
 * Complete Offline Voice E ("Bofur Peppy Explorer") Single-Take Voice Catalog.
 *
 * Architectural Guarantees:
 * 1. 100% Single-Take Clips (`resolvePuckClipSequence` always returns `[clipId]` of length 1).
 *    Zero runtime multi-clip Franken-stitching anywhere in the app.
 * 2. Unified `STYLE_BOFUR` puppy register across all single words, letters, numbers,
 *    phonemes, colours, planets, shapes, and new prompts so `gemini-3.8-flash-tts`
 *    never drops into a deep adult dictionary-narrator register.
 */
import { BOFUR_LINES } from './bofurVoice';
import { DRAW_PALETTE, PAINTS, RAINBOW_BANDS } from './coloursData';
import { ALPHABET_ORDER, DEFAULT_TRACE_WORDS, PHONICS_LETTERS, PHONICS_WORDS } from './phonicsData';
import { ROLL_SOLIDS, SHAPE_DEFS, SHAPE_PUZZLES, STAMP_SOLIDS } from './shapesData';
import { SPACE_PLANETS } from './spaceData';

export interface PuckClipSpec {
  id: string;
  /** Exact text sent to Gemini 3.8 Flash TTS (Voice E) */
  spoken: string;
  /** Tone/style direction for Gemini 3.8 speech_metadata */
  style: string;
  /** Normalized lookup keys that map directly to this clip */
  keys?: string[];
}

/**
 * Character-locked puppy register used across all single words, letters, numbers,
 * phonemes, colours, shapes, planets, and new concise prompts so Voice E never
 * shifts into an adult narrator register on short utterances.
 */
export const STYLE_BOFUR =
  'warm, cheerful, bright lively young male storybook puppy companion speaking clearly and gently to a 4-year-old child, consistent upbeat youthful puppy pitch, never deep or adult, speak only the exact written text with no laughing or extra sounds';

export const STYLE_BOFUR_ROUND_O =
  'warm, cheerful, bright lively young male storybook puppy companion speaking clearly to a 4-year-old child in Canadian English with a warm rounded short o vowel as in octopus and bought, never flat a as in map or tap, consistent upbeat youthful puppy pitch, speak only the exact written text with no extra words';

export const STYLE_BOFUR_BLEND =
  'warm, cheerful, clear young male storybook puppy phonics teacher sounding out three pure phonemes cleanly and then saying the blended word in Canadian English with a warm rounded short o vowel as in octopus, consistent bright youthful puppy pitch, speak only the exact written text with no extra words';

/** Preserved style strings for already ear-verified multi-word studio sentences */
const STYLE_CHEERFUL = 'warm, upbeat, playful, cheerful storybook puppy companion speaking clearly to a 4-year-old child';
const STYLE_EXCITED = 'joyful, excited, celebrating warmly with a 4-year-old child, upbeat storybook puppy voice';
const STYLE_GENTLE = 'warm, gentle, encouraging, patient storybook puppy voice reassuring a 4-year-old child';
const STYLE_CURIOUS = 'warm, curious, playful, inviting storybook puppy voice asking a fun question to a 4-year-old child';
const STYLE_CLEAR = 'warm, clear, crisp, cheerful children storybook voice enunciating clearly for a 4-year-old';

/**
 * Ear-tested phonetic cues for Gemini 3.8 Flash TTS when coarticulated with
 * `"as in <anchor word>!"` (`aah` -> short /æ/, `luh` -> bright prevocalic /l/,
 * `ruh` -> bright prevocalic /ɹ/, `aaw` -> short /ɒ/, `ksss` -> crisp /ks/).
 */
export const PHONEME_TTS_CUE: Readonly<Record<string, string>> = {
  a: 'æ',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  e: 'eh',
  f: 'fff',
  g: 'guh',
  h: 'huh',
  i: 'ih',
  j: 'juh',
  k: 'kuh',
  l: 'luh',
  m: 'mmm',
  n: 'nnn',
  o: 'aaw',
  p: 'puh',
  q: 'kwuh',
  r: 'ruh',
  s: 'sss',
  t: 'tuh',
  u: 'uh',
  v: 'vvv',
  w: 'wuh',
  x: 'ksss',
  y: 'yuh',
  z: 'zzz',
};

const PHONICS_ACTION_SPOKEN: Readonly<Record<string, string>> = {
  o: 'Wiggle eight arms like an octopus, aaw!',
  x: 'Open a surprise box, ksss!',
};

/**
 * Preserves the exact carrier anchor hashes for the 26 already-extracted pure
 * phonemes (`ph-snd-a..z.mp3`, mastered by `build_pure_phonemes.mjs` with the
 * `"as in <word>"` tail stripped out) so `generate-puck-voice.mjs` never
 * overwrites a pure isolated phoneme with a full sentence.
 */
const PURE_PHONEME_CARRIER_WORD: Readonly<Record<string, string>> = {
  e: 'egg',
  g: 'grapes',
  i: 'igloo',
  o: 'orange',
  w: 'whale',
};

/**
 * Normalize any spoken text into a canonical lookup key:
 * - strips emojis, quotes, smart punctuation, and extra whitespace
 * - normalizes standalone letter Z/z to Canadian school standard "zed" and +N to "plus N"
 */
export function normalizePhraseKey(raw: string): string {
  return raw
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '')
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ')
    .replace(/\+(\d+)/g, 'plus $1')
    .replace(/\bLetter\s+z\b/gi, 'letter zed')
    .replace(/(^|[\s,!.?'"’])z(?=[\s,!.?'"’]|$)/gi, '$1zed')
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function capFirst(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Exact list of every colour name nearestColourName() + PAINTS + DRAW_PALETTE + RAINBOW_BANDS can ever return */
export const ALL_COLOUR_NAMES: readonly string[] = Array.from(
  new Set([
    'Red', 'Dark Red', 'Maroon', 'Coral', 'Salmon',
    'Red Orange', 'Orange', 'Dark Orange', 'Light Orange', 'Peach', 'Gold', 'Amber',
    'Tan', 'Light Brown', 'Brown', 'Dark Brown',
    'Yellow', 'Light Yellow', 'Cream Yellow', 'Mustard', 'Olive Green', 'Dark Olive',
    'Yellow Green', 'Lime Green', 'Green', 'Light Green', 'Pale Green', 'Sage Green',
    'Soft Green', 'Forest Green', 'Dark Green', 'Deep Green', 'Emerald', 'Sea Green',
    'Mint', 'Light Mint', 'Light Teal', 'Aqua', 'Cyan', 'Turquoise', 'Teal', 'Dark Teal',
    'Pale Blue', 'Light Blue', 'Sky Blue', 'Blue', 'Royal Blue', 'Dark Blue', 'Navy Blue',
    'Slate Blue', 'Periwinkle',
    'Indigo', 'Violet', 'Purple', 'Soft Purple', 'Lavender', 'Light Purple', 'Dark Purple', 'Plum',
    'Magenta', 'Hot Pink', 'Pink', 'Light Pink', 'Pale Pink', 'Rose', 'Dark Pink',
    'Black', 'Dark Grey', 'Grey', 'Light Grey', 'White', 'Colour',
    ...PAINTS.map((p) => p.name),
    ...RAINBOW_BANDS.map((r) => r.name),
    ...DRAW_PALETTE.map((d) => d.name),
  ]),
);

const NUMBER_WORDS_0_20: readonly string[] = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
];

const POSE_STYLE: Record<string, string> = {
  happy: STYLE_EXCITED,
  'try-again': STYLE_GENTLE,
  thinking: STYLE_CURIOUS,
  listening: STYLE_CLEAR,
  waving: STYLE_CHEERFUL,
  idle: STYLE_CHEERFUL,
};

function buildCatalog(): PuckClipSpec[] {
  const clips: PuckClipSpec[] = [];
  const seenIds = new Set<string>();
  const add = (id: string, spoken: string, style = STYLE_BOFUR, extraKeys: string[] = []) => {
    if (seenIds.has(id)) return;
    seenIds.add(id);
    const keys = Array.from(
      new Set([normalizePhraseKey(spoken), ...extraKeys.map(normalizePhraseKey)].filter(Boolean)),
    );
    clips.push({ id, spoken, style, keys });
  };

  // 1. All static BOFUR_LINES
  for (const [lineId, entry] of Object.entries(BOFUR_LINES)) {
    const clipId = lineId.replace(/\./g, '-');
    const spoken = (entry.spoken ?? entry.text)
      .replace(/\bLetter\s+z\b/gi, 'Letter zed')
      .replace(/(^|[\s,!.?'"’])z(?=[\s,!.?'"’]|$)/gi, '$1zed')
      .replace(/\+(\d+)/g, 'plus $1');
    add(clipId, spoken, POSE_STYLE[entry.pose] ?? STYLE_CHEERFUL, [entry.text]);
  }

  // 2. Grown-Ups voice speed audition lines
  add('gu-slow-on', 'Slow and clear voice is on!', STYLE_CHEERFUL);
  add('gu-normal-on', 'Normal voice speed is on!', STYLE_CHEERFUL);

  // 3. Numbers 0–20 (locked to upbeat STYLE_BOFUR with exclamation)
  NUMBER_WORDS_0_20.forEach((word, n) => {
    add(`num-${n}`, `${word}!`, STYLE_BOFUR, [String(n), `${n}!`, word.toLowerCase()]);
  });

  // 4. Phonics: 26 letters (name, pure carrier phoneme, say, action, lesson, games) + 48 CVC words
  for (const ch of ALPHABET_ORDER) {
    const L = PHONICS_LETTERS[ch];
    const spokenName = ch === 'z' ? 'zed' : ch.toUpperCase();
    const ltrDisplay = ch === 'z' ? 'Zed!' : `${ch.toUpperCase()}!`;
    const cue = PHONEME_TTS_CUE[ch] ?? L.sound;
    const prep = ch === 'x' ? 'at the end of' : 'as in';
    const saySpoken = `${cue}, ${prep} ${L.wordSay}!`;
    const actSpoken = PHONICS_ACTION_SPOKEN[ch] ?? L.action;
    const pureCarrierWord = PURE_PHONEME_CARRIER_WORD[ch] ?? L.wordSay;

    add(`ltr-${ch}`, ltrDisplay, STYLE_BOFUR, [ch, ch.toUpperCase(), `${ch}!`, `${ch.toUpperCase()}!`]);
    // Pure phoneme extracted from carrier phrase "<cue>... as in <word>!" via build_pure_phonemes.mjs
    add(`ph-snd-${ch}`, `${cue}... as in ${pureCarrierWord}!`, STYLE_BOFUR, [L.sound, `${L.sound}!`]);
    add(`ph-say-${ch}`, saySpoken, STYLE_BOFUR, [L.say, `${L.say}!`]);
    add(`ph-act-${ch}`, actSpoken, STYLE_BOFUR, [L.action]);
    add(`ph-pop-ask-${ch}`, `Pop the sound: ${cue}, ${prep} ${L.wordSay}!`, STYLE_BOFUR, [
      `Pop the sound: ${L.sound}!`,
      `Pop the sound: ${L.say}!`,
    ]);

    // Preserved whole-sentence lesson & tracing completions
    add(
      `ph-intro-${ch}`,
      `This is the letter ${spokenName}! Tap the planet to hear it!`,
      STYLE_CHEERFUL,
      [`This is the letter ${ch.toUpperCase()}! Tap the planet to hear it!`],
    );
    add(
      `ph-done-lesson-${ch}`,
      `Way to go! Beautiful big ${spokenName} and little ${spokenName}!`,
      STYLE_EXCITED,
      [`Way to go! Beautiful big ${ch.toUpperCase()} and little ${ch}!`],
    );
    add(
      `ph-done-trace-${ch}`,
      `Beautiful! Big ${spokenName} and little ${spokenName}!`,
      STYLE_EXCITED,
      [`Beautiful! Big ${ch.toUpperCase()} and little ${ch}!`],
    );
  }

  const BLEND_ONSET_CUE: Readonly<Record<string, string>> = {
    b: 'bə', c: 'k', d: 'də', f: 'fff', h: 'h', j: 'dʒə', k: 'k', l: 'lll',
    m: 'mmm', n: 'nnn', p: 'p', r: 'rrr', s: 'sss', t: 't', v: 'vvv', w: 'wə', y: 'yə', z: 'zzz',
  };
  const BLEND_VOWEL_CUE: Readonly<Record<string, string>> = {
    a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɒ', u: 'ʌ',
  };
  const BLEND_CODA_CUE: Readonly<Record<string, string>> = {
    b: 'b', d: 'd', g: 'g', k: 'k', m: 'mmm', n: 'nnn', p: 'p', s: 'sss', t: 't',
  };

  for (const w of PHONICS_WORDS) {
    const wordStyle = w.sounds[1] === 'o' ? STYLE_BOFUR_ROUND_O : STYLE_BOFUR;
    add(`ph-w-${w.word}`, `${capFirst(w.word)}!`, wordStyle, [w.word, `${w.word}!`]);
    add(`ph-first-ask-${w.word}`, `What starts ${w.word}?`, wordStyle, [
      `What sound starts ${w.word}?`,
      `What sound does ${w.word} start with?`,
    ]);
    const [s0, s1, s2] = w.sounds;
    const blendSpoken = `${BLEND_ONSET_CUE[s0] ?? s0}... ${BLEND_VOWEL_CUE[s1] ?? s1}... ${BLEND_CODA_CUE[s2] ?? s2}... ${capFirst(w.word)}!`;
    add(`ph-blend-${w.word}`, blendSpoken, STYLE_BOFUR_BLEND);
    // Preserved whole-sentence Spell It clips
    add(`ph-spell-ask-${w.word}`, `Spell ${w.word}! ${w.hint}`, STYLE_CLEAR);
    add(`ph-spell-win-${w.word}`, `Awesome! You spelled ${w.word}!`, STYLE_EXCITED);
  }

  for (const tw of DEFAULT_TRACE_WORDS) {
    add(
      `ph-tw-start-${slug(tw)}`,
      `Let’s write ${tw}! Start with ${tw[0].toUpperCase()}!`,
      STYLE_CHEERFUL,
      [`Let’s write ${tw}! Start with ${tw[0]}!`],
    );
    add(`ph-tw-win-${slug(tw)}`, `Yay! You wrote ${tw}!`, STYLE_EXCITED);
  }
  add('ph-tw-custom-start', 'Let’s trace your special name!', STYLE_BOFUR);
  add('ph-tw-custom-win', 'Hooray! You wrote your whole name!', STYLE_BOFUR);

  // 5. Counting: whole-sentence wins, prompts, Make 5/10, Give Bofur, Number Hop, Compare, Count Up
  for (let n = 1; n <= 20; n++) {
    add(`cnt-win-${n}`, `Yes, ${n}!`, STYLE_BOFUR);
  }
  for (let n = 1; n <= 9; n++) {
    add(`mk-blue-${n}`, `${n} in the red box! Now how many are in the glowing blue box?`, STYLE_CURIOUS);
    add(`mk-tap-${n}`, `Look for ${n}! Tap ${n}!`, STYLE_GENTLE);
  }
  for (let n = 10; n <= 20; n++) {
    add(`mk-tap-${n}`, `Look for ${n}! Tap ${n}!`, STYLE_BOFUR);
  }
  for (const total of [5, 10]) {
    for (const plural of ['moons', 'rockets', 'stars', 'spaceships']) {
      add(
        `mk-start-${total}-${plural}`,
        `Let’s make ${total}! How many ${plural} are in the glowing red box?`,
        STYLE_CURIOUS,
      );
    }
    for (let a = 1; a < total; a++) {
      const b = total - a;
      add(`mk-win-${total}-${a}-${b}`, `Hooray! ${a} and ${b} make ${total}!`, STYLE_EXCITED);
      add(
        `mk-hide-${total}-${a}`,
        `There are ${total} altogether! We see ${a}. How many are hiding behind the question mark?`,
        STYLE_CURIOUS,
      );
      add(
        `mk-recap-${total}-${a}`,
        `We see ${a}, and altogether there are ${total}. How many are hiding?`,
        STYLE_CURIOUS,
      );
    }
  }
  for (let n = 2; n <= 16; n++) {
    add(`give-ask-${n}`, `Give me ${n}!`, STYLE_BOFUR);
    add(`give-win-${n}`, `Thank you! That’s ${n}!`, STYLE_BOFUR);
  }
  add('give-need-more', 'I need a few more! Check my number!', STYLE_BOFUR);
  add('give-too-many', 'That’s a few too many! Take some out!', STYLE_BOFUR);
  for (const h of [2, 3, 4]) {
    add(`hop-fwd-${h}`, `Hop forward ${h} stones!`, STYLE_BOFUR);
    add(`hop-back-${h}`, `Hop back ${h} stones!`, STYLE_BOFUR);
  }
  add('cnt-exact-same', 'Yes! They are the exact same!', STYLE_BOFUR);
  add('st-side-more', 'Yes! That side has more!', STYLE_EXCITED);
  add('st-side-fewer', 'Yes! That side has fewer!', STYLE_EXCITED);
  add('cnt-up-target-ask', 'Use the plus buttons to match the target!', STYLE_BOFUR);
  add('cnt-up-target-win', 'Hooray! You matched the number!', STYLE_BOFUR);

  // 6. Space: 8 planets (name, fact, clue, detective hint) + activity lines
  for (const p of SPACE_PLANETS) {
    add(`sp-name-${p.id}`, `${p.name}!`, STYLE_BOFUR, [p.name]);
    add(`sp-fact-${p.id}`, p.fact, STYLE_CHEERFUL);
    add(`sp-clue-${p.id}`, p.clue, STYLE_CURIOUS);
    add(`sp-det-hint-${p.id}`, `Look for ${p.trait}!`, STYLE_BOFUR);
  }
  add('sp-built-solar', 'Yay! You built the whole solar system!', STYLE_EXCITED);
  add('sp-ring-farther', 'Try a ring farther out!', STYLE_GENTLE);
  add('sp-ring-closer', 'Try a ring closer to the Sun!', STYLE_GENTLE);
  add('sp-make-night', 'Make it nighttime!', STYLE_BOFUR);
  add('sp-make-day', 'Make it daytime!', STYLE_BOFUR);
  add('sp-night-win', 'Nighttime! The Sun is shining on the other side of Earth!', STYLE_EXCITED);
  add('sp-day-win', 'Daytime! The warm Sun is shining on our house!', STYLE_EXCITED);
  add('sp-all-sorted', 'All sorted! Small rocky planets close in, giant planets far out!', STYLE_EXCITED);
  add('sp-rocky-or-giant', 'Rocky or giant? Drag it or tap its home!', STYLE_CURIOUS);
  add('sp-smallest-first', 'Smallest first!', STYLE_GENTLE);
  add('sp-line-up-prompt', 'Line them up from smallest to biggest!', STYLE_CURIOUS);
  add('sp-line-up-win', 'Awesome! Smallest to biggest!', STYLE_BOFUR);
  add('sp-tap-biggest', 'Tap the BIGGEST planet!', STYLE_CURIOUS);
  add('sp-tap-smallest', 'Tap the SMALLEST planet!', STYLE_CURIOUS);

  // 7. Colours: all 72 colour names + 6 two-paint mix outcomes + RGB match celebration
  for (const col of ALL_COLOUR_NAMES) {
    add(`col-${slug(col)}`, `${col}!`, STYLE_BOFUR, [col]);
  }
  add('col-mix-orange', 'Red and Yellow make Orange!', STYLE_BOFUR, [
    'Yellow and Red make Orange!',
    'Yay! Red and Yellow make Orange!',
  ]);
  add('col-mix-purple', 'Red and Blue make Purple!', STYLE_BOFUR, [
    'Blue and Red make Purple!',
    'Yay! Red and Blue make Purple!',
  ]);
  add('col-mix-green', 'Yellow and Blue make Green!', STYLE_BOFUR, [
    'Blue and Yellow make Green!',
    'Yay! Yellow and Blue make Green!',
  ]);
  add('col-mix-brown', 'Red and Green make Brown!', STYLE_BOFUR, [
    'Green and Red make Brown!',
    'Yay! Red and Green make Brown!',
  ]);
  add('col-mix-lime-green', 'Yellow and Green make Lime Green!', STYLE_BOFUR, [
    'Green and Yellow make Lime Green!',
    'Yay! Yellow and Green make Lime Green!',
  ]);
  add('col-mix-teal', 'Blue and Green make Teal!', STYLE_BOFUR, [
    'Green and Blue make Teal!',
    'Yay! Blue and Green make Teal!',
  ]);
  add('col-rgb-win', 'Yay! You matched the colour!', STYLE_BOFUR);

  // 8. Shapes: 2D shape names, sort hints, detective wins, sticks, puzzles, 3D solids & stamps
  for (const [kind, def] of Object.entries(SHAPE_DEFS)) {
    add(`sh-name-${kind}`, `${capFirst(def.name)}!`, STYLE_BOFUR, [def.name]);
  }
  add('sh-hint-circle', 'A circle is curvy all the way round!', STYLE_BOFUR);
  add('sh-hint-triangle', 'A triangle has 3 sides and 3 corners!', STYLE_BOFUR);
  add('sh-hint-square', 'A square has 4 equal sides and 4 corners!', STYLE_BOFUR);
  add('sh-hint-rectangle', 'A rectangle has 2 long sides, 2 short sides, and 4 corners!', STYLE_BOFUR);
  add('sh-what-shape', 'What shape is it?', STYLE_CURIOUS);
  add('sh-det-win-triangle', 'Yes! That’s a triangle!', STYLE_BOFUR);
  add('sh-det-win-square', 'Yes! That’s a square!', STYLE_BOFUR);
  add('sh-det-win-rectangle', 'Yes! That’s a rectangle!', STYLE_BOFUR);
  add('sh-det-diff-square', 'Close! Both have 4 sides, and this square has 4 equal sides!', STYLE_GENTLE);
  add('sh-det-diff-rectangle', 'Close! Both have 4 sides, and this rectangle has 2 long sides and 2 short sides!', STYLE_GENTLE);
  for (const kind of ['triangle', 'square', 'rectangle'] as const) {
    const d = SHAPE_DEFS[kind];
    add(`sh-sticks-ask-${kind}`, `Build a ${d.name}!`, STYLE_BOFUR);
    add(
      `sh-sticks-win-${kind}`,
      `Yay! A ${d.name} has ${d.straight} sides and ${d.corners} corners!`,
      STYLE_BOFUR,
    );
  }
  add('sh-puzzle-intro', 'Drag each shape into its matching spot!', STYLE_BOFUR);
  for (const puz of SHAPE_PUZZLES) {
    add(`sh-puz-win-${slug(puz.name)}`, `Yay! You built the ${puz.name}!`, STYLE_BOFUR);
  }
  add('sh-roll-stack-slide', 'Will it roll, stack, or slide?', STYLE_CURIOUS);
  add('sh-roll-try-flat', 'Flat faces stack and slide — try another button!', STYLE_GENTLE);
  add('sh-roll-try-sphere-slide', 'A sphere has no flat face to slide on — try another button!', STYLE_GENTLE);
  add('sh-roll-try-sphere-stack', 'A sphere is curved all over, so it can’t stack — try another button!', STYLE_GENTLE);
  add('sh-roll-try-cone-stack', 'Blocks can’t stack on a cone’s pointy top — try another button!', STYLE_GENTLE);
  for (const [solidId, spec] of Object.entries(ROLL_SOLIDS)) {
    add(`sh-why-${solidId}`, spec.why, STYLE_CHEERFUL);
  }
  for (const st of STAMP_SOLIDS) {
    add(
      `sh-stamp-win-${slug(st.solid)}`,
      `Yes! Stamping a ${st.label} makes a ${st.face}!`,
      STYLE_BOFUR,
    );
  }

  return clips;
}

export const PUCK_CLIPS: readonly PuckClipSpec[] = buildCatalog();

const CLIP_ID_SET = new Set<string>(PUCK_CLIPS.map((c) => c.id));
const EXACT_KEY_MAP = new Map<string, string>();
for (const clip of PUCK_CLIPS) {
  for (const k of clip.keys ?? []) {
    if (!EXACT_KEY_MAP.has(k)) EXACT_KEY_MAP.set(k, clip.id);
  }
}

export function puckClipUrl(clipId: string): string {
  return `assets/audio/bofur/${clipId}.mp3`;
}

/**
 * Resolve any Bofur utterance to a SINGLE pre-synthesized offline Voice E `.mp3` clip ID (`[id]`).
 * Never stitches multiple clips together at runtime.
 */
export function resolvePuckClipSequence(rawText: string, lineId?: string): string[] | null {
  if (lineId) {
    if (CLIP_ID_SET.has(lineId)) return [lineId];
    const staticId = lineId.replace(/\./g, '-');
    if (CLIP_ID_SET.has(staticId)) return [staticId];
  }

  const trimmed = rawText
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '')
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  if (!trimmed) return null;

  const exact = EXACT_KEY_MAP.get(normalizePhraseKey(trimmed));
  if (exact) return [exact];

  return null;
}
