/**
 * Typed Asset Registry — single source of truth for every image & video asset.
 *
 * `ready: true`  -> optimized WebP/MP4 already present in public/assets/
 * `ready: false` -> Phase 2 Flow placeholder (renders crisp labeled ArtSlot until swapped)
 */

export type AssetAccent = 'sunny' | 'mint' | 'sky' | 'coral' | 'grape';

export interface AssetSpec {
  id: string;
  path: string;
  width: number;
  height: number;
  aspectRatio: string;
  transparent: boolean;
  ready: boolean;
  label: string;
  accent: AssetAccent;
  /** Optional ready fallback asset (e.g. Bofur astronaut while poses await Flow) */
  fallbackId?: string;
}

export const ASSETS = {
  // ---- Backgrounds & Video (ready) ----
  'bg-space-scene': {
    id: 'bg-space-scene',
    path: 'assets/bg/space-scene.webp',
    width: 1920,
    height: 1080,
    aspectRatio: '16 / 9',
    transparent: false,
    ready: true,
    label: 'Deep Space Scene',
    accent: 'sky',
  },
  'intro-video': {
    id: 'intro-video',
    path: 'assets/video/intro-bofur-rocket.mp4',
    width: 1920,
    height: 1080,
    aspectRatio: '16 / 9',
    transparent: false,
    ready: true,
    label: 'Bofur Rocket Intro',
    accent: 'sunny',
  },

  // ---- Home Hero Toys & 6 World Planets (ready) ----
  'bofur-astronaut': {
    id: 'bofur-astronaut',
    path: 'assets/bofur/astronaut.webp',
    width: 800,
    height: 960,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Astronaut',
    accent: 'sunny',
  },
  'home-rocket': {
    id: 'home-rocket',
    path: 'assets/home/rocket-coral.webp',
    width: 640,
    height: 640,
    aspectRatio: '1 / 1',
    transparent: true,
    ready: true,
    label: 'Coral Rocket',
    accent: 'coral',
  },
  'home-moon': {
    id: 'home-moon',
    path: 'assets/home/moon-smiling.webp',
    width: 640,
    height: 640,
    aspectRatio: '1 / 1',
    transparent: true,
    ready: true,
    label: 'Smiling Moon',
    accent: 'sunny',
  },
  'planet-phonics': {
    id: 'planet-phonics',
    path: 'assets/planets/phonics.webp',
    width: 720,
    height: 720,
    aspectRatio: '1 / 1',
    transparent: true,
    ready: true,
    label: 'Phonics Planet',
    accent: 'sunny',
  },
  'planet-counting': {
    id: 'planet-counting',
    path: 'assets/planets/counting.webp',
    width: 780,
    height: 640,
    aspectRatio: '6 / 5',
    transparent: true,
    ready: true,
    label: 'Counting Planet',
    accent: 'mint',
  },
  'planet-space': {
    id: 'planet-space',
    path: 'assets/planets/space.webp',
    width: 780,
    height: 640,
    aspectRatio: '6 / 5',
    transparent: true,
    ready: true,
    label: 'Space Planet',
    accent: 'sky',
  },
  'planet-colours': {
    id: 'planet-colours',
    path: 'assets/planets/colours.webp',
    width: 780,
    height: 640,
    aspectRatio: '6 / 5',
    transparent: true,
    ready: true,
    label: 'Colours Planet',
    accent: 'coral',
  },
  'planet-shapes': {
    id: 'planet-shapes',
    path: 'assets/planets/shapes.webp',
    width: 720,
    height: 640,
    aspectRatio: '9 / 8',
    transparent: true,
    ready: true,
    label: 'Shapes Planet',
    accent: 'sunny',
  },
  'planet-memory': {
    id: 'planet-memory',
    path: 'assets/planets/memory.webp',
    width: 780,
    height: 640,
    aspectRatio: '6 / 5',
    transparent: true,
    ready: true,
    label: 'Memory Planet',
    accent: 'grape',
  },

  // ---- Bofur 6 Expressive Poses (Phase 2 Flow cutouts; fallback to bofur-astronaut) ----
  'bofur-pose-idle': {
    id: 'bofur-pose-idle',
    path: 'assets/bofur/pose-idle.webp',
    width: 640,
    height: 768,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Idle Pose',
    accent: 'sunny',
    fallbackId: 'bofur-astronaut',
  },
  'bofur-pose-waving': {
    id: 'bofur-pose-waving',
    path: 'assets/bofur/pose-waving.webp',
    width: 640,
    height: 768,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Waving Pose',
    accent: 'sunny',
    fallbackId: 'bofur-astronaut',
  },
  'bofur-pose-happy': {
    id: 'bofur-pose-happy',
    path: 'assets/bofur/pose-happy.webp',
    width: 640,
    height: 768,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Happy Cheer',
    accent: 'mint',
    fallbackId: 'bofur-astronaut',
  },
  'bofur-pose-listening': {
    id: 'bofur-pose-listening',
    path: 'assets/bofur/pose-listening.webp',
    width: 640,
    height: 768,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Listening Pose',
    accent: 'sky',
    fallbackId: 'bofur-astronaut',
  },
  'bofur-pose-thinking': {
    id: 'bofur-pose-thinking',
    path: 'assets/bofur/pose-thinking.webp',
    width: 640,
    height: 768,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Thinking Pose',
    accent: 'grape',
    fallbackId: 'bofur-astronaut',
  },
  'bofur-pose-try-again': {
    id: 'bofur-pose-try-again',
    path: 'assets/bofur/pose-try-again.webp',
    width: 640,
    height: 768,
    aspectRatio: '5 / 6',
    transparent: true,
    ready: true,
    label: 'Bofur Gentle Encourage',
    accent: 'coral',
    fallbackId: 'bofur-astronaut',
  },

  // ---- Existing Ready Activity Sprites ----
  'phonics-paw': {
    id: 'phonics-paw',
    path: 'assets/phonics/bofur-paw.webp',
    width: 256,
    height: 256,
    aspectRatio: '1 / 1',
    transparent: true,
    ready: true,
    label: 'Bofur Tracing Paw',
    accent: 'sunny',
  },
  'shapes-city-bg': {
    id: 'shapes-city-bg',
    path: 'assets/shapes/city-bg.webp',
    width: 1200,
    height: 800,
    aspectRatio: '3 / 2',
    transparent: false,
    ready: true,
    label: 'Shape City Skyline',
    accent: 'sky',
  },

  // ---- Space World Sprites (ready) ----
  'space-sun': { id: 'space-sun', path: 'assets/space/sun.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Smiling Sun', accent: 'sunny' },
  'space-mercury': { id: 'space-mercury', path: 'assets/space/mercury.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Mercury', accent: 'sky' },
  'space-venus': { id: 'space-venus', path: 'assets/space/venus.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Venus', accent: 'sunny' },
  'space-earth': { id: 'space-earth', path: 'assets/space/earth.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Earth', accent: 'mint' },
  'space-mars': { id: 'space-mars', path: 'assets/space/mars.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Mars', accent: 'coral' },
  'space-jupiter': { id: 'space-jupiter', path: 'assets/space/jupiter.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Jupiter', accent: 'coral' },
  'space-saturn': { id: 'space-saturn', path: 'assets/space/saturn.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Saturn', accent: 'sunny' },
  'space-uranus': { id: 'space-uranus', path: 'assets/space/uranus.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Uranus', accent: 'mint' },
  'space-neptune': { id: 'space-neptune', path: 'assets/space/neptune.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Neptune', accent: 'sky' },
  'space-moon': { id: 'space-moon', path: 'assets/space/moon.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Full Moon Buddy', accent: 'sunny' },
  'space-asteroid': { id: 'space-asteroid', path: 'assets/space/asteroid.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Asteroid', accent: 'grape' },
  'space-comet': { id: 'space-comet', path: 'assets/space/comet.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Comet', accent: 'sky' },
  'space-constellation': { id: 'space-constellation', path: 'assets/space/constellation.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Corgi Constellation', accent: 'sunny' },
  'space-rover': { id: 'space-rover', path: 'assets/space/rover.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Space Rover', accent: 'coral' },
  'space-satellite': { id: 'space-satellite', path: 'assets/space/satellite.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Satellite', accent: 'mint' },
  'space-shooting-star': { id: 'space-shooting-star', path: 'assets/space/shooting-star.webp', width: 512, height: 512, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Shooting Star', accent: 'sunny' },

  // ---- Phase 2 Flow Placeholders: Phonics Hub (5) ----
  'hub-phonics-sounds': { id: 'hub-phonics-sounds', path: 'assets/hubs/phonics-sounds.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Letter Sounds Icon', accent: 'sunny' },
  'hub-phonics-blend': { id: 'hub-phonics-blend', path: 'assets/hubs/phonics-blend.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Blend It Icon', accent: 'mint' },
  'hub-phonics-spell': { id: 'hub-phonics-spell', path: 'assets/hubs/phonics-spell.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Spell It Icon', accent: 'sky' },
  'hub-phonics-trace': { id: 'hub-phonics-trace', path: 'assets/hubs/phonics-trace.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Tracing Icon', accent: 'coral' },
  'hub-phonics-games': { id: 'hub-phonics-games', path: 'assets/hubs/phonics-games.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Phonics Games Icon', accent: 'grape' },

  // ---- Phase 2 Flow Placeholders: Counting Hub (6) + Countable Sprites (2) ----
  'hub-counting-count': { id: 'hub-counting-count', path: 'assets/hubs/counting-count.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Count Them Icon', accent: 'mint' },
  'hub-counting-peek': { id: 'hub-counting-peek', path: 'assets/hubs/counting-peek.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Quick Peek Icon', accent: 'sunny' },
  'hub-counting-bonds': { id: 'hub-counting-bonds', path: 'assets/hubs/counting-bonds.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Make 5 Icon', accent: 'grape' },
  'hub-counting-hop': { id: 'hub-counting-hop', path: 'assets/hubs/counting-hop.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Number Hop Icon', accent: 'sky' },
  'hub-counting-up': { id: 'hub-counting-up', path: 'assets/hubs/counting-up.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Count Up Icon', accent: 'sunny' },
  'counting-star-buddy': { id: 'counting-star-buddy', path: 'assets/counting/star-buddy.webp', width: 320, height: 320, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Star Buddy', accent: 'sunny', fallbackId: 'space-shooting-star' },
  'counting-ufo-buddy': { id: 'counting-ufo-buddy', path: 'assets/counting/ufo-buddy.webp', width: 320, height: 320, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Friendly UFO', accent: 'mint', fallbackId: 'space-satellite' },

  // ---- Phase 2 Flow Placeholders: Space World Upgrades (1) ----
  'space-house-marker': { id: 'space-house-marker', path: 'assets/space/house-marker.webp', width: 256, height: 256, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Cosy Space House', accent: 'sunny' },

  // ---- Phase 2 Flow Placeholders: Colours Hub (4) ----
  'hub-colours-mix': { id: 'hub-colours-mix', path: 'assets/hubs/colours-mix.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Mix Paints Icon', accent: 'coral' },
  'hub-colours-rainbow': { id: 'hub-colours-rainbow', path: 'assets/hubs/colours-rainbow.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Rainbow Icon', accent: 'sunny' },
  'hub-colours-draw': { id: 'hub-colours-draw', path: 'assets/hubs/colours-draw.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Draw & Colour Icon', accent: 'mint' },
  'hub-colours-rgb': { id: 'hub-colours-rgb', path: 'assets/hubs/colours-rgb.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'RGB Light Lab Icon', accent: 'sky' },

  // ---- Phase 2 Flow Placeholders: Shapes Hub (5) ----
  'hub-shapes-detective': { id: 'hub-shapes-detective', path: 'assets/hubs/shapes-detective.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Sides & Corners Icon', accent: 'sunny' },
  'hub-shapes-sticks': { id: 'hub-shapes-sticks', path: 'assets/hubs/shapes-sticks.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Build a Shape Icon', accent: 'mint' },
  'hub-shapes-puzzle': { id: 'hub-shapes-puzzle', path: 'assets/hubs/shapes-puzzle.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Shape Puzzles Icon', accent: 'grape' },
  'hub-shapes-lab': { id: 'hub-shapes-lab', path: 'assets/hubs/shapes-lab.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Roll or Stack Icon', accent: 'sky' },
  'hub-shapes-city': { id: 'hub-shapes-city', path: 'assets/hubs/shapes-city.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'My Shape City Icon', accent: 'sunny' },

  // ---- Phase 2 Flow Placeholders: Memory World (5) ----
  'memory-card-back': { id: 'memory-card-back', path: 'assets/memory/card-back.webp', width: 400, height: 480, aspectRatio: '5 / 6', transparent: false, ready: true, label: 'Star Card Back', accent: 'grape' },
  'hub-memory-space': { id: 'hub-memory-space', path: 'assets/hubs/memory-space.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Space Friends Deck', accent: 'sky' },
  'hub-memory-letters': { id: 'hub-memory-letters', path: 'assets/hubs/memory-letters.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Letter Pairs Deck', accent: 'sunny' },
  'hub-memory-numbers': { id: 'hub-memory-numbers', path: 'assets/hubs/memory-numbers.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Numbers & Dots Deck', accent: 'mint' },
  'hub-memory-shapes': { id: 'hub-memory-shapes', path: 'assets/hubs/memory-shapes.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Shapes & Colours Deck', accent: 'coral' },

  // ---- Bonus Polish Wave: Custom Space Hub Icons (5) + Colours Storybook Props (6) ----
  'hub-space-build': { id: 'hub-space-build', path: 'assets/hubs/space-build.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Build Solar System Icon', accent: 'sunny' },
  'hub-space-spin': { id: 'hub-space-spin', path: 'assets/hubs/space-spin.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Day & Night Icon', accent: 'sky' },
  'hub-space-detective': { id: 'hub-space-detective', path: 'assets/hubs/space-detective.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Planet Detective Icon', accent: 'grape' },
  'hub-space-sort': { id: 'hub-space-sort', path: 'assets/hubs/space-sort.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Sort & Line Up Icon', accent: 'mint' },
  'hub-space-station': { id: 'hub-space-station', path: 'assets/hubs/space-station.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'My Space Station Icon', accent: 'sunny' },
  'colours-mix-cauldron': { id: 'colours-mix-cauldron', path: 'assets/colours/mix-cauldron.webp', width: 512, height: 420, aspectRatio: '6 / 5', transparent: true, ready: true, label: 'Magic Paint Cauldron', accent: 'grape' },
  'colours-rainbow-cloud': { id: 'colours-rainbow-cloud', path: 'assets/colours/rainbow-cloud.webp', width: 512, height: 360, aspectRatio: '4 / 3', transparent: true, ready: true, label: 'Smiling Rainbow Cloud', accent: 'sky' },
  'colours-tool-fill': { id: 'colours-tool-fill', path: 'assets/colours/tool-fill.webp', width: 256, height: 256, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Fill Paint Bucket Icon', accent: 'coral' },
  'colours-tool-brush': { id: 'colours-tool-brush', path: 'assets/colours/tool-brush.webp', width: 256, height: 256, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Paintbrush Tool Icon', accent: 'mint' },
  'colours-tool-crayon': { id: 'colours-tool-crayon', path: 'assets/colours/tool-crayon.webp', width: 256, height: 256, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Crayon Tool Icon', accent: 'sunny' },
  'colours-tool-eraser': { id: 'colours-tool-eraser', path: 'assets/colours/tool-eraser.webp', width: 256, height: 256, aspectRatio: '1 / 1', transparent: true, ready: true, label: 'Eraser Tool Icon', accent: 'sky' },
} as const satisfies Record<string, AssetSpec>;

export type AssetId = keyof typeof ASSETS;

export function getAsset(id: AssetId): AssetSpec {
  return ASSETS[id];
}

export function getPendingFlowAssets(): AssetSpec[] {
  return Object.values(ASSETS).filter((a) => !a.ready);
}
