/**
 * Space World Data — Solar System planets, moon phases, spotter objects,
 * and Space Station collectible treasures.
 */
import type { AssetId } from './assets';

export interface PlanetInfo {
  id: string;
  name: string;
  assetId: AssetId;
  orbitR: number;
  placedSize: number;
  vistaR: number;
  vistaAngle: number;
  vistaSize: number;
  sizeD: number;
  kind: 'rocky' | 'giant';
  angle: number;
  speed: number;
  fact: string;
  clue: string;
  trait: string;
  orderWord: string;
}

export const SPACE_PLANETS: readonly PlanetInfo[] = [
  {
    id: 'mercury', name: 'Mercury', assetId: 'space-mercury', orbitR: 86, placedSize: 38,
    vistaR: 300, vistaAngle: -13, vistaSize: 56, sizeD: 112,
    kind: 'rocky', angle: 20, speed: 22,
    fact: 'Mercury! The littlest planet, right next to the Sun!',
    clue: 'I am the smallest planet, covered in craters, and I live closest to the Sun!',
    trait: 'the tiny crater planet closest to the Sun', orderWord: 'first',
  },
  {
    id: 'venus', name: 'Venus', assetId: 'space-venus', orbitR: 118, placedSize: 48,
    vistaR: 400, vistaAngle: 12, vistaSize: 78, sizeD: 152,
    kind: 'rocky', angle: 158, speed: 16,
    fact: 'Venus! Wrapped in thick golden clouds, the hottest planet!',
    clue: 'I am wrapped in thick golden clouds and I am the hottest planet!',
    trait: 'the hot golden cloudy planet', orderWord: 'second',
  },
  {
    id: 'earth', name: 'Earth', assetId: 'space-earth', orbitR: 152, placedSize: 52,
    vistaR: 505, vistaAngle: -10, vistaSize: 70, sizeD: 158,
    kind: 'rocky', angle: 296, speed: 13,
    fact: 'Earth! Our home! The only planet with people, plants, and corgis!',
    clue: 'I am covered in blue water and I am the only planet with life!',
    trait: 'the blue water planet we live on', orderWord: 'third',
  },
  {
    id: 'mars', name: 'Mars', assetId: 'space-mars', orbitR: 186, placedSize: 46,
    vistaR: 610, vistaAngle: 11, vistaSize: 64, sizeD: 130,
    kind: 'rocky', angle: 74, speed: 10,
    fact: 'Mars! The Red Planet where robot rovers drive!',
    clue: 'I am the Red Planet where robot rovers drive!',
    trait: 'the rusty Red Planet', orderWord: 'fourth',
  },
  {
    id: 'jupiter', name: 'Jupiter', assetId: 'space-jupiter', orbitR: 226, placedSize: 72,
    vistaR: 740, vistaAngle: -7, vistaSize: 138, sizeD: 320,
    kind: 'giant', angle: 212, speed: 6,
    fact: 'Jupiter! The biggest planet of all, with a giant red storm!',
    clue: 'I am the biggest planet and I have a giant red storm!',
    trait: 'the biggest planet with a red storm', orderWord: 'fifth',
  },
  {
    id: 'saturn', name: 'Saturn', assetId: 'space-saturn', orbitR: 268, placedSize: 80,
    vistaR: 882, vistaAngle: 7, vistaSize: 138, sizeD: 294,
    kind: 'giant', angle: 332, speed: 4.4,
    fact: 'Saturn! With giant sparkling rings made of ice and rock!',
    clue: 'I have giant sparkling rings made of ice and rock!',
    trait: 'the planet with big sparkling rings', orderWord: 'sixth',
  },
  {
    id: 'uranus', name: 'Uranus', assetId: 'space-uranus', orbitR: 306, placedSize: 58,
    vistaR: 1012, vistaAngle: -9, vistaSize: 118, sizeD: 266,
    kind: 'giant', angle: 110, speed: 3.2,
    fact: 'Uranus! It spins sideways like a rolling ball!',
    clue: 'I roll around the Sun tipped right over on my side!',
    trait: 'the pale mint planet on its side', orderWord: 'seventh',
  },
  {
    id: 'neptune', name: 'Neptune', assetId: 'space-neptune', orbitR: 342, placedSize: 56,
    vistaR: 1134, vistaAngle: 8, vistaSize: 112, sizeD: 256,
    kind: 'giant', angle: 248, speed: 2.4,
    fact: 'Neptune! The farthest planet, dark blue with super fast winds!',
    clue: 'I am the farthest planet from the Sun and my winds are the fastest!',
    trait: 'the far dark-blue windy planet', orderWord: 'eighth',
  },
];

export function planetById(id: string): PlanetInfo | undefined {
  return SPACE_PLANETS.find((p) => p.id === id);
}

export interface StationTreasure {
  id: string;
  name: string;
  assetId: AssetId;
  w: number;
}

export const STATION_TREASURES: readonly StationTreasure[] = [
  { id: 'rocket', name: 'rocket', assetId: 'home-rocket', w: 86 },
  { id: 'bofur', name: 'astronaut Bofur', assetId: 'bofur-astronaut', w: 108 },
  { id: 'rover', name: 'rover', assetId: 'space-rover', w: 108 },
  { id: 'satellite', name: 'satellite', assetId: 'space-satellite', w: 118 },
  { id: 'shooting-star', name: 'shooting star', assetId: 'space-shooting-star', w: 118 },
  { id: 'constellation', name: 'corgi constellation', assetId: 'space-constellation', w: 126 },
  { id: 'moon-buddy', name: 'moon buddy', assetId: 'space-moon', w: 86 },
];
