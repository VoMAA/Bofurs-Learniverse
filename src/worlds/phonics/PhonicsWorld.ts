/**
 * Phonics World — Hub, Letter Sounds, Letter Lesson, Blend It, Spell It,
 * Tracing Studio (with privacy-safe defaults + Grown-Ups custom name), and Games.
 */
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, nudgeSoundBtnIfMuted, popElement, prefersReducedMotion, spawnBurst, wobbleElement } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { pick, sample, shuffle } from '../../core/utils';
import {
  ALPHABET_ORDER,
  DEFAULT_TRACE_WORDS,
  LESSON_ORDER,
  PHONICS_LETTERS,
  PHONICS_WORDS,
  type CvcWord,
} from '../../data/phonicsData';
import type { AssetAccent } from '../../data/assets';
import { createBalloonTitle } from '../../ui/BalloonTitle';
import { createBofurBuddy } from '../../ui/BofurBuddy';
import { createWorldHub } from '../../ui/HubLayout';
import { createTopBar } from '../../ui/TopBar';
import { createTracer } from './Tracer';
import './phonics.css';

const TILE_COLOURS = ['var(--sunny)', 'var(--mint)', 'var(--sky)', 'var(--coral)', 'var(--grape)'];

function nextUnlearnedLetter(): string | null {
  const taught = storage.getPhonics().taught;
  return LESSON_ORDER.find((c) => !taught.includes(c)) ?? null;
}

const K_SOUND_GROUP = new Set(['c', 'k', 'q']);

function hasSoundCollision(a: string, b: string): boolean {
  return a === b || (K_SOUND_GROUP.has(a) && K_SOUND_GROUP.has(b));
}

function getWordPool(): readonly CvcWord[] {
  const taught = new Set(storage.getPhonics().taught);
  const untaught = (w: CvcWord) => w.sounds.filter((s) => !taught.has(s)).length;
  const known = PHONICS_WORDS.filter((w) => untaught(w) === 0);
  const distinctOnsets = new Set(known.map((w) => w.sounds[0])).size;
  if (known.length >= 4 && distinctOnsets >= 4) return known;
  // Fallback: words with at most one not-yet-taught letter, before the whole list.
  const near = PHONICS_WORDS.filter((w) => untaught(w) <= 1);
  return near.length >= 6 ? near : PHONICS_WORDS;
}

export function mountPhonics(
  container: HTMLElement,
  view: string,
  param: string | undefined,
  signal: AbortSignal,
): void {
  const isHub = view === 'hub';
  const topBar = createTopBar({
    world: 'phonics',
    backLabel: isHub ? 'HOME' : 'PHONICS',
    backColor: isHub ? 'coral' : 'sunny',
    onBack: () => (isHub ? router.go('home') : router.go('phonics', 'hub')),
    signal,
  });
  container.appendChild(topBar);

  if (isHub) {
    container.appendChild(
      createWorldHub({
        planetAssetId: 'planet-phonics',
        planetGlowRgba: 'rgba(255, 201, 60, 0.5)',
        title: 'PHONICS',
        titleAccent: 'sunny',
        greetingId: 'phonics.hub',
        bofurTapId: 'phonics.bofurTap',
        gridVariant: '5',
        destinations: [
          { id: 'sounds', label: 'LETTER SOUNDS', accent: 'sunny', assetId: 'hub-phonics-sounds', previewSymbol: 'Aa', onSelect: () => router.go('phonics', 'sounds') },
          { id: 'blend', label: 'BLEND IT', accent: 'mint', assetId: 'hub-phonics-blend', previewSymbol: 'c·a·t', onSelect: () => router.go('phonics', 'blend') },
          { id: 'spell', label: 'SPELL IT', accent: 'sky', assetId: 'hub-phonics-spell', previewSymbol: 's u n', onSelect: () => router.go('phonics', 'spell') },
          { id: 'trace', label: 'TRACING', accent: 'coral', assetId: 'hub-phonics-trace', previewSymbol: 'Bb', onSelect: () => router.go('phonics', 'trace') },
          { id: 'games', label: 'GAMES', accent: 'grape', assetId: 'hub-phonics-games', previewSymbol: 'PLAY', onSelect: () => router.go('phonics', 'games') },
        ],
        signal,
      }),
    );
    return;
  }

  const stage = document.createElement('main');
  stage.className = 'world-stage';
  container.appendChild(stage);

  switch (view) {
    case 'sounds':
      renderSounds(stage, signal);
      break;
    case 'letter':
      renderLesson(stage, param && PHONICS_LETTERS[param.toLowerCase()] ? param.toLowerCase() : 'a', signal);
      break;
    case 'blend':
      renderBlend(stage, signal);
      break;
    case 'spell':
      renderSpell(stage, signal);
      break;
    case 'trace':
      renderTrace(stage, signal);
      break;
    case 'games':
      renderGames(stage, param || 'pop', signal);
      break;
    default:
      router.go('phonics', 'hub');
  }
}

function makeViewHead(title: string, color: string, initialSpeech: string, signal: AbortSignal): HTMLElement {
  const head = document.createElement('div');
  head.className = 'view-head';
  const h = createBalloonTitle(title, {
    size: 'activity',
    accent: color as AssetAccent,
    className: 'view-balloon-title',
  });
  const bofur = createBofurBuddy({ initialText: initialSpeech, initialPose: 'listening', compact: true, signal });
  head.append(h, bofur);
  return head;
}

/* ================= 1. LETTER SOUNDS BOARD ================= */
function renderSounds(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeViewHead('LETTER SOUNDS', 'sunny', 'Tap a letter planet to hear its sound!', signal));
  const next = nextUnlearnedLetter();
  const taught = storage.getPhonics().taught;

  const line = document.createElement('p');
  line.className = 'next-line';
  line.textContent = next
    ? `Next letter: ${next.toUpperCase()}  ·  ${taught.length} of 26 learned`
    : `You learned every letter! ${taught.length} of 26`;
  stage.appendChild(line);

  const grid = document.createElement('div');
  grid.className = 'letter-grid';
  grid.setAttribute('aria-label', 'All letters');

  ALPHABET_ORDER.forEach((ch, i) => {
    const L = PHONICS_LETTERS[ch];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `letter-btn${taught.includes(ch) ? ' is-learned' : ''}${ch === next ? ' is-next' : ''}`;
    btn.style.background = TILE_COLOURS[i % TILE_COLOURS.length];
    btn.setAttribute('aria-label', `Letter ${ch.toUpperCase()}, ${L.say}`);
    btn.innerHTML = `${ch.toUpperCase()}${ch}${ch === next ? '<span class="next-tag">NEXT</span>' : ''}`;
    btn.addEventListener(
      'click',
      () => {
        audio.ensureAudio();
        popElement(btn);
        audio.happyChime();
        window.setTimeout(() => {
          if (!signal.aborted) router.go('phonics', 'letter', ch);
        }, prefersReducedMotion() ? 40 : 130);
      },
      { signal },
    );
    grid.appendChild(btn);
  });

  stage.appendChild(grid);
  void audio.sayId('phonics.sounds', audio.shouldSpeakIntro('phonics.sounds') ? undefined : { silentBubbleOnly: true });
}

