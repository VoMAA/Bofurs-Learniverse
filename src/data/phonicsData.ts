/**
 * Phonics Curriculum & Authored Tracing Paths.
 * Preserves all 26 A–Z letter lessons, 52 decodable CVC words, and all 52
 * authored centreline writing strokes (`LETTER_STROKES` A–Z, a–z).
 */

export interface LetterLesson {
  ch: string;
  sound: string;
  say: string;
  word: string;
  wordSay: string;
  glyph: string;
  action: string;
}

export interface CvcWord {
  word: string;
  sounds: [string, string, string];
  glyph: string;
  hint: string;
}

/** Familiar A–Z display order for visual letter grids & Grown-Ups board */
export const ALPHABET_ORDER: readonly string[] = [
  'a', 'b', 'c', 'd', 'e', 'f',
  'g', 'h', 'i', 'j', 'k', 'l',
  'm', 'n', 'o', 'p', 'q', 'r', 's',
  't', 'u', 'v', 'w', 'x', 'y', 'z',
];

/** Pure alphabetical A–Z teaching order */
export const LESSON_ORDER: readonly string[] = [...ALPHABET_ORDER];

export const PHONICS_LETTERS: Record<string, LetterLesson> = {
  a: { ch: 'a', sound: 'aa', say: 'aa, as in apple', word: 'apple', wordSay: 'apple', glyph: '🍎', action: 'Pretend to bite a crunchy apple!' },
  b: { ch: 'b', sound: 'buh', say: 'buh, as in ball', word: 'ball', wordSay: 'ball', glyph: '⚽', action: 'Bounce an invisible ball — buh, buh, buh!' },
  c: { ch: 'c', sound: 'kuh', say: 'kuh, as in cat', word: 'cat', wordSay: 'cat', glyph: '🐱', action: 'Curl your fingers like cat paws!' },
  d: { ch: 'd', sound: 'duh', say: 'duh, as in dog', word: 'dog', wordSay: 'dog', glyph: '🐶', action: 'Pat Bofur gently — duh, duh, duh!' },
  e: { ch: 'e', sound: 'eh', say: 'eh, as in elephant', word: 'elephant', wordSay: 'elephant', glyph: '🐘', action: 'Stomp like a big elephant — eh!' },
  f: { ch: 'f', sound: 'fff', say: 'fff, as in fish', word: 'fish', wordSay: 'fish', glyph: '🐟', action: 'Swim your hands like a fish — fff!' },
  g: { ch: 'g', sound: 'guh', say: 'guh, as in goat', word: 'goat', wordSay: 'goat', glyph: '🐐', action: 'Munch grass like a happy goat — guh!' },
  h: { ch: 'h', sound: 'huh', say: 'huh, as in hat', word: 'hat', wordSay: 'hat', glyph: '🎩', action: 'Put on a pretend hat — huh!' },
  i: { ch: 'i', sound: 'ih', say: 'ih, as in insect', word: 'insect', wordSay: 'insect', glyph: '🐞', action: 'Crawl your fingers like a tiny insect — ih, ih!' },
  j: { ch: 'j', sound: 'juh', say: 'juh, as in jam', word: 'jam', wordSay: 'jam', glyph: '🍓', action: 'Wiggle like wobbly jam — juh, juh!' },
  k: { ch: 'k', sound: 'kuh', say: 'kuh, as in kite', word: 'kite', wordSay: 'kite', glyph: '🪁', action: 'Fly a kite high — kuh, kuh!' },
  l: { ch: 'l', sound: 'lll', say: 'lll, as in lion', word: 'lion', wordSay: 'lion', glyph: '🦁', action: 'Lick a pretend lollipop — lll!' },
  m: { ch: 'm', sound: 'mmm', say: 'mmm, as in moon', word: 'moon', wordSay: 'moon', glyph: '🌙', action: 'Rub your tummy — mmm, yummy!' },
  n: { ch: 'n', sound: 'nnn', say: 'nnn, as in nest', word: 'nest', wordSay: 'nest', glyph: '🪺', action: 'Flap like a baby bird — nnn!' },
  o: { ch: 'o', sound: 'ah', say: 'ah, as in octopus', word: 'octopus', wordSay: 'octopus', glyph: '🐙', action: 'Wiggle eight arms like an octopus — ah!' },
  p: { ch: 'p', sound: 'puh', say: 'puh, as in pig', word: 'pig', wordSay: 'pig', glyph: '🐷', action: 'Puff your cheeks — puh, puh!' },
  q: { ch: 'q', sound: 'kwuh', say: 'kwuh, as in queen', word: 'queen', wordSay: 'queen', glyph: '👑', action: 'Wave like a queen — kwuh!' },
  r: { ch: 'r', sound: 'rrr', say: 'rrr, as in rabbit', word: 'rabbit', wordSay: 'rabbit', glyph: '🐰', action: 'Wrinkle your nose like a rabbit — rrr!' },
  s: { ch: 's', sound: 'sss', say: 'sss, as in sun', word: 'sun', wordSay: 'sun', glyph: '☀️', action: 'Slither like a snake — sss!' },
  t: { ch: 't', sound: 'tuh', say: 'tuh, as in tiger', word: 'tiger', wordSay: 'tiger', glyph: '🐯', action: 'Tick-tock like a clock — tuh, tuh!' },
  u: { ch: 'u', sound: 'uh', say: 'uh, as in umbrella', word: 'umbrella', wordSay: 'umbrella', glyph: '☂️', action: 'Open an umbrella — uh, uh!' },
  v: { ch: 'v', sound: 'vvv', say: 'vvv, as in van', word: 'van', wordSay: 'van', glyph: '🚐', action: 'Drive a van — vvv, vvv!' },
  w: { ch: 'w', sound: 'wuh', say: 'wuh, as in watermelon', word: 'watermelon', wordSay: 'watermelon', glyph: '🍉', action: 'Take a big bite of juicy watermelon — wuh!' },
  x: { ch: 'x', sound: 'ks', say: 'ks, at the end of box', word: 'box', wordSay: 'box', glyph: '📦', action: 'Open a surprise box — ks!' },
  y: { ch: 'y', sound: 'yuh', say: 'yuh, as in yo-yo', word: 'yo-yo', wordSay: 'yo yo', glyph: '🪀', action: 'Yo-yo up and down — yuh, yuh!' },
  z: { ch: 'z', sound: 'zzz', say: 'zzz, as in zebra', word: 'zebra', wordSay: 'zebra', glyph: '🦓', action: 'Buzz like a bee — zzz!' },
};

