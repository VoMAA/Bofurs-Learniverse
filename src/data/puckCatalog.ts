/**
 * Complete Offline Google Flow "Puck" Voice Catalog & Gapless Phrase Resolver.
 *
 * Every static line in `BOFUR_LINES` AND every dynamic sentence Bofur speaks
 * across all 6 worlds + Home + Grown-Ups maps cleanly to pre-synthesized
 * offline `.mp3` clips rendered in Google's official "Puck" voice (`gemini-3.8-flash-tts`).
 */
import { BOFUR_LINES } from './bofurVoice';
import { COLOUR_TEMPLATES, DRAW_PALETTE, PAINTS, RAINBOW_BANDS } from './coloursData';
import { ALPHABET_ORDER, DEFAULT_TRACE_WORDS, PHONICS_LETTERS, PHONICS_WORDS } from './phonicsData';
import { CITY_PIECES, ROLL_SOLIDS, SHAPE_DEFS, SHAPE_PUZZLES, SPOT_PROMPTS } from './shapesData';
import { MOON_PHASES, SPACE_PLANETS, SPOT_OBJECTS, STATION_TREASURES } from './spaceData';

export interface PuckClipSpec {
  id: string;
  /** Exact text sent to Gemini 3.8 Flash TTS (Puck voice) */
  spoken: string;
  /** Tone/style direction for Gemini 3.8 speech_metadata */
  style: string;
  /** Normalized lookup keys that map directly to this clip */
  keys?: string[];
}

const STYLE_CHEERFUL = 'warm, upbeat, playful, cheerful storybook puppy companion speaking clearly to a 4-year-old child';
const STYLE_EXCITED = 'joyful, excited, celebrating warmly with a 4-year-old child, upbeat storybook puppy voice';
const STYLE_GENTLE = 'warm, gentle, encouraging, patient storybook puppy voice reassuring a 4-year-old child';
const STYLE_CURIOUS = 'warm, curious, playful, inviting storybook puppy voice asking a fun question to a 4-year-old child';
const STYLE_CLEAR = 'warm, clear, crisp, cheerful children storybook voice enunciating clearly for a 4-year-old';

/**
 * Normalize any spoken text into a canonical lookup key:
 * - strips emojis, quotes, smart punctuation, and extra whitespace
 * - normalizes standalone letter Z/z to "zee" and +N to "plus N"
 */