/* ================= 2. LETTER LESSON ================= */
function renderLesson(stage: HTMLElement, ch: string, signal: AbortSignal): void {
  const L = PHONICS_LETTERS[ch];
  storage.setLastLetter(ch);

  stage.appendChild(makeViewHead(`LETTER ${ch.toUpperCase()}`, 'sunny', 'Tap the letter planet to hear its sound!', signal));

  const layout = document.createElement('div');
  layout.className = 'lesson-layout';

  // Left: Letter planet + step paws + prev/next
  const left = document.createElement('div');
  left.className = 'lesson-left';

  const planet = document.createElement('button');
  planet.type = 'button';
  planet.className = `letter-planet${ch === 'w' || ch === 'm' ? ' is-wide-glyph' : ''}`;
  planet.style.background = TILE_COLOURS[ALPHABET_ORDER.indexOf(ch) % TILE_COLOURS.length];
  planet.textContent = `${ch.toUpperCase()}${ch}`;
  planet.setAttribute('aria-label', `Hear letter ${ch.toUpperCase()}`);

  const paws = document.createElement('div');
  paws.className = 'step-paws';
  const stepEls = {
    heard: document.createElement('span'),
    word: document.createElement('span'),
    traced: document.createElement('span'),
  };
  stepEls.heard.className = 'step-paw';
  stepEls.heard.textContent = 'HEAR';
  stepEls.word.className = 'step-paw';
  stepEls.word.textContent = 'WORD';
  stepEls.traced.className = 'step-paw';
  stepEls.traced.textContent = 'TRACE';
  paws.append(stepEls.heard, stepEls.word, stepEls.traced);

  const learnedBtn = document.createElement('button');
  learnedBtn.type = 'button';
  learnedBtn.className = 'toy-pill toy-pill--navy toy-pill--action';
  learnedBtn.textContent = 'I LEARNED IT!';

  const isReadyToFinish = () => {
    const ph = storage.getPhonics();
    const s = ph.skills[ch] ?? { heard: false, word: false, traced: false };
    return ph.taught.includes(ch) || (s.heard && s.word && s.traced);
  };

  const syncPaws = () => {
    const s = storage.getPhonics().skills[ch] ?? { heard: false, word: false, traced: false };
    stepEls.heard.classList.toggle('is-done', s.heard);
    stepEls.word.classList.toggle('is-done', s.word);
    stepEls.traced.classList.toggle('is-done', s.traced);
    const ready = isReadyToFinish();
    learnedBtn.classList.toggle('toy-pill--coral', ready);
    learnedBtn.classList.toggle('is-cta-ready', ready);
    learnedBtn.classList.toggle('toy-pill--navy', !ready);
  };
  syncPaws();

  const nav = document.createElement('div');
  nav.className = 'action-row';
  const idx = LESSON_ORDER.indexOf(ch);
  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
  prevBtn.textContent = '← BACK';
  prevBtn.disabled = idx <= 0;
  prevBtn.addEventListener('click', () => { if (idx > 0) router.go('phonics', 'letter', LESSON_ORDER[idx - 1]); }, { signal });

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
  nextBtn.textContent = 'NEXT →';
  nextBtn.disabled = idx >= LESSON_ORDER.length - 1;
  nextBtn.addEventListener('click', () => { if (idx < LESSON_ORDER.length - 1) router.go('phonics', 'letter', LESSON_ORDER[idx + 1]); }, { signal });

  nav.append(prevBtn, nextBtn);
  left.append(planet, paws, nav);

  // Mid: Word card + action + I LEARNED IT
  const mid = document.createElement('div');
  mid.className = 'lesson-mid';

  const wordCard = document.createElement('button');
  wordCard.type = 'button';
  wordCard.className = 'word-card';
  wordCard.setAttribute('aria-label', `Hear word ${L.word}`);
  wordCard.innerHTML = `<span class="word-glyph">${L.glyph}</span><span class="word-text">${L.word}</span>`;

  const actionText = document.createElement('p');
  actionText.className = 'word-action';
  actionText.textContent = L.action;

  mid.append(wordCard, actionText, learnedBtn);

  // Right: Pair tracer
  const tracePanel = document.createElement('div');
  tracePanel.className = 'space-panel lesson-trace';

  const mount = document.createElement('div');
  mount.className = 'tracer-mount';
  const bar = document.createElement('div');
  bar.className = 'tracer-bar';
  const meterWrap = document.createElement('div');
  meterWrap.className = 'paw-meter';
  const meterFill = document.createElement('span');
  meterWrap.appendChild(meterFill);

  const watchBtn = document.createElement('button');
  watchBtn.type = 'button';
  watchBtn.className = 'toy-pill toy-pill--sky toy-pill--sm demo-tip';
  watchBtn.textContent = '▶ WATCH';

  const againBtn = document.createElement('button');
  againBtn.type = 'button';
  againBtn.className = 'toy-pill toy-pill--mint toy-pill--sm';
  againBtn.textContent = 'AGAIN';

  const mountFrame = document.createElement('div');
  mountFrame.className = 'tracer-frame';
  mountFrame.appendChild(mount);

  bar.append(meterWrap, watchBtn, againBtn);
  tracePanel.append(mountFrame, bar);

  let advancing = false;
  const tracedMap: Record<string, boolean> = {};
  const tracer = createTracer(mount, meterFill, {
    ratio: 0.8,
    crayon: '#FF6B6B',
    signal,
    onGlyphPass(glyph) {
      if (advancing) return;
      tracedMap[glyph] = true;
      const bigDone = Boolean(tracedMap[ch.toUpperCase()]);
      const smallDone = Boolean(tracedMap[ch]);
      if (bigDone && smallDone) return;
      void audio.sayText(
        bigDone
          ? `Awesome big ${ch.toUpperCase()}! Now trace little ${ch} beside it!`
          : `Awesome little ${ch}! Now trace big ${ch.toUpperCase()} beside it!`,
        'happy',
        { silentBubbleOnly: true },
      );
    },
    onPass() {
      if (advancing) return;
      storage.markLetterSkill(ch, 'traced');
      syncPaws();
      void audio.sayText(`Way to go! Beautiful big ${ch.toUpperCase()} and little ${ch}!`, 'happy', {
        id: `ph-done-lesson-${ch}`,
      });
    },
  });
  tracer.setPair(ch);
  window.setTimeout(() => watchBtn.classList.remove('demo-tip'), 3200);

  mount.addEventListener('pointerdown', () => mount.classList.remove('demo-tip'), { signal });

  planet.addEventListener(
    'click',
    () => {
      if (advancing) return;
      planet.classList.remove('demo-tip');
      audio.ensureAudio();
      nudgeSoundBtnIfMuted(audio.isMuted());
      popElement(planet);
      burstElement(planet, 10);
      storage.markLetterSkill(ch, 'heard');
      syncPaws();
      void audio.sayText(`${L.say}!`, 'happy', { id: `ph-say-${ch}` });
    },
    { signal },
  );

  wordCard.addEventListener(
    'click',
    () => {
      if (advancing) return;
      wordCard.classList.remove('demo-tip');
      audio.ensureAudio();
      nudgeSoundBtnIfMuted(audio.isMuted());
      popElement(wordCard);
      burstElement(wordCard, 10);
      storage.markLetterSkill(ch, 'word');
      syncPaws();
      void audio.sayText(L.action, 'happy', { id: `ph-act-${ch}` });
    },
    { signal },
  );

  watchBtn.addEventListener('click', () => { if (advancing) return; audio.stopSpeech(); popElement(watchBtn); tracer.demo(); }, { signal });
  againBtn.addEventListener('click', () => { if (advancing) return; popElement(againBtn); Object.keys(tracedMap).forEach((k) => delete tracedMap[k]); tracer.reset(); }, { signal });

  let nudgeTimer = 0;
  signal.addEventListener('abort', () => window.clearTimeout(nudgeTimer), { once: true });

  learnedBtn.addEventListener(
    'click',
    () => {
      if (advancing) return;
      audio.ensureAudio();
      if (!isReadyToFinish()) {
        const s = storage.getPhonics().skills[ch] ?? { heard: false, word: false, traced: false };
        const targetEl = !s.heard ? planet : !s.word ? wordCard : mount;
        const pawEl = !s.heard ? stepEls.heard : !s.word ? stepEls.word : stepEls.traced;
        const hintMsg = !s.heard
          ? `Tap the glowing ${ch.toUpperCase()}${ch} planet first!`
          : !s.word
            ? `Tap the ${L.word} picture card!`
            : `Trace ${ch.toUpperCase()} and ${ch} with your finger!`;
        wobbleElement(learnedBtn);
        popElement(targetEl);
        popElement(pawEl);
        targetEl.classList.add('demo-tip');
        window.clearTimeout(nudgeTimer);
        nudgeTimer = window.setTimeout(() => targetEl.classList.remove('demo-tip'), 1800);
        audio.tryChime();
        void audio.sayText(hintMsg, 'listening', { silentBubbleOnly: true });
        return;
      }
      popElement(learnedBtn);
      storage.markLetterTaught(ch);
      syncPaws();
      audio.celebrateChime();
      burstElement(learnedBtn, 20);
      const next = nextUnlearnedLetter();
      if (!next) {
        advancing = true;
        learnedBtn.classList.remove('is-cta-ready');
        spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 26);
        void audio.sayId('phonics.allLearned').then(() => {
          window.setTimeout(() => {
            if (!signal.aborted) router.go('phonics', 'sounds');
          }, prefersReducedMotion() ? 220 : 420);
        });
      } else {
        advancing = true;
        audio.stopSpeech();
        window.setTimeout(() => {
          if (!signal.aborted) router.go('phonics', 'letter', next);
        }, prefersReducedMotion() ? 220 : 380);
      }
    },
    { signal },
  );

  layout.append(left, mid, tracePanel);
  stage.appendChild(layout);

  if (storage.getPhonics().taught.includes(ch)) {
    void audio.sayText(`${L.say}!`, 'happy', { id: `ph-say-${ch}` });
  } else {
    void audio.sayText(`This is the letter ${ch.toUpperCase()}! Tap the planet to hear it!`, 'waving', {
      id: `ph-intro-${ch}`,
    });
  }
}

