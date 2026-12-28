/**
 * Unified Top Navigation Bar + Child-Safe Parental Gate.
 *
 * - Top-left: `← HOME` (--coral) on World Hubs, `← [WORLD]` (--sunny) in activities
 * - Top-right: Global `SOUND ON/OFF` toggle + Parental-Gated `GROWN-UPS` pill
 */
import { audio } from '../core/audio';
import { burstElement, popElement } from '../core/feedback';
import { router, type WorldId } from '../core/router';
import { storage } from '../core/storage';
import { randInt, shuffle } from '../core/utils';
import { getAsset } from '../data/assets';

export interface TopBarOptions {
  world: WorldId;
  backLabel?: string;
  backColor?: 'coral' | 'sunny';
  onBack?: () => void;
  hideBack?: boolean;
  hideGrownups?: boolean;
  signal: AbortSignal;
}

export interface GateChallenge {
  a: number;
  b: number;
  answer: number;
  choices: number[];
}

export function makeMultiplicationGate(): GateChallenge {
  const a = randInt(4, 9);
  const b = randInt(4, 9);
  const answer = a * b;
  const candidates = shuffle([
    answer + a,
    answer - a,
    answer + b,
    answer - b,
    answer + 2,
    answer - 2,
    answer + 6,
    answer - 6,
  ]).filter((n) => n > 4 && n !== answer);
  const wrong: number[] = [];
  for (const c of candidates) {
    if (!wrong.includes(c) && wrong.length < 3) wrong.push(c);
  }
  return { a, b, answer, choices: shuffle([answer, ...wrong]) };
}

export function openParentalGate(onPass: () => void): void {
  const existing = document.getElementById('parental-gate');
  if (existing) existing.remove();

  const TOTAL_STEPS = 2;
  let step = 1;

  const backdrop = document.createElement('div');
  backdrop.id = 'parental-gate';
  backdrop.className = 'gate-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Grown-ups check');

  const box = document.createElement('div');
  box.className = 'space-panel gate-dialog';

  const title = document.createElement('h2');
  title.className = 'gate-title';

  const prompt = document.createElement('p');
  prompt.className = 'gate-prompt';

  const row = document.createElement('div');
  row.className = 'gate-choices';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'toy-pill toy-pill--coral toy-pill--sm';
  cancel.textContent = 'BACK TO PLAY';
  cancel.addEventListener('click', () => {
    audio.happyChime();
    backdrop.remove();
  });

  const renderStep = () => {
    const { a, b, answer, choices } = makeMultiplicationGate();
    title.textContent = `🔒 GROWN-UPS CHECK (${step}/${TOTAL_STEPS})`;
    prompt.textContent = `What is ${a} × ${b}?`;
    row.innerHTML = '';
    choices.forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toy-pill toy-pill--sunny';
      btn.textContent = String(n);
      btn.addEventListener('click', () => {
        popElement(btn);
        if (n === answer) {
          audio.happyChime();
          if (step < TOTAL_STEPS) {
            step += 1;
            renderStep();
          } else {
            backdrop.remove();
            onPass();
          }
        } else {
          audio.tryChime();
          backdrop.remove();
        }
      });
      row.appendChild(btn);
    });
  };

  renderStep();
  box.append(title, prompt, row, cancel);
  backdrop.appendChild(box);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) backdrop.remove();
  });
  document.body.appendChild(backdrop);
}

