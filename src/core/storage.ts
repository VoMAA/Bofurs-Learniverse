/**
 * Unified Offline Storage & Adaptive Skill Engine.
 *
 * - Stores 100% locally in localStorage (zero tracking, zero network, Play Store Families compliant).
 * - Automatically migrates existing legacy progress keys (`bofur-progress-v2`, `bofur-counting-v1`,
 *   `bofur-space-v1`, `bofur-shapes-v1`, `bofur-learniverse-intro-v1`, `anya-portal-intro-v1`).
 * - Provides adaptive leveling (levels 1–3, rolling last-5 accuracy >= 80% upgrades,
 *   2 consecutive misses step down & restore visual guides).
 */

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

export const ALL_SKILLS = {
  // Counting
  correspondence_10: { world: 'counting', label: 'Counting objects (1–10)' },
  cardinality_give_n: { world: 'counting', label: 'Give Bofur N (cardinality)' },
  subitizing_5: { world: 'counting', label: 'Quick-peek subitizing (1–5)' },
  bonds_5: { world: 'counting', label: 'Number bonds to 5' },
  bonds_10: { world: 'counting', label: 'Number bonds to 10' },
  counting_on_back: { world: 'counting', label: 'Counting on & backward' },
  compare_sets: { world: 'counting', label: 'More, fewer, same' },
  teens_11_20: { world: 'counting', label: 'Teen numbers (11–20)' },
  // Space
  sun_earth_moon: { world: 'space', label: 'Sun, Earth & Moon' },
  day_night_rotation: { world: 'space', label: 'Day & night (Earth spins)' },
  planet_order_8: { world: 'space', label: 'Planet order from the Sun' },
  planet_traits: { world: 'space', label: 'Planet detective traits' },
  rocky_vs_giant: { world: 'space', label: 'Rocky vs. giant & sizes' },
  space_objects: { world: 'space', label: 'Moon shapes, comets & rocks' },
  // Shapes
  shapes_2d_varied: { world: 'shapes', label: '2D shapes (circle, triangle, square, rectangle)' },
  attributes_sides_corners: { world: 'shapes', label: 'Sides & corners' },
  compose_shapes: { world: 'shapes', label: 'Building & shape puzzles' },
  shapes_3d_solid: { world: 'shapes', label: '3D solids (roll, stack, stamp)' },
  spatial_positions: { world: 'shapes', label: 'Above, below, beside, inside' },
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

const STORAGE_KEY = 'bofur-learniverse-v3';
const VALID_LETTERS = 'abcdefghijklmnopqrstuvwxyz';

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
  private data: LearniverseData;
  private saveFailed = false;
  private skillSubscribers = new Set<(p: SkillUpdatePayload) => void>();

  constructor() {
    this.data = this.loadAndMigrate();
  }

  private safeGet(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private loadAndMigrate(): LearniverseData {
    const fresh = createFreshData();

    // Try unified v3 first
    const rawV3 = this.safeGet(STORAGE_KEY);
    if (rawV3) {
      try {
        const d = JSON.parse(rawV3) as Partial<LearniverseData>;
        if (d && typeof d === 'object') {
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
                if (Number.isFinite(n) && n > 0) fresh.spaceStation.unlocked[k] = Math.min(5, Math.floor(n));
              }
            }
            if (Array.isArray(d.spaceStation.placed)) {
              fresh.spaceStation.placed = d.spaceStation.placed
                .filter((p) => p && typeof p.kind === 'string' && Number.isFinite(p.x) && Number.isFinite(p.y))
                .map((p) => ({ kind: p.kind, x: Math.min(96, Math.max(4, p.x)), y: Math.min(94, Math.max(6, p.y)) }));
            }
            const ni = Number(d.spaceStation.nextItem);
            if (Number.isFinite(ni) && ni >= 0) fresh.spaceStation.nextItem = Math.floor(ni);
          }
          if (Array.isArray(d.shapeCity)) {
            fresh.shapeCity = d.shapeCity
              .filter((p) => p && typeof p.kind === 'string' && Number.isFinite(p.x) && Number.isFinite(p.y))
              .map((p) => ({ kind: p.kind, x: Math.min(92, Math.max(0, p.x)), y: Math.min(82, Math.max(0, p.y)) }));
          }
          return fresh;
        }
      } catch {
        // Fall through to legacy migration
      }
    }

    // Legacy key migration (seamless for returning families)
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
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      this.saveFailed = false;
    } catch {
      this.saveFailed = true;
    }
    if (typeof document !== 'undefined') {
      const warn = document.getElementById('save-warning');
      if (warn) warn.hidden = !this.saveFailed;
    }
  }

  public getSnapshot(): LearniverseData {
    return JSON.parse(JSON.stringify(this.data)) as LearniverseData;
  }

  public isIntroSeen(): boolean {
    return this.data.introSeen;
  }

  public markIntroSeen(): void {
    this.data.introSeen = true;
    this.save();
  }

  public getMuted(): boolean {
    return this.data.muted;
  }

  public setMuted(muted: boolean): void {
    this.data.muted = muted;
    this.save();
  }

  public getCustomTraceName(): string {
    return this.data.customTraceName;
  }

  public setCustomTraceName(name: string): string {
    this.data.customTraceName = sanitizeTraceName(name);
    this.save();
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
    if (typeof document !== 'undefined') {
      document.body?.classList.toggle('is-calm', this.data.calmMode);
    }
  }

  // ---- Offline My Art Shelf (max 6 masterpieces, zero storage permissions) ----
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

  public resetAllProgress(): void {
    const keepMuted = this.data.muted;
    const keepIntro = this.data.introSeen;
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