export function normalizePhraseKey(raw: string): string {
  return raw
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '')
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ')
    .replace(/\+(\d+)/g, 'plus $1')
    .replace(/\bLetter\s+z\b/gi, 'letter zee')
    .replace(/(^|[\s,!.?'"’])z(?=[\s,!.?'"’]|$)/gi, '$1zee')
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
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
];
const TENS_WORDS: ReadonlyArray<[number, string]> = [
  [30, 'thirty'], [40, 'forty'], [50, 'fifty'], [60, 'sixty'], [70, 'seventy'], [80, 'eighty'], [90, 'ninety'],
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
  const add = (id: string, spoken: string, style = STYLE_CHEERFUL, extraKeys: string[] = []) => {
    if (seenIds.has(id)) return;
    seenIds.add(id);
    const keys = Array.from(new Set([normalizePhraseKey(spoken), ...extraKeys.map(normalizePhraseKey)].filter(Boolean)));
    clips.push({ id, spoken, style, keys });
  };

  // 1. All static BOFUR_LINES
  for (const [lineId, entry] of Object.entries(BOFUR_LINES)) {
    const clipId = lineId.replace(/\./g, '-');
    const spoken = (entry.spoken ?? entry.text)
      .replace(/\bLetter\s+z\b/gi, 'Letter zee')
      .replace(/(^|[\s,!.?'"’])z(?=[\s,!.?'"’]|$)/gi, '$1zee')
      .replace(/\+(\d+)/g, 'plus $1');
    add(clipId, spoken, POSE_STYLE[entry.pose] ?? STYLE_CHEERFUL, [entry.text]);
  }

  // 2. Grown-Ups & Global extra full lines
  add('gu-slow-on', 'Slow and clear voice is on!', STYLE_CHEERFUL);
  add('gu-normal-on', 'Normal voice speed is on!', STYLE_CHEERFUL);
  add('gu-calm-on', 'Calm mode is on! Everything floats nice and still.', STYLE_GENTLE);
  add('gu-calm-off', 'Playful floating animations are back on!', STYLE_CHEERFUL);
  add('gu-name-cleared', 'Cleared custom tracing name!', STYLE_CHEERFUL);
  add('st-added', 'Added', STYLE_CHEERFUL);
  add('st-to-phonics-tracing', 'to Phonics Tracing!', STYLE_CHEERFUL);

  // 3. Numbers 0–20, 30–90, hundred
  NUMBER_WORDS_0_20.forEach((word, n) => {
    add(`num-${n}`, word, STYLE_CLEAR, [String(n), `${n}!`, `${word}!`]);
  });
  for (const [val, word] of TENS_WORDS) {
    add(`num-${val}`, word, STYLE_CLEAR, [String(val), `${val}!`, `${word}!`]);
  }
  add('num-hundred', 'hundred', STYLE_CLEAR);

  // 4. Phonics: 26 letters (name, sound, say, action) + 48 CVC words (word, hint) + default trace words
  const STYLE_LETTER = 'single spoken English alphabet letter name, crisp, bright, cheerful storybook voice for a 4-year-old';
  const STYLE_PHONEME = 'single crisp spoken phonics phoneme sound (pronounce the sound itself, never spell the letters), warm cheerful teacher for a 4-year-old';
  for (const ch of ALPHABET_ORDER) {
    const L = PHONICS_LETTERS[ch];
    const spokenName = ch === 'z' ? 'zee' : ch.toUpperCase();
    add(`ltr-${ch}`, spokenName, STYLE_LETTER, [ch, ch.toUpperCase(), `${ch}!`, `${ch.toUpperCase()}!`]);
    add(`ph-snd-${ch}`, L.sound, STYLE_PHONEME, [`${L.sound}!`]);
    add(`ph-say-${ch}`, L.say, STYLE_CLEAR, [`${L.say}!`]);
    add(`ph-act-${ch}`, L.action, STYLE_CHEERFUL);
  }
  for (const w of PHONICS_WORDS) {
    add(`ph-w-${w.word}`, w.word, STYLE_CLEAR, [`${w.word}!`]);
    add(`ph-h-${w.word}`, w.hint, STYLE_CHEERFUL);
  }
  for (const tw of DEFAULT_TRACE_WORDS) {
    add(`tw-${slug(tw)}`, tw, STYLE_CHEERFUL);
  }

  // 5. Counting: countable nouns (singular & plural)
  for (const w of ['moon', 'moons', 'rocket', 'rockets', 'star', 'stars', 'spaceship', 'spaceships']) {
    add(`cnt-${w}`, w, STYLE_CLEAR);
  }

  // 6. Space: 8 planets (name, fact, clue, trait, orderWord), moon phases, spot objects, treasures
  for (const p of SPACE_PLANETS) {
    add(`sp-name-${p.id}`, p.name, STYLE_CLEAR, [`${p.name}!`]);
    add(`sp-fact-${p.id}`, p.fact, STYLE_CHEERFUL);
    add(`sp-clue-${p.id}`, p.clue, STYLE_CURIOUS);
    add(`sp-trait-${p.id}`, p.trait, STYLE_CLEAR);
    add(`sp-ord-${p.id}`, p.orderWord, STYLE_CLEAR);
  }
  for (const ph of MOON_PHASES) {
    add(`sp-moon-${ph.id}`, ph.sayName, STYLE_CLEAR);
  }
  for (const obj of SPOT_OBJECTS) {
    add(`sp-spot-fact-${obj.id}`, obj.fact, STYLE_CHEERFUL);
    add(`sp-spot-clue-${obj.id}`, obj.clue, STYLE_CURIOUS);
  }
  for (const tr of STATION_TREASURES) {
    add(`sp-tr-${tr.id}`, tr.name, STYLE_CLEAR, [`${tr.name}!`]);
  }
  add('sp-lbl-asteroid', 'an asteroid', STYLE_CLEAR);
  add('sp-lbl-comet', 'a comet', STYLE_CLEAR);
  add('sp-lbl-star', 'a star', STYLE_CLEAR);

  // 7. Colours: all 71 colour names, 24 Draw templates, 6 Draw tools
  for (const col of ALL_COLOUR_NAMES) {
    add(`col-${slug(col)}`, col, STYLE_CHEERFUL, [`${col}!`]);
  }
  for (const tpl of COLOUR_TEMPLATES) {
    add(`tpl-${slug(tpl.name)}`, tpl.name.toLowerCase(), STYLE_CHEERFUL, [tpl.name]);
  }
  for (const tool of ['Fill', 'Brush', 'Crayon', 'Heart', 'Erase']) {
    add(`tool-${slug(tool)}`, `${tool}!`, STYLE_CHEERFUL, [tool]);
  }

  // 8. Shapes: 2D shapes, puzzles, 3D solids, spot prompts, city pieces
  for (const [kind, def] of Object.entries(SHAPE_DEFS)) {
    add(`sh-name-${kind}`, def.name, STYLE_CLEAR, [`${def.name}!`]);
  }
  for (const puz of SHAPE_PUZZLES) {
    add(`sh-puz-${slug(puz.name)}`, puz.name, STYLE_CLEAR);
  }
  for (const [solidId, spec] of Object.entries(ROLL_SOLIDS)) {
    add(`sh-solid-${solidId}`, spec.name, STYLE_CLEAR);
    add(`sh-why-${solidId}`, spec.why, STYLE_CHEERFUL);
  }
  SPOT_PROMPTS.forEach((sp, i) => {
    add(`sh-spot-${i}`, sp.say, STYLE_CURIOUS);
  });
  for (const piece of CITY_PIECES) {
    add(`sh-city-${piece.id}`, piece.name, STYLE_CLEAR);
  }

  // 9. Memory dots phrases
  add('mem-dot-1', '1 dot', STYLE_CLEAR, ['1 dot!']);
  for (let n = 2; n <= 6; n++) {
    add(`mem-dot-${n}`, `${n} dots`, STYLE_CLEAR, [`${n} dots!`]);
  }

  // 10. Shared connectors & expressive stems covering EVERY dynamic template cleanly
  const stems: Array<[string, string, string]> = [
    // Shared glue words
    ['w-and', 'and', STYLE_CLEAR],
    ['w-make', 'make', STYLE_CLEAR],
    ['w-big', 'Big', STYLE_CLEAR],
    ['w-little', 'Little', STYLE_CLEAR],
    ['w-letter', 'letter', STYLE_CLEAR],
    ['w-a', 'A', STYLE_CLEAR],
    ['w-is', 'is', STYLE_CLEAR],
    ['st-woof', 'Woof!', STYLE_EXCITED],
    ['st-woof-hoo', 'Woof-hoo!', STYLE_EXCITED],
    ['st-yes', 'Yes!', STYLE_EXCITED],
    ['st-thats', 'That’s', STYLE_GENTLE],
    ['st-that-is', 'That is', STYLE_CLEAR],
    ['st-tap', 'Tap', STYLE_CLEAR],

    // Phonics stems
    ['st-awesome-big', 'Awesome big', STYLE_EXCITED],
    ['st-awesome-little', 'Awesome little', STYLE_EXCITED],
    ['st-now-trace-little', 'Now trace little', STYLE_CHEERFUL],
    ['st-now-trace-big', 'Now trace big', STYLE_CHEERFUL],
    ['st-beside-it', 'beside it!', STYLE_CHEERFUL],
    ['st-woof-hoo-beautiful-big', 'Woof-hoo! Beautiful big', STYLE_EXCITED],
    ['st-and-little', 'and little', STYLE_CHEERFUL],
    ['st-you-learned', 'You learned', STYLE_EXCITED],
    ['st-next-up-is', 'Next up is', STYLE_CHEERFUL],
    ['st-you-know-this-one', 'You know this one!', STYLE_EXCITED],
    ['st-this-is-the-letter', 'This is the letter', STYLE_CHEERFUL],
    ['st-tap-planet-hear', 'Tap the planet to hear it!', STYLE_CHEERFUL],
    ['st-woof-hoo-read-it', 'Woof-hoo! You read it:', STYLE_EXCITED],
    ['st-now-slide-star', 'Now slide the sunny star all the way across!', STYLE_EXCITED],
    ['st-woof-hoo-spelled', 'Woof-hoo! You spelled', STYLE_EXCITED],
    ['st-nice-try-sounds-in', 'Nice try! Listen to the sounds in', STYLE_GENTLE],
    ['st-spell', 'Spell', STYLE_CLEAR],
    ['st-great-big', 'Great big', STYLE_EXCITED],
    ['st-great-little', 'Great little', STYLE_EXCITED],
    ['st-now-little', 'Now little', STYLE_CHEERFUL],
    ['st-now-big', 'Now big', STYLE_CHEERFUL],
    ['st-next-is', 'Next is', STYLE_CHEERFUL],
    ['st-woof-hoo-wrote', 'Woof-hoo! You wrote', STYLE_EXCITED],
    ['st-beautiful-big', 'Beautiful! Big', STYLE_EXCITED],
    ['st-lets-write', 'Let’s write', STYLE_CHEERFUL],
    ['st-start-with', 'Start with', STYLE_CHEERFUL],
    ['st-woof-hoo-popped', 'Woof-hoo! You popped', STYLE_EXCITED],
    ['st-listen-for', 'Listen for', STYLE_GENTLE],
    ['st-pop-the-sound', 'Pop the sound:', STYLE_CLEAR],
    ['st-starts-with', 'starts with', STYLE_EXCITED],
    ['st-listen-closely', 'Listen closely:', STYLE_GENTLE],
    ['st-very-first-sound', 'What is the very first sound?', STYLE_CURIOUS],
    ['st-what-sound-does', 'What sound does', STYLE_CURIOUS],
    ['st-start-with-q', 'start with?', STYLE_CURIOUS],
    ['st-yum-gobbled', 'Yum! Bofur gobbled', STYLE_EXCITED],
    ['st-that-says', 'That says', STYLE_GENTLE],
    ['st-bofur-wants', 'Bofur wants', STYLE_GENTLE],
    ['st-feed-bofur', 'Feed Bofur! Drag or tap', STYLE_CHEERFUL],

    // Counting stems
    ['st-last-number-how-many', 'The last number tells how many!', STYLE_EXCITED],
    ['st-there-are', 'There are', STYLE_CLEAR],
    ['st-tap-each', 'Tap each', STYLE_CHEERFUL],
    ['st-and-count-with-me', 'and count with me!', STYLE_CHEERFUL],
    ['st-yum-exactly', 'Yum! Exactly', STYLE_EXCITED],
    ['st-thank-you', 'Thank you!', STYLE_EXCITED],
    ['st-basket-empty', 'My basket is empty! Give me', STYLE_GENTLE],
    ['st-i-need', 'I need', STYLE_GENTLE],
    ['st-more-to-make', 'more to make', STYLE_GENTLE],
    ['st-take', 'Take', STYLE_GENTLE],
    ['st-back-out-to-make', 'back out to make', STYLE_GENTLE],
    ['st-i-want', 'I want', STYLE_CHEERFUL],
    ['st-drag-into-basket', 'Drag or tap them into my basket, then tap Done!', STYLE_CHEERFUL],
    ['st-fast-space-eyes', 'Wow, fast space eyes! It was', STYLE_EXCITED],
    ['st-it-was', 'It was', STYLE_CLEAR],
    ['st-in-red-box-now-how-many', 'in the red box! Now how many', STYLE_CURIOUS],
    ['st-in-glowing-blue-box', 'are in the glowing blue box?', STYLE_CURIOUS],
    ['st-lets-make', 'Let’s make', STYLE_CHEERFUL],
    ['st-how-many', 'How many', STYLE_CURIOUS],
    ['st-in-glowing-red-box', 'are in the glowing red box?', STYLE_CURIOUS],
    ['st-altogether-we-see', 'altogether! We see', STYLE_CURIOUS],
    ['st-hiding-question-mark', 'How many are hiding behind the question mark?', STYLE_CURIOUS],
    ['st-we-see', 'We see', STYLE_CLEAR],
    ['st-altogether-there-are', 'and altogether there are', STYLE_CURIOUS],
    ['st-how-many-hiding', 'How many are hiding?', STYLE_CURIOUS],
    ['st-woof-hoo-landed', 'Woof-hoo! You landed right on', STYLE_EXCITED],
    ['st-we-landed-on', 'We landed on', STYLE_CLEAR],
    ['st-start-on', 'Start on', STYLE_CHEERFUL],
    ['st-hop-back', 'and hop back', STYLE_CHEERFUL],
    ['st-hop-forward', 'and hop forward', STYLE_CHEERFUL],
    ['st-stone-where', 'stone! Where do we land?', STYLE_CURIOUS],
    ['st-stones-where', 'stones! Where do we land?', STYLE_CURIOUS],
    ['st-exact-same', 'Woof! They are the exact same!', STYLE_EXCITED],
    ['st-side-more', 'Yes! That side has more!', STYLE_EXCITED],
    ['st-side-fewer', 'Yes! That side has fewer!', STYLE_EXCITED],
    ['st-perfect-counting', 'Perfect counting! One number for each one:', STYLE_EXCITED],
    ['st-can-you-get-to', 'Can you get to', STYLE_CURIOUS],
    ['st-tap-plus-100-10-1', 'Tap plus 100, plus 10, and plus 1!', STYLE_CHEERFUL],
    ['st-woof-hoo-you-made', 'Woof-hoo! You made', STYLE_EXCITED],
    ['st-regroup-10', '10 ones make a ten!', STYLE_EXCITED],
    ['st-regroup-100', '10 tens make a hundred!', STYLE_EXCITED],
    ['st-regroup-both', '10 ones make a ten, and 10 tens make a hundred!', STYLE_EXCITED],
    ['st-now-its', 'Now it’s', STYLE_CHEERFUL],

    // Space stems & full lines
    ['sp-built-solar', 'Woof-hoo! You built the solar system!', STYLE_EXCITED],
    ['sp-place-moon', 'Now place the Moon right beside Earth!', STYLE_CHEERFUL],
    ['sp-moon-travels', 'The Moon! It travels around Earth, again and again!', STYLE_CHEERFUL],
    ['sp-moon-orbits', 'The Moon! It orbits Earth!', STYLE_CHEERFUL],
    ['sp-from-the-sun', 'from the Sun!', STYLE_GENTLE],
    ['sp-ring-farther', 'Try a ring farther out!', STYLE_GENTLE],
    ['sp-ring-closer', 'Try a ring closer to the Sun!', STYLE_GENTLE],
    ['sp-night-win', 'Nighttime! The Sun is shining on the other side of Earth!', STYLE_EXCITED],
    ['sp-day-win', 'Daytime! The warm Sun is shining on our house!', STYLE_EXCITED],
    ['sp-you-won-a', 'You won a', STYLE_EXCITED],
    ['sp-for-station', 'for your Space Station!', STYLE_EXCITED],
    ['sp-who-am-i', 'Who am I?', STYLE_CURIOUS],
    ['sp-look-for', 'Look for', STYLE_GENTLE],
    ['sp-is-small-rocky', 'is small and rocky!', STYLE_EXCITED],
    ['sp-is-giant-ball', 'is a giant ball of gas and ice!', STYLE_EXCITED],
    ['sp-is-rocky-like-earth', 'is small and rocky like Earth!', STYLE_GENTLE],
    ['sp-is-giant-gas-ice', 'is a giant gas and ice planet!', STYLE_GENTLE],
    ['sp-all-sorted', 'All sorted! Small rocky planets close in, giant planets far out!', STYLE_EXCITED],
    ['sp-rocky-or-giant', 'Rocky or giant? Drag it or tap its home!', STYLE_CURIOUS],
    ['sp-you-lined-up', 'You lined them up:', STYLE_EXCITED],
    ['sp-and-big', 'and big', STYLE_EXCITED],
    ['sp-next-bigger', 'Now pick the next bigger planet!', STYLE_CHEERFUL],
    ['sp-smallest-first', 'Smallest first!', STYLE_GENTLE],
    ['sp-too-big-next', 'is too big to go next!', STYLE_GENTLE],
    ['sp-comes-later', 'comes later in the line!', STYLE_GENTLE],
    ['sp-is-smaller-find-big', 'is smaller! Find the biggest planet!', STYLE_GENTLE],
    ['sp-is-bigger-find-tiny', 'is bigger! Find the tiniest planet!', STYLE_GENTLE],
    ['sp-line-up-prompt', 'Line them up from smallest to biggest!', STYLE_CURIOUS],
    ['sp-tap-biggest', 'Tap the BIGGEST planet!', STYLE_CURIOUS],
    ['sp-tap-smallest', 'Tap the SMALLEST planet!', STYLE_CURIOUS],
    ['sp-yes-tonight-moon', 'Yes! Tonight the Moon is', STYLE_EXCITED],
    ['sp-that-card-is', 'That card is', STYLE_GENTLE],
    ['sp-look-moon-again', 'Look at the Moon in the sky again!', STYLE_GENTLE],
    ['sp-tap-sky-place', 'Tap the sky to place it!', STYLE_CHEERFUL],

    // Colours stems
    ['col-pick-another', 'Pick another paint to mix!', STYLE_CHEERFUL],
    ['col-already-bowl', 'is already in the bowl!', STYLE_GENTLE],
    ['col-whole-pic', 'Wow! You coloured the whole', STYLE_EXCITED],
    ['col-colour-the', 'Colour the', STYLE_CHEERFUL],
    ['col-woof-matched', 'Woof-hoo! You matched', STYLE_EXCITED],
    ['col-tap-new-colour', 'Tap New Colour for another!', STYLE_CHEERFUL],
    ['col-copy-this', 'Copy this colour! It’s', STYLE_CURIOUS],
    ['col-copy-me', 'Copy me! I am', STYLE_CURIOUS],

    // Shapes stems
    ['sh-circle-curvy', 'A circle is curvy all the way round!', STYLE_GENTLE],
    ['sh-has', 'has', STYLE_CLEAR],
    ['sh-corners-and', 'corners and', STYLE_CLEAR],
    ['sh-straight-sides', 'straight sides!', STYLE_CLEAR],
    ['sh-you-counted', 'You counted', STYLE_CURIOUS],
    ['sh-what-shape', 'What shape is it?', STYLE_CURIOUS],
    ['sh-straight-sides-and', 'straight sides and', STYLE_EXCITED],
    ['sh-corners-its-a', 'corners! It’s a', STYLE_EXCITED],
    ['sh-thats-a', 'That’s a', STYLE_GENTLE],
    ['sh-look-closely-has', 'Look closely — this shape has', STYLE_GENTLE],
    ['sh-woof-built-a', 'Woof-hoo! You built a', STYLE_EXCITED],
    ['sh-sides-and', 'sides and', STYLE_CLEAR],
    ['sh-corners', 'corners!', STYLE_CLEAR],
    ['sh-build-a', 'Build a', STYLE_CHEERFUL],
    ['sh-tap-glowing-lines', 'Tap the glowing lines to put sticks in!', STYLE_CHEERFUL],
    ['sh-woof-built-the', 'Woof-hoo! You built the', STYLE_EXCITED],
    ['sh-drag-build-the', 'Drag the pieces to build the', STYLE_CHEERFUL],
    ['sh-tap-turn-it', 'Tap Turn It to spin a piece!', STYLE_CHEERFUL],
    ['sh-you-guessed-it', 'You guessed it!', STYLE_EXCITED],
    ['sh-watch', 'Watch!', STYLE_CURIOUS],
    ['sh-heres-a', 'Here’s a', STYLE_CURIOUS],
    ['sh-roll-stack-slide', 'Will it roll, stack, or slide?', STYLE_CURIOUS],
    ['sh-yes-stamping', 'Yes! Stamping it makes a', STYLE_EXCITED],
    ['sh-thats-the', 'That’s the', STYLE_GENTLE],
    ['sh-no-more', 'No more', STYLE_GENTLE],
    ['sh-pieces-left', 'pieces left!', STYLE_GENTLE],
    ['sh-pieces-left-put-back', 'pieces left! Tap one on the city to put it back!', STYLE_GENTLE],

    // Memory stems
    ['mem-find-match', 'Find its match!', STYLE_CURIOUS],
  ];

  for (const [id, spoken, style] of stems) {
    add(id, spoken, style);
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

/** Convert integer 0..999 into ordered Puck number clip IDs */
export function numberToClipIds(n: number): string[] | null {
  if (!Number.isInteger(n) || n < 0 || n > 999) return null;
  if (n <= 20) return [`num-${n}`];
  const out: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) {
    out.push(`num-${h}`, 'num-hundred');
  }
  if (rem > 0) {
    if (rem <= 20) {
      out.push(`num-${rem}`);
    } else {
      const t = Math.floor(rem / 10) * 10;
      const o = rem % 10;
      out.push(`num-${t}`);
      if (o > 0) out.push(`num-${o}`);
    }
  }
  return out;
}

/** Parse number words (e.g. "three hundred forty seven" or "14") into clip IDs */
function parseNumberPhraseToClips(phrase: string): string[] | null {
  const clean = phrase.trim().toLowerCase();
  if (/^\d+$/.test(clean)) return numberToClipIds(Number(clean));

  const words = clean.replace(/-/g, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const wordToVal: Record<string, number> = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
    thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  };
  let total = 0;
  let current = 0;
  for (const w of words) {
    if (w === 'and') continue;
    if (w === 'hundred') {
      if (current === 0) return null;
      total += current * 100;
      current = 0;
    } else if (w in wordToVal) {
      current += wordToVal[w];
    } else {
      return null;
    }
  }
  return numberToClipIds(total + current);
}

function resolveLetterClip(ch: string): string | null {
  const c = ch.trim().toLowerCase();
  if (c === 'zee') return 'ltr-z';
  return c.length === 1 && CLIP_ID_SET.has(`ltr-${c}`) ? `ltr-${c}` : null;
}

function resolveWordOrToken(token: string): string[] | null {
  const norm = normalizePhraseKey(token);
  if (!norm) return [];
  const exact = EXACT_KEY_MAP.get(norm);
  if (exact) return [exact];
  const numClips = parseNumberPhraseToClips(norm);
  if (numClips) return numClips;
  const ltr = resolveLetterClip(norm);
  if (ltr) return [ltr];
  return null;
}

/**
 * Resolve any dynamic or static Bofur text into an ordered array of offline Puck `.mp3` clip IDs.
 * Returns `null` ONLY if an unknown user-typed string (e.g. a custom tracing name) cannot be composed.
 */
export function resolvePuckClipSequence(rawText: string, lineId?: string): string[] | null {
  // 1. Direct static BOFUR_LINES ID match
  if (lineId) {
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

  // 2. Exact full-phrase match
  const exact = EXACT_KEY_MAP.get(normalizePhraseKey(trimmed));
  if (exact) return [exact];

  // 3. Pure number or number words (0..999)
  const pureNum = parseNumberPhraseToClips(trimmed.replace(/[.!?]+$/, ''));
  if (pureNum) return pureNum;

  // 4. Space winWithTreasure suffix: "<base> You won a <item> for your Space Station!"
  const treasureMatch = trimmed.match(/^(.*?)\s+You won a (.+?) for your Space Station!$/i);
  if (treasureMatch) {
    const baseClips = resolvePuckClipSequence(treasureMatch[1]);
    const itemClips = resolveWordOrToken(treasureMatch[2]);
    if (baseClips && itemClips) return [...baseClips, 'sp-you-won-a', ...itemClips, 'sp-for-station'];
  }

  // 5. Template rules across all 6 worlds (most specific first)
  let m: RegExpMatchArray | null;

  // ---- Colours templates ----
  if ((m = trimmed.match(/^Woof! (.+?) make (.+?)!$/i))) {
    const lhs = m[1].replace(/,\s+and\s+/i, ', ').replace(/\s+and\s+/i, ', ');
    const parts = lhs.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
    const out: string[] = ['st-woof'];
    for (let i = 0; i < parts.length; i++) {
      const c = resolveWordOrToken(parts[i]);
      if (!c) return null;
      if (i > 0 && i === parts.length - 1) out.push('w-and');
      out.push(...c);
    }
    const res = resolveWordOrToken(m[2]);
    if (!res) return null;
    out.push('w-make', ...res);
    return out;
  }
  if ((m = trimmed.match(/^(.+?)! Pick another paint to mix!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? [...c, 'col-pick-another'] : null;
  }
  if ((m = trimmed.match(/^(.+?) is already in the bowl!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? [...c, 'col-already-bowl'] : null;
  }
  if ((m = trimmed.match(/^Wow! You coloured the whole (.+?)!$/i))) {
    const t = resolveWordOrToken(m[1]);
    return t ? ['col-whole-pic', ...t] : null;
  }
  if ((m = trimmed.match(/^Colour the (.+?)!$/i))) {
    const t = resolveWordOrToken(m[1]);
    return t ? ['col-colour-the', ...t] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You matched (.+?)! Tap New Colour for another!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? ['col-woof-matched', ...c, 'col-tap-new-colour'] : null;
  }
  if ((m = trimmed.match(/^Copy this colour! It's (.+?)!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? ['col-copy-this', ...c] : null;
  }
  if ((m = trimmed.match(/^Copy me! I am (.+?)!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? ['col-copy-me', ...c] : null;
  }

  // ---- Memory templates ----
  if ((m = trimmed.match(/^(Big|Little) ([a-z]), (.+?)! Find its match!$/i))) {
    const size = m[1].toLowerCase() === 'big' ? 'w-big' : 'w-little';
    const ltr = resolveLetterClip(m[2]);
    const snd = resolveWordOrToken(m[3]);
    return ltr && snd ? [size, ltr, ...snd, 'mem-find-match'] : null;
  }
  if ((m = trimmed.match(/^(.+?)! Find its match!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? [...c, 'mem-find-match'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You matched letter ([a-z])!$/i))) {
    const ltr = resolveLetterClip(m[1]);
    return ltr ? ['col-woof-matched', 'w-letter', ltr] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You matched (.+?)!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? ['col-woof-matched', ...c] : null;
  }

  // ---- Phonics templates ----
  if ((m = trimmed.match(/^Awesome (big|little) ([a-z])! Now trace (big|little) ([a-z]) beside it!$/i))) {
    const a = resolveLetterClip(m[2]);
    const b = resolveLetterClip(m[4]);
    return a && b
      ? [
          m[1].toLowerCase() === 'big' ? 'st-awesome-big' : 'st-awesome-little',
          a,
          m[3].toLowerCase() === 'big' ? 'st-now-trace-big' : 'st-now-trace-little',
          b,
          'st-beside-it',
        ]
      : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! Beautiful big ([a-z]) and little ([a-z])!$/i))) {
    const a = resolveLetterClip(m[1]);
    const b = resolveLetterClip(m[2]);
    return a && b ? ['st-woof-hoo-beautiful-big', a, 'st-and-little', b] : null;
  }
  if ((m = trimmed.match(/^You learned ([a-z])! Next up is ([a-z])!$/i))) {
    const a = resolveLetterClip(m[1]);
    const b = resolveLetterClip(m[2]);
    return a && b ? ['st-you-learned', a, 'st-next-up-is', b] : null;
  }
  if ((m = trimmed.match(/^You know this one! (.+?)!$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? ['st-you-know-this-one', ...c] : null;
  }
  if ((m = trimmed.match(/^This is the letter ([a-z])! Tap the planet to hear it!$/i))) {
    const a = resolveLetterClip(m[1]);
    return a ? ['st-this-is-the-letter', a, 'st-tap-planet-hear'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You read it: ([a-z]+)! (.+)$/i))) {
    const w = resolveWordOrToken(m[1]);
    const h = resolveWordOrToken(m[2]);
    return w && h ? ['st-woof-hoo-read-it', ...w, ...h] : null;
  }
  if ((m = trimmed.match(/^([a-z]+)! Now slide the sunny star all the way across!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? [...s, 'st-now-slide-star'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You spelled ([a-z]+)!$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-woof-hoo-spelled', ...w] : null;
  }
  if ((m = trimmed.match(/^Nice try! Listen to the sounds in ([a-z]+)\. (.+)$/i))) {
    const w = resolveWordOrToken(m[1]);
    const h = resolveWordOrToken(m[2]);
    return w && h ? ['st-nice-try-sounds-in', ...w, ...h] : null;
  }
  if ((m = trimmed.match(/^Spell ([a-z]+)! (.+)$/i))) {
    const w = resolveWordOrToken(m[1]);
    const h = resolveWordOrToken(m[2]);
    return w && h ? ['st-spell', ...w, ...h] : null;
  }
  if ((m = trimmed.match(/^Great (big|little) ([a-z])! Now (big|little) ([a-z])!$/i))) {
    const a = resolveLetterClip(m[2]);
    const b = resolveLetterClip(m[4]);
    return a && b
      ? [
          m[1].toLowerCase() === 'big' ? 'st-great-big' : 'st-great-little',
          a,
          m[3].toLowerCase() === 'big' ? 'st-now-big' : 'st-now-little',
          b,
        ]
      : null;
  }
  if ((m = trimmed.match(/^Next is ([a-z])! (.+?)!$/i))) {
    const a = resolveLetterClip(m[1]);
    const s = resolveWordOrToken(m[2]);
    return a && s ? ['st-next-is', a, ...s] : null;
  }
  if ((m = trimmed.match(/^Next is ([a-z])!$/i))) {
    const a = resolveLetterClip(m[1]);
    return a ? ['st-next-is', a] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You wrote (.+?)!$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-woof-hoo-wrote', ...w] : null;
  }
  if ((m = trimmed.match(/^Beautiful! Big ([a-z]) and little ([a-z])!$/i))) {
    const a = resolveLetterClip(m[1]);
    const b = resolveLetterClip(m[2]);
    return a && b ? ['st-beautiful-big', a, 'st-and-little', b] : null;
  }
  if ((m = trimmed.match(/^Let's write (.+?)! Start with ([a-z])!$/i))) {
    const w = resolveWordOrToken(m[1]);
    const a = resolveLetterClip(m[2]);
    return w && a ? ['st-lets-write', ...w, 'st-start-with', a] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You popped ([a-z])\s*[—-]\s*(.+?)!$/i))) {
    const a = resolveLetterClip(m[1]);
    const s = resolveWordOrToken(m[2]);
    return a && s ? ['st-woof-hoo-popped', a, ...s] : null;
  }
  if ((m = trimmed.match(/^That's ([a-z])\. Listen for (.+?)!$/i))) {
    const a = resolveLetterClip(m[1]);
    const s = resolveWordOrToken(m[2]);
    return a && s ? ['st-thats', a, 'st-listen-for', ...s] : null;
  }
  if ((m = trimmed.match(/^Pop the sound: (.+?)!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['st-pop-the-sound', ...s] : null;
  }
  if ((m = trimmed.match(/^Yes! ([a-z]+) starts with (.+?)!$/i))) {
    const w = resolveWordOrToken(m[1]);
    const s = resolveWordOrToken(m[2]);
    return w && s ? ['st-yes', ...w, 'st-starts-with', ...s] : null;
  }
  if ((m = trimmed.match(/^Listen closely: ([a-z]+)\. What is the very first sound\?$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-listen-closely', ...w, 'st-very-first-sound'] : null;
  }
  if ((m = trimmed.match(/^What sound does ([a-z]+) start with\?$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-what-sound-does', ...w, 'st-start-with-q'] : null;
  }
  if ((m = trimmed.match(/^Yum! Bofur gobbled ([a-z]+)!$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-yum-gobbled', ...w] : null;
  }
  if ((m = trimmed.match(/^That says ([a-z]+)\. Bofur wants ([a-z]+)!$/i))) {
    const a = resolveWordOrToken(m[1]);
    const b = resolveWordOrToken(m[2]);
    return a && b ? ['st-that-says', ...a, 'st-bofur-wants', ...b] : null;
  }
  if ((m = trimmed.match(/^Feed Bofur! Drag or tap ([a-z]+)!$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-feed-bofur', ...w] : null;
  }
  if ((m = trimmed.match(/^Added (.+?) to Phonics Tracing!$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-added', ...w, 'st-to-phonics-tracing'] : null;
  }

  // ---- Counting templates ----
  if ((m = trimmed.match(/^Woof-hoo! (\d+)! The last number tells how many!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    return n ? ['st-woof-hoo', ...n, 'st-last-number-how-many'] : null;
  }
  if ((m = trimmed.match(/^There are (\d+)\. Tap (\d+)!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    const n2 = numberToClipIds(Number(m[2]));
    return n && n2 ? ['st-there-are', ...n, 'st-tap', ...n2] : null;
  }
  if ((m = trimmed.match(/^Tap each ([a-z]+) and count with me!$/i))) {
    const w = resolveWordOrToken(m[1]);
    return w ? ['st-tap-each', ...w, 'st-and-count-with-me'] : null;
  }
  if ((m = trimmed.match(/^Yum! Exactly (\d+) ([a-z]+)! Thank you!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    const w = resolveWordOrToken(m[2]);
    return n && w ? ['st-yum-exactly', ...n, ...w, 'st-thank-you'] : null;
  }
  if ((m = trimmed.match(/^My basket is empty! Give me (\d+) ([a-z]+)!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    const w = resolveWordOrToken(m[2]);
    return n && w ? ['st-basket-empty', ...n, ...w] : null;
  }
  if ((m = trimmed.match(/^That's (\d+)! I need (\d+) more to make (\d+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    const c = numberToClipIds(Number(m[3]));
    return a && b && c ? ['st-thats', ...a, 'st-i-need', ...b, 'st-more-to-make', ...c] : null;
  }
  if ((m = trimmed.match(/^That's (\d+)! Take (\d+) back out to make (\d+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    const c = numberToClipIds(Number(m[3]));
    return a && b && c ? ['st-thats', ...a, 'st-take', ...b, 'st-back-out-to-make', ...c] : null;
  }
  if ((m = trimmed.match(/^I want (\d+) ([a-z]+)! Drag or tap them into my basket, then tap Done!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    const w = resolveWordOrToken(m[2]);
    return n && w ? ['st-i-want', ...n, ...w, 'st-drag-into-basket'] : null;
  }
  if ((m = trimmed.match(/^Wow, fast space eyes! It was (\d+)!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    return n ? ['st-fast-space-eyes', ...n] : null;
  }
  if ((m = trimmed.match(/^It was (\d+)\. Tap (\d+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    return a && b ? ['st-it-was', ...a, 'st-tap', ...b] : null;
  }
  if ((m = trimmed.match(/^(\d+) in the red box! Now how many ([a-z]+) are in the glowing blue box\?$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const w = resolveWordOrToken(m[2]);
    return a && w ? [...a, 'st-in-red-box-now-how-many', ...w, 'st-in-glowing-blue-box'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! (\d+) and (\d+) make (\d+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    const c = numberToClipIds(Number(m[3]));
    return a && b && c ? ['st-woof-hoo', ...a, 'w-and', ...b, 'w-make', ...c] : null;
  }
  if ((m = trimmed.match(/^That is (\d+)\. Tap (\d+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    return a && b ? ['st-that-is', ...a, 'st-tap', ...b] : null;
  }
  if ((m = trimmed.match(/^Let's make (\d+)! How many ([a-z]+) are in the glowing red box\?$/i))) {
    const n = numberToClipIds(Number(m[1]));
    const w = resolveWordOrToken(m[2]);
    return n && w ? ['st-lets-make', ...n, 'st-how-many', ...w, 'st-in-glowing-red-box'] : null;
  }
  if ((m = trimmed.match(/^There are (\d+) ([a-z]+) altogether! We see (\d+)\. How many are hiding behind the question mark\?$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const w = resolveWordOrToken(m[2]);
    const b = numberToClipIds(Number(m[3]));
    return a && w && b ? ['st-there-are', ...a, ...w, 'st-altogether-we-see', ...b, 'st-hiding-question-mark'] : null;
  }
  if ((m = trimmed.match(/^We see (\d+), and altogether there are (\d+)\. How many are hiding\?$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    return a && b ? ['st-we-see', ...a, 'st-altogether-there-are', ...b, 'st-how-many-hiding'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You landed right on (\d+)!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    return n ? ['st-woof-hoo-landed', ...n] : null;
  }
  if ((m = trimmed.match(/^We landed on (\d+)\. Tap (\d+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    return a && b ? ['st-we-landed-on', ...a, 'st-tap', ...b] : null;
  }
  if ((m = trimmed.match(/^Start on (\d+) and hop (back|forward) (\d+) (stone|stones)! Where do we land\?$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[3]));
    return a && b
      ? [
          'st-start-on',
          ...a,
          m[2].toLowerCase() === 'back' ? 'st-hop-back' : 'st-hop-forward',
          ...b,
          m[4].toLowerCase() === 'stone' ? 'st-stone-where' : 'st-stones-where',
        ]
      : null;
  }
  if ((m = trimmed.match(/^Perfect counting! One number for each one\s*[—-]\s*(\d+)!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    return n ? ['st-perfect-counting', ...n] : null;
  }
  if ((m = trimmed.match(/^Can you get to (\d+)\? Tap \+100, \+10, and \+1!$/i))) {
    const n = numberToClipIds(Number(m[1]));
    return n ? ['st-can-you-get-to', ...n, 'st-tap-plus-100-10-1'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You made (.+?)!$/i))) {
    const n = parseNumberPhraseToClips(m[1]);
    return n ? ['st-woof-hoo-you-made', ...n] : null;
  }
  if ((m = trimmed.match(/^(10 ones make a ten, and 10 tens make a hundred!|10 ones make a ten!|10 tens make a hundred!)\s+(Now it's )?(.+?)!$/i))) {
    const why = EXACT_KEY_MAP.get(normalizePhraseKey(m[1]));
    const n = parseNumberPhraseToClips(m[3]);
    if (why && n) return m[2] ? [why, 'st-now-its', ...n] : [why, ...n];
  }

  // ---- Space templates ----
  if ((m = trimmed.match(/^(.+?)\s+Now place the Moon right beside Earth!$/i))) {
    const f = resolveWordOrToken(m[1]);
    return f ? [...f, 'sp-place-moon'] : null;
  }
  if ((m = trimmed.match(/^([a-z]+) is ([a-z]+) from the Sun! (Try a ring farther out!|Try a ring closer to the Sun!)$/i))) {
    const p = resolveWordOrToken(m[1]);
    const o = resolveWordOrToken(m[2]);
    const dir = EXACT_KEY_MAP.get(normalizePhraseKey(m[3]));
    return p && o && dir ? [...p, 'w-is', ...o, 'sp-from-the-sun', dir] : null;
  }
  if ((m = trimmed.match(/^Yes! Tonight the Moon is (.+?)!$/i))) {
    const ph = resolveWordOrToken(m[1]);
    return ph ? ['sp-yes-tonight-moon', ...ph] : null;
  }
  if ((m = trimmed.match(/^That card is (.+?)\. Look at the Moon in the sky again!$/i))) {
    const ph = resolveWordOrToken(m[1]);
    return ph ? ['sp-that-card-is', ...ph, 'sp-look-moon-again'] : null;
  }
  if ((m = trimmed.match(/^Yes! (.+)$/i))) {
    const rest = resolveWordOrToken(m[1]);
    if (rest) return ['st-yes', ...rest];
  }
  if ((m = trimmed.match(/^That's (.+?)! Look for (.+?)!$/i))) {
    const p = resolveWordOrToken(m[1]);
    const t = resolveWordOrToken(m[2]);
    return p && t ? ['st-thats', ...p, 'sp-look-for', ...t] : null;
  }
  if ((m = trimmed.match(/^Who am I\? (.+)$/i))) {
    const c = resolveWordOrToken(m[1]);
    return c ? ['sp-who-am-i', ...c] : null;
  }
  if ((m = trimmed.match(/^([a-z]+) (is small and rocky!|is a giant ball of gas and ice!|is small and rocky like Earth!|is a giant gas and ice planet!|is too big to go next!|comes later in the line!|is smaller! Find the biggest planet!|is bigger! Find the tiniest planet!)$/i))) {
    const p = resolveWordOrToken(m[1]);
    const tail = EXACT_KEY_MAP.get(normalizePhraseKey(m[2]));
    return p && tail ? [...p, tail] : null;
  }
  if ((m = trimmed.match(/^Smallest first! ([a-z]+) is too big to go next!$/i))) {
    const p = resolveWordOrToken(m[1]);
    return p ? ['sp-smallest-first', ...p, 'sp-too-big-next'] : null;
  }
  if ((m = trimmed.match(/^([a-z]+)! Rocky or giant\? Drag it or tap its home!$/i))) {
    const p = resolveWordOrToken(m[1]);
    return p ? [...p, 'sp-rocky-or-giant'] : null;
  }
  if ((m = trimmed.match(/^You lined them up: ([a-z]+), ([a-z]+), and big ([a-z]+)!$/i))) {
    const a = resolveWordOrToken(m[1]);
    const b = resolveWordOrToken(m[2]);
    const c = resolveWordOrToken(m[3]);
    return a && b && c ? ['sp-you-lined-up', ...a, ...b, 'sp-and-big', ...c] : null;
  }
  if ((m = trimmed.match(/^([a-z]+)! Now pick the next bigger planet!$/i))) {
    const p = resolveWordOrToken(m[1]);
    return p ? [...p, 'sp-next-bigger'] : null;
  }
  if ((m = trimmed.match(/^That's (.+?)! (.+)$/i))) {
    const lbl = resolveWordOrToken(m[1]);
    const clue = resolveWordOrToken(m[2]);
    return lbl && clue ? ['st-thats', ...lbl, ...clue] : null;
  }
  if ((m = trimmed.match(/^(.+?)! Tap the sky to place it!$/i))) {
    const tr = resolveWordOrToken(m[1]);
    return tr ? [...tr, 'sp-tap-sky-place'] : null;
  }

  // ---- Shapes templates ----
  if ((m = trimmed.match(/^A ([a-z]+) has (\d+) corners and (\d+) straight sides!$/i))) {
    const s = resolveWordOrToken(m[1]);
    const c = numberToClipIds(Number(m[2]));
    const st = numberToClipIds(Number(m[3]));
    return s && c && st ? ['w-a', ...s, 'sh-has', ...c, 'sh-corners-and', ...st, 'sh-straight-sides'] : null;
  }
  if ((m = trimmed.match(/^A ([a-z]+) has (\d+) sides and (\d+) corners!$/i))) {
    const s = resolveWordOrToken(m[1]);
    const st = numberToClipIds(Number(m[2]));
    const c = numberToClipIds(Number(m[3]));
    return s && st && c ? ['w-a', ...s, 'sh-has', ...st, 'sh-sides-and', ...c, 'sh-corners'] : null;
  }
  if ((m = trimmed.match(/^You counted (\d+)! What shape is it\?$/i))) {
    const n = numberToClipIds(Number(m[1]));
    return n ? ['sh-you-counted', ...n, 'sh-what-shape'] : null;
  }
  if ((m = trimmed.match(/^(\d+) straight sides and (\d+) corners\s*[—-]\s*it's a ([a-z]+)!$/i))) {
    const a = numberToClipIds(Number(m[1]));
    const b = numberToClipIds(Number(m[2]));
    const s = resolveWordOrToken(m[3]);
    return a && b && s ? [...a, 'sh-straight-sides-and', ...b, 'sh-corners-its-a', ...s] : null;
  }
  if ((m = trimmed.match(/^That's a ([a-z]+)\. Look closely\s*[—-]\s*this shape has (\d+)!$/i))) {
    const s = resolveWordOrToken(m[1]);
    const n = numberToClipIds(Number(m[2]));
    return s && n ? ['sh-thats-a', ...s, 'sh-look-closely-has', ...n] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You built a ([a-z]+)!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['sh-woof-built-a', ...s] : null;
  }
  if ((m = trimmed.match(/^Build a ([a-z]+)! Tap the glowing lines to put sticks in!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['sh-build-a', ...s, 'sh-tap-glowing-lines'] : null;
  }
  if ((m = trimmed.match(/^Woof-hoo! You built the ([a-z]+)!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['sh-woof-built-the', ...s] : null;
  }
  if ((m = trimmed.match(/^Drag the pieces to build the ([a-z]+)! Tap Turn It to spin a piece!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['sh-drag-build-the', ...s, 'sh-tap-turn-it'] : null;
  }
  if ((m = trimmed.match(/^(You guessed it!|Watch!)\s+(.+)$/i))) {
    const head = EXACT_KEY_MAP.get(normalizePhraseKey(m[1]));
    const why = resolveWordOrToken(m[2]);
    return head && why ? [head, ...why] : null;
  }
  if ((m = trimmed.match(/^Here's a (.+?)! Will it roll, stack, or slide\?$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['sh-heres-a', ...s, 'sh-roll-stack-slide'] : null;
  }
  if ((m = trimmed.match(/^Yes! Stamping it makes a ([a-z]+)!$/i))) {
    const s = resolveWordOrToken(m[1]);
    return s ? ['sh-yes-stamping', ...s] : null;
  }
  if ((m = trimmed.match(/^That's the ([a-z]+)\. (.+)$/i))) {
    const lbl = resolveWordOrToken(m[1]);
    const pr = resolveWordOrToken(m[2]);
    return lbl && pr ? ['sh-thats-the', ...lbl, ...pr] : null;
  }
  if ((m = trimmed.match(/^No more ([a-z]+) pieces left! Tap one on the city to put it back!$/i))) {
    const p = resolveWordOrToken(m[1]);
    return p ? ['sh-no-more', ...p, 'sh-pieces-left-put-back'] : null;
  }
  if ((m = trimmed.match(/^No more ([a-z]+) pieces left!$/i))) {
    const p = resolveWordOrToken(m[1]);
    return p ? ['sh-no-more', ...p, 'sh-pieces-left'] : null;
  }

  // ---- Generic two-sentence split fallback (e.g. "${L.say}! ${L.action}" or "${w.word}! ${w.hint}") ----
  const sentences = trimmed.match(/[^.!?]+[.!?]+/g);
  if (sentences && sentences.length >= 2) {
    const combined: string[] = [];
    for (const s of sentences) {
      const sub = resolvePuckClipSequence(s.trim());
      if (!sub) return null;
      combined.push(...sub);
    }
    return combined;
  }

  return null;
}