export const PHONICS_WORDS: readonly CvcWord[] = [
  { word: 'sat', sounds: ['s', 'a', 't'], glyph: '🪑', hint: 'I sat on the mat.' },
  { word: 'pat', sounds: ['p', 'a', 't'], glyph: '🐾', hint: 'Pat Bofur gently.' },
  { word: 'tap', sounds: ['t', 'a', 'p'], glyph: '👆', hint: 'Tap, tap, tap!' },
  { word: 'nap', sounds: ['n', 'a', 'p'], glyph: '😴', hint: 'Time for a little nap.' },
  { word: 'pin', sounds: ['p', 'i', 'n'], glyph: '📌', hint: 'A pin on the board.' },
  { word: 'can', sounds: ['c', 'a', 'n'], glyph: '🥫', hint: 'A can of beans.' },
  { word: 'pan', sounds: ['p', 'a', 'n'], glyph: '🍳', hint: 'Eggs in the pan.' },
  { word: 'sip', sounds: ['s', 'i', 'p'], glyph: '🧃', hint: 'Sip your juice.' },
  { word: 'tub', sounds: ['t', 'u', 'b'], glyph: '🛁', hint: 'Splash in the tub!' },
  { word: 'pit', sounds: ['p', 'i', 't'], glyph: '🍑', hint: 'The pit in a peach.' },
  { word: 'man', sounds: ['m', 'a', 'n'], glyph: '🧍', hint: 'A kind man.' },
  { word: 'map', sounds: ['m', 'a', 'p'], glyph: '🗺️', hint: 'A treasure map.' },
  { word: 'mat', sounds: ['m', 'a', 't'], glyph: '🧘', hint: 'Sit on the mat.' },
  { word: 'dog', sounds: ['d', 'o', 'g'], glyph: '🐶', hint: 'Bofur is a dog!' },
  { word: 'dig', sounds: ['d', 'i', 'g'], glyph: '⛏️', hint: 'Dig in the garden.' },
  { word: 'cup', sounds: ['c', 'u', 'p'], glyph: '🥤', hint: 'A cup of milk.' },
  { word: 'cap', sounds: ['c', 'a', 'p'], glyph: '🧢', hint: 'A cap on your head.' },
  { word: 'cat', sounds: ['c', 'a', 't'], glyph: '🐱', hint: 'The cat says meow.' },
  { word: 'mop', sounds: ['m', 'o', 'p'], glyph: '🧹', hint: 'Mop the floor.' },
  { word: 'top', sounds: ['t', 'o', 'p'], glyph: '🎽', hint: 'A stripy top.' },
  { word: 'pot', sounds: ['p', 'o', 't'], glyph: '🍲', hint: 'Soup in the pot.' },
  { word: 'kid', sounds: ['k', 'i', 'd'], glyph: '🧒', hint: 'That’s you — a kid!' },
  { word: 'bed', sounds: ['b', 'e', 'd'], glyph: '🛏️', hint: 'Time for bed.' },
  { word: 'red', sounds: ['r', 'e', 'd'], glyph: '🔴', hint: 'A red ball.' },
  { word: 'pig', sounds: ['p', 'i', 'g'], glyph: '🐷', hint: 'A pink pig says oink!' },
  { word: 'ten', sounds: ['t', 'e', 'n'], glyph: '🔟', hint: 'Count to ten!' },
  { word: 'pen', sounds: ['p', 'e', 'n'], glyph: '🖊️', hint: 'Draw with a pen.' },
  { word: 'run', sounds: ['r', 'u', 'n'], glyph: '🏃', hint: 'Run, run, run!' },
  { word: 'sun', sounds: ['s', 'u', 'n'], glyph: '☀️', hint: 'The sun is warm.' },
  { word: 'bun', sounds: ['b', 'u', 'n'], glyph: '🍞', hint: 'A yummy bun.' },
  { word: 'hat', sounds: ['h', 'a', 't'], glyph: '🎩', hint: 'A hat on Bofur!' },
  { word: 'hot', sounds: ['h', 'o', 't'], glyph: '🌡️', hint: 'Careful, it’s hot!' },
  { word: 'bug', sounds: ['b', 'u', 'g'], glyph: '🐛', hint: 'A tiny bug.' },
  { word: 'bus', sounds: ['b', 'u', 's'], glyph: '🚌', hint: 'The bus goes beep!' },
  { word: 'fan', sounds: ['f', 'a', 'n'], glyph: '🪭', hint: 'Fan to keep cool.' },
  { word: 'fin', sounds: ['f', 'i', 'n'], glyph: '🐟', hint: 'A fish has a fin.' },
  { word: 'lip', sounds: ['l', 'i', 'p'], glyph: '👄', hint: 'Smile with your lips.' },
  { word: 'log', sounds: ['l', 'o', 'g'], glyph: '🪵', hint: 'A log by the fire.' },
  { word: 'jam', sounds: ['j', 'a', 'm'], glyph: '🍓', hint: 'Jam on toast.' },
  { word: 'jet', sounds: ['j', 'e', 't'], glyph: '✈️', hint: 'A jet in the sky.' },
  { word: 'fog', sounds: ['f', 'o', 'g'], glyph: '🌫️', hint: 'Thick white fog.' },
  { word: 'cob', sounds: ['c', 'o', 'b'], glyph: '🌽', hint: 'Corn on the cob.' },
  { word: 'van', sounds: ['v', 'a', 'n'], glyph: '🚐', hint: 'A van vrooms by.' },
  { word: 'web', sounds: ['w', 'e', 'b'], glyph: '🕸️', hint: 'A spider web.' },
  { word: 'win', sounds: ['w', 'i', 'n'], glyph: '🏆', hint: 'You win the race!' },
  { word: 'zip', sounds: ['z', 'i', 'p'], glyph: '🤐', hint: 'Zip up your coat.' },
  { word: 'yak', sounds: ['y', 'a', 'k'], glyph: '🐂', hint: 'A fluffy yak.' },
  // Early-alphabet CVCs so a–i learners have real decodable words (pure A–Z order)
  { word: 'cab', sounds: ['c', 'a', 'b'], glyph: '🚕', hint: 'A yellow cab.' },
  { word: 'bag', sounds: ['b', 'a', 'g'], glyph: '👜', hint: 'Pack your bag.' },
  { word: 'dad', sounds: ['d', 'a', 'd'], glyph: '👨', hint: 'Hi, Dad!' },
  { word: 'fed', sounds: ['f', 'e', 'd'], glyph: '🍼', hint: 'The baby is fed.' },
  { word: 'hid', sounds: ['h', 'i', 'd'], glyph: '🙈', hint: 'Bofur hid!' },
];

