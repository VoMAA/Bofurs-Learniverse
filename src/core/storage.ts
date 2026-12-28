/**
 * Unified Offline Storage, Daycare Space Cubbies & Adaptive Skill Engine.
 *
 * - Stores 100% locally in localStorage (zero tracking, zero network, Play Store Families compliant).
 * - Losslessly maps 'cubby-1' (Rocket) to 'bofur-learniverse-v3' and stores additional daycare
 *   learner cubbies ('cubby-2'..'cubby-8') + 'free-play' ("Class Free Play") in separate per-cubby
 *   keys so base64 Art Shelves never bloat a single JSON write.
 * - Keeps `muted` and `introSeen` device-wide while isolating `voiceSpeed`, `calmMode`,
 *   `customTraceName`, `phonics`, `skills`, `spaceStation`, `shapeCity`, and `artShelf` per cubby.
 * - Provides adaptive leveling (levels 1–3, rolling last-5 accuracy >= 80% upgrades,
 *   2 consecutive misses step down & restore visual guides) plus teacher differentiation overrides.
 */
import type { AssetId } from '../data/assets';

export interface SkillRecord {
  attempts: number;
  correct: number;
  level: 1 | 2 | 3;
  history: boolean[];
  missStreak: number;
}

export interface LetterSkill {
  heard: boolean;
  word: boolean;
  traced: boolean;
}

export interface PlacedItem {
  kind: string;
  x: number;
  y: number;
}

export type VoiceSpeed = 'slow' | 'normal';

export interface SavedArtwork {
  id: string;
  title: string;
  createdAt: string;
  dataUrl: string;
}

export interface CubbyMeta {
  id: string;
  label: string;
  icon: AssetId;
  isFreePlay?: boolean;
}

export const CUBBY_PRESETS: ReadonlyArray<{ label: string; icon: AssetId }> = [
  { label: 'Rocket', icon: 'home-rocket' },
  { label: 'Moon', icon: 'home-moon' },
  { label: 'Star', icon: 'counting-star-buddy' },
  { label: 'UFO', icon: 'counting-ufo-buddy' },
  { label: 'Rover', icon: 'space-rover' },
  { label: 'Satellite', icon: 'space-satellite' },
  { label: 'Comet', icon: 'space-shooting-star' },
  { label: 'Astronaut', icon: 'bofur-astronaut' },
];

export const FREE_PLAY_CUBBY: CubbyMeta = {
  id: 'free-play',
  label: 'Class Free Play',
  icon: 'planet-space',
  isFreePlay: true,
};

export const ALL_SKILLS = {
  // Phonics
  phonics_sound_match: { world: 'phonics', label: 'Letter-sound & first-sound matching' },
  phonics_cvc_words: { world: 'phonics', label: 'CVC word blending & spelling' },
  // Counting
  correspondence_10: { world: 'counting', label: 'Counting objects (1–10)' },
  cardinality_give_n: { world: 'counting', label: 'Give Bofur N (cardinality)' },
  subitizing_5: { world: 'counting', label: 'Quick-peek subitizing (1–5)' },
  bonds_5: { world: 'counting', label: 'Number bonds to 5' },
  bonds_10: { world: 'counting', label: 'Number bonds to 10' },
  counting_on_back: { world: 'counting', label: 'Number line hopping (forward & back)' },
  place_value_skip: { world: 'counting', label: 'Skip counting & place value (+1, +5, +10, +100)' },
  compare_sets: { world: 'counting', label: 'More, fewer, same' },
  teens_11_20: { world: 'counting', label: 'Teen numbers (11–20)' },
  // Space
  day_night_rotation: { world: 'space', label: 'Day & night (Earth spins)' },
  planet_order_8: { world: 'space', label: 'Planet order from the Sun' },
  planet_traits: { world: 'space', label: 'Planet detective traits' },
  rocky_vs_giant: { world: 'space', label: 'Rocky vs. giant & planet sizes' },
  // Colours
  colour_mixing: { world: 'colours', label: 'Colour mixing, rainbow & light lab' },
  // Shapes
  shapes_2d_varied: { world: 'shapes', label: '2D shapes (circle, triangle, square, rectangle)' },
  attributes_sides_corners: { world: 'shapes', label: 'Sides & corners' },
  compose_shapes: { world: 'shapes', label: 'Building & shape puzzles' },
  shapes_3d_solid: { world: 'shapes', label: '3D solids (roll, stack, slide, stamp)' },
  // Memory
  memory_matching: { world: 'memory', label: 'Space memory matching' },
} as const;

