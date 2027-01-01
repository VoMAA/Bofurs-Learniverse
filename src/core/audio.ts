/**
 * Persistent Offline Audio & Bofur Voice Engine.
 *
 * - Single shared WebAudio context unlocked once across the entire SPA
 * - Pre-recorded audio hook (`assets/audio/bofur/<id>.ogg`) checked cleanly
 * - Automatic offline TTS fallback: Capacitor native TTS on Android, Web Speech API on Linux/desktop
 * - Global SOUND ON/OFF state persisted via storage
 * - Subscribers notified whenever Bofur speaks (so BofurBuddy updates speech bubble & pose automatically)
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import {
  BOFUR_LINES,
  makeDynamicLine,
  type BofurLine,
  type BofurLineId,
  type BofurPose,
} from '../data/bofurVoice';
import { PUCK_CLIPS, puckClipUrl, resolvePuckClipSequence } from '../data/puckCatalog';
import { PHONICS_BLEND_TIMINGS } from '../data/phonicsBlendTimings';
import { storage } from './storage';

type SpeechListener = (line: BofurLine) => void;
type MuteListener = (muted: boolean) => void;

interface ScheduledBlendNode {
  src: AudioBufferSourceNode;
  gain: GainNode;
  startTime: number;
  endTime: number;
}

const CHIME_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const COLOUR_SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];

const SENTENCE_END_CLIPS = new Set<string>(
  PUCK_CLIPS.filter((c) => /[.!?]$/.test(c.spoken.trim())).map((c) => c.id),
);

const SENTENCE_START_CLIPS = new Set<string>([
  'st-drag-into-basket',
  'st-mix-again',
  'sh-it-has',
  'mem-find-other',
  'st-slide-bars-match',
  'st-how-many-hiding',
  'st-hiding-question-mark',
  'st-tap-every-one',
  'st-now-how-many',
  'sp-next-bigger',
  'sp-tap-sky-place',
  'sp-rocky-or-giant',
  'sp-look-for',
  'sp-place-moon',
  'sh-what-shape',
  'sh-look-closely-has',
  'sh-roll-stack-slide',
  'sh-pieces-left-put-back',
  'st-tap',
  'st-start-with',
  'st-very-first-sound',
  'st-listen-for',
  'col-tap-new-colour',
  'col-pick-one-more',
]);

export interface SayOptions {
  id?: string;
  spoken?: string;
  /** Optional cleaner visual text for Bofur's speech bubble while spoken text uses full phonetic cue */
  bubbleText?: string;
  /** Update visual speech bubble only (also stops any old speech so stale audio never talks over the new bubble) */
  silentBubbleOnly?: boolean;
  /** Do not overwrite repeatLast() history (for transient counts, sound-on notifications, etc.) */
  ephemeral?: boolean;
}

/**
 * Normalize text for offline Canadian TTS fallback:
 * - Pronounce standalone letter Z/z as Canadian school standard "zed"
 * - Pronounce "+1", "+5", "+10", "+100" as "plus 1", "plus 5", "plus 10", "plus 100"
 */