/*/* ================= 3. BLEND IT ================= */
function renderBlend(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeViewHead('BLEND IT!', 'mint', 'Tap each sound, or slide the star across!', signal));

  const main = document.createElement('div');
  main.className = 'blend-main';
  stage.appendChild(main);

  let currentWord = pick(getWordPool());
  let roundNum = 0;
  let crossed = [false, false, false];
  let sweepPos = 0;
  let activePointerId: number | null = null;
  let done = false;
  let blendNextTimer = 0;
  const pickNextWord = () => {
    const pool = getWordPool();
    const others = pool.filter((x) => x.word !== currentWord.word);
    return pick(others.length ? others : pool);
  };
  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(blendNextTimer);
      audio.resetBlendSession(false);
    },
    { once: true },
  );

  const drawRound = () => {
    window.clearTimeout(blendNextTimer);
    audio.resetBlendSession(false);
    main.innerHTML = '';
    crossed = [false, false, false];
    sweepPos = 0;
    done = false;
    activePointerId = null;

    const w = currentWord;
    audio.preloadClips([`ph-blend-${w.word}`, `ph-w-${w.word}`, ...w.sounds.map((s) => `ph-snd-${s}`)]);

    const hero = document.createElement('button');
    hero.type = 'button';
    hero.className = 'word-hero word-hero--btn';
    hero.setAttribute('aria-label', `Hear the word ${w.word}`);
    hero.innerHTML = `<span class="word-hero-glyph">${w.glyph}</span><span class="word-hero-word">${w.word}</span>`;

    const boxesRow = document.createElement('div');
    boxesRow.className = 'sound-boxes';
    const boxEls: HTMLButtonElement[] = [];

    const track = document.createElement('div');
    track.className = 'sweep-track';
    track.tabIndex = 0;
    track.setAttribute('role', 'slider');
    track.setAttribute('aria-label', 'Slide the star across to blend the sounds');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', '0');
    const fill = document.createElement('span');
    fill.className = 'sweep-fill';
    const chevrons = document.createElement('span');
    chevrons.className = 'sweep-chevrons';
    chevrons.textContent = '›››';
    const star = document.createElement('span');
    star.className = 'sweep-star';
    star.textContent = '★';
    track.append(fill, chevrons, star);

    const thresholds = [0.10, 0.42, 0.74];

    const applySweep = (p: number, speakPhonemes = false) => {
      sweepPos = Math.max(0, Math.min(1, p));
      fill.style.width = `${Math.round(sweepPos * 100)}%`;
      star.style.left = `${7 + sweepPos * 86}%`;
      track.setAttribute('aria-valuenow', String(Math.round(sweepPos * 100)));
      boxEls.forEach((b, i) => {
        const hit = sweepPos >= thresholds[i];
        if (hit && !crossed[i]) {
          crossed[i] = true;
          popElement(b);
          if (speakPhonemes) {
            const s = w.sounds[i];
            audio.playWordBlendToken(w.word, i as 0 | 1 | 2, `${s}!`, { fallbackLetter: s });
          }
        }
        if (sweepPos < thresholds[i] - 0.14) crossed[i] = false;
        b.classList.toggle('is-right', hit);
      });
    };

    const resetSweep = () => {
      activePointerId = null;
      crossed = [false, false, false];
      track.classList.remove('is-sweeping');
      track.classList.toggle('is-ready', !done);
      applySweep(0, false);
    };

    const scheduleNextWord = () => {
      window.clearTimeout(blendNextTimer);
      blendNextTimer = window.setTimeout(() => {
        if (!signal.aborted) {
          currentWord = pickNextWord();
          drawRound();
        }
      }, prefersReducedMotion() ? 1600 : 2200);
    };

    const wordBubble = `${w.word.toUpperCase()}! ${w.hint}`;
    const sayWord = () =>
      audio.sayText(`${w.word}!`, 'happy', {
        id: `ph-w-${w.word}`,
        bubbleText: wordBubble,
      });

    hero.addEventListener(
      'click',
      () => {
        popElement(hero);
        // Re-hear the blended word on request (only after blending, so it never gives the answer away).
        if (!done) return;
        window.clearTimeout(blendNextTimer);
        void sayWord().then(() => {
          if (!signal.aborted) scheduleNextWord();
        });
      },
      { signal },
    );

    const complete = () => {
      if (done) return;
      done = true;
      activePointerId = null;
      storage.recordPractice('phonics_cvc_words');
      applySweep(1, true);
      track.classList.remove('is-sweeping', 'is-ready');
      hero.classList.add('is-ready-replay');
      burstElement(boxesRow, 20);
      window.clearTimeout(blendNextTimer);
      void audio.playWordBlendComplete(w.word, wordBubble).then((completed) => {
        if (!completed || signal.aborted) return;
        audio.celebrateChime();
        scheduleNextWord();
      });
    };

    w.sounds.forEach((s, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sound-box';
      b.textContent = s;
      b.setAttribute('aria-label', `Sound ${s}`);
      b.addEventListener(
        'click',
        () => {
          audio.ensureAudio();
          popElement(b);
          b.classList.add('is-said');
          audio.playWordBlendToken(w.word, idx as 0 | 1 | 2, `${s}!`, {
            interruptQueue: true,
            fallbackLetter: s,
          });
        },
        { signal },
      );
      boxesRow.appendChild(b);
      boxEls.push(b);
    });

    const posFromClient = (x: number) => {
      const r = track.getBoundingClientRect();
      return (x - r.left) / Math.max(1, r.width);
    };

    track.addEventListener(
      'pointerdown',
      (ev: PointerEvent) => {
        if (done || activePointerId !== null) return;
        audio.ensureAudio();
        audio.resetBlendSession(true);
        ev.preventDefault();
        activePointerId = ev.pointerId;
        track.classList.add('is-sweeping');
        try { track.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
        applySweep(posFromClient(ev.clientX), true);
        if (sweepPos >= 0.92) complete();
      },
      { signal },
    );

    track.addEventListener(
      'pointermove',
      (ev: PointerEvent) => {
        if (ev.pointerId !== activePointerId || done) return;
        ev.preventDefault();
        applySweep(posFromClient(ev.clientX), true);
        // Holding the star at the far end finishes the blend without needing to lift.
        if (sweepPos >= 0.92) complete();
      },
      { signal },
    );

    const endSweep = (ev: PointerEvent, cancelled: boolean) => {
      if (ev.pointerId !== activePointerId) return;
      try { if (track.hasPointerCapture(ev.pointerId)) track.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
      activePointerId = null;
      track.classList.remove('is-sweeping');
      if (cancelled) {
        if (!done) {
          audio.resetBlendSession(true);
          resetSweep();
        }
        return;
      }
      // All 3 sounds heard (3rd box crossed) counts as a finished blend.
      if (crossed[2] || sweepPos >= thresholds[2]) complete();
      else if (!done) {
        audio.resetBlendSession(true);
        resetSweep();
        audio.tryChime();
        void audio.sayId('phonics.blendFinishDrag', { silentBubbleOnly: true });
      }
    };
    track.addEventListener('pointerup', (ev) => endSweep(ev, false), { signal });
    track.addEventListener('pointercancel', (ev) => endSweep(ev, true), { signal });
    track.addEventListener('lostpointercapture', (ev) => endSweep(ev, true), { signal });

    track.addEventListener(
      'keydown',
      (ev: KeyboardEvent) => {
        if (done) return;
        let next: number | null = null;
        if (ev.key === 'ArrowRight') next = sweepPos + 0.2;
        else if (ev.key === 'ArrowLeft') next = sweepPos - 0.2;
        else if (ev.key === 'End') next = 1;
        if (next === null) return;
        ev.preventDefault();
        applySweep(next, true);
        if (sweepPos >= 0.99) complete();
      },
      { signal },
    );

    const actions = document.createElement('div');
    actions.className = 'action-row';
    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'toy-pill toy-pill--sunny toy-pill--action';
    newBtn.textContent = 'NEW WORD';
    newBtn.addEventListener('click', () => { popElement(newBtn); audio.happyChime(); currentWord = pickNextWord(); drawRound(); }, { signal });

    const toSpell = document.createElement('button');
    toSpell.type = 'button';
    toSpell.className = 'toy-pill toy-pill--sky toy-pill--action';
    toSpell.textContent = 'SPELL IT →';
    toSpell.addEventListener('click', () => { popElement(toSpell); router.go('phonics', 'spell'); }, { signal });
    actions.append(newBtn, toSpell);

    main.append(hero, boxesRow, track, actions);
    resetSweep();
    const isFirst = roundNum === 0;
    roundNum += 1;
    void audio.sayId('phonics.blend', {
      silentBubbleOnly: !(isFirst && audio.shouldSpeakIntro('phonics.blend')),
    });
  };

  drawRound();
}

/* ================= 4. SPELL IT ================= */
function renderSpell(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeViewHead('SPELL IT!', 'sky', 'Listen to the word, then tap or drag the letters!', signal));
  const main = document.createElement('div');
  main.className = 'spell-main';
  stage.appendChild(main);

  let currentWord = pick(getWordPool());
  let roundNum = 0;
  let roundController: AbortController | null = null;

  const drawRound = () => {
    roundController?.abort();
    roundController = new AbortController();
    const roundSignal = AbortSignal.any([signal, roundController.signal]);

    main.innerHTML = '';
    const w = currentWord;
    const placed: Array<{ letter: string; tile: HTMLButtonElement }> = [];
    let spellTimer = 0;
    let spellLocked = false;
    let hadMistake = false;
    roundSignal.addEventListener('abort', () => window.clearTimeout(spellTimer), { once: true });

    const hero = document.createElement('div');
    hero.className = 'word-hero';
    // The picture itself is the "hear the word" button (picture-first, no icon-beside-label pill).
    const hearBtn = document.createElement('button');
    hearBtn.type = 'button';
    hearBtn.className = 'game-glyph-btn';
    hearBtn.textContent = w.glyph;
    hearBtn.setAttribute('aria-label', `Hear the word ${w.word}`);
    hearBtn.addEventListener('click', () => {
      popElement(hearBtn);
      nudgeSoundBtnIfMuted(audio.isMuted());
      if (spellLocked) return;
      void audio.sayText(`Spell ${w.word}! ${w.hint}`, 'listening', {
        id: `ph-spell-ask-${w.word}`,
      });
    }, { signal: roundSignal });
    hero.append(hearBtn);

    const boxesRow = document.createElement('div');
    boxesRow.className = 'sound-boxes';
    const slotEls: HTMLButtonElement[] = [];
    w.sounds.forEach((_, i) => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'sound-box is-empty';
      slot.textContent = '?';
      slot.setAttribute('aria-label', `Letter space ${i + 1}`);
      slot.addEventListener('click', () => {
        if (spellLocked || i >= placed.length) return;
        window.clearTimeout(spellTimer);
        popElement(slot);
        audio.playNote(380, 0.12, 0, 'sine', 0.1);
        const removed = placed.splice(i);
        removed.forEach((p) => p.tile.classList.remove('is-used'));
        for (let k = i; k < slotEls.length; k++) {
          slotEls[k].textContent = '?';
          slotEls[k].classList.add('is-empty');
          slotEls[k].classList.remove('is-right');
        }
      }, { signal: roundSignal });
      boxesRow.appendChild(slot);
      slotEls.push(slot);
    });

    const checkSpell = () => {
      if (roundSignal.aborted || placed.length < 3) return;
      spellLocked = true;
      const got = placed.map((p) => p.letter).join('');
      if (got === w.word) {
        if (!hadMistake) storage.recordSkill('phonics_cvc_words', true);
        slotEls.forEach((b) => b.classList.add('is-right'));
        audio.celebrateChime();
        burstElement(boxesRow, 20);
        void audio.sayText(`Awesome! You spelled ${w.word}!`, 'happy', {
          id: `ph-spell-win-${w.word}`,
        }).then((completed) => {
          if (!completed || roundSignal.aborted) return;
          spellTimer = window.setTimeout(() => {
            if (!roundSignal.aborted) {
              currentWord = pick(getWordPool());
              drawRound();
            }
          }, prefersReducedMotion() ? 300 : 500);
        });
      } else {
        if (!hadMistake) {
          hadMistake = true;
          storage.recordSkill('phonics_cvc_words', false);
        }
        // Keep the letters that are already right; only the first wrong one onward wobbles and clears.
        let keep = placed.findIndex((p, i) => p.letter !== w.sounds[i]);
        if (keep < 0) keep = placed.length;
        slotEls.slice(keep).forEach((b) => wobbleElement(b));
        audio.tryChime();
        const minHold = new Promise<void>((r) => {
          spellTimer = window.setTimeout(r, prefersReducedMotion() ? 450 : 900);
        });
        void Promise.all([
          audio.sayText(`${w.word}!`, 'try-again', {
            id: `ph-w-${w.word}`,
            bubbleText: `Listen closely to the sounds in ${w.word}!`,
          }),
          minHold,
        ]).then(() => {
          if (roundSignal.aborted) return;
          placed.slice(keep).forEach((p) => p.tile.classList.remove('is-used'));
          placed.length = keep;
          slotEls.forEach((b, i) => {
            if (i < keep) {
              b.classList.add('is-right');
              return;
            }
            b.textContent = '?';
            b.classList.add('is-empty');
            b.classList.remove('is-right');
          });
          spellLocked = false;
        });
      }
    };

    const placeTile = (tile: HTMLButtonElement, s: string) => {
      if (spellLocked || placed.length >= 3 || tile.classList.contains('is-used')) return;
      popElement(tile);
      placed.push({ letter: s, tile });
      tile.classList.add('is-used');
      const slot = slotEls[placed.length - 1];
      slot.textContent = s;
      slot.classList.remove('is-empty');
      if (placed.length === 3) {
        spellLocked = true;
        window.clearTimeout(spellTimer);
        void audio.sayText(`${PHONICS_LETTERS[s].sound}!`, 'listening', {
          id: `ph-snd-${s}`,
          bubbleText: `${s}!`,
        }).then((completed) => {
          if (roundSignal.aborted) return;
          if (!completed) {
            spellTimer = window.setTimeout(checkSpell, 120);
            return;
          }
          spellTimer = window.setTimeout(checkSpell, 90);
        });
      } else {
        void audio.sayText(`${PHONICS_LETTERS[s].sound}!`, 'listening', {
          id: `ph-snd-${s}`,
          bubbleText: `${s}!`,
        });
      }
    };

    const taught = storage.getPhonics().taught;
    const cvcLvl = storage.levelOf('phonics_cvc_words');
    const distCount = cvcLvl === 1 ? 1 : cvcLvl === 2 ? 2 : 3;
    const rawDistPool = taught.length >= 6 ? taught : LESSON_ORDER;
    let distPool = rawDistPool.filter((c) => !w.sounds.some((s) => hasSoundCollision(s, c)));
    if (distPool.length < distCount) {
      distPool = LESSON_ORDER.filter((c) => !w.sounds.some((s) => hasSoundCollision(s, c)));
    }
    const distractors = sample(distPool, Math.min(distCount, distPool.length));
    const tiles = shuffle([...w.sounds, ...distractors]);

    const pool = document.createElement('div');
    pool.className = 'tile-pool';
    tiles.forEach((s) => {
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'sound-box';
      t.textContent = s;
      t.setAttribute('aria-label', `Letter ${s}`);
      t.addEventListener(
        'click',
        () => {
          if (isClickSuppressed()) return;
          audio.ensureAudio();
          placeTile(t, s);
        },
        { signal: roundSignal },
      );

      attachGhostDrag({
        handle: t,
        canDrag: () => !spellLocked && !t.classList.contains('is-used') && placed.length < 3,
        createGhost: () => {
          const g = document.createElement('div');
          g.className = 'sound-box';
          const r = t.getBoundingClientRect();
          g.style.width = `${r.width}px`;
          g.style.height = `${r.height}px`;
          g.textContent = s;
          return g;
        },
        getDropTargets: () => {
          const nextSlot = slotEls[placed.length];
          return nextSlot ? [{ el: nextSlot, pad: 28 }, { el: boxesRow, pad: 22 }] : [];
        },
        onDrop: (_x, _y, hit) => {
          if (hit) placeTile(t, s);
        },
        signal: roundSignal,
      });

      pool.appendChild(t);
    });

    const actions = document.createElement('div');
    actions.className = 'action-row';
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toy-pill toy-pill--grape toy-pill--action';
    undoBtn.textContent = '↩ UNDO';
    undoBtn.addEventListener('click', () => {
      if (spellLocked) return;
      window.clearTimeout(spellTimer);
      popElement(undoBtn);
      const last = placed.pop();
      if (!last) return;
      audio.playNote(380, 0.12, 0, 'sine', 0.1);
      last.tile.classList.remove('is-used');
      const slot = slotEls[placed.length];
      slot.textContent = '?';
      slot.classList.add('is-empty');
      slot.classList.remove('is-right');
    }, { signal: roundSignal });

    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'toy-pill toy-pill--sunny toy-pill--action';
    newBtn.textContent = 'NEW WORD';
    newBtn.addEventListener('click', () => { popElement(newBtn); audio.happyChime(); currentWord = pick(getWordPool()); drawRound(); }, { signal: roundSignal });

    const toBlend = document.createElement('button');
    toBlend.type = 'button';
    toBlend.className = 'toy-pill toy-pill--mint toy-pill--action';
    toBlend.textContent = 'BLEND IT →';
    toBlend.addEventListener('click', () => { popElement(toBlend); router.go('phonics', 'blend'); }, { signal: roundSignal });

    actions.append(undoBtn, newBtn, toBlend);
    main.append(hero, boxesRow, pool, actions);
    const isFirst = roundNum === 0;
    roundNum += 1;
    if (isFirst && audio.shouldSpeakIntro('phonics.spell')) {
      void audio.sayText(`Spell ${w.word}! ${w.hint}`, 'listening', {
        id: `ph-spell-ask-${w.word}`,
      });
    } else {
      void audio.sayText(`${w.word}!`, 'listening', {
        id: `ph-w-${w.word}`,
        bubbleText: `Spell ${w.word}! ${w.hint}`,
      });
    }
  };

  drawRound();
}

