/**
 * Colours World — 4-Paint 2-Slot Mix Lab, Musical Rainbow,
 * 12-Page MIT Colouring Book Studio (dual-layer scanline flood-fill + lineart overlay),
 * and RGB Light Lab.
 */
import { Capacitor } from '@capacitor/core';
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, popElement, prefersReducedMotion, wobbleElement } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { pick, shuffle } from '../../core/utils';
import {
  COLOURING_PAGES,
  DRAW_PALETTE,
  PAINTS,
  RAINBOW_BANDS,
  RGB_PRESETS,
  RGB_TARGETS,
  hexToRgb,
  mixPaintsNamed,
  nearestColourName,
  rgbCss,
  textOn,
  type PaintPigment,
  type RgbTuple,
} from '../../data/coloursData';
import { getAsset, type AssetAccent, type AssetId } from '../../data/assets';
import { createBalloonTitle } from '../../ui/BalloonTitle';
import { createBofurBuddy } from '../../ui/BofurBuddy';
import { createWorldHub } from '../../ui/HubLayout';
import { createTopBar, openParentalGate } from '../../ui/TopBar';
import './colours.css';

export function mountColours(
  container: HTMLElement,
  view: string,
  signal: AbortSignal,
): void {
  const isHub = view === 'hub';
  container.appendChild(
    createTopBar({
      world: 'colours',
      backLabel: isHub ? 'HOME' : 'COLOURS',
      backColor: isHub ? 'coral' : 'sunny',
      onBack: () => (isHub ? router.go('home') : router.go('colours', 'hub')),
      signal,
    }),
  );

  if (isHub) {
    container.appendChild(
      createWorldHub({
        planetAssetId: 'planet-colours',
        planetGlowRgba: 'rgba(255, 107, 107, 0.5)',
        title: 'COLOURS',
        titleAccent: 'coral',
        greetingId: 'colours.hub',
        bofurTapId: 'colours.bofurTap',
        gridVariant: '4',
        destinations: [
          { id: 'mix', label: 'MIX!', accent: 'coral', assetId: 'hub-colours-mix', previewSymbol: '🎨', onSelect: () => router.go('colours', 'mix') },
          { id: 'rainbow', label: 'RAINBOW', accent: 'sunny', assetId: 'hub-colours-rainbow', previewSymbol: '🌈', onSelect: () => router.go('colours', 'rainbow') },
          { id: 'draw', label: 'DRAW & COLOUR', accent: 'mint', assetId: 'hub-colours-draw', previewSymbol: '🖌️', onSelect: () => router.go('colours', 'draw') },
          { id: 'rgb', label: 'RED GREEN BLUE', accent: 'sky', assetId: 'hub-colours-rgb', previewSymbol: 'RGB', onSelect: () => router.go('colours', 'rgb') },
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
    case 'mix': renderMix(stage, signal); break;
    case 'rainbow': renderRainbow(stage, signal); break;
    case 'draw': renderDraw(stage, signal); break;
    case 'rgb': renderRgb(stage, signal); break;
    default: router.go('colours', 'hub');
  }
}

function makeHead(title: string, color: string, text: string, signal: AbortSignal): HTMLElement {
  const head = document.createElement('div');
  head.className = 'view-head';
  const h = createBalloonTitle(title, {
    size: 'activity',
    accent: color as AssetAccent,
    className: 'view-balloon-title',
  });
  head.append(h, createBofurBuddy({ initialText: text, initialPose: 'listening', compact: true, signal }));
  return head;
}

/* ================= 1. MIX PAINTS (4 PAINTS, 2 SLOTS MAX + MATCH IT! CHALLENGE) ================= */
interface MixChallenge {
  name: string;
  pair: readonly [string, string];
  rgb: RgbTuple;
}

const MIX_CHALLENGES: readonly MixChallenge[] = [
  { name: 'Orange', pair: ['Red', 'Yellow'], rgb: [255, 138, 0] },
  { name: 'Purple', pair: ['Red', 'Blue'], rgb: [155, 86, 228] },
  { name: 'Green', pair: ['Yellow', 'Blue'], rgb: [46, 204, 64] },
  { name: 'Brown', pair: ['Red', 'Green'], rgb: [140, 86, 46] },
  { name: 'Lime Green', pair: ['Yellow', 'Green'], rgb: [120, 230, 32] },
  { name: 'Teal', pair: ['Blue', 'Green'], rgb: [16, 136, 140] },
];

function renderMix(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('MIX COLOURS!', 'coral', 'Pick two paints to mix in the bowl!', signal));

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const freeTab = document.createElement('button');
  freeTab.type = 'button';
  freeTab.className = 'toy-pill toy-pill--coral subtab is-active';
  freeTab.textContent = 'FREE MIX!';
  const matchTab = document.createElement('button');
  matchTab.type = 'button';
  matchTab.className = 'toy-pill toy-pill--sunny subtab';
  matchTab.textContent = 'MATCH IT!';
  tabs.append(freeTab, matchTab);

  const layout = document.createElement('div');
  layout.className = 'mix-layout';

  const tray = document.createElement('div');
  tray.className = 'space-panel mix-tray';
  const grid = document.createElement('div');
  grid.className = 'paint-grid';
  const actions = document.createElement('div');
  actions.className = 'action-row';
  const clearBtn = document.createElement('button');
  clearBtn.type = 'button'; clearBtn.className = 'toy-pill toy-pill--sunny toy-pill--action'; clearBtn.textContent = '↻ AGAIN';
  const surpriseBtn = document.createElement('button');
  surpriseBtn.type = 'button'; surpriseBtn.className = 'toy-pill toy-pill--grape toy-pill--action'; surpriseBtn.textContent = '✨ SURPRISE';
  const nextChallengeBtn = document.createElement('button');
  nextChallengeBtn.type = 'button'; nextChallengeBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextChallengeBtn.textContent = 'NEXT ➜'; nextChallengeBtn.hidden = true;
  actions.append(clearBtn, surpriseBtn, nextChallengeBtn);
  tray.append(grid, actions);

  const bowlWrap = document.createElement('div');
  bowlWrap.className = 'mix-bowl-wrap';
  const slotsEl = document.createElement('div');
  slotsEl.className = 'mix-slots';
  const bowlStage = document.createElement('div');
  bowlStage.className = 'mix-bowl-stage';
  const cauldronAsset = getAsset('colours-mix-cauldron');
  if (cauldronAsset.ready) {
    bowlStage.classList.add('has-cauldron');
    const cImg = document.createElement('img');
    cImg.src = cauldronAsset.path;
    cImg.alt = '';
    cImg.className = 'mix-cauldron-art';
    cImg.draggable = false;
    bowlStage.appendChild(cImg);
  }
  const bowl = document.createElement('button');
  bowl.type = 'button'; bowl.className = 'mix-bowl'; bowl.setAttribute('aria-label', 'Mixed colour bowl');
  bowl.innerHTML = `<span class="mix-bowl-shine"></span>`;
  bowlStage.appendChild(bowl);
  const resultPill = document.createElement('div');
  resultPill.className = 'toy-pill toy-pill--sunny toy-pill--banner';
  resultPill.textContent = 'PICK TWO PAINTS!';
  bowlWrap.append(slotsEl, bowlStage, resultPill);

  layout.append(tray, bowlWrap);
  stage.append(tabs, layout);

  const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  let mode: 'free' | 'challenge' = 'free';
  let chosen: PaintPigment[] = [];
  let target: MixChallenge = pick(MIX_CHALLENGES);
  let mistakes = 0;
  let challengeWon = false;
  let retryLocked = false;
  let retryTimer = 0;
  const paintBtns: HTMLButtonElement[] = [];

  signal.addEventListener('abort', () => window.clearTimeout(retryTimer), { once: true });

  const syncHints = () => {
    paintBtns.forEach((btn, i) => {
      const p = PAINTS[i];
      if (mode !== 'challenge' || challengeWon) {
        btn.classList.remove('is-hint-paint');
        return;
      }
      const needHint1 = mistakes === 1 && storage.guidesOn('colour_mixing');
      const needHint2 = mistakes >= 2;
      const show =
        (needHint2 && target.pair.includes(p.name)) ||
        (needHint1 && p.name === target.pair[0]);
      btn.classList.toggle('is-hint-paint', show);
    });
  };

  const announceChallenge = (silentBubbleOnly = false) => {
    void audio.sayText(`${target.name}!`, 'thinking', {
      id: `col-${slug(target.name)}`,
      bubbleText: `Can you mix ${target.name}? Pick two paints!`,
      silentBubbleOnly,
    });
  };

  const pickNextChallenge = (announce = true) => {
    window.clearTimeout(retryTimer);
    retryLocked = false;
    challengeWon = false;
    mistakes = 0;
    chosen = [];
    const others = MIX_CHALLENGES.filter((c) => c.name !== target.name);
    target = pick(others.length ? others : MIX_CHALLENGES);
    nextChallengeBtn.hidden = true;
    updateView(false);
    if (announce) announceChallenge(false);
  };

  const updateView = (announce: boolean) => {
    paintBtns.forEach((btn, i) => {
      const p = PAINTS[i];
      btn.classList.toggle('is-chosen', chosen.includes(p));
    });
    syncHints();

    slotsEl.innerHTML = '';
    for (let s = 0; s < 2; s++) {
      if (s === 1) {
        const plus = document.createElement('span');
        plus.className = 'mix-plus';
        plus.textContent = '+';
        plus.setAttribute('aria-hidden', 'true');
        slotsEl.appendChild(plus);
      }
      const slot = document.createElement('button');
      slot.type = 'button';
      const p = chosen[s];
      slot.className = `mix-slot${p ? ' is-filled' : ''}`;
      if (p) {
        slot.style.background = p.hex;
        slot.setAttribute('aria-label', `Remove ${p.name}`);
        slot.addEventListener('click', () => {
          if (retryLocked || challengeWon) return;
          chosen.splice(s, 1);
          popElement(slot);
          updateView(true);
        }, { signal });
      } else {
        slot.textContent = String(s + 1);
        slot.setAttribute('aria-label', `Empty slot ${s + 1}`);
        slot.addEventListener('click', () => {
          audio.tryChime();
          void audio.sayId('colours.mixPickFirst', { silentBubbleOnly: true });
        }, { signal });
      }
      slotsEl.appendChild(slot);
    }

    if (mode === 'challenge') {
      const eq = document.createElement('span');
      eq.className = 'mix-plus';
      eq.textContent = '=';
      eq.setAttribute('aria-hidden', 'true');
      const goalBtn = document.createElement('button');
      goalBtn.type = 'button';
      goalBtn.className = `mix-goal-medallion${challengeWon ? ' is-matched' : ''}`;
      goalBtn.style.background = rgbCss(target.rgb);
      goalBtn.style.color = textOn(target.rgb);
      goalBtn.setAttribute('aria-label', `Target colour ${target.name}`);
      goalBtn.innerHTML = `<span class="mix-goal-star" aria-hidden="true">★</span><span class="mix-goal-name">${target.name.toUpperCase()}</span>`;
      goalBtn.addEventListener('click', () => {
        popElement(goalBtn);
        audio.colourNote(2);
        announceChallenge(false);
      }, { signal });
      slotsEl.append(eq, goalBtn);
    }

    if (!chosen.length) {
      bowl.style.background = 'var(--space-2)';
      if (mode === 'challenge') {
        resultPill.textContent = `MIX ${target.name.toUpperCase()}!`;
        resultPill.style.background = rgbCss(target.rgb);
        resultPill.style.color = textOn(target.rgb);
      } else {
        resultPill.textContent = 'PICK TWO PAINTS!';
        resultPill.style.background = 'var(--sunny)';
        resultPill.style.color = 'var(--space)';
        if (announce) void audio.sayId('colours.mix', { silentBubbleOnly: true });
      }
      return;
    }

    const res = mixPaintsNamed(chosen)!;
    bowl.style.background = rgbCss(res.rgb);
    resultPill.textContent = `${res.name.toUpperCase()}!`;
    resultPill.style.background = rgbCss(res.rgb);
    resultPill.style.color = textOn(res.rgb);

    if (announce) {
      if (chosen.length === 1) {
        void audio.sayText(`${chosen[0].name}! Pick one more paint to mix!`, 'listening', {
          silentBubbleOnly: true,
        });
      } else if (mode === 'challenge') {
        if (res.name === target.name) {
          challengeWon = true;
          nextChallengeBtn.hidden = false;
          syncHints();
          storage.recordSkill('colour_mixing', mistakes === 0);
          const names = chosen.map((p) => p.name).join(' and ');
          void audio.sayText(`${names} make ${res.name}!`, 'happy', {
            id: `col-mix-${slug(res.name)}`,
            bubbleText: `Yay! ${names} make ${res.name}!`,
          });
          popElement(bowl);
          burstElement(bowl, 22);
          audio.celebrateChime();
          const goalEl = slotsEl.querySelector('.mix-goal-medallion');
          goalEl?.classList.add('is-matched');
        } else {
          mistakes += 1;
          retryLocked = true;
          syncHints();
          wobbleElement(slotsEl);
          audio.tryChime();
          void audio.sayText(`${res.name}!`, 'try-again', {
            id: `col-${slug(res.name)}`,
            bubbleText: `That made ${res.name}! Try two paints that make ${target.name}!`,
          });
          window.clearTimeout(retryTimer);
          retryTimer = window.setTimeout(() => {
            if (signal.aborted || mode !== 'challenge' || challengeWon) return;
            retryLocked = false;
            chosen = [];
            updateView(false);
          }, 1100);
        }
      } else {
        storage.recordPractice('colour_mixing');
        const names = chosen.map((p) => p.name).join(' and ');
        void audio.sayText(`${names} make ${res.name}!`, 'happy', { id: `col-mix-${slug(res.name)}` });
        popElement(bowl);
        burstElement(bowl, 18);
        audio.celebrateChime();
      }
    }
  };

  const handlePaintPick = (p: PaintPigment, idx: number, sourceBtn?: HTMLButtonElement) => {
    if (retryLocked || (mode === 'challenge' && challengeWon)) return;
    audio.ensureAudio();
    if (sourceBtn) popElement(sourceBtn);
    audio.colourNote(idx * 2);
    const at = chosen.indexOf(p);
    if (at >= 0) {
      chosen.splice(at, 1);
      updateView(false);
      return;
    }
    if (chosen.length >= 2) {
      chosen = [p];
    } else {
      chosen.push(p);
    }
    burstElement(sourceBtn ?? bowl, 8);
    updateView(true);
  };

  PAINTS.forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'paint-btn';
    btn.style.background = p.hex;
    btn.style.color = textOn(hexToRgb(p.hex));
    btn.setAttribute('aria-label', `${p.name} paint`);
    btn.innerHTML = `<span class="paint-btn-label">${p.name.toUpperCase()}</span>`;
    btn.addEventListener('click', () => {
      if (isClickSuppressed()) return;
      handlePaintPick(p, idx, btn);
    }, { signal });

    attachGhostDrag({
      handle: btn,
      canDrag: () => !retryLocked && !(mode === 'challenge' && challengeWon),
      createGhost: () => {
        const g = document.createElement('div');
        g.className = 'drag-ghost-paint';
        g.style.background = p.hex;
        return g;
      },
      getDropTargets: () => [{ el: bowl, pad: 22 }, { el: slotsEl, pad: 18 }],
      onDrop: (_x, _y, hit) => {
        if (!hit || retryLocked || (mode === 'challenge' && challengeWon)) return;
        audio.ensureAudio();
        audio.colourNote(idx * 2);
        if (chosen.includes(p)) {
          audio.tryChime();
          void audio.sayText(`${p.name} is already in the bowl!`, 'idle', { silentBubbleOnly: true });
          return;
        }
        if (chosen.length >= 2) chosen = [p];
        else chosen.push(p);
        burstElement(bowl, 10);
        updateView(true);
      },
      signal,
    });

    grid.appendChild(btn);
    paintBtns.push(btn);
  });

  const setMode = (nextMode: 'free' | 'challenge') => {
    window.clearTimeout(retryTimer);
    retryLocked = false;
    mode = nextMode;
    freeTab.classList.toggle('is-active', mode === 'free');
    matchTab.classList.toggle('is-active', mode === 'challenge');
    surpriseBtn.hidden = mode === 'challenge';
    nextChallengeBtn.hidden = true;
    chosen = [];
    challengeWon = false;
    mistakes = 0;
    if (mode === 'challenge') {
      pickNextChallenge(true);
    } else {
      updateView(false);
      void audio.sayId('colours.mix', { silentBubbleOnly: true });
    }
  };

  freeTab.addEventListener('click', () => {
    if (mode === 'free') return;
    popElement(freeTab);
    audio.happyChime();
    setMode('free');
  }, { signal });
  matchTab.addEventListener('click', () => {
    if (mode === 'challenge') return;
    popElement(matchTab);
    audio.happyChime();
    setMode('challenge');
  }, { signal });

  clearBtn.addEventListener('click', () => {
    window.clearTimeout(retryTimer);
    retryLocked = false;
    chosen = [];
    if (mode === 'challenge' && challengeWon) {
      pickNextChallenge(true);
      return;
    }
    popElement(clearBtn);
    audio.happyChime();
    updateView(false);
    void audio.sayId('colours.mixClear', { silentBubbleOnly: true });
  }, { signal });
  surpriseBtn.addEventListener('click', () => {
    popElement(surpriseBtn);
    const picks: PaintPigment[] = [];
    while (picks.length < 2) {
      const p = pick(PAINTS);
      if (!picks.includes(p)) picks.push(p);
    }
    chosen = picks;
    updateView(true);
  }, { signal });
  nextChallengeBtn.addEventListener('click', () => {
    popElement(nextChallengeBtn);
    audio.happyChime();
    pickNextChallenge(true);
  }, { signal });
  bowl.addEventListener('click', () => {
    popElement(bowl);
    if (!chosen.length) {
      audio.tryChime();
      void audio.sayId('colours.mixPickFirst', { silentBubbleOnly: true });
      return;
    }
    const res = mixPaintsNamed(chosen)!;
    void audio.sayText(`${res.name}!`, 'happy', { id: `col-${slug(res.name)}` });
    audio.colourNote(res.name.length);
    burstElement(bowl, 12);
  }, { signal });

  updateView(false);
  void audio.sayId('colours.mix', audio.shouldSpeakIntro('colours.mix') ? undefined : { silentBubbleOnly: true });
}

/* ================= 2. RAINBOW ================= */
const RAINBOW_SING_ONSETS_MS = [0, 1100, 2000, 2900, 4000, 5000, 6100] as const;

function renderRainbow(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('RAINBOW!', 'sunny', 'Tap or strum the rainbow, or build it from Red to Violet!', signal));

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const exploreTab = document.createElement('button');
  exploreTab.type = 'button';
  exploreTab.className = 'toy-pill toy-pill--sunny subtab is-active';
  exploreTab.textContent = 'EXPLORE!';
  const buildTab = document.createElement('button');
  buildTab.type = 'button';
  buildTab.className = 'toy-pill toy-pill--mint subtab';
  buildTab.textContent = 'BUILD RAINBOW!';
  tabs.append(exploreTab, buildTab);

  const layout = document.createElement('div');
  layout.className = 'rainbow-layout';

  const wrap = document.createElement('div');
  wrap.className = 'space-panel rainbow-wrap';
  const sceneBox = document.createElement('div');
  sceneBox.className = 'rainbow-scene-box';
  wrap.appendChild(sceneBox);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'rainbow-svg');
  svg.setAttribute('viewBox', '0 0 640 360');
  sceneBox.appendChild(svg);
  const cloudAsset = getAsset('colours-rainbow-cloud');
  if (cloudAsset.ready) {
    const rainLayer = document.createElement('div');
    rainLayer.className = 'rainbow-rain-layer';
    rainLayer.setAttribute('aria-hidden', 'true');
    sceneBox.appendChild(rainLayer);

    const makeRainCloud = (sideClass: 'left' | 'right', label: string) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rainbow-cloud-btn rainbow-cloud-btn--${sideClass}`;
      btn.setAttribute('aria-label', label);
      const img = document.createElement('img');
      img.src = cloudAsset.path;
      img.alt = '';
      img.draggable = false;
      btn.appendChild(img);

      btn.addEventListener('pointerdown', (ev: PointerEvent) => {
        ev.stopPropagation();
      }, { signal });

      let rainTimer = 0;
      signal.addEventListener('abort', () => window.clearTimeout(rainTimer), { once: true });

      btn.addEventListener('click', (ev: MouseEvent) => {
        ev.stopPropagation();
        audio.ensureAudio();
        btn.classList.remove('is-raining');
        void btn.offsetWidth;
        btn.classList.add('is-raining');
        window.clearTimeout(rainTimer);
        rainTimer = window.setTimeout(() => btn.classList.remove('is-raining'), 1100);

        const plinkFreqs = [880, 1046.5, 1174.66, 987.77, 1318.5, 1046.5];
        plinkFreqs.forEach((freq, idx) => {
          audio.playNote(freq, 0.14, idx * 0.07, 'sine', 0.08);
        });

        const dropCount = prefersReducedMotion() ? 6 : 16;
        const leftBase = sideClass === 'left' ? 10 : 72;
        for (let i = 0; i < dropCount; i++) {
          const drop = document.createElement('span');
          drop.className = `cloud-raindrop${i % 3 === 0 ? ' is-mint' : ''}`;
          const offset = (Math.random() * 18).toFixed(1);
          drop.style.left = `${(leftBase + Number(offset)).toFixed(1)}%`;
          drop.style.animationDelay = `${(Math.random() * 0.28).toFixed(2)}s`;
          drop.style.animationDuration = `${(0.95 + Math.random() * 0.35).toFixed(2)}s`;
          rainLayer.appendChild(drop);
          window.setTimeout(() => drop.remove(), 1750);
        }
      }, { signal });

      return btn;
    };

    sceneBox.append(
      makeRainCloud('left', 'Tap left cloud for rain shower'),
      makeRainCloud('right', 'Tap right cloud for rain shower'),
    );
  }

  const side = document.createElement('div');
  side.className = 'rainbow-side';
  const big = document.createElement('div');
  big.className = 'rainbow-big';
  big.textContent = 'TAP!';
  const singBtn = document.createElement('button');
  singBtn.type = 'button';
  singBtn.className = 'toy-pill toy-pill--grape toy-pill--action';
  singBtn.textContent = '🎵 SING RAINBOW';
  side.append(big, singBtn);
  layout.append(wrap, side);

  const dotsRow = document.createElement('div');
  dotsRow.className = 'rainbow-dots';
  stage.append(tabs, layout, dotsRow);

  const bands: SVGPathElement[] = [];
  const sheens: SVGPathElement[] = [];
  const dotsByBand: HTMLButtonElement[] = new Array(RAINBOW_BANDS.length);
  let mode: 'explore' | 'build' = 'explore';
  let singing = false;
  let buildStep = 0;
  let totalMistakes = 0;
  let stepMistakes = 0;
  let noteSayTimer = 0;
  const singTimers: number[] = [];

  const clearSingTimers = () => {
    window.clearTimeout(noteSayTimer);
    while (singTimers.length) {
      window.clearTimeout(singTimers.pop()!);
    }
  };
  signal.addEventListener('abort', clearSingTimers, { once: true });

  const announceBand = (idx: number, delayMs = 200) => {
    window.clearTimeout(noteSayTimer);
    const c = RAINBOW_BANDS[idx];
    const colId = `col-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    noteSayTimer = window.setTimeout(() => {
      if (!signal.aborted && !singing) {
        void audio.sayText(`${c.name}!`, 'happy', { id: colId });
      }
    }, delayMs);
  };

  const light = (idx: number, announce: boolean) => {
    bands.forEach((b, j) => b.classList.toggle('is-lit', j === idx));
    dotsByBand.forEach((d, j) => d?.classList.toggle('is-lit', j === idx));
    const c = RAINBOW_BANDS[idx];
    big.style.background = c.hex;
    big.style.color = textOn(hexToRgb(c.hex));
    big.textContent = `${c.name.toUpperCase()}!`;
    popElement(big);
    if (dotsByBand[idx]) popElement(dotsByBand[idx]);
    audio.colourNote(idx);
    burstElement(big, 10);
    if (announce) announceBand(idx, 200);
  };

  const runSingSequence = (onFinished?: () => void) => {
    if (singing) return;
    clearSingTimers();
    singing = true;
    const singPromise = audio.sayId('colours.rainbowSing');
    const fastFallback = audio.isMuted();
    const rate = storage.getVoiceSpeed() === 'slow' ? 0.94 : 1;
    let lastDelay = 0;

    RAINBOW_BANDS.forEach((_, idx) => {
      const delay = fastFallback
        ? idx * 320
        : Math.round(RAINBOW_SING_ONSETS_MS[idx] / rate);
      lastDelay = Math.max(lastDelay, delay);
      const tid = window.setTimeout(() => {
        if (!signal.aborted) light(idx, false);
      }, delay);
      singTimers.push(tid);
    });

    const minSeqDone = new Promise<void>((resolve) => {
      const tid = window.setTimeout(resolve, lastDelay + 380);
      singTimers.push(tid);
    });

    void Promise.all([singPromise, minSeqDone]).then(() => {
      if (signal.aborted) return;
      clearSingTimers();
      singing = false;
      burstElement(wrap, 22);
      audio.celebrateChime();
      onFinished?.();
    });
  };

  const syncArchBuildVisuals = () => {
    bands.forEach((path, i) => {
      const c = RAINBOW_BANDS[i];
      const sheen = sheens[i];
      if (mode === 'explore' || i < buildStep) {
        path.setAttribute('stroke', c.hex);
        path.setAttribute('stroke-width', '32');
        path.classList.remove('is-unbuilt', 'is-target-band');
        sheen?.setAttribute('opacity', '0.32');
      } else if (i === buildStep) {
        path.setAttribute('stroke', '#FFC93C');
        path.setAttribute('stroke-width', '16');
        path.classList.add('is-unbuilt', 'is-target-band');
        path.classList.remove('is-lit');
        sheen?.setAttribute('opacity', '0');
      } else {
        path.setAttribute('stroke', 'rgba(78, 168, 255, 0.36)');
        path.setAttribute('stroke-width', '10');
        path.classList.add('is-unbuilt');
        path.classList.remove('is-target-band', 'is-lit');
        sheen?.setAttribute('opacity', '0');
      }
    });
  };

  const handleBuildPick = (bandIdx: number) => {
    if (singing || mode !== 'build' || buildStep >= RAINBOW_BANDS.length) return;
    const dot = dotsByBand[bandIdx];
    if (!dot || dot.classList.contains('is-placed')) return;

    if (bandIdx === buildStep) {
      audio.ensureAudio();
      dot.classList.add('is-placed');
      dotsByBand.forEach((d) => d?.classList.remove('is-hint-dot'));
      const placedIdx = buildStep;
      buildStep += 1;
      stepMistakes = 0;
      syncArchBuildVisuals();
      light(placedIdx, false);
      burstElement(bands[placedIdx] as unknown as HTMLElement, 12);

      if (buildStep >= RAINBOW_BANDS.length) {
        storage.recordSkill('colour_mixing', totalMistakes === 0);
        singBtn.textContent = '↻ PLAY AGAIN';
        singBtn.className = 'toy-pill toy-pill--sunny toy-pill--action is-cta-ready';
        const tid = window.setTimeout(() => {
          if (!signal.aborted && mode === 'build') runSingSequence();
        }, 480);
        singTimers.push(tid);
      } else {
        announceBand(placedIdx, 120);
      }
    } else {
      audio.ensureAudio();
      totalMistakes += 1;
      stepMistakes += 1;
      wobbleElement(dot);
      audio.tryChime();
      const showHint = stepMistakes >= 2 || (storage.guidesOn('colour_mixing') && stepMistakes >= 1);
      if (showHint && dotsByBand[buildStep]) {
        dotsByBand[buildStep].classList.add('is-hint-dot');
      }
    }
  };

  const rebuildDots = () => {
    dotsRow.innerHTML = '';
    let order = RAINBOW_BANDS.map((_, i) => i);
    if (mode === 'build') {
      order = shuffle(order);
      if (order.every((v, idx) => v === idx)) {
        order.reverse();
      }
    }
    order.forEach((bandIdx) => {
      const c = RAINBOW_BANDS[bandIdx];
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'rainbow-dot';
      dot.dataset.bandIdx = String(bandIdx);
      dot.style.background = c.hex;
      dot.setAttribute('aria-label', c.name);
      dot.addEventListener('click', (ev) => {
        if (singing || isClickSuppressed()) return;
        // Keyboard activation (pointer taps/strums are handled seamlessly via pointer events in explore mode)
        if (mode === 'build') {
          handleBuildPick(bandIdx);
        } else if (ev.detail === 0) {
          audio.ensureAudio();
          light(bandIdx, true);
        }
      }, { signal });

      if (mode === 'build') {
        attachGhostDrag({
          handle: dot,
          canDrag: () => mode === 'build' && !singing && !dot.classList.contains('is-placed') && buildStep < RAINBOW_BANDS.length,
          createGhost: () => {
            const g = document.createElement('div');
            g.className = 'drag-ghost-paint';
            g.style.width = '68px';
            g.style.height = '68px';
            g.style.background = c.hex;
            return g;
          },
          getDropTargets: () => [{ el: wrap, pad: 18 }],
          onDrop: (_x, _y, hit) => {
            if (hit) handleBuildPick(bandIdx);
          },
          signal,
        });
      }

      dotsRow.appendChild(dot);
      dotsByBand[bandIdx] = dot;
    });
  };

  // Warm glowing radial sky halo + chunky storybook dark-navy backing arch
  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML =
    '<radialGradient id="rb-sky-halo" cx="50%" cy="90%" r="60%">' +
    '<stop offset="0%" stop-color="#FFE699" stop-opacity="0.34"/>' +
    '<stop offset="55%" stop-color="#9B5DE5" stop-opacity="0.14"/>' +
    '<stop offset="100%" stop-color="#141B3D" stop-opacity="0"/>' +
    '</radialGradient>';
  svg.appendChild(defs);

  const halo = document.createElementNS(NS, 'circle');
  halo.setAttribute('cx', '320');
  halo.setAttribute('cy', '324');
  halo.setAttribute('r', '310');
  halo.setAttribute('fill', 'url(#rb-sky-halo)');
  halo.setAttribute('pointer-events', 'none');
  svg.appendChild(halo);

  const rim = document.createElementNS(NS, 'path');
  rim.setAttribute('d', `M ${320 - 189} 324 A 189 189 0 0 1 ${320 + 189} 324`);
  rim.setAttribute('fill', 'none');
  rim.setAttribute('stroke', '#141B3D');
  rim.setAttribute('stroke-width', '228');
  rim.setAttribute('stroke-linecap', 'butt');
  rim.setAttribute('opacity', '0.34');
  rim.setAttribute('pointer-events', 'none');
  svg.appendChild(rim);

  RAINBOW_BANDS.forEach((c, i) => {
    const r = 282 - i * 31;
    const d = `M ${320 - r} 324 A ${r} ${r} 0 0 1 ${320 + r} 324`;
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', c.hex);
    path.setAttribute('stroke-width', '32');
    path.setAttribute('stroke-linecap', 'butt');
    path.setAttribute('class', 'rainbow-band');
    path.dataset.bandIdx = String(i);
    path.style.color = c.hex;
    svg.appendChild(path);
    bands.push(path);

    const sheen = document.createElementNS(NS, 'path');
    sheen.setAttribute('d', `M ${320 - (r + 5)} 324 A ${r + 5} ${r + 5} 0 0 1 ${320 + (r + 5)} 324`);
    sheen.setAttribute('fill', 'none');
    sheen.setAttribute('stroke', '#FFF6E5');
    sheen.setAttribute('stroke-width', '6');
    sheen.setAttribute('stroke-linecap', 'butt');
    sheen.setAttribute('opacity', '0.32');
    sheen.setAttribute('pointer-events', 'none');
    sheen.setAttribute('class', 'rainbow-sheen');
    svg.appendChild(sheen);
    sheens.push(sheen);
  });

  // Subtle storybook sparkles floating along the arch
  [
    [136, 134, '16'],
    [252, 62, '18'],
    [418, 66, '15'],
    [512, 146, '17'],
    [320, 210, '14'],
  ].forEach(([cx, cy, fs]) => {
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(cx));
    t.setAttribute('y', String(cy));
    t.setAttribute('font-size', String(fs));
    t.setAttribute('fill', '#FFF6E5');
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('pointer-events', 'none');
    t.setAttribute('class', 'rainbow-sparkle');
    t.textContent = '✦';
    svg.appendChild(t);
  });

  // Smooth finger-strumming across rainbow bands and colour dots in Explore mode
  const attachExploreStrum = (surface: HTMLElement) => {
    let strumPid: number | null = null;
    let lastBand = -1;

    const bandAt = (x: number, y: number): number => {
      const el = document.elementFromPoint(x, y)?.closest<Element>('[data-band-idx]');
      if (!el) return -1;
      const idx = Number(el.getAttribute('data-band-idx'));
      return Number.isInteger(idx) && idx >= 0 && idx < RAINBOW_BANDS.length ? idx : -1;
    };

    surface.addEventListener('pointerdown', (ev: PointerEvent) => {
      if (mode !== 'explore' || singing || strumPid !== null) return;
      const idx = bandAt(ev.clientX, ev.clientY);
      if (idx < 0) return;
      audio.ensureAudio();
      ev.preventDefault();
      strumPid = ev.pointerId;
      lastBand = idx;
      try { surface.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
      light(idx, false);
    }, { signal });

    surface.addEventListener('pointermove', (ev: PointerEvent) => {
      if (ev.pointerId !== strumPid || mode !== 'explore' || singing) return;
      const idx = bandAt(ev.clientX, ev.clientY);
      if (idx >= 0 && idx !== lastBand) {
        lastBand = idx;
        light(idx, false);
      }
    }, { signal });

    const endStrum = (ev: PointerEvent, speak: boolean) => {
      if (ev.pointerId !== strumPid) return;
      try { if (surface.hasPointerCapture(ev.pointerId)) surface.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
      const finalBand = lastBand;
      strumPid = null;
      lastBand = -1;
      if (speak && mode === 'explore' && !singing && finalBand >= 0) {
        announceBand(finalBand, 140);
      }
    };
    surface.addEventListener('pointerup', (ev) => endStrum(ev, true), { signal });
    surface.addEventListener('pointercancel', (ev) => endStrum(ev, false), { signal });
    surface.addEventListener('lostpointercapture', (ev) => endStrum(ev, false), { signal });
  };
  attachExploreStrum(wrap);
  attachExploreStrum(dotsRow);

  const setMode = (nextMode: 'explore' | 'build', resetBuild = true, updateBubble = false) => {
    clearSingTimers();
    if (singing) {
      audio.stopSpeech();
      singing = false;
    }
    mode = nextMode;
    exploreTab.classList.toggle('is-active', mode === 'explore');
    buildTab.classList.toggle('is-active', mode === 'build');
    if (mode === 'explore') {
      singBtn.textContent = '🎵 SING RAINBOW';
      singBtn.className = 'toy-pill toy-pill--grape toy-pill--action';
      big.style.background = '';
      big.style.color = '';
      big.textContent = 'TAP!';
      rebuildDots();
      syncArchBuildVisuals();
      if (updateBubble) {
        void audio.sayText('Tap or strum the rainbow to hear its colour and musical note!', 'happy', {
          silentBubbleOnly: true,
        });
      }
    } else {
      if (resetBuild) {
        buildStep = 0;
        totalMistakes = 0;
        stepMistakes = 0;
      }
      singBtn.textContent = '🎵 SING RAINBOW';
      singBtn.className = 'toy-pill toy-pill--grape toy-pill--action';
      big.style.background = '';
      big.style.color = '';
      big.textContent = '?';
      rebuildDots();
      syncArchBuildVisuals();
      if (updateBubble) {
        void audio.sayText('Build the rainbow from Red on the outside to Violet inside!', 'happy', {
          silentBubbleOnly: true,
        });
      }
    }
  };

  exploreTab.addEventListener('click', () => {
    if (mode === 'explore') return;
    popElement(exploreTab);
    audio.happyChime();
    setMode('explore', true, true);
  }, { signal });

  buildTab.addEventListener('click', () => {
    if (mode === 'build') return;
    popElement(buildTab);
    audio.happyChime();
    setMode('build', true, true);
  }, { signal });

  singBtn.addEventListener('click', () => {
    if (singing) return;
    popElement(singBtn);
    if (mode === 'build' && buildStep >= RAINBOW_BANDS.length) {
      audio.happyChime();
      setMode('build', true, true);
      return;
    }
    if (mode === 'build') {
      // Singing in Build mode previews the full rainbow song, then restores current unbuilt state
      bands.forEach((p, idx) => {
        p.setAttribute('stroke', RAINBOW_BANDS[idx].hex);
        p.setAttribute('stroke-width', '32');
        p.classList.remove('is-unbuilt', 'is-target-band');
        sheens[idx]?.setAttribute('opacity', '0.32');
      });
      runSingSequence(() => {
        if (!signal.aborted && mode === 'build' && buildStep < RAINBOW_BANDS.length) {
          syncArchBuildVisuals();
          bands.forEach((b, j) => b.classList.toggle('is-lit', j === buildStep - 1));
          dotsByBand.forEach((d) => d?.classList.remove('is-lit'));
          if (buildStep === 0) {
            big.style.background = '';
            big.style.color = '';
            big.textContent = '?';
          } else {
            const prevBand = RAINBOW_BANDS[buildStep - 1];
            big.style.background = prevBand.hex;
            big.style.color = textOn(hexToRgb(prevBand.hex));
            big.textContent = `${prevBand.name.toUpperCase()}!`;
          }
        }
      });
      return;
    }
    runSingSequence();
  }, { signal });

  setMode('explore');
  void audio.sayId('colours.rainbow', audio.shouldSpeakIntro('colours.rainbow') ? undefined : { silentBubbleOnly: true });
}

/* ================= 3. DRAW & COLOUR STUDIO (12 MIT COLOURING PAGES) ================= */
const PAPER_W = 1000;
const PAPER_H = 750;

function renderDraw(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('DRAW & COLOUR!', 'mint', 'Pick a picture and a colour, then tap to fill or draw!', signal));

  const layout = document.createElement('div');
  layout.className = 'draw-layout';

  // Left: ONLY 3 big friendly tools + 3 size dots + tidy actions
  const toolsPanel = document.createElement('div');
  toolsPanel.className = 'space-panel draw-tools';
  const toolGroup = document.createElement('div'); toolGroup.className = 'tool-group';
  const widthGroup = document.createElement('div'); widthGroup.className = 'width-group';
  const drawActions = document.createElement('div'); drawActions.className = 'draw-actions';
  const undoBtn = document.createElement('button'); undoBtn.type = 'button'; undoBtn.className = 'toy-pill toy-pill--sunny toy-pill--sm'; undoBtn.textContent = '↩ UNDO';
  const clearBtn = document.createElement('button'); clearBtn.type = 'button'; clearBtn.className = 'toy-pill toy-pill--coral toy-pill--sm'; clearBtn.textContent = '↻ CLEAR';
  const saveBtn = document.createElement('button'); saveBtn.type = 'button'; saveBtn.className = 'toy-pill toy-pill--mint toy-pill--sm'; saveBtn.textContent = '★ SAVE';
  const shelfBtn = document.createElement('button'); shelfBtn.type = 'button'; shelfBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
  const syncShelfLabel = () => {
    const n = storage.getArtShelf().length;
    shelfBtn.textContent = n > 0 ? `★ ${n}/6` : '★ ART';
    shelfBtn.setAttribute('aria-label', n > 0 ? `My Art Shelf (${n} of 6 saved)` : 'Open My Art Shelf');
  };
  syncShelfLabel();
  drawActions.append(undoBtn, clearBtn, saveBtn, shelfBtn);
  toolsPanel.append(toolGroup, widthGroup, drawActions);

  // Center: HUGE 4:3 dual-layer paper (Paint <canvas> under crisp transparent PNG lineart!)
  const mainCol = document.createElement('div');
  mainCol.className = 'draw-main';
  const paperFrame = document.createElement('div');
  paperFrame.className = 'paper-frame';
  const paperWrap = document.createElement('div');
  paperWrap.className = 'paper-wrap';
  const paperCanvas = document.createElement('canvas');
  paperCanvas.className = 'paper-canvas';
  paperCanvas.width = PAPER_W;
  paperCanvas.height = PAPER_H;
  const lineartImg = document.createElement('img');
  lineartImg.className = 'paper-lineart';
  lineartImg.alt = '';
  lineartImg.draggable = false;
  paperWrap.append(paperCanvas, lineartImg);
  paperFrame.appendChild(paperWrap);
  const paletteEl = document.createElement('div');
  paletteEl.className = 'draw-palette';
  mainCol.append(paperFrame, paletteEl);

  // Right: tight 2×6 grid showing ALL 12 colouring pages + Blank pill
  const picsPanel = document.createElement('div');
  picsPanel.className = 'space-panel draw-pics';
  const blankBtn = document.createElement('button');
  blankBtn.type = 'button';
  blankBtn.className = 'toy-pill toy-pill--sky toy-pill--sm pics-blank-btn';
  blankBtn.textContent = 'BLANK';
  blankBtn.setAttribute('aria-label', 'Blank drawing page');
  const picsGrid = document.createElement('div');
  picsGrid.className = 'pics-grid';
  picsPanel.append(blankBtn, picsGrid);

  layout.append(toolsPanel, mainCol, picsPanel);
  stage.appendChild(layout);

  const ctx = paperCanvas.getContext('2d', { willReadFrequently: true })!;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = PAPER_W;
  maskCanvas.height = PAPER_H;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true })!;
  let barrierMask = new Uint8Array(PAPER_W * PAPER_H);

  type DrawTool = 'fill' | 'draw' | 'eraser';
  let drawColour = DRAW_PALETTE[0].hex;
  let drawTool: DrawTool = 'fill';
  let brushWidth = 24;
  let curPage = 0; // -1 = blank, 0..11 = COLOURING_PAGES[i]
  let pageInitialized = false;
  const pageCache = new Map<number, string>();
  const history: string[] = [];
  let clearArmedAt = 0;
  let clearArmTimer = 0;
  signal.addEventListener('abort', () => window.clearTimeout(clearArmTimer), { once: true });

  const disarmClearBtn = () => {
    clearArmedAt = 0;
    window.clearTimeout(clearArmTimer);
    clearBtn.textContent = '↻ CLEAR';
  };

  const resetPaperToCream = () => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(0, 0, PAPER_W, PAPER_H);
  };

  const pushHistory = () => {
    history.push(paperCanvas.toDataURL());
    if (history.length > 20) history.shift();
  };

  const rebuildBarrierMask = () => {
    barrierMask = new Uint8Array(PAPER_W * PAPER_H);
    if (curPage < 0 || !lineartImg.complete || !lineartImg.naturalWidth) return;
    maskCtx.clearRect(0, 0, PAPER_W, PAPER_H);
    maskCtx.drawImage(lineartImg, 0, 0, PAPER_W, PAPER_H);
    const data = maskCtx.getImageData(0, 0, PAPER_W, PAPER_H).data;
    for (let i = 0; i < PAPER_W * PAPER_H; i++) {
      if (data[i * 4 + 3] >= 90) barrierMask[i] = 1;
    }
  };

  const restoreCachedPaint = (idx: number) => {
    const snap = pageCache.get(idx);
    if (!snap) return;
    const img = new Image();
    img.onload = () => {
      if (!signal.aborted && curPage === idx) {
        resetPaperToCream();
        ctx.drawImage(img, 0, 0, PAPER_W, PAPER_H);
      }
    };
    img.src = snap;
  };

  const selectPage = (idx: number, announce: boolean) => {
    if (pageInitialized && idx === curPage) return;
    if (pageInitialized) {
      pageCache.set(curPage, paperCanvas.toDataURL());
    }
    pageInitialized = true;
    curPage = idx;
    disarmClearBtn();
    blankBtn.classList.toggle('is-active', idx < 0);
    picBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    history.length = 0;
    resetPaperToCream();
    restoreCachedPaint(idx);
    if (idx < 0) {
      lineartImg.style.display = 'none';
      lineartImg.removeAttribute('src');
      barrierMask = new Uint8Array(PAPER_W * PAPER_H);
      if (announce) void audio.sayId('colours.drawBlank', { silentBubbleOnly: true });
      return;
    }
    const page = COLOURING_PAGES[idx];
    lineartImg.style.display = 'block';
    lineartImg.onload = () => {
      if (!signal.aborted && curPage === idx) rebuildBarrierMask();
    };
    lineartImg.src = page.path;
    if (lineartImg.complete && lineartImg.naturalWidth) rebuildBarrierMask();
    if (announce) void audio.sayText(`Colour the ${page.name.toLowerCase()}!`, 'waving', { silentBubbleOnly: true });
  };

  /** Fast scanline stack flood-fill respecting outline barriers + 1px bleed under strokes */
  const floodFillAt = (rawX: number, rawY: number, hex: string): boolean => {
    let sx = Math.max(0, Math.min(PAPER_W - 1, Math.round(rawX)));
    let sy = Math.max(0, Math.min(PAPER_H - 1, Math.round(rawY)));

    // If tap lands right on an outline, nudge up to 7px to nearest open cell
    if (barrierMask[sy * PAPER_W + sx]) {
      let found = false;
      for (let rad = 1; rad <= 7 && !found; rad++) {
        for (let dy = -rad; dy <= rad && !found; dy++) {
          for (let dx = -rad; dx <= rad && !found; dx++) {
            const nx = sx + dx;
            const ny = sy + dy;
            if (nx >= 0 && nx < PAPER_W && ny >= 0 && ny < PAPER_H && !barrierMask[ny * PAPER_W + nx]) {
              sx = nx; sy = ny; found = true;
            }
          }
        }
      }
      if (!found) return false;
    }

    const img = ctx.getImageData(0, 0, PAPER_W, PAPER_H);
    const d = img.data;
    const [fr, fg, fb] = hexToRgb(hex);
    const startIdx = (sy * PAPER_W + sx) * 4;
    const sr = d[startIdx];
    const sg = d[startIdx + 1];
    const sb = d[startIdx + 2];

    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) <= 12) {
      return false;
    }

    const tol = 38;
    const matches = (p: number): boolean => {
      if (barrierMask[p]) return false;
      const o = p * 4;
      return Math.abs(d[o] - sr) + Math.abs(d[o + 1] - sg) + Math.abs(d[o + 2] - sb) <= tol;
    };

    const visited = new Uint8Array(PAPER_W * PAPER_H);
    const stack: number[] = [sx, sy];
    let paintedCount = 0;

    while (stack.length) {
      const y = stack.pop()!;
      const xStart = stack.pop()!;
      let x = xStart;
      let p = y * PAPER_W + x;
      if (visited[p] || !matches(p)) continue;

      while (x > 0 && !visited[p - 1] && matches(p - 1)) {
        x--;
        p--;
      }

      let spanUp = false;
      let spanDown = false;
      while (x < PAPER_W && !visited[p] && matches(p)) {
        visited[p] = 1;
        const o = p * 4;
        d[o] = fr; d[o + 1] = fg; d[o + 2] = fb; d[o + 3] = 255;
        paintedCount++;

        if (y > 0) {
          const up = p - PAPER_W;
          if (!spanUp && !visited[up] && matches(up)) {
            stack.push(x, y - 1);
            spanUp = true;
          } else if (spanUp && (visited[up] || !matches(up))) {
            spanUp = false;
          }
        }
        if (y < PAPER_H - 1) {
          const dn = p + PAPER_W;
          if (!spanDown && !visited[dn] && matches(dn)) {
            stack.push(x, y + 1);
            spanDown = true;
          } else if (spanDown && (visited[dn] || !matches(dn))) {
            spanDown = false;
          }
        }
        x++;
        p++;
      }
    }

    if (paintedCount === 0) return false;

    // 1px bleed under crisp PNG outlines so zero pale halo shows between paint and ink
    for (let y = 1; y < PAPER_H - 1; y++) {
      const row = y * PAPER_W;
      for (let x = 1; x < PAPER_W - 1; x++) {
        const p = row + x;
        if (!visited[p]) continue;
        const neighbors = [p - 1, p + 1, p - PAPER_W, p + PAPER_W];
        for (let k = 0; k < 4; k++) {
          const np = neighbors[k];
          if (!visited[np] && barrierMask[np]) {
            const o = np * 4;
            d[o] = fr; d[o + 1] = fg; d[o + 2] = fb; d[o + 3] = 255;
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
    return true;
  };

  // Picker: ALL 12 real colouring pages in a tight picture-first 2×6 grid
  const picBtns: HTMLButtonElement[] = [];
  COLOURING_PAGES.forEach((page, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pic-btn';
    b.setAttribute('aria-label', page.name);
    b.innerHTML = `<img src="${page.path}" alt="${page.name}" draggable="false">`;
    b.addEventListener('click', () => {
      popElement(b);
      audio.colourNote(i % 7);
      selectPage(i, true);
    }, { signal });
    picsGrid.appendChild(b);
    picBtns.push(b);
  });
  blankBtn.addEventListener('click', () => {
    popElement(blankBtn);
    audio.colourNote(0);
    selectPage(-1, true);
  }, { signal });

  // ONLY 3 chunky tools: FILL, DRAW, ERASE
  const TOOLS: Array<{ id: DrawTool; label: string; icon: string; assetId?: AssetId }> = [
    { id: 'fill', label: 'FILL', icon: '🪣', assetId: 'colours-tool-fill' },
    { id: 'draw', label: 'DRAW', icon: '🖍️', assetId: 'colours-tool-crayon' },
    { id: 'eraser', label: 'ERASE', icon: '⌫', assetId: 'colours-tool-eraser' },
  ];
  const toolBtns: HTMLButtonElement[] = [];
  const selectTool = (id: DrawTool) => {
    drawTool = id;
    toolBtns.forEach((x) => x.classList.toggle('is-active', x.dataset.tool === id));
    paperCanvas.style.cursor = id === 'fill' ? 'pointer' : 'crosshair';
  };
  TOOLS.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tool = t.id;
    b.className = `tool-btn${t.id === drawTool ? ' is-active' : ''}`;
    const toolAsset = t.assetId ? getAsset(t.assetId) : null;
    const iconHtml = toolAsset?.ready
      ? `<img class="tool-btn-img" src="${toolAsset.path}" alt="" draggable="false">`
      : `<span>${t.icon}</span>`;
    b.innerHTML = `${iconHtml}<span>${t.label}</span>`;
    b.addEventListener('click', () => {
      popElement(b);
      selectTool(t.id);
      audio.colourNote(1);
    }, { signal });
    toolGroup.appendChild(b);
    toolBtns.push(b);
  });

  // 3 Brush widths
  [12, 24, 42].forEach((w) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `width-btn${w === brushWidth ? ' is-active' : ''}`;
    b.setAttribute('aria-label', w === 12 ? 'Small brush' : w === 24 ? 'Medium brush' : 'Big brush');
    b.innerHTML = `<span style="width:${Math.max(10, w * 0.56)}px;height:${Math.max(10, w * 0.56)}px"></span>`;
    b.addEventListener('click', () => {
      brushWidth = w;
      popElement(b);
      widthGroup.querySelectorAll('.width-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      audio.colourNote(3);
    }, { signal });
    widthGroup.appendChild(b);
  });

  // 12-colour palette (tap OR drag directly onto paper to flood-fill!)
  const colourBtns: HTMLButtonElement[] = [];
  DRAW_PALETTE.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `draw-colour${i === 0 ? ' is-active' : ''}`;
    b.style.background = c.hex;
    b.setAttribute('aria-label', c.name);
    const selectSwatch = () => {
      drawColour = c.hex;
      colourBtns.forEach((x) => x.classList.toggle('is-active', x === b));
    };
    b.addEventListener('click', () => {
      if (isClickSuppressed()) return;
      selectSwatch();
      popElement(b);
      audio.colourNote(i % 7);
    }, { signal });

    attachGhostDrag({
      handle: b,
      createGhost: () => {
        const g = document.createElement('div');
        g.className = 'drag-ghost-paint';
        g.style.width = '64px'; g.style.height = '64px';
        g.style.background = c.hex;
        return g;
      },
      getDropTargets: () => [{ el: paperWrap, pad: 6 }],
      onDrop: (x, y, hit) => {
        if (!hit) return;
        selectSwatch();
        selectTool('fill');
        const pt = toCanvas(x, y);
        pushHistory();
        if (floodFillAt(pt.x, pt.y, c.hex)) {
          popElement(paperWrap);
          audio.colourNote(i % 7);
        } else {
          history.pop();
        }
      },
      signal,
    });
    paletteEl.appendChild(b);
    colourBtns.push(b);
  });

  // Canvas pointer handling (tap to flood-fill, drag to draw/erase)
  let activePid: number | null = null;
  let lastPt: { x: number; y: number } | null = null;

  const toCanvas = (cx: number, cy: number) => {
    const r = paperCanvas.getBoundingClientRect();
    return {
      x: ((cx - r.left) * PAPER_W) / Math.max(1, r.width),
      y: ((cy - r.top) * PAPER_H) / Math.max(1, r.height),
    };
  };

  const drawSeg = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = drawTool === 'eraser' ? '#FFFDF6' : drawColour;
    ctx.globalAlpha = 1;
    ctx.lineWidth = brushWidth;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  };

  paperCanvas.addEventListener('pointerdown', (ev: PointerEvent) => {
    if (activePid !== null) return;
    audio.ensureAudio();
    disarmClearBtn();
    ev.preventDefault();
    const p = toCanvas(ev.clientX, ev.clientY);
    if (drawTool === 'fill') {
      pushHistory();
      if (floodFillAt(p.x, p.y, drawColour)) {
        const idx = DRAW_PALETTE.findIndex((c) => c.hex === drawColour);
        audio.colourNote(idx >= 0 ? idx % 7 : 0);
        burstElement(paperWrap, 8);
      } else {
        history.pop();
      }
      return;
    }
    pushHistory();
    activePid = ev.pointerId;
    lastPt = p;
    try { paperCanvas.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
    drawSeg(p, { x: p.x + 0.1, y: p.y + 0.1 });
  }, { signal });

  paperCanvas.addEventListener('pointermove', (ev: PointerEvent) => {
    if (ev.pointerId !== activePid || !lastPt) return;
    ev.preventDefault();
    const list = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : [ev];
    for (const e2 of list.length ? list : [ev]) {
      const p = toCanvas(e2.clientX, e2.clientY);
      drawSeg(lastPt, p);
      lastPt = p;
    }
  }, { signal });

  const endDraw = (ev: PointerEvent) => {
    if (ev.pointerId !== activePid) return;
    try { if (paperCanvas.hasPointerCapture(ev.pointerId)) paperCanvas.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
    activePid = null;
    lastPt = null;
  };
  paperCanvas.addEventListener('pointerup', endDraw, { signal });
  paperCanvas.addEventListener('pointercancel', endDraw, { signal });
  paperCanvas.addEventListener('lostpointercapture', endDraw, { signal });

  undoBtn.addEventListener('click', () => {
    disarmClearBtn();
    popElement(undoBtn);
    const snap = history.pop();
    if (!snap) { audio.tryChime(); return; }
    const img = new Image();
    img.onload = () => {
      resetPaperToCream();
      ctx.drawImage(img, 0, 0, PAPER_W, PAPER_H);
    };
    img.src = snap;
    audio.colourNote(2);
  }, { signal });

  clearBtn.addEventListener('click', () => {
    popElement(clearBtn);
    if (Date.now() - clearArmedAt < 3200) {
      disarmClearBtn();
      pageCache.delete(curPage);
      pushHistory();
      resetPaperToCream();
      audio.happyChime();
      void audio.sayId('colours.drawClear', { silentBubbleOnly: true });
      return;
    }
    clearArmedAt = Date.now();
    clearBtn.textContent = 'AGAIN?';
    audio.tryChime();
    window.clearTimeout(clearArmTimer);
    clearArmTimer = window.setTimeout(() => {
      if (!signal.aborted) disarmClearBtn();
    }, 3200);
  }, { signal });

  const renderDrawingDataUrl = (
    w: number,
    h: number,
    mime: 'image/jpeg' | 'image/png',
    quality: number,
    onReady: (url: string) => void,
    onFail: () => void,
  ) => {
    try {
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const octx = out.getContext('2d')!;
      octx.fillStyle = '#FFFDF6';
      octx.fillRect(0, 0, w, h);
      octx.drawImage(paperCanvas, 0, 0, w, h);
      if (curPage >= 0 && lineartImg.complete && lineartImg.naturalWidth) {
        octx.drawImage(lineartImg, 0, 0, w, h);
      }
      onReady(out.toDataURL(mime, quality));
    } catch {
      onFail();
    }
  };

  const openArtShelf = () => {
    document.getElementById('art-shelf-modal')?.remove();
    const backdrop = document.createElement('div');
    backdrop.id = 'art-shelf-modal';
    backdrop.className = 'gate-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'My Art Shelf');

    const dialog = document.createElement('div');
    dialog.className = 'space-panel shelf-dialog';

    const closeModal = () => backdrop.remove();
    signal.addEventListener('abort', closeModal, { once: true });

    const renderShelfGrid = () => {
      dialog.innerHTML = '';
      const items = storage.getArtShelf();

      const header = document.createElement('div');
      header.className = 'shelf-head';
      const title = document.createElement('h2');
      title.className = 'gate-title';
      title.textContent = `MY ART SHELF (${items.length}/6)`;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'toy-pill toy-pill--coral toy-pill--sm';
      closeBtn.textContent = '✕ CLOSE';
      closeBtn.addEventListener('click', () => { popElement(closeBtn); audio.happyChime(); closeModal(); });
      header.append(title, closeBtn);
      dialog.appendChild(header);

      if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'shelf-empty';
        empty.textContent = 'No drawings saved yet! Tap ★ SAVE after you colour a picture to put it on your shelf!';
        dialog.appendChild(empty);
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'shelf-grid';
      items.forEach((art) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'shelf-card';
        card.setAttribute('aria-label', `Open ${art.title}`);
        card.innerHTML = `<img src="${art.dataUrl}" alt="${art.title}"><span>${art.title}</span>`;
        card.addEventListener('click', () => {
          popElement(card);
          audio.happyChime();
          renderArtworkZoom(art);
        });
        grid.appendChild(card);
      });
      dialog.appendChild(grid);
    };

    const renderArtworkZoom = (art: { id: string; title: string; dataUrl: string }) => {
      dialog.innerHTML = '';
      const header = document.createElement('div');
      header.className = 'shelf-head';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'toy-pill toy-pill--sunny toy-pill--sm';
      backBtn.textContent = '← SHELF';
      backBtn.addEventListener('click', () => { popElement(backBtn); audio.happyChime(); renderShelfGrid(); });

      const title = document.createElement('h2');
      title.className = 'gate-title';
      title.textContent = art.title;

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'toy-pill toy-pill--coral toy-pill--sm';
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', 'Close Art Shelf');
      closeBtn.addEventListener('click', () => { popElement(closeBtn); audio.happyChime(); closeModal(); });
      header.append(backBtn, title, closeBtn);

      const preview = document.createElement('img');
      preview.className = 'shelf-zoom-img';
      preview.src = art.dataUrl;
      preview.alt = art.title;

      const row = document.createElement('div');
      row.className = 'action-row';

      if (!Capacitor.isNativePlatform()) {
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
        dlBtn.textContent = '⬇ DOWNLOAD';
        dlBtn.addEventListener('click', () => {
          popElement(dlBtn);
          openParentalGate(() => {
            const a = document.createElement('a');
            a.download = `bofur-${art.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
            a.href = art.dataUrl;
            a.click();
            audio.happyChime();
          });
        });
        row.appendChild(dlBtn);
      }

      let armed = 0;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'toy-pill toy-pill--coral toy-pill--sm';
      delBtn.textContent = '🗑 REMOVE';
      delBtn.addEventListener('click', () => {
        popElement(delBtn);
        if (Date.now() - armed < 3500) {
          storage.deleteArtwork(art.id);
          syncShelfLabel();
          audio.happyChime();
          renderShelfGrid();
        } else {
          armed = Date.now();
          delBtn.textContent = 'TAP AGAIN TO REMOVE';
        }
      });
      row.appendChild(delBtn);

      dialog.append(header, preview, row);
    };

    renderShelfGrid();
    backdrop.appendChild(dialog);
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) closeModal();
    });
    document.body.appendChild(backdrop);
  };

  saveBtn.addEventListener('click', () => {
    popElement(saveBtn);
    const label = curPage >= 0 ? COLOURING_PAGES[curPage].name : 'Free Drawing';
    renderDrawingDataUrl(
      600,
      450,
      'image/jpeg',
      0.84,
      (url) => {
        storage.saveArtwork(url, label);
        syncShelfLabel();
        audio.celebrateChime();
        burstElement(paperWrap, 16);
        void audio.sayId('colours.drawSaved');
      },
      () => {
        audio.tryChime();
        void audio.sayId('colours.drawSaveFail', { silentBubbleOnly: true });
      },
    );
  }, { signal });

  shelfBtn.addEventListener('click', () => {
    popElement(shelfBtn);
    audio.happyChime();
    openArtShelf();
  }, { signal });

  selectPage(0, false);
  selectTool('fill');
  void audio.sayId('colours.draw', { silentBubbleOnly: !audio.shouldSpeakIntro('colours.draw') });
}

/* ================= 4. RGB LIGHT LAB ================= */
function renderRgb(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('RED GREEN BLUE!', 'sky', 'Slide Red, Green, and Blue to mix glowing light!', signal));

  const layout = document.createElement('div');
  layout.className = 'rgb-layout';

  const slidersPanel = document.createElement('div');
  slidersPanel.className = 'space-panel rgb-sliders';

  const makeRow = (ch: 'r' | 'g' | 'b', init: number, label: string) => {
    const row = document.createElement('div');
    row.className = 'rgb-row';
    const letter = document.createElement('button');
    letter.type = 'button';
    letter.className = `rgb-letter rgb-letter-${ch}`;
    letter.textContent = ch.toUpperCase();
    letter.setAttribute('aria-label', `Toggle ${label} light`);
    letter.setAttribute('aria-pressed', String(init > 0));
    const input = document.createElement('input');
    input.type = 'range'; input.min = '0'; input.max = '255'; input.value = String(init);
    input.className = `rgb-slider rgb-slider-${ch}`;
    input.setAttribute('aria-label', label);
    const pips = document.createElement('span');
    pips.className = `rgb-pips rgb-pips-${ch}`;
    pips.setAttribute('aria-hidden', 'true');
    pips.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
    row.append(letter, input, pips);
    slidersPanel.appendChild(row);
    return { ch, input, pips, letter };
  };

  const rRow = makeRow('r', 255, 'Red');
  const gRow = makeRow('g', 107, 'Green');
  const bRow = makeRow('b', 107, 'Blue');

  const presetsRow = document.createElement('div');
  presetsRow.className = 'rgb-presets';
  slidersPanel.appendChild(presetsRow);

  const preview = document.createElement('div');
  preview.className = 'rgb-preview-wrap';
  const beamDome = document.createElement('button');
  beamDome.type = 'button';
  beamDome.className = 'rgb-beam-dome';
  beamDome.setAttribute('aria-label', 'Overlapping Red, Green, and Blue light beams');
  beamDome.innerHTML =
    '<span class="rgb-ray rgb-ray--r" aria-hidden="true"></span>' +
    '<span class="rgb-ray rgb-ray--g" aria-hidden="true"></span>' +
    '<span class="rgb-ray rgb-ray--b" aria-hidden="true"></span>' +
    '<span class="rgb-spot rgb-spot--r" aria-hidden="true"></span>' +
    '<span class="rgb-spot rgb-spot--g" aria-hidden="true"></span>' +
    '<span class="rgb-spot rgb-spot--b" aria-hidden="true"></span>' +
    '<span class="rgb-center-ring" aria-hidden="true"></span>' +
    '<span class="rgb-lamp rgb-lamp--r" aria-hidden="true"></span>' +
    '<span class="rgb-lamp rgb-lamp--g" aria-hidden="true"></span>' +
    '<span class="rgb-lamp rgb-lamp--b" aria-hidden="true"></span>';

  const spotR = beamDome.querySelector<HTMLElement>('.rgb-spot--r')!;
  const spotG = beamDome.querySelector<HTMLElement>('.rgb-spot--g')!;
  const spotB = beamDome.querySelector<HTMLElement>('.rgb-spot--b')!;
  const rayR = beamDome.querySelector<HTMLElement>('.rgb-ray--r')!;
  const rayG = beamDome.querySelector<HTMLElement>('.rgb-ray--g')!;
  const rayB = beamDome.querySelector<HTMLElement>('.rgb-ray--b')!;
  const lampR = beamDome.querySelector<HTMLElement>('.rgb-lamp--r')!;
  const lampG = beamDome.querySelector<HTMLElement>('.rgb-lamp--g')!;
  const lampB = beamDome.querySelector<HTMLElement>('.rgb-lamp--b')!;

  const namePill = document.createElement('div');
  namePill.className = 'toy-pill toy-pill--coral toy-pill--banner';

  const gameRow = document.createElement('div');
  gameRow.className = 'rgb-game';
  const targetWrap = document.createElement('div');
  targetWrap.className = 'rgb-target-wrap';
  targetWrap.innerHTML = `<span class="rgb-target-label">COPY ME!</span>`;
  const targetBtn = document.createElement('button');
  targetBtn.type = 'button'; targetBtn.className = 'rgb-target';
  targetWrap.appendChild(targetBtn);
  const newTargetBtn = document.createElement('button');
  newTargetBtn.type = 'button'; newTargetBtn.className = 'toy-pill toy-pill--grape toy-pill--action'; newTargetBtn.textContent = 'NEW COLOUR';
  gameRow.append(targetWrap, newTargetBtn);

  preview.append(beamDome, namePill, gameRow);
  layout.append(slidersPanel, preview);
  stage.appendChild(layout);

  let targetRgb: RgbTuple = pick(RGB_TARGETS);
  let celebrated = false;
  const colId = (name: string) => `col-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const currentRgb = (): RgbTuple => [Number(rRow.input.value), Number(gRow.input.value), Number(bRow.input.value)];

  const syncPips = (row: { pips: HTMLElement; letter: HTMLButtonElement }, val: number) => {
    const lit = val === 0 ? 0 : Math.max(1, Math.round((val / 255) * 5));
    row.pips.querySelectorAll('i').forEach((pip, idx) => {
      pip.classList.toggle('is-lit', idx < lit);
    });
    row.letter.classList.toggle('is-off', val === 0);
    row.letter.setAttribute('aria-pressed', String(val > 0));
  };

  const update = (announce: boolean) => {
    const rgb = currentRgb();
    const [r, g, b] = rgb;
    const [nr, ng, nb] = [r / 255, g / 255, b / 255];
    syncPips(rRow, r);
    syncPips(gRow, g);
    syncPips(bRow, b);

    spotR.style.opacity = nr.toFixed(3);
    spotG.style.opacity = ng.toFixed(3);
    spotB.style.opacity = nb.toFixed(3);
    rayR.style.opacity = (nr * 0.62).toFixed(3);
    rayG.style.opacity = (ng * 0.62).toFixed(3);
    rayB.style.opacity = (nb * 0.62).toFixed(3);
    lampR.classList.toggle('is-lit', r > 0);
    lampG.classList.toggle('is-lit', g > 0);
    lampB.classList.toggle('is-lit', b > 0);
    beamDome.style.setProperty('--rgb-glow', rgbCss(rgb));

    const name = nearestColourName(rgb);
    const targetName = nearestColourName(targetRgb);
    namePill.textContent = `${name.toUpperCase()}!`;
    namePill.style.background = rgbCss(rgb);
    namePill.style.color = textOn(rgb);

    const close =
      name === targetName &&
      Math.abs(rgb[0] - targetRgb[0]) < 46 &&
      Math.abs(rgb[1] - targetRgb[1]) < 46 &&
      Math.abs(rgb[2] - targetRgb[2]) < 46;
    const justMatched = close && !celebrated;
    if (justMatched) {
      celebrated = true;
      storage.recordSkill('colour_mixing', true);
      newTargetBtn.classList.add('is-cta-ready');
      popElement(beamDome);
      burstElement(beamDome, 22);
      audio.celebrateChime();
      void audio.sayText('Yay! You matched the colour!', 'happy', {
        id: 'col-rgb-win',
        bubbleText: `Yay! You matched ${targetName}! Tap New Colour for another!`,
      });
    } else if (!close) {
      celebrated = false;
      newTargetBtn.classList.remove('is-cta-ready');
    }
    if (announce && !justMatched) {
      void audio.sayText(`${name}!`, 'happy', { id: colId(name) });
    }
  };

  [rRow, gRow, bRow].forEach((row) => {
    row.input.addEventListener('input', () => {
      update(false);
    }, { signal });
    row.letter.addEventListener('click', () => {
      audio.ensureAudio();
      const next = Number(row.input.value) > 0 ? 0 : 255;
      row.input.value = String(next);
      popElement(row.letter);
      audio.colourNote(row.ch === 'r' ? 0 : row.ch === 'g' ? 2 : 4);
      update(true);
    }, { signal });
  });

  RGB_PRESETS.forEach((rgb, i) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'rgb-preset'; btn.style.background = rgbCss(rgb);
    btn.setAttribute('aria-label', nearestColourName(rgb));
    btn.addEventListener('click', () => {
      rRow.input.value = String(rgb[0]);
      gRow.input.value = String(rgb[1]);
      bRow.input.value = String(rgb[2]);
      popElement(btn);
      audio.colourNote(i);
      burstElement(btn, 8);
      update(false);
    }, { signal });
    presetsRow.appendChild(btn);
  });

  const pickNewTarget = (announce: boolean) => {
    const cur = currentRgb();
    const candidates = RGB_TARGETS.filter(
      (t) =>
        t !== targetRgb &&
        (Math.abs(t[0] - cur[0]) >= 48 || Math.abs(t[1] - cur[1]) >= 48 || Math.abs(t[2] - cur[2]) >= 48),
    );
    targetRgb = pick(candidates.length ? candidates : RGB_TARGETS);
    celebrated = false;
    newTargetBtn.classList.remove('is-cta-ready');
    targetBtn.style.background = rgbCss(targetRgb);
    update(false);
    if (announce) {
      const tn = nearestColourName(targetRgb);
      void audio.sayText(`${tn}!`, 'thinking', {
        id: colId(tn),
        bubbleText: `Copy this colour! It’s ${tn}!`,
      });
    }
  };

  newTargetBtn.addEventListener('click', () => { popElement(newTargetBtn); audio.happyChime(); pickNewTarget(true); }, { signal });
  targetBtn.addEventListener('click', () => {
    popElement(targetBtn);
    audio.colourNote(5);
    const tn = nearestColourName(targetRgb);
    void audio.sayText(`${tn}!`, 'thinking', {
      id: colId(tn),
      bubbleText: `Copy me! I am ${tn}!`,
    });
  }, { signal });
  beamDome.addEventListener('click', () => {
    popElement(beamDome);
    burstElement(beamDome, 10);
    const cn = nearestColourName(currentRgb());
    void audio.sayText(`${cn}!`, 'happy', { id: colId(cn) });
  }, { signal });

  pickNewTarget(false);
  void audio.sayId('colours.rgb', { silentBubbleOnly: !audio.shouldSpeakIntro('colours.rgb') });
}