export type StrokePoint = [number, number];
export type StrokePath = StrokePoint[];

/**
 * Authored centreline writing paths in design space (x: 0..100, y: 0..150;
 * y=10 cap/ascender, y=60 x-height, y=110 baseline, y=140 descender).
 * Repeated waypoints keep sharp corners crisp during Chaikin smoothing.
 */
export const LETTER_STROKES: Record<string, StrokePath[]> = {
  A: [[[50,10],[12,110]],[[50,10],[88,110]],[[26,76],[74,76]]],
  B: [[[24,10],[24,110]],[[24,10],[48,10],[57,12],[65,17],[70,25],[72,34],[70,43],[65,51],[57,56],[48,58],[24,58]],[[24,58],[50,58],[60,60],[68,66],[74,74],[76,84],[74,94],[68,102],[60,108],[50,110],[24,110]]],
  C: [[[74,21],[64,13],[53,10],[42,12],[31,19],[23,30],[18,44],[16,60],[18,76],[23,90],[31,101],[42,108],[53,110],[64,107],[74,99]]],
  D: [[[24,10],[24,110]],[[24,10],[48,10],[57,12],[65,17],[72,25],[77,35],[81,47],[82,60],[81,73],[77,85],[72,95],[65,103],[57,108],[48,110],[24,110]]],
  E: [[[24,10],[24,110]],[[24,10],[76,10]],[[24,60],[64,60]],[[24,110],[76,110]]],
  F: [[[24,10],[24,110]],[[24,10],[76,10]],[[24,60],[62,60]]],
  G: [[[75,22],[65,13],[53,10],[41,12],[30,20],[22,32],[17,48],[16,64],[19,81],[26,94],[36,104],[47,110],[59,109],[70,103],[80,92],[80,70],[80,70],[56,70]]],
  H: [[[20,10],[20,110]],[[80,10],[80,110]],[[20,60],[80,60]]],
  I: [[[50,10],[50,110]],[[24,10],[76,10]],[[24,110],[76,110]]],
  J: [[[68,10],[68,84],[64,100],[52,110],[36,108],[27,95]],[[42,10],[90,10]]],
  K: [[[24,10],[24,110]],[[74,12],[26,64]],[[36,56],[78,110]]],
  L: [[[26,10],[26,110],[26,110],[76,110]]],
  M: [[[14,10],[14,110]],[[14,10],[50,66],[50,66],[86,10]],[[86,10],[86,110]]],
  N: [[[16,10],[16,110]],[[16,10],[84,110],[84,110],[84,10]]],
  O: [[[50,10],[36,14],[25,25],[17,41],[14,60],[17,79],[25,95],[36,106],[50,110],[64,106],[75,95],[83,79],[86,60],[83,41],[75,25],[64,14],[50,10]]],
  P: [[[24,10],[24,110]],[[24,10],[50,10],[60,12],[68,18],[74,26],[76,36],[74,46],[68,54],[60,60],[50,62],[24,62]]],
  Q: [[[50,10],[36,14],[25,25],[17,41],[14,60],[17,79],[25,95],[36,106],[50,110],[64,106],[75,95],[83,79],[86,60],[83,41],[75,25],[64,14],[50,10]],[[60,88],[86,114]]],
  R: [[[24,10],[24,110]],[[24,10],[50,10],[60,12],[68,18],[74,26],[76,36],[74,46],[68,54],[60,60],[50,62],[24,62]],[[46,62],[80,110]]],
  S: [[[74,26],[60,12],[40,14],[28,34],[36,52],[56,60],[70,70],[74,88],[60,106],[38,106],[26,92]]],
  T: [[[50,10],[50,110]],[[14,10],[86,10]]],
  U: [[[20,10],[20,72],[28,96],[42,108],[58,108],[72,96],[80,72],[80,10]]],
  V: [[[16,10],[50,110],[50,110],[84,10]]],
  W: [[[8,10],[28,110],[28,110],[50,46],[50,46],[72,110],[72,110],[92,10]]],
  X: [[[18,10],[82,110]],[[82,10],[18,110]]],
  Y: [[[16,10],[50,56]],[[84,10],[50,56]],[[50,56],[50,110]]],
  Z: [[[18,10],[82,10],[82,10],[18,110],[18,110],[82,110]]],
  a: [[[63,67],[55,61],[44,60],[33,62],[24,68],[18,77],[16,88],[18,98],[24,105],[33,109],[44,110],[54,107],[62,100],[66,90],[66,60],[66,60],[66,110]]],
  b: [[[24,10],[24,110]],[[24,72],[40,62],[56,66],[64,82],[60,100],[44,110],[24,110]]],
  c: [[[63,65],[54,61],[44,60],[34,63],[25,68],[20,76],[18,85],[20,94],[25,102],[34,107],[44,110],[54,109],[63,105]]],
  d: [[[63,67],[55,61],[44,60],[33,62],[24,68],[18,77],[16,88],[18,98],[24,105],[33,109],[44,110],[54,107],[62,100],[66,90],[66,10],[66,10],[66,110]]],
  e: [[[30,86],[68,84],[69,72],[59,62],[43,62],[33,72],[30,88],[34,100],[46,108],[60,107],[70,99]]],
  f: [[[68,22],[56,10],[42,12],[36,28],[36,110]],[[20,64],[58,64]]],
  g: [[[63,67],[55,61],[44,60],[33,62],[24,68],[18,77],[16,88],[18,98],[24,105],[33,109],[44,110],[54,107],[62,100],[66,90],[66,60],[66,60],[66,122],[60,135],[46,140],[32,133]]],
  h: [[[24,10],[24,110]],[[24,88],[26,68],[38,60],[52,62],[60,74],[60,110]]],
  i: [[[50,60],[50,110]],[[50,34]]],
  j: [[[56,60],[56,120],[48,136],[32,138],[24,128]],[[56,34]]],
  k: [[[24,10],[24,110]],[[64,62],[26,90]],[[34,84],[68,110]]],
  l: [[[48,10],[48,110]]],
  m: [[[12,60],[12,110]],[[12,88],[14,68],[24,60],[36,62],[40,76],[40,110],[40,110],[40,88],[42,68],[54,60],[66,62],[70,76],[70,110]]],
  n: [[[24,60],[24,110]],[[24,88],[26,68],[38,60],[52,62],[58,76],[58,110]]],
  o: [[[46,60],[34,62],[24,69],[19,79],[19,91],[24,101],[34,108],[46,110],[58,108],[68,101],[73,91],[73,79],[68,69],[58,62],[46,60]]],
  p: [[[24,60],[24,140]],[[24,70],[40,60],[56,64],[64,80],[60,98],[44,110],[24,110]]],
  q: [[[63,67],[55,61],[44,60],[33,62],[24,68],[18,77],[16,88],[18,98],[24,105],[33,109],[44,110],[54,107],[62,100],[66,90],[66,60],[66,60],[66,140],[66,140],[80,134]]],
  r: [[[28,60],[28,110]],[[28,84],[32,66],[44,60],[58,62],[64,68]]],
  s: [[[68,74],[55,60],[37,61],[28,73],[33,85],[50,88],[63,95],[63,105],[50,110],[34,106],[28,98]]],
  t: [[[46,20],[46,110]],[[26,60],[66,60]]],
  u: [[[22,60],[22,92],[30,106],[44,110],[56,104],[64,88],[64,60],[64,60],[64,110]]],
  v: [[[20,60],[46,110],[46,110],[72,60]]],
  w: [[[8,60],[24,110],[24,110],[40,72],[40,72],[56,110],[56,110],[74,60]]],
  x: [[[22,60],[68,110]],[[68,60],[22,110]]],
  y: [[[22,60],[48,110]],[[74,60],[32,140]]],
  z: [[[24,60],[68,60],[68,60],[24,110],[24,110],[68,110]]],
};

export const DEFAULT_TRACE_WORDS: readonly string[] = ['Bofur', 'Mom', 'Dad', 'Star'];