export function createTopBar(opts: TopBarOptions): HTMLElement {
  const bar = document.createElement('header');
  bar.className = `top-bar${opts.world === 'home' ? ' top-bar--home' : ''}`;

  const left = document.createElement('div');
  left.className = 'top-bar-left';

  if (!opts.hideBack) {
    const label = opts.backLabel ?? 'HOME';
    if (label !== 'HOME') {
      const homeBtn = document.createElement('button');
      homeBtn.type = 'button';
      homeBtn.className = 'toy-pill toy-pill--coral top-home-btn';
      homeBtn.setAttribute('aria-label', 'Back to Home');
      homeBtn.innerHTML = '<span aria-hidden="true">&#8962;</span>';
      homeBtn.addEventListener(
        'click',
        () => {
          audio.ensureAudio();
          popElement(homeBtn);
          burstElement(homeBtn, 8);
          audio.happyChime();
          router.go('home');
        },
        { signal: opts.signal },
      );
      left.appendChild(homeBtn);
    }

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    const color = opts.backColor ?? 'coral';
    backBtn.className = `toy-pill toy-pill--${color} top-back-btn`;
    backBtn.setAttribute('aria-label', opts.backLabel ?? 'Back to Home');
    backBtn.innerHTML =
      label === 'HOME'
        ? '<span aria-hidden="true">&#8962;</span><span>HOME</span>'
        : `<span aria-hidden="true">&#8592;</span><span>${label}</span>`;
    backBtn.addEventListener(
      'click',
      () => {
        audio.ensureAudio();
        popElement(backBtn);
        burstElement(backBtn, 8);
        audio.happyChime();
        if (opts.onBack) opts.onBack();
        else router.goUp();
      },
      { signal: opts.signal },
    );
    left.appendChild(backBtn);
  }

  const right = document.createElement('div');
  right.className = 'top-bar-right';

  // Global SOUND ON / OFF toggle (quiet navy when ON so kids aren't lured into muting; bright coral when OFF!)
  const soundBtn = document.createElement('button');
  soundBtn.type = 'button';
  const syncSound = (muted: boolean) => {
    soundBtn.className = `toy-pill ${muted ? 'toy-pill--coral is-muted-alert' : 'toy-pill--navy'} top-utility-btn top-sound-btn`;
    soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    soundBtn.textContent = muted ? '🔇 OFF' : '🔊 ON';
  };
  syncSound(audio.isMuted());
  soundBtn.addEventListener(
    'click',
    () => {
      popElement(soundBtn);
      const nowMuted = audio.toggleMute();
      syncSound(nowMuted);
      if (!nowMuted) {
        audio.ensureAudio();
        audio.happyChime();
        void audio.sayId('audio.on', { silentBubbleOnly: true, ephemeral: true });
      } else {
        void audio.sayId('audio.off', { silentBubbleOnly: true, ephemeral: true });
      }
    },
    { signal: opts.signal },
  );
  const unsubMute = audio.onMuteChange(syncSound);
  opts.signal.addEventListener('abort', unsubMute);
  right.appendChild(soundBtn);

  // Parental-gated GROWN-UPS button showing active daycare Space Cubby emblem so teachers & kids see whose turn it is
  if (!opts.hideGrownups) {
    const guBtn = document.createElement('button');
    guBtn.type = 'button';
    guBtn.className = 'toy-pill toy-pill--navy top-utility-btn top-cubby-btn';
    const syncCubbyPill = () => {
      const cubby = storage.getActiveCubby();
      const custom = storage.getCustomTraceName();
      const badgeAsset = getAsset(cubby.icon);
      const label = custom ? custom.toUpperCase() : cubby.isFreePlay ? 'CLASS' : cubby.label.toUpperCase();
      guBtn.innerHTML =
        `<img class="top-cubby-icon" src="${badgeAsset.path}" alt="" draggable="false">` +
        `<span class="top-cubby-lock" aria-hidden="true">🔒</span>` +
        `<span class="top-cubby-name">${label}</span>`;
      guBtn.setAttribute('aria-label', `Grown-ups settings and cubbies (active cubby: ${cubby.label})`);
    };
    syncCubbyPill();
    const unsubCubby = storage.onCubbyChange(syncCubbyPill);
    opts.signal.addEventListener('abort', unsubCubby);
    guBtn.addEventListener(
      'click',
      () => {
        audio.ensureAudio();
        popElement(guBtn);
        audio.happyChime();
        openParentalGate(() => {
          router.grantGrownupsAccess();
          router.go('grownups');
        });
      },
      { signal: opts.signal },
    );
    right.appendChild(guBtn);
  }

  bar.append(left, right);
  return bar;
}