/* ================= 5. TRACING STUDIO ================= */
function renderTrace(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeViewHead('TRACING', 'coral', 'Pick a letter and trace it with your finger!', signal));

  const layout = document.createElement('div');
  layout.className = 'trace-layout';

  const pickerPanel = document.createElement('div');
  pickerPanel.className = 'space-panel trace-picker';
  const pageTabs = document.createElement('div');
  pageTabs.className = 'trace-page-tabs';
  const lettersGrid = document.createElement('div');
  lettersGrid.className = 'trace-letters';

  const namesRow = document.createElement('div');
  namesRow.className = 'trace-names';

  const mainPanel = document.createElement('div');
  mainPanel.className = 'space-panel trace-main';
  const mount = document.createElement('div');
  mount.className = 'tracer-mount';
  const bar = document.createElement('div');
  bar.className = 'tracer-bar';

  const crayons = document.createElement('div');
  crayons.className = 'crayons';
  const CRAYON_LIST = [
    { hex: '#4ECDC4', label: 'Mint crayon' },
    { hex: '#4EA8FF', label: 'Sky crayon' },
    { hex: '#FF6B6B', label: 'Coral crayon' },
    { hex: '#FFC93C', label: 'Sunny crayon' },
  ];

  const meterWrap = document.createElement('div');
  meterWrap.className = 'paw-meter';
  const meterFill = document.createElement('span');
  meterWrap.appendChild(meterFill);

  const watchBtn = document.createElement('button');
  watchBtn.type = 'button';
  watchBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
  watchBtn.textContent = '▶ WATCH';

  const againBtn = document.createElement('button');
  againBtn.type = 'button';
  againBtn.className = 'toy-pill toy-pill--mint toy-pill--sm';
  againBtn.textContent = 'AGAIN';

  // Name progress as big letter chips (done = mint, now = sunny, next = navy). No reading needed.
  const wordLine = document.createElement('div');
  wordLine.className = 'trace-word-chips';
  wordLine.setAttribute('aria-live', 'polite');

  const mountFrame = document.createElement('div');
  mountFrame.className = 'tracer-frame';
  mountFrame.appendChild(mount);

  bar.append(crayons, meterWrap, watchBtn, againBtn);
  mainPanel.append(mountFrame, bar, wordLine);
  pickerPanel.append(pageTabs, lettersGrid, namesRow);
  layout.append(pickerPanel, mainPanel);
  stage.appendChild(layout);

  let mode: 'letter' | 'word' = 'letter';
  let curLetter = 'a';
  let letterPage: 0 | 1 = 0;
  let curWord = '';
  let wordIdx = 0;
  const tracedMap: Record<string, boolean> = {};

  const renderWordChips = (allDone = false) => {
    wordLine.innerHTML = '';
    if (mode !== 'word' || !curWord) return;
    wordLine.setAttribute('aria-label', allDone ? `You wrote ${curWord}!` : `${curWord}, letter ${wordIdx + 1} of ${curWord.length}`);
    Array.from(curWord).forEach((ch, i) => {
      const chip = document.createElement('span');
      const state = allDone || i < wordIdx ? 'is-done' : i === wordIdx ? 'is-current' : 'is-next';
      chip.className = `trace-chip ${state}`;
      chip.textContent = ch;
      wordLine.appendChild(chip);
      if (state === 'is-current') popElement(chip);
    });
  };

  const tracer = createTracer(mount, meterFill, {
    ratio: 0.8,
    crayon: '#4ECDC4',
    signal,
    onGlyphPass(glyph) {
      if (mode === 'word') return;
      tracedMap[glyph] = true;
      const bigDone = Boolean(tracedMap[curLetter.toUpperCase()]);
      const littleDone = Boolean(tracedMap[curLetter]);
      if (bigDone && littleDone) return;
      audio.happyChime();
    },
    onPass() {
      if (mode === 'word') {
        wordIdx++;
        if (wordIdx < curWord.length) {
          const nextCh = curWord[wordIdx];
          renderWordChips();
          tracer.setLetter(nextCh);
          audio.happyChime();
          void audio.sayText(`Next is ${nextCh.toUpperCase()}!`, 'happy', {
            silentBubbleOnly: true,
          });
          return;
        }
        renderWordChips(true);
        burstElement(wordLine, 16);
        audio.celebrateChime();
        const lower = curWord.toLowerCase();
        const isBuiltin = DEFAULT_TRACE_WORDS.some((dw) => dw.toLowerCase() === lower);
        if (isBuiltin) {
          void audio.sayText(`Yay! You wrote ${curWord}!`, 'happy', {
            id: `ph-tw-win-${lower}`,
          });
        } else {
          void audio.sayText('Hooray! You wrote your whole name!', 'happy', {
            id: 'ph-tw-custom-win',
            bubbleText: `Yay! You wrote ${curWord}!`,
          });
        }
        return;
      }
      storage.markLetterSkill(curLetter, 'traced');
      audio.celebrateChime();
      void audio.sayText(`Beautiful! Big ${curLetter.toUpperCase()} and little ${curLetter}!`, 'happy', {
        id: `ph-done-trace-${curLetter}`,
      });
    },
  });

  const taught = storage.getPhonics().taught;
  const letterBtns: HTMLButtonElement[] = [];
  const pageTabBtns: HTMLButtonElement[] = [];

  const syncLetterPage = () => {
    pageTabBtns.forEach((tb, idx) => tb.classList.toggle('is-active', idx === letterPage));
    letterBtns.forEach((btn, idx) => {
      const onPage = letterPage === 0 ? idx < 13 : idx >= 13;
      btn.hidden = !onPage;
    });
  };

  (['A–M', 'N–Z'] as const).forEach((label, pIdx) => {
    const tb = document.createElement('button');
    tb.type = 'button';
    tb.className = `toy-pill toy-pill--${pIdx === 0 ? 'sky' : 'grape'} toy-pill--sm trace-page-tab`;
    tb.textContent = label;
    tb.addEventListener('click', () => {
      letterPage = pIdx as 0 | 1;
      popElement(tb);
      audio.happyChime();
      syncLetterPage();
    }, { signal });
    pageTabs.appendChild(tb);
    pageTabBtns.push(tb);
  });

  ALPHABET_ORDER.forEach((ch, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `trace-letter-btn${ch === curLetter ? ' is-active' : ''}${taught.includes(ch) ? ' is-learned' : ''}`;
    b.textContent = `${ch.toUpperCase()}${ch}`;
    b.addEventListener(
      'click',
      () => {
        mode = 'letter';
        curLetter = ch;
        letterPage = idx >= 13 ? 1 : 0;
        syncLetterPage();
        Object.keys(tracedMap).forEach((k) => delete tracedMap[k]);
        popElement(b);
        audio.happyChime();
        letterBtns.forEach((x) => x.classList.toggle('is-active', x === b));
        renderWordChips();
        tracer.setPair(ch);
        void audio.sayText(ch === 'z' ? 'Zed!' : `${ch.toUpperCase()}!`, 'listening', {
          id: `ltr-${ch}`,
          bubbleText: `${ch.toUpperCase()}${ch} — ${PHONICS_LETTERS[ch].say}!`,
        });
      },
      { signal },
    );
    lettersGrid.appendChild(b);
    letterBtns.push(b);
  });
  syncLetterPage();

  // Privacy-safe built-in words + optional custom local-only child name from Grown-Ups
  const custom = storage.getCustomTraceName();
  const traceWords = custom ? [custom, ...DEFAULT_TRACE_WORDS.filter((w) => w.toLowerCase() !== custom.toLowerCase())] : [...DEFAULT_TRACE_WORDS];
  const pillColors = ['sunny', 'mint', 'grape', 'coral', 'sky'] as const;

  traceWords.forEach((word, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `toy-pill toy-pill--${pillColors[i % pillColors.length]} toy-pill--sm`;
    b.textContent = word.toUpperCase();
    b.addEventListener(
      'click',
      () => {
        popElement(b);
        burstElement(b, 10);
        mode = 'word';
        curWord = word;
        wordIdx = 0;
        letterBtns.forEach((x) => x.classList.remove('is-active'));
        renderWordChips();
        tracer.setLetter(word[0]);
        const lower = word.toLowerCase();
        const isBuiltin = DEFAULT_TRACE_WORDS.some((dw) => dw.toLowerCase() === lower);
        if (isBuiltin) {
          void audio.sayText(`Let’s write ${word}! Start with ${word[0].toUpperCase()}!`, 'waving', {
            id: `ph-tw-start-${lower}`,
          });
        } else {
          void audio.sayText('Let’s trace your special name!', 'waving', {
            id: 'ph-tw-custom-start',
            bubbleText: `Let’s write ${word}! Start with ${word[0].toUpperCase()}!`,
          });
        }
      },
      { signal },
    );
    namesRow.appendChild(b);
  });

  CRAYON_LIST.forEach((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `crayon${idx === 0 ? ' is-active' : ''}`;
    b.style.background = c.hex;
    b.setAttribute('aria-label', c.label);
    b.addEventListener(
      'click',
      () => {
        popElement(b);
        crayons.querySelectorAll('.crayon').forEach((x) => x.classList.toggle('is-active', x === b));
        tracer.setCrayon(c.hex);
        audio.playNote(659.25, 0.18, 0, 'triangle', 0.12);
      },
      { signal },
    );
    crayons.appendChild(b);
  });

  watchBtn.addEventListener('click', () => { audio.stopSpeech(); popElement(watchBtn); tracer.demo(); }, { signal });
  againBtn.addEventListener('click', () => {
    popElement(againBtn);
    audio.happyChime();
    Object.keys(tracedMap).forEach((k) => delete tracedMap[k]);
    if (mode === 'word' && curWord && wordIdx >= curWord.length) {
      // Whole name finished: AGAIN starts the name over.
      wordIdx = 0;
      renderWordChips();
      tracer.setLetter(curWord[0]);
      return;
    }
    // Mid-name: AGAIN only redoes the current letter, never throws away finished ones.
    tracer.reset();
  }, { signal });

  tracer.setPair(curLetter);
  void audio.sayId('phonics.trace', { silentBubbleOnly: !audio.shouldSpeakIntro('phonics.trace') });
}