export type SkillId = keyof typeof ALL_SKILLS;

export interface LearniverseData {
  v: 3;
  introSeen: boolean;
  muted: boolean;
  voiceSpeed: VoiceSpeed;
  calmMode: boolean;
  customTraceName: string;
  phonics: {
    taught: string[];
    skills: Record<string, LetterSkill>;
    lastLetter: string | null;
  };
  skills: Record<SkillId, SkillRecord>;
  spaceStation: {
    unlocked: Record<string, number>;
    placed: PlacedItem[];
    nextItem: number;
  };
  shapeCity: PlacedItem[];
  artShelf: SavedArtwork[];
}

interface CubbyRegistry {
  v: 1;
  activeId: string;
  deviceMuted?: boolean;
  deviceIntroSeen?: boolean;
  cubbies: CubbyMeta[];
}

const STORAGE_KEY = 'bofur-learniverse-v3';
const CUBBIES_KEY = 'bofur-cubbies-v1';
const VALID_LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function storageKeyForCubby(cubbyId: string): string {
  return cubbyId === 'cubby-1' ? STORAGE_KEY : `${STORAGE_KEY}-${cubbyId}`;
}

export function blankSkill(): SkillRecord {
  return { attempts: 0, correct: 0, level: 1, history: [], missStreak: 0 };
}

function cleanSkill(raw: unknown): SkillRecord {
  if (!raw || typeof raw !== 'object') return blankSkill();
  const obj = raw as Record<string, unknown>;
  const num = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  };
  const lvl = Math.min(3, Math.max(1, num(obj.level, 1))) as 1 | 2 | 3;
  const hist = Array.isArray(obj.history)
    ? obj.history.filter((x): x is boolean => typeof x === 'boolean').slice(-20)
    : [];
  return {
    attempts: num(obj.attempts, 0),
    correct: num(obj.correct, 0),
    level: lvl,
    history: hist,
    missStreak: num(obj.missStreak, 0),
  };
}

function createFreshData(): LearniverseData {
  const skills = {} as Record<SkillId, SkillRecord>;
  (Object.keys(ALL_SKILLS) as SkillId[]).forEach((k) => {
    skills[k] = blankSkill();
  });
  return {
    v: 3,
    introSeen: false,
    muted: false,
    voiceSpeed: 'normal',
    calmMode: false,
    customTraceName: '',
    phonics: { taught: [], skills: {}, lastLetter: null },
    skills,
    spaceStation: { unlocked: {}, placed: [], nextItem: 0 },
    shapeCity: [],
    artShelf: [],
  };
}

function defaultCubbies(): CubbyMeta[] {
  return [
    ...CUBBY_PRESETS.slice(0, 4).map((p, idx) => ({
      id: `cubby-${idx + 1}`,
      label: p.label,
      icon: p.icon,
    })),
    { ...FREE_PLAY_CUBBY },
  ];
}

export function sanitizeTraceName(input: string): string {
  const lettersOnly = input.replace(/[^a-zA-Z]/g, '').slice(0, 14);
  if (!lettersOnly) return '';
  return lettersOnly[0].toUpperCase() + lettersOnly.slice(1).toLowerCase();
}

export interface SkillUpdatePayload {
  skillId: SkillId;
  attempts: number;
  accuracy: number;
  level: 1 | 2 | 3;
}

class StorageStore {
  private registry: CubbyRegistry;
  private data: LearniverseData;
  private saveFailed = false;
  private memStore = new Map<string, string>();
  private skillSubscribers = new Set<(p: SkillUpdatePayload) => void>();
  private cubbySubscribers = new Set<(c: CubbyMeta) => void>();

  constructor() {
    this.registry = this.loadRegistry();
    this.data = this.loadCubbyData(this.registry.activeId);
    if (this.registry.deviceMuted === undefined) this.registry.deviceMuted = this.data.muted;
    if (this.registry.deviceIntroSeen === undefined) this.registry.deviceIntroSeen = this.data.introSeen;
    this.data.muted = Boolean(this.registry.deviceMuted);
    this.data.introSeen = Boolean(this.registry.deviceIntroSeen);
    this.applyDomComfort();
  }