export function normalizeSpokenText(text: string): string {
  return text
    .replace(/\bBofur([’']s)\b/gi, 'Boh-fur$1')
    .replace(/\bBofur\b/gi, 'Boh-fur')
    .replace(/\bLetter\s+z\b/gi, 'Letter zed')
    .replace(/(^|[\s,!.?'"’])z(?=[\s,!.?'"’]|$)/gi, '$1zed')
    .replace(/\+(\d+)/g, 'plus $1');
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private noteIdx = 0;
  private muted = false;
  private lastLine: BofurLine = BOFUR_LINES['home.hello'];
  private speechListeners = new Set<SpeechListener>();
  private muteListeners = new Set<MuteListener>();
  private activeAudio: HTMLAudioElement | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private activeBlendNodes: ScheduledBlendNode[] = [];
  private blendChain: Promise<void> = Promise.resolve();
  private blendSessionId = 0;
  private resolveBlendComplete: ((completed: boolean) => void) | null = null;
  private blendBubbleTimer = 0;
  private blendCompleteTimer = 0;
  private bufferCache = new Map<string, AudioBuffer>();
  private inflightBuffers = new Map<string, Promise<AudioBuffer | null>>();
  private missingClips = new Set<string>();
  private spokenIntros = new Set<string>();
  private speakSeq = 0;
  private resolveCurrentSpeech: ((completed: boolean) => void) | null = null;
  private ttsFallbackTimer = 0;

  constructor() {
    this.muted = storage.getMuted();
  }

  /**
   * Returns true only the first time `key` is triggered in this app session,
   * so Bofur explains each activity once without repeating tutorials every round/visit.
   */
  public shouldSpeakIntro(key: string): boolean {
    if (this.spokenIntros.has(key)) return false;
    this.spokenIntros.add(key);
    return true;
  }

  public resetSessionIntros(): void {
    this.spokenIntros.clear();
  }

  public getSpeakSeq(): number {
    return this.speakSeq;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    storage.setMuted(muted);
    if (muted) {
      this.stopSpeech();
    }
    this.muteListeners.forEach((fn) => fn(this.muted));
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public onMuteChange(fn: MuteListener): () => void {
    this.muteListeners.add(fn);
    return () => this.muteListeners.delete(fn);
  }

  public onSpeech(fn: SpeechListener): () => void {
    this.speechListeners.add(fn);
    return () => this.speechListeners.delete(fn);
  }

  public getLastLine(): BofurLine {
    return this.lastLine;
  }

  public ensureAudio(): AudioContext | null {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) this.ctx = new Ctx();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playNote(
    freq: number,
    dur = 0.24,
    delay = 0,
    type: OscillatorType = 'triangle',
    vol = 0.13,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    } catch {
      // Ignore WebAudio playback errors on locked devices
    }
  }

  public happyChime(): void {
    const f = CHIME_SCALE[this.noteIdx % CHIME_SCALE.length];
    this.noteIdx += 1;
    this.playNote(f, 0.2, 0, 'triangle', 0.12);
    this.playNote(f * 1.25, 0.24, 0.06, 'sine', 0.1);
  }

  public celebrateChime(): void {
    this.playNote(523.25, 0.18, 0, 'triangle', 0.13);
    this.playNote(659.25, 0.2, 0.06, 'triangle', 0.13);
    this.playNote(783.99, 0.28, 0.12, 'triangle', 0.14);
    this.playNote(1046.5, 0.34, 0.18, 'sine', 0.14);
  }

  public tryChime(): void {
    // Gentle non-punitive two-note chime (never a harsh buzzer)
    this.playNote(349.23, 0.18, 0, 'sine', 0.1);
    this.playNote(329.63, 0.22, 0.08, 'sine', 0.09);
  }

  public puppyChirp(): void {
    this.playNote(523.25, 0.14, 0, 'triangle', 0.13);
    this.playNote(783.99, 0.22, 0.08, 'sine', 0.13);
  }

  public rocketLaunch(): void {
    this.playNote(392.0, 0.14, 0, 'triangle', 0.12);
    this.playNote(523.25, 0.16, 0.07, 'triangle', 0.12);
    this.playNote(783.99, 0.26, 0.14, 'sine', 0.13);
  }

  public moonChime(): void {
    this.playNote(880.0, 0.24, 0, 'sine', 0.1);
    this.playNote(1046.5, 0.34, 0.09, 'sine', 0.11);
  }

  public birdChirp(): void {
    this.playNote(1568, 0.1, 0, 'sine', 0.09);
    this.playNote(2093, 0.12, 0.09, 'sine', 0.09);
    this.playNote(1568, 0.1, 0.2, 'sine', 0.09);
  }

  public colourNote(idx: number): void {
    const f = COLOUR_SCALE[((idx % COLOUR_SCALE.length) + COLOUR_SCALE.length) % COLOUR_SCALE.length];
    this.playNote(f, 0.32, 0, 'triangle', 0.13);
    this.playNote(f * 2, 0.18, 0.05, 'sine', 0.08);
  }

  public preloadClips(clipIds: string[]): void {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    for (const id of clipIds) {
      void this.loadAudioBuffer(id, ctx);
    }
  }

  private pruneEndedBlendNodes(now: number): void {
    this.activeBlendNodes = this.activeBlendNodes.filter((n) => n.endTime > now + 0.005);
  }

  private scheduleBlendSlice(
    ctx: AudioContext,
    buf: AudioBuffer,
    segStart: number,
    segEnd: number,
    isFinalWord = false,
  ): ScheduledBlendNode | null {
    const now = ctx.currentTime;
    this.pruneEndedBlendNodes(now);
    const segDur = Math.max(0.045, Math.min(buf.duration - segStart, segEnd - segStart));
    const prev = this.activeBlendNodes[this.activeBlendNodes.length - 1] ?? null;

    let startAt = now + 0.005;
    if (prev && prev.endTime > now + 0.01) {
      if (isFinalWord) {
        // Never chop the 3rd phoneme (coda); leave a natural studio breath before the blended word
        const wordGap = storage.getVoiceSpeed() === 'slow' ? 0.17 : 0.115;
        startAt = Math.max(startAt, prev.endTime + wordGap);
      } else {
        // Connected-phonation glide cap so fast swipes flow smoothly across all 3 sounds without lag
        const maxHold = storage.getVoiceSpeed() === 'slow' ? 0.36 : 0.27;
        const prevCapEnd = Math.min(prev.endTime, prev.startTime + maxHold);
        startAt = Math.max(startAt, prevCapEnd - 0.020);
        const fadeStart = Math.max(prev.startTime + 0.012, startAt);
        if (fadeStart < prev.endTime) {
          try {
            prev.gain.gain.cancelScheduledValues(fadeStart);
            prev.gain.gain.setValueAtTime(1.0, fadeStart);
            prev.gain.gain.linearRampToValueAtTime(0.0001, fadeStart + 0.028);
            prev.src.stop(fadeStart + 0.032);
            prev.endTime = fadeStart + 0.024;
          } catch {
            // ignore already-stopped node
          }
        }
      }
    }

    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = 1.0;
      const attackEnd = startAt + 0.007;
      const releaseStart = Math.max(attackEnd + 0.005, startAt + segDur - 0.016);
      const endAt = startAt + segDur;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(1.0, attackEnd);
      gain.gain.setValueAtTime(1.0, releaseStart);
      gain.gain.linearRampToValueAtTime(0.0001, endAt);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(startAt, segStart, segDur);
      const scheduled: ScheduledBlendNode = { src, gain, startTime: startAt, endTime: endAt };
      this.activeBlendNodes.push(scheduled);
      return scheduled;
    } catch {
      return null;
    }
  }

  public resetBlendSession(softFade = true): void {
    this.blendSessionId += 1;
    window.clearTimeout(this.blendBubbleTimer);
    window.clearTimeout(this.blendCompleteTimer);
    this.blendBubbleTimer = 0;
    this.blendCompleteTimer = 0;
    const pendingResolve = this.resolveBlendComplete;
    this.resolveBlendComplete = null;
    if (pendingResolve) pendingResolve(false);

    const ctx = this.ctx;
    const now = ctx ? ctx.currentTime : 0;
    for (const node of this.activeBlendNodes) {
      try {
        if (softFade && ctx && node.endTime > now) {
          const t = Math.max(now, node.startTime + 0.008);
          node.gain.gain.cancelScheduledValues(t);
          node.gain.gain.setValueAtTime(1.0, t);
          node.gain.gain.linearRampToValueAtTime(0.0001, t + 0.024);
          node.src.stop(t + 0.028);
        } else {
          node.src.stop();
          node.src.disconnect();
        }
      } catch {
        // ignore
      }
    }
    this.activeBlendNodes = [];
  }

  /**
   * Coarticulated, serialized phoneme playback for Phonics Blend It:
   * - Slices token 0/1/2 directly from the word's single-take Voice E `ph-blend-<word>.mp3`
   *   so onset, short vowel (including rounded Canadian short-o), and word-final coda
   *   coarticulate naturally with zero schwa shout or simultaneous microtask overlap.
   */
  public playWordBlendToken(
    word: string,
    tokenIdx: 0 | 1 | 2,
    bubbleText?: string,
    opts?: { interruptQueue?: boolean; fallbackLetter?: string },
  ): void {
    if (opts?.interruptQueue) {
      this.resetBlendSession(true);
    }
    if (bubbleText) {
      this.speechListeners.forEach((fn) => fn(makeDynamicLine('blend-phoneme', bubbleText, 'listening', bubbleText)));
    }
    if (this.muted) return;

    // Quietly stop any background tutorial line without altering lastLine
    if (this.activeAudio || this.activeSources.length) {
      this.speakSeq += 1;
      this.settleCurrentSpeech(false);
      this.stopActiveClipPlayback();
    }

    const ctx = this.ensureAudio();
    if (!ctx) return;
    const sessionId = this.blendSessionId;
    const timing = PHONICS_BLEND_TIMINGS[word]?.[tokenIdx];

    this.blendChain = this.blendChain
      .then(async () => {
        if (this.muted || sessionId !== this.blendSessionId) return;
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const blendBuf = timing ? await this.loadAudioBuffer(`ph-blend-${word}`, ctx) : null;
        if (this.muted || sessionId !== this.blendSessionId) return;
        if (blendBuf && timing) {
          this.scheduleBlendSlice(ctx, blendBuf, timing[0], timing[1], false);
          return;
        }
        const fbId = opts?.fallbackLetter ? `ph-snd-${opts.fallbackLetter}` : null;
        const fbBuf = fbId ? await this.loadAudioBuffer(fbId, ctx) : null;
        if (fbBuf && !this.muted && sessionId === this.blendSessionId) {
          this.scheduleBlendSlice(ctx, fbBuf, 0, fbBuf.duration, false);
        }
      })
      .catch(() => {});
  }

  /**
   * Queues the blended word (token 3 of `ph-blend-<word>.mp3`) directly on the WebAudio
   * hardware timeline right after the 3rd phoneme finishes, syncing Bofur's happy pose
   * and resolving `true` when the blended word finishes speaking.
   */
  public playWordBlendComplete(word: string, bubbleText: string): Promise<boolean> {
    const happyLine = makeDynamicLine(`ph-w-${word}`, bubbleText, 'happy', `${word}!`);
    this.lastLine = happyLine;
    if (this.muted) {
      this.speechListeners.forEach((fn) => fn(happyLine));
      return Promise.resolve(true);
    }

    if (this.activeAudio || this.activeSources.length) {
      this.speakSeq += 1;
      this.settleCurrentSpeech(false);
      this.stopActiveClipPlayback();
    }

    const ctx = this.ensureAudio();
    const timing = PHONICS_BLEND_TIMINGS[word]?.[3];
    if (!ctx || !timing) {
      return this.sayText(`${word}!`, 'happy', { id: `ph-w-${word}`, bubbleText });
    }

    const sessionId = this.blendSessionId;
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (this.resolveBlendComplete === finish) {
          this.resolveBlendComplete = null;
        }
        window.clearTimeout(this.blendBubbleTimer);
        window.clearTimeout(this.blendCompleteTimer);
        resolve(ok && sessionId === this.blendSessionId);
      };
      this.resolveBlendComplete = finish;

      this.blendChain = this.blendChain
        .then(async () => {
          if (this.muted || sessionId !== this.blendSessionId) {
            finish(false);
            return;
          }
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          const blendBuf = await this.loadAudioBuffer(`ph-blend-${word}`, ctx);
          if (this.muted || sessionId !== this.blendSessionId) {
            finish(false);
            return;
          }
          if (!blendBuf || ctx.state !== 'running') {
            this.resolveBlendComplete = null;
            const ok = await this.sayText(`${word}!`, 'happy', { id: `ph-w-${word}`, bubbleText });
            finish(ok);
            return;
          }

          const node = this.scheduleBlendSlice(ctx, blendBuf, timing[0], timing[1], true);
          if (!node) {
            finish(true);
            return;
          }
          const now = ctx.currentTime;
          const bubbleDelayMs = Math.max(0, Math.round((node.startTime - now) * 1000));
          const endDelayMs = Math.max(60, Math.ceil((node.endTime - now) * 1000) + 80);

          this.blendBubbleTimer = window.setTimeout(() => {
            if (sessionId === this.blendSessionId) {
              this.speechListeners.forEach((fn) => fn(happyLine));
            }
          }, bubbleDelayMs);

          this.blendCompleteTimer = window.setTimeout(() => finish(true), endDelayMs + 350);
          node.src.onended = () => finish(true);
        })
        .catch(() => finish(false));
    });
  }

  public playBlendPhoneme(clipId: string, bubbleText?: string): void {
    if (bubbleText) {
      this.speechListeners.forEach((fn) => fn(makeDynamicLine('blend-phoneme', bubbleText, 'listening', bubbleText)));
    }
    if (this.muted) return;

    if (this.activeAudio || this.activeSources.length) {
      this.speakSeq += 1;
      this.settleCurrentSpeech(false);
      this.stopActiveClipPlayback();
    }

    const ctx = this.ensureAudio();
    if (!ctx) return;
    const sessionId = this.blendSessionId;
    this.blendChain = this.blendChain
      .then(async () => {
        if (this.muted || sessionId !== this.blendSessionId) return;
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const buf = await this.loadAudioBuffer(clipId, ctx);
        if (buf && !this.muted && sessionId === this.blendSessionId) {
          this.scheduleBlendSlice(ctx, buf, 0, buf.duration, false);
        }
      })
      .catch(() => {});
  }

  public getBlendRemainingMs(): number {
    if (!this.ctx || !this.activeBlendNodes.length) return 0;
    const last = this.activeBlendNodes[this.activeBlendNodes.length - 1];
    const remSec = last.endTime - this.ctx.currentTime;
    return remSec > 0 ? Math.ceil(remSec * 1000) + 45 : 0;
  }

  private stopActiveClipPlayback(): void {
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
    if (this.activeSources.length) {
      for (const src of this.activeSources) {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }
      this.activeSources = [];
    }
  }

  private stopBlendPhoneme(): void {
    this.resetBlendSession(false);
  }

  private settleCurrentSpeech(completed = false): void {
    window.clearTimeout(this.ttsFallbackTimer);
    this.ttsFallbackTimer = 0;
    const fn = this.resolveCurrentSpeech;
    this.resolveCurrentSpeech = null;
    if (fn) fn(completed);
  }

  public stopSpeech(): void {
    this.speakSeq += 1;
    this.settleCurrentSpeech(false);
    this.stopActiveClipPlayback();
    this.stopBlendPhoneme();
    if (Capacitor.isNativePlatform()) {
      void TextToSpeech.stop().catch(() => {});
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  public sayId(id: BofurLineId, opts?: SayOptions): Promise<boolean> {
    const base = BOFUR_LINES[id];
    const line = opts?.bubbleText
      ? { ...base, text: opts.bubbleText, spoken: opts.spoken ?? base.spoken ?? base.text }
      : base;
    return this.sayLine(line, opts);
  }

  public sayText(
    text: string,
    pose: BofurPose = 'idle',
    opts?: SayOptions,
  ): Promise<boolean> {
    const display = opts?.bubbleText ?? text;
    const spoken = opts?.spoken ?? text;
    return this.sayLine(makeDynamicLine(opts?.id ?? 'dynamic', display, pose, spoken), opts);
  }

  public gentleTry(text: string, spoken?: string, opts?: SayOptions): Promise<boolean> {
    this.tryChime();
    return this.sayText(text, 'try-again', { id: 'gentle-try', ...opts, spoken });
  }

  public repeatLast(): Promise<boolean> {
    return this.sayLine(this.lastLine);
  }

  public sayLine(line: BofurLine, opts?: SayOptions): Promise<boolean> {
    if (opts?.silentBubbleOnly) {
      this.stopSpeech();
      if (!opts.ephemeral) this.lastLine = line;
      this.speechListeners.forEach((fn) => fn(line));
      return Promise.resolve(true);
    }

    if (!opts?.ephemeral) {
      this.lastLine = line;
    }
    this.speechListeners.forEach((fn) => fn(line));
    if (this.muted) return Promise.resolve(true);

    const seq = ++this.speakSeq;
    this.settleCurrentSpeech(false);
    this.stopActiveClipPlayback();
    this.stopBlendPhoneme();
    const spokenText = (line.spoken ?? line.text)
      .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!spokenText) return Promise.resolve(true);

    return new Promise<boolean>((resolve) => {
      let done = false;
      const finish = (completed = true) => {
        if (done) return;
        done = true;
        const stillCurrent = seq === this.speakSeq;
        if (stillCurrent) {
          window.clearTimeout(this.ttsFallbackTimer);
          this.ttsFallbackTimer = 0;
          this.resolveCurrentSpeech = null;
        }
        resolve(completed && stillCurrent);
      };
      this.resolveCurrentSpeech = finish;

      // Safety ceiling so awaiting callers can never hang forever on buggy browsers
      const wordCount = Math.max(1, spokenText.split(/\s+/).length);
      this.ttsFallbackTimer = window.setTimeout(() => finish(true), Math.max(3500, wordCount * 900 + 2500));

      // 1. Primary voice: pre-rendered offline Bofur clips (static & dynamic sequences)
      const clipIds = resolvePuckClipSequence(spokenText, line.id);
      if (clipIds && clipIds.length > 0 && clipIds.every((id) => !this.missingClips.has(id))) {
        void this.playPuckSequence(clipIds, seq).then((status) => {
          if (seq !== this.speakSeq) {
            finish(false);
            return;
          }
          // Only fall back to OS TTS if an audio clip genuinely failed to load (never on browser autoplay block)
          if (status === 'missing' && !this.muted) {
            this.speakTTS(spokenText, seq, () => finish(true));
          } else {
            finish(true);
          }
        });
        return;
      }

      // 2. Fallback to offline TTS ONLY for missing clips
      this.speakTTS(spokenText, seq, () => finish(true));
    });
  }

  private async loadAudioBuffer(clipId: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(clipId);
    if (cached) return cached;
    if (this.missingClips.has(clipId)) return null;

    let inflight = this.inflightBuffers.get(clipId);
    if (!inflight) {
      inflight = (async () => {
        try {
          const resp = await fetch(puckClipUrl(clipId));
          if (!resp.ok) {
            if (resp.status === 404) this.missingClips.add(clipId);
            return null;
          }
          const ab = await resp.arrayBuffer();
          const buf = await ctx.decodeAudioData(ab.slice(0));
          this.bufferCache.set(clipId, buf);
          return buf;
        } catch {
          return null;
        } finally {
          this.inflightBuffers.delete(clipId);
        }
      })();
      this.inflightBuffers.set(clipId, inflight);
    }
    return inflight;
  }

  private async playPuckSequence(clipIds: string[], seq: number): Promise<'played' | 'blocked' | 'missing'> {
    // Single clip: prefer HTMLAudioElement with pitch-preserving playbackRate for exact voice timbre
    if (clipIds.length === 1) {
      const single = await this.tryPlayHtmlClip(clipIds[0], seq, true);
      if (single === 'played') return 'played';
      if (single === 'blocked' && this.ctx?.state !== 'running') return 'blocked';
    }

    // Multi-clip (or single-clip fallback): schedule at 1.0 pitch through WebAudio AudioContext
    // (never drop playbackRate on AudioBufferSourceNode, which shifts vocal pitch down!)
    const ctx = this.ensureAudio();
    if (ctx) {
      const buffers = await Promise.all(clipIds.map((id) => this.loadAudioBuffer(id, ctx)));
      if (seq !== this.speakSeq || this.muted) return 'played';
      if (buffers.every((b): b is AudioBuffer => b !== null)) {
        if (ctx.state === 'suspended') {
          try {
            await ctx.resume();
          } catch {
            // Fall through to HTMLAudio chain if autoplay-locked
          }
        }
        if (ctx.state === 'running') {
          const slowExtra = storage.getVoiceSpeed() === 'slow' ? 0.045 : 0;
          let when = ctx.currentTime + 0.015;
          const sources: AudioBufferSourceNode[] = [];
          for (let i = 0; i < buffers.length; i++) {
            const src = ctx.createBufferSource();
            src.buffer = buffers[i];
            src.playbackRate.value = 1.0;
            src.connect(ctx.destination);
            src.start(when);
            sources.push(src);
            const nextId = clipIds[i + 1];
            const isSentenceBreak =
              SENTENCE_END_CLIPS.has(clipIds[i]) ||
              (nextId !== undefined && SENTENCE_START_CLIPS.has(nextId));
            const gap = (isSentenceBreak ? 0.095 : 0.015) + slowExtra;
            when += buffers[i].duration + gap;
          }
          this.activeSources = sources;
          const lastSrc = sources[sources.length - 1];
          await new Promise<void>((resolve) => {
            if (!lastSrc || seq !== this.speakSeq) {
              resolve();
              return;
            }
            const totalMs = Math.max(80, Math.ceil((when - ctx.currentTime) * 1000) + 120);
            const guard = window.setTimeout(resolve, totalMs);
            lastSrc.onended = () => {
              window.clearTimeout(guard);
              resolve();
            };
          });
          return 'played';
        }
      }
    }

    // Chained HTMLAudio fallback (preserves pitch cleanly even if WebAudio is suspended)
    for (const id of clipIds) {
      if (seq !== this.speakSeq || this.muted) return 'played';
      const st = await this.tryPlayHtmlClip(id, seq, true);
      if (st !== 'played') return st;
    }
    return 'played';
  }

  private tryPlayHtmlClip(
    clipId: string,
    seq: number,
    waitForEnd = true,
  ): Promise<'played' | 'blocked' | 'missing'> {
    return new Promise((resolve) => {
      if (seq !== this.speakSeq || this.muted) {
        resolve('played');
        return;
      }
      const url = puckClipUrl(clipId);
      try {
        const el = new Audio(url);
        el.preload = 'auto';
        const rate = this.getSpeechRate();
        el.playbackRate = rate;
        const pitchEl = el as HTMLAudioElement & {
          preservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
        };
        if ('preservesPitch' in pitchEl) pitchEl.preservesPitch = true;
        if ('webkitPreservesPitch' in pitchEl) pitchEl.webkitPreservesPitch = true;

        let settled = false;
        const finish = (status: 'played' | 'blocked' | 'missing') => {
          if (settled) return;
          settled = true;
          resolve(status);
        };

        el.addEventListener('error', () => finish('missing'), { once: true });
        if (waitForEnd) {
          el.addEventListener('ended', () => finish('played'), { once: true });
          el.addEventListener('pause', () => {
            if (seq !== this.speakSeq || this.muted || el.ended) finish('played');
          });
        }

        // Start playback synchronously to preserve mobile Chrome / Android WebView user-gesture activation
        this.activeAudio = el;
        el.play()
          .then(() => {
            if (!waitForEnd) finish('played');
          })
          .catch((err: unknown) => {
            const name = (err as { name?: string })?.name ?? '';
            if (name === 'NotAllowedError' || name === 'AbortError') {
              finish('blocked');
            } else {
              finish('missing');
            }
          });
      } catch {
        resolve('missing');
      }
    });
  }

  private getSpeechRate(): number {
    return storage.getVoiceSpeed() === 'normal' ? 1.0 : 0.94;
  }

  private speakTTS(rawText: string, seq: number, onDone?: () => void): void {
    const text = normalizeSpokenText(rawText);
    const rate = this.getSpeechRate();
    const finish = () => {
      if (seq === this.speakSeq) onDone?.();
    };

    if (Capacitor.isNativePlatform()) {
      void TextToSpeech.stop()
        .catch(() => {})
        .finally(() => {
          void TextToSpeech.speak({
            text,
            lang: 'en-CA',
            rate,
            pitch: 1.12,
            volume: 1.0,
            category: 'ambient',
          })
            .then(finish)
            .catch(() => {
              void TextToSpeech.speak({
                text,
                lang: 'en-US',
                rate,
                pitch: 1.12,
                volume: 1.0,
                category: 'ambient',
              })
                .then(finish)
                .catch(finish);
            });
        });
      return;
    }

    try {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
        finish();
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices?.() ?? [];
      const caVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en-ca'));
      const usVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en-us'));
      if (caVoice) {
        u.voice = caVoice;
        u.lang = caVoice.lang;
      } else if (usVoice) {
        u.voice = usVoice;
        u.lang = usVoice.lang;
      } else {
        u.lang = 'en-CA';
      }
      u.rate = rate;
      u.pitch = 1.12;
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    } catch {
      finish();
    }
  }
}

export const audio = new AudioEngine();