/* ================= 6. PHONICS GAMES ================= */
function renderGames(stage: HTMLElement, initialGame: string, signal: AbortSignal): void {
  stage.appendChild(makeViewHead('GAMES WITH BOFUR', 'grape', 'Pick a phonics game to play!', signal));

  let gameName = ['pop', 'first'].includes(initialGame) ? initialGame : 'pop';
  let wins = 0;
  let roundController: AbortController | null = null;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tabDefs = [
    { id: 'pop', label: 'POP THE SOUND', color: 'sunny' },
    { id: 'first', label: 'FIRST SOUND', color: 'mint' },
  ];
  const tabEls: HTMLButtonElement[] = [];

  const gameStage = document.createElement('div');
  gameStage.className = 'space-panel game-stage';

  const dotsRow = document.createElement('div');
  dotsRow.className = 'round-dots';

  const drawDots = () => {
    dotsRow.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const d = document.createElement('span');
      d.className = `round-dot${i < wins ? ' is-won' : ''}`;
      dotsRow.appendChild(d);
    }
  };

  const winRound = (
    msg: string,
    clipId: string,
    bubbleText: string,
    next: () => void,
    sig: AbortSignal,
  ) => {
    audio.celebrateChime();
    wins = Math.min(10, wins + 1);
    drawDots();
    burstElement(gameStage, 18);
    void audio.sayText(msg, 'happy', { id: clipId, bubbleText }).then((completed) => {
      if (!completed || sig.aborted) return;
      window.setTimeout(() => { if (!sig.aborted) next(); }, prefersReducedMotion() ? 250 : 500);
    });
  };

  const renderCurrentGame = () => {
    roundController?.abort();
    roundController = new AbortController();
    const rSig = AbortSignal.any([signal, roundController.signal]);
    tabEls.forEach((el) => el.classList.toggle('is-active', el.dataset.game === gameName));
    drawDots();
    gameStage.innerHTML = '';

    const matchLvl = storage.levelOf('phonics_sound_match');
    const distCount = matchLvl === 1 ? 1 : matchLvl === 2 ? 2 : 3;

    if (gameName === 'pop') {
      const taught = storage.getPhonics().taught;
      const targetPool = taught.length ? taught : LESSON_ORDER;
      const target = pick(targetPool);
      const basePool = taught.length >= 5 ? taught : LESSON_ORDER;
      let choicePool = basePool.filter((c) => !hasSoundCollision(target, c));
      if (choicePool.length < distCount) {
        choicePool = LESSON_ORDER.filter((c) => !hasSoundCollision(target, c));
      }
      const choices = shuffle([target, ...sample(choicePool, Math.min(distCount, choicePool.length))]);

      // Zero-reading pressable Sound Orb (never prints the target letter on screen!)
      const orb = document.createElement('button');
      orb.type = 'button';
      orb.className = 'sound-orb-btn';
      orb.setAttribute('aria-label', 'Hear the mystery sound again');
      orb.textContent = '🔊';

      const row = document.createElement('div');
      row.className = 'game-choices';
      let locked = false;
      let hadMistake = false;

      const speakPopPrompt = () => {
        void audio.sayText(`Pop the sound: ${PHONICS_LETTERS[target].sound}!`, 'listening', {
          id: `ph-pop-ask-${target}`,
          bubbleText: 'Listen closely and pop the matching letter!',
        });
      };

      orb.addEventListener('click', () => {
        if (locked) return;
        audio.ensureAudio();
        popElement(orb);
        nudgeSoundBtnIfMuted(audio.isMuted());
        speakPopPrompt();
      }, { signal: rSig });

      choices.forEach((ch, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'game-choice';
        b.style.background = TILE_COLOURS[(LESSON_ORDER.indexOf(ch) + i) % TILE_COLOURS.length];
        b.textContent = ch;
        b.addEventListener('click', () => {
          if (locked) return;
          popElement(b);
          if (ch === target) {
            locked = true;
            if (!hadMistake) storage.recordSkill('phonics_sound_match', true);
            b.classList.add('is-right');
            winRound(
              `${PHONICS_LETTERS[target].say}!`,
              `ph-say-${target}`,
              `Yay! ${target.toUpperCase()}${target} — ${PHONICS_LETTERS[target].say}!`,
              renderCurrentGame,
              rSig,
            );
          } else {
            if (!hadMistake) {
              hadMistake = true;
              storage.recordSkill('phonics_sound_match', false);
            }
            wobbleElement(b);
            audio.tryChime();
            void audio.sayText(`${PHONICS_LETTERS[target].sound}!`, 'try-again', {
              id: `ph-snd-${target}`,
              bubbleText: 'Listen again and try another bubble!',
            });
          }
        }, { signal: rSig });
        row.appendChild(b);
      });

      // The Sound Orb is the one replay button (no duplicate HEAR AGAIN pill).
      gameStage.append(orb, row);
      speakPopPrompt();
    } else if (gameName === 'first') {
      const pool = getWordPool();
      const w = pick(pool);
      const target = w.sounds[0];
      let onsets = Array.from(new Set(pool.map((x) => x.sounds[0]))).filter((c) => !hasSoundCollision(target, c));
      if (onsets.length < distCount) {
        onsets = Array.from(new Set(PHONICS_WORDS.map((x) => x.sounds[0]))).filter((c) => !hasSoundCollision(target, c));
      }
      const choices = shuffle([target, ...sample(onsets, Math.min(distCount, onsets.length))]);

      let locked = false;
      let hadMistake = false;

      // Pressable picture button + visual Elkonin boxes [ ? ] [ a ] [ t ] (zero printed answer spoiler!)
      const heroRow = document.createElement('div');
      heroRow.className = 'first-sound-hero';

      const glyphBtn = document.createElement('button');
      glyphBtn.type = 'button';
      glyphBtn.className = 'game-glyph-btn';
      glyphBtn.setAttribute('aria-label', `Hear word ${w.word}`);
      glyphBtn.textContent = w.glyph;
      glyphBtn.addEventListener('click', () => {
        if (locked) return;
        audio.ensureAudio();
        popElement(glyphBtn);
        nudgeSoundBtnIfMuted(audio.isMuted());
        void audio.sayText(`${w.word}!`, 'listening', {
          id: `ph-w-${w.word}`,
          bubbleText: 'Listen to the first sound!',
        });
      }, { signal: rSig });

      const boxes = document.createElement('div');
      boxes.className = 'first-sound-boxes';
      const firstSlot = document.createElement('span');
      firstSlot.className = 'sound-box is-empty';
      firstSlot.textContent = '?';
      const midSlot = document.createElement('span');
      midSlot.className = 'sound-box';
      midSlot.textContent = w.sounds[1];
      const endSlot = document.createElement('span');
      endSlot.className = 'sound-box';
      endSlot.textContent = w.sounds[2];
      boxes.append(firstSlot, midSlot, endSlot);
      heroRow.append(glyphBtn, boxes);

      const row = document.createElement('div');
      row.className = 'game-choices';
      choices.forEach((ch, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'game-choice';
        b.style.background = TILE_COLOURS[(LESSON_ORDER.indexOf(ch) + i) % TILE_COLOURS.length];
        b.textContent = ch;
        b.addEventListener('click', () => {
          if (locked) return;
          popElement(b);
          if (ch === target) {
            locked = true;
            if (!hadMistake) storage.recordSkill('phonics_sound_match', true);
            b.classList.add('is-right');
            firstSlot.textContent = target;
            firstSlot.classList.remove('is-empty');
            firstSlot.classList.add('is-right');
            winRound(
              `${PHONICS_LETTERS[target].say}!`,
              `ph-say-${target}`,
              `Yes! ${w.word} starts with ${target}!`,
              renderCurrentGame,
              rSig,
            );
          } else {
            if (!hadMistake) {
              hadMistake = true;
              storage.recordSkill('phonics_sound_match', false);
            }
            wobbleElement(b);
            audio.tryChime();
            void audio.sayText(`${w.word}!`, 'try-again', {
              id: `ph-w-${w.word}`,
              bubbleText: 'Listen closely to the first sound!',
            });
          }
        }, { signal: rSig });
        row.appendChild(b);
      });

      // The picture orb is the one replay button (no duplicate HEAR AGAIN pill).
      gameStage.append(heroRow, row);
      void audio.sayText(`What starts ${w.word}?`, 'thinking', {
        id: `ph-first-ask-${w.word}`,
        bubbleText: 'What sound starts this picture?',
      });
    }
  };

  tabDefs.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.game = t.id;
    b.className = `toy-pill toy-pill--${t.color} subtab`;
    b.textContent = t.label;
    b.addEventListener('click', () => {
      if (gameName === t.id) return;
      gameName = t.id;
      popElement(b);
      audio.happyChime();
      renderCurrentGame();
    }, { signal });
    tabs.appendChild(b);
    tabEls.push(b);
  });

  stage.append(tabs, gameStage, dotsRow);
  renderCurrentGame();
}