  private safeGet(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const val = window.localStorage.getItem(key);
        if (val !== null) return val;
      }
    } catch {
      // fall through to session memory map
    }
    return this.memStore.get(key) ?? null;
  }

  private safeSet(key: string, val: string): boolean {
    this.memStore.set(key, val);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, val);
      }
      return true;
    } catch {
      return false;
    }
  }

  private loadRegistry(): CubbyRegistry {
    const raw = this.safeGet(CUBBIES_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<CubbyRegistry>;
        if (parsed && Array.isArray(parsed.cubbies) && parsed.cubbies.length > 0) {
          const validIcons = new Set<string>([...CUBBY_PRESETS.map((p) => p.icon), FREE_PLAY_CUBBY.icon]);
          const cleaned: CubbyMeta[] = parsed.cubbies
            .filter((c): c is CubbyMeta => Boolean(c && typeof c.id === 'string' && typeof c.label === 'string'))
            .slice(0, 9)
            .map((c, idx) => ({
              id: c.id,
              label: c.label.slice(0, 18) || `Cubby ${idx + 1}`,
              icon: validIcons.has(c.icon) ? c.icon : CUBBY_PRESETS[idx % CUBBY_PRESETS.length].icon,
              isFreePlay: Boolean(c.isFreePlay || c.id === 'free-play'),
            }));
          if (!cleaned.some((c) => c.id === 'cubby-1')) {
            cleaned.unshift({ id: 'cubby-1', label: 'Rocket', icon: 'home-rocket' });
          }
          if (!cleaned.some((c) => c.id === 'free-play')) {
            cleaned.push({ ...FREE_PLAY_CUBBY });
          }
          const activeId = cleaned.some((c) => c.id === parsed.activeId) ? parsed.activeId! : 'cubby-1';
          return {
            v: 1,
            activeId,
            deviceMuted: typeof parsed.deviceMuted === 'boolean' ? parsed.deviceMuted : undefined,
            deviceIntroSeen: typeof parsed.deviceIntroSeen === 'boolean' ? parsed.deviceIntroSeen : undefined,
            cubbies: cleaned,
          };
        }
      } catch {
        // ignore corrupt registry
      }
    }
    return {
      v: 1,
      activeId: 'cubby-1',
      cubbies: defaultCubbies(),
    };
  }

  private saveRegistry(): void {
    if (!this.safeSet(CUBBIES_KEY, JSON.stringify(this.registry))) {
      this.saveFailed = true;
    }
  }

  private parseV3Payload(rawV3: string): LearniverseData | null {
    try {
      const d = JSON.parse(rawV3) as Partial<LearniverseData>;
      if (!d || typeof d !== 'object') return null;
      const fresh = createFreshData();
      fresh.introSeen = Boolean(d.introSeen);
      fresh.muted = Boolean(d.muted);
      fresh.voiceSpeed = d.voiceSpeed === 'slow' ? 'slow' : 'normal';
      fresh.calmMode = Boolean(d.calmMode);
      fresh.customTraceName = typeof d.customTraceName === 'string' ? sanitizeTraceName(d.customTraceName) : '';
      if (Array.isArray(d.artShelf)) {
        fresh.artShelf = d.artShelf
          .filter(
            (a): a is SavedArtwork =>
              Boolean(a && typeof a.id === 'string' && typeof a.dataUrl === 'string' && a.dataUrl.startsWith('data:image/')),
          )
          .slice(0, 6)
          .map((a) => ({
            id: a.id,
            title: typeof a.title === 'string' ? a.title.slice(0, 40) : 'My Drawing',
            createdAt: typeof a.createdAt === 'string' ? a.createdAt : new Date().toISOString(),
            dataUrl: a.dataUrl,
          }));
      }
      if (d.phonics && typeof d.phonics === 'object') {
        if (Array.isArray(d.phonics.taught)) {
          fresh.phonics.taught = d.phonics.taught.filter(
            (c, i, arr) => typeof c === 'string' && VALID_LETTERS.includes(c) && arr.indexOf(c) === i,
          );
        }
        if (d.phonics.skills && typeof d.phonics.skills === 'object') {
          for (const ch of VALID_LETTERS) {
            const s = d.phonics.skills[ch];
            if (s && typeof s === 'object') {
              fresh.phonics.skills[ch] = { heard: !!s.heard, word: !!s.word, traced: !!s.traced };
            }
          }
        }
        if (typeof d.phonics.lastLetter === 'string' && VALID_LETTERS.includes(d.phonics.lastLetter)) {
          fresh.phonics.lastLetter = d.phonics.lastLetter;
        }
      }
      if (d.skills && typeof d.skills === 'object') {
        (Object.keys(ALL_SKILLS) as SkillId[]).forEach((k) => {
          if (d.skills?.[k]) fresh.skills[k] = cleanSkill(d.skills[k]);
        });
      }
      if (d.spaceStation && typeof d.spaceStation === 'object') {
        if (d.spaceStation.unlocked && typeof d.spaceStation.unlocked === 'object') {
          for (const [k, v] of Object.entries(d.spaceStation.unlocked)) {
            const n = Number(v);
            if (Number.isFinite(n) && n >= 0) fresh.spaceStation.unlocked[k] = Math.min(5, Math.floor(n));
          }
        }
        if (Array.isArray(d.spaceStation.placed)) {
          fresh.spaceStation.placed = d.spaceStation.placed
            .filter((p) => p && typeof p.kind === 'string' && Number.isFinite(p.x) && Number.isFinite(p.y))
            .map((p) => ({ kind: p.kind, x: Math.min(95, Math.max(0, p.x)), y: Math.min(92, Math.max(0, p.y)) }));
        }
        const ni = Number(d.spaceStation.nextItem);
        if (Number.isFinite(ni) && ni >= 0) fresh.spaceStation.nextItem = Math.floor(ni);
      }
      if (Array.isArray(d.shapeCity)) {
        fresh.shapeCity = d.shapeCity
          .filter((p) => p && typeof p.kind === 'string' && Number.isFinite(p.x) && Number.isFinite(p.y))
          .map((p) => ({ kind: p.kind, x: Math.min(94, Math.max(0, p.x)), y: Math.min(92, Math.max(0, p.y)) }));
      }
      return fresh;
    } catch {
      return null;
    }
  }

  private loadCubbyData(cubbyId: string): LearniverseData {
    const rawV3 = this.safeGet(storageKeyForCubby(cubbyId));
    if (rawV3) {
      const parsed = this.parseV3Payload(rawV3);
      if (parsed) return parsed;
    }

    const fresh = createFreshData();
    if (cubbyId !== 'cubby-1') return fresh;

    // Legacy key migration for primary 'cubby-1' (seamless for returning families)
    if (this.safeGet('bofur-learniverse-intro-v1') === '1' || this.safeGet('anya-portal-intro-v1') === '1') {
      fresh.introSeen = true;
    }

    const legacyPhonics = this.safeGet('bofur-progress-v2') || this.safeGet('bofur-progress');
    if (legacyPhonics) {
      try {
        const p = JSON.parse(legacyPhonics);
        if (Array.isArray(p?.taught)) {
          fresh.phonics.taught = p.taught.filter((c: unknown) => typeof c === 'string' && VALID_LETTERS.includes(c));
        }
        if (p?.skills && typeof p.skills === 'object') {
          for (const ch of VALID_LETTERS) {
            const s = p.skills[ch];
            if (s && typeof s === 'object') {
              fresh.phonics.skills[ch] = { heard: !!s.heard, word: !!s.word, traced: !!s.traced };
            }
          }
        }
        fresh.phonics.taught.forEach((ch) => {
          fresh.phonics.skills[ch] = { heard: true, word: true, traced: true };
        });
      } catch {
        // ignore
      }
    }

    for (const key of ['bofur-counting-v1', 'bofur-space-v1', 'bofur-shapes-v1']) {
      const raw = this.safeGet(key);
      if (!raw) continue;
      try {
        const d = JSON.parse(raw);
        if (d?.skills && typeof d.skills === 'object') {
          (Object.keys(ALL_SKILLS) as SkillId[]).forEach((k) => {
            if (d.skills[k]) fresh.skills[k] = cleanSkill(d.skills[k]);
          });
        }
        if (key === 'bofur-space-v1') {
          if (typeof d?.muted === 'boolean') fresh.muted = d.muted;
          if (d?.station?.unlocked) fresh.spaceStation.unlocked = d.station.unlocked;
          if (Array.isArray(d?.station?.placed)) fresh.spaceStation.placed = d.station.placed;
        }
        if (key === 'bofur-shapes-v1' && Array.isArray(d?.city)) {
          fresh.shapeCity = d.city
            .filter((p: Record<string, unknown>) => p && typeof p.type === 'string')
            .map((p: Record<string, unknown>) => ({
              kind: String(p.type),
              x: Number(p.x) || 20,
              y: Number(p.y) || 20,
            }));
        }
      } catch {
        // ignore
      }
    }

    return fresh;
  }

  public save(): void {
    const okData = this.safeSet(storageKeyForCubby(this.registry.activeId), JSON.stringify(this.data));
    this.saveFailed = !okData;
    this.saveRegistry();
    if (typeof document !== 'undefined') {
      const warn = document.getElementById('save-warning');
      if (warn) warn.hidden = !this.saveFailed;
    }
  }

  private applyDomComfort(): void {
    if (typeof document !== 'undefined') {
      document.body?.classList.toggle('is-calm', this.data.calmMode);
      document.body?.classList.toggle('is-calm-mode', this.data.calmMode);
    }
  }

  // ---- Daycare Space Cubbies ----
  public getCubbies(): CubbyMeta[] {
    return this.registry.cubbies.map((c) => ({ ...c }));
  }

  public getActiveCubby(): CubbyMeta {
    return (
      this.registry.cubbies.find((c) => c.id === this.registry.activeId) ??
      this.registry.cubbies[0] ?? { id: 'cubby-1', label: 'Rocket', icon: 'home-rocket' }
    );
  }

  public getCubbyPreview(cubbyId: string): { taughtCount: number; customName: string; artCount: number } {
    if (cubbyId === this.registry.activeId) {
      return {
        taughtCount: this.data.phonics.taught.length,
        customName: this.data.customTraceName,
        artCount: this.data.artShelf.length,
      };
    }
    const snap = this.loadCubbyData(cubbyId);
    return {
      taughtCount: snap.phonics.taught.length,
      customName: snap.customTraceName,
      artCount: snap.artShelf.length,
    };
  }

  public selectCubby(cubbyId: string): CubbyMeta {
    const found = this.registry.cubbies.find((c) => c.id === cubbyId);
    if (!found) return this.getActiveCubby();
    if (this.registry.activeId !== found.id) {
      this.save();
      this.registry.activeId = found.id;
      this.data = this.loadCubbyData(found.id);
      this.data.muted = Boolean(this.registry.deviceMuted);
      this.data.introSeen = Boolean(this.registry.deviceIntroSeen);
      this.saveRegistry();
      this.applyDomComfort();
    }
    const active = { ...found };
    this.cubbySubscribers.forEach((fn) => {
      try {
        fn(active);
      } catch {
        // ignore
      }
    });
    return active;
  }

  public addCubby(): CubbyMeta | null {
    const learners = this.registry.cubbies.filter((c) => !c.isFreePlay);
    if (learners.length >= 8) return null;
    const usedIds = new Set(this.registry.cubbies.map((c) => c.id));
    let nextNum = learners.length + 1;
    while (usedIds.has(`cubby-${nextNum}`)) nextNum++;
    const preset = CUBBY_PRESETS[(nextNum - 1) % CUBBY_PRESETS.length];
    const entry: CubbyMeta = {
      id: `cubby-${nextNum}`,
      label: preset.label,
      icon: preset.icon,
    };
    const freeIdx = this.registry.cubbies.findIndex((c) => c.isFreePlay);
    if (freeIdx >= 0) this.registry.cubbies.splice(freeIdx, 0, entry);
    else this.registry.cubbies.push(entry);
    this.saveRegistry();
    return this.selectCubby(entry.id);
  }

  public onCubbyChange(fn: (c: CubbyMeta) => void): () => void {
    this.cubbySubscribers.add(fn);
    return () => this.cubbySubscribers.delete(fn);
  }

  public getSnapshot(): LearniverseData {
    return JSON.parse(JSON.stringify(this.data)) as LearniverseData;
  }

  public isIntroSeen(): boolean {
    return Boolean(this.registry.deviceIntroSeen ?? this.data.introSeen);
  }

  public markIntroSeen(): void {
    this.registry.deviceIntroSeen = true;
    this.data.introSeen = true;
    this.save();
  }

  public getMuted(): boolean {
    return Boolean(this.registry.deviceMuted ?? this.data.muted);
  }

  public setMuted(muted: boolean): void {
    const val = Boolean(muted);
    this.registry.deviceMuted = val;
    this.data.muted = val;
    this.save();
  }

  public getCustomTraceName(): string {
    return this.data.customTraceName;
  }

  public setCustomTraceName(name: string): string {
    this.data.customTraceName = sanitizeTraceName(name);
    this.save();
    const active = this.getActiveCubby();
    this.cubbySubscribers.forEach((fn) => {
      try {
        fn(active);
      } catch {
        // ignore
      }
    });
    return this.data.customTraceName;
  }

  // ---- Phonics helpers ----
  public getPhonics() {
    return this.data.phonics;
  }

  public markLetterSkill(ch: string, step: keyof LetterSkill): void {
    const low = ch.toLowerCase();
    const cur = this.data.phonics.skills[low] ?? { heard: false, word: false, traced: false };
    cur[step] = true;
    this.data.phonics.skills[low] = cur;
    this.save();
  }

  public markLetterTaught(ch: string): void {
    const low = ch.toLowerCase();
    if (!VALID_LETTERS.includes(low)) return;
    if (!this.data.phonics.taught.includes(low)) {
      this.data.phonics.taught.push(low);
    }
    const prev = this.data.phonics.skills[low];
    this.data.phonics.skills[low] = {
      heard: true,
      word: true,
      traced: prev?.traced ?? false,
    };
    this.save();
  }

  public toggleLetterTaught(ch: string): boolean {
    const low = ch.toLowerCase();
    if (!VALID_LETTERS.includes(low)) return false;
    const idx = this.data.phonics.taught.indexOf(low);
    if (idx >= 0) {
      this.data.phonics.taught.splice(idx, 1);
      this.save();
      return false;
    }
    this.markLetterTaught(low);
    return true;
  }

  public setTaughtLetters(letters: readonly string[]): void {
    const unique: string[] = [];
    for (const raw of letters) {
      const low = raw.toLowerCase();
      if (VALID_LETTERS.includes(low) && !unique.includes(low)) unique.push(low);
    }
    this.data.phonics.taught = unique;
    for (const low of unique) {
      const prev = this.data.phonics.skills[low];
      this.data.phonics.skills[low] = {
        heard: true,
        word: true,
        traced: prev?.traced ?? false,
      };
    }
    this.save();
  }

  public setLastLetter(ch: string): void {
    this.data.phonics.lastLetter = ch.toLowerCase();
    this.save();
  }

  // ---- Adaptive Skills Engine ----
  public getSkill(id: SkillId): SkillRecord {
    return this.data.skills[id];
  }

  public levelOf(id: SkillId): 1 | 2 | 3 {
    return this.data.skills[id]?.level ?? 1;
  }

  public guidesOn(id: SkillId): boolean {
    const s = this.data.skills[id];
    return !s || s.level === 1 || s.missStreak >= 2;
  }

  public maxCountFor(id: SkillId): number {
    const l = this.levelOf(id);
    return l >= 3 ? 20 : l === 2 ? 10 : 5;
  }

  public setSkillLevel(id: SkillId, level: 1 | 2 | 3): void {
    const s = this.data.skills[id];
    if (!s) return;
    s.level = Math.min(3, Math.max(1, Math.floor(level))) as 1 | 2 | 3;
    s.missStreak = 0;
    this.save();
    const last5 = s.history.slice(-5);
    const acc = last5.length ? last5.filter(Boolean).length / last5.length : 0;
    this.notifySkill({
      skillId: id,
      attempts: s.attempts,
      accuracy: Math.round(acc * 100) / 100,
      level: s.level,
    });
  }

  public setAllSkillLevels(level: 1 | 2 | 3): void {
    const clamped = Math.min(3, Math.max(1, Math.floor(level))) as 1 | 2 | 3;
    (Object.keys(ALL_SKILLS) as SkillId[]).forEach((id) => {
      this.data.skills[id].level = clamped;
      this.data.skills[id].missStreak = 0;
    });
    this.save();
  }

  public clearMissStreak(id: SkillId): void {
    const s = this.data.skills[id];
    if (s && s.missStreak > 0) {
      s.missStreak = 0;
      this.save();
    }
  }

  private notifySkill(payload: SkillUpdatePayload): void {
    this.skillSubscribers.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        // ignore subscriber errors
      }
    });
    try {
      window.dispatchEvent(new CustomEvent('bofur-learniverse-skill', { detail: payload }));
    } catch {
      // ignore
    }
  }

  public recordSkill(id: SkillId, correctFirstTry: boolean): SkillUpdatePayload {
    const s = this.data.skills[id];
    s.attempts += 1;
    if (correctFirstTry) {
      s.correct += 1;
      s.missStreak = 0;
    } else {
      s.missStreak += 1;
    }
    s.history.push(Boolean(correctFirstTry));
    if (s.history.length > 20) s.history = s.history.slice(-20);

    const last5 = s.history.slice(-5);
    const acc = last5.length ? last5.filter(Boolean).length / last5.length : 0;

    if (correctFirstTry && last5.length >= 3 && acc >= 0.8 && s.level < 3) {
      s.level = (s.level + 1) as 1 | 2 | 3;
    }
    if (s.missStreak >= 2 && s.level > 1) {
      s.level = (s.level - 1) as 1 | 2 | 3;
    }

    this.save();
    const payload: SkillUpdatePayload = {
      skillId: id,
      attempts: s.attempts,
      accuracy: Math.round(acc * 100) / 100,
      level: s.level,
    };
    this.notifySkill(payload);
    return payload;
  }

  /**
   * Record guided/errorless exploration practice (e.g. Blend It sweep, Mix Colours free bowl, Build a Shape sticks):
   * logs engagement tries without pushing evaluative history or auto-promoting L1 -> L3 scaffolding.
   */
  public recordPractice(id: SkillId): SkillUpdatePayload {
    const s = this.data.skills[id];
    s.attempts += 1;
    s.correct += 1;
    const last5 = s.history.slice(-5);
    const acc = last5.length ? last5.filter(Boolean).length / last5.length : 0;
    this.save();
    const payload: SkillUpdatePayload = {
      skillId: id,
      attempts: s.attempts,
      accuracy: Math.round(acc * 100) / 100,
      level: s.level,
    };
    this.notifySkill(payload);
    return payload;
  }

  public subscribeSkills(fn: (p: SkillUpdatePayload) => void): () => void {
    this.skillSubscribers.add(fn);
    return () => this.skillSubscribers.delete(fn);
  }

  // ---- Space Station Sandbox ----
  public getStation() {
    return this.data.spaceStation;
  }

  public awardStationItem(itemIds: readonly string[]): string | null {
    const st = this.data.spaceStation;
    for (let k = 0; k < itemIds.length; k++) {
      const id = itemIds[(st.nextItem + k) % itemIds.length];
      const count = st.unlocked[id] ?? 0;
      if (count < 5) {
        st.unlocked[id] = count + 1;
        st.nextItem = (st.nextItem + k + 1) % itemIds.length;
        this.save();
        return id;
      }
    }
    return null;
  }

  // ---- Shape City Sandbox ----
  public getShapeCity(): PlacedItem[] {
    return this.data.shapeCity;
  }

  public setShapeCity(items: PlacedItem[]): void {
    this.data.shapeCity = items;
    this.save();
  }

  public getVoiceSpeed(): VoiceSpeed {
    return this.data.voiceSpeed;
  }

  public setVoiceSpeed(speed: VoiceSpeed): void {
    this.data.voiceSpeed = speed === 'normal' ? 'normal' : 'slow';
    this.save();
  }

  public getCalmMode(): boolean {
    return this.data.calmMode;
  }

  public setCalmMode(calm: boolean): void {
    this.data.calmMode = Boolean(calm);
    this.save();
    this.applyDomComfort();
  }

  // ---- Offline My Art Shelf (max 6 masterpieces per cubby, zero storage permissions) ----
  public getArtShelf(): SavedArtwork[] {
    return this.data.artShelf.slice();
  }

  public saveArtwork(dataUrl: string, title: string): SavedArtwork {
    const entry: SavedArtwork = {
      id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 40) || 'My Drawing',
      createdAt: new Date().toISOString(),
      dataUrl,
    };
    this.data.artShelf = [entry, ...this.data.artShelf].slice(0, 6);
    this.save();
    return entry;
  }

  public deleteArtwork(id: string): void {
    this.data.artShelf = this.data.artShelf.filter((a) => a.id !== id);
    this.save();
  }

  /** Human-readable Canadian Kindergarten Observation Summary (zero base64 bloat, Storypark/Seesaw ready). */
  public buildObservationSummary(): string {
    const cubby = this.getActiveCubby();
    const displayName = !cubby.isFreePlay && this.data.customTraceName ? `${cubby.label} (${this.data.customTraceName})` : cubby.label;
    const dateStr = new Date().toISOString().slice(0, 10);
    const taught = this.data.phonics.taught.slice().sort().map((c) => c.toUpperCase());
    const fullThreeStep = Object.entries(this.data.phonics.skills)
      .filter(([, s]) => s.heard && s.word && s.traced)
      .map(([c]) => c.toUpperCase())
      .sort();
    const traced = Object.entries(this.data.phonics.skills)
      .filter(([, s]) => s.traced)
      .map(([c]) => c.toUpperCase())
      .sort();

    const lines: string[] = [
      `Bofur's Learniverse — Kindergarten Observation Note (${dateStr})`,
      `Cubby: ${displayName}`,
      `Phonics Letters Learned (${taught.length}/26): ${taught.length ? taught.join(', ') : 'None yet'}`,
      `Letters Completed All 3 Steps — Hear + Word + Trace (${fullThreeStep.length}/26): ${fullThreeStep.length ? fullThreeStep.join(', ') : 'None yet'}`,
      `Letters Traced (${traced.length}/26): ${traced.length ? traced.join(', ') : 'None yet'}`,
      '',
      'Readiness Skills by Kindergarten Domain (Levels 1–3):',
    ];

    const domainTitles: Record<string, string> = {
      phonics: 'Early Literacy & Phonics',
      counting: 'Numeracy & Place Value',
      space: 'Earth & Space Science',
      colours: 'Colour & Light Science',
      shapes: '2D & 3D Geometry',
      memory: 'Working Memory',
    };

    const grouped = new Map<string, SkillId[]>();
    (Object.keys(ALL_SKILLS) as SkillId[]).forEach((id) => {
      const w = ALL_SKILLS[id].world;
      const list = grouped.get(w) ?? [];
      list.push(id);
      grouped.set(w, list);
    });

    for (const [world, ids] of grouped.entries()) {
      lines.push(`[${domainTitles[world] ?? world}]`);
      for (const id of ids) {
        const meta = ALL_SKILLS[id];
        const rec = this.data.skills[id];
        const last5 = rec.history.slice(-5);
        const acc = last5.length ? `${Math.round((last5.filter(Boolean).length / last5.length) * 100)}%` : '—';
        const status =
          rec.attempts === 0
            ? 'New'
            : last5.length >= 3 && last5.filter(Boolean).length / last5.length >= 0.8
              ? 'Ready'
              : last5.length === 0
                ? 'Explored'
                : 'Growing';
        lines.push(`- ${meta.label}: L${rec.level}/3 · ${rec.attempts} tries · Eval Last 5: ${acc} (${status})`);
      }
    }

    lines.push(
      '',
      `Creative Portfolio: ${this.data.artShelf.length}/6 drawings saved · ${this.data.spaceStation.placed.length} Space Station stickers · ${this.data.shapeCity.length} Shape City blocks`,
    );
    return lines.join('\n');
  }

  /** Clean JSON backup omitting heavy base64 artwork dataUrls so clipboard exports stay instant. */
  public getBackupJson(): string {
    const snap = this.getSnapshot();
    const cleanArt = snap.artShelf.map(({ id, title, createdAt }) => ({ id, title, createdAt }));
    return JSON.stringify(
      {
        app: 'BofursLearniverse',
        exported: new Date().toISOString(),
        cubby: this.getActiveCubby(),
        savedArtCount: snap.artShelf.length,
        data: { ...snap, artShelf: cleanArt },
      },
      null,
      2,
    );
  }

  public resetAllProgress(): void {
    const keepMuted = this.getMuted();
    const keepIntro = this.isIntroSeen();
    const keepName = this.data.customTraceName;
    const keepSpeed = this.data.voiceSpeed;
    const keepCalm = this.data.calmMode;
    this.data = createFreshData();
    this.data.muted = keepMuted;
    this.data.introSeen = keepIntro;
    this.data.customTraceName = keepName;
    this.data.voiceSpeed = keepSpeed;
    this.data.calmMode = keepCalm;
    this.save();
  }
}

export const storage = new StorageStore();
