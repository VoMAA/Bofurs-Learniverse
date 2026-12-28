/**
 * Memory World — Brand-New Playable Space Memory Matching Game.
 *
 * Replaces the legacy "COMING SOON!" stub so all 6 Home Page planets are
 * complete and Google Play Store ready.
 * - 4 kid-friendly decks: Space Friends, Letter Pairs, Numbers & Dots, Shapes & Colours
 * - Adaptive board sizes (4 / 6 / 12 cards) with instant manual switcher pills
 * - Zero timers, zero fail buzzers, warm Bofur cues, tracks `memory_matching` skill
 */
import { audio } from '../../core/audio';
import { burstElement, popElement, wobbleElement } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { shuffle } from '../../core/utils';
import { getAsset, type AssetAccent } from '../../data/assets';
import { ALPHABET_ORDER, PHONICS_LETTERS } from '../../data/phonicsData';
import { SHAPE_FILLS, shapeSVG, type ShapeKind } from '../../data/shapesData';
import { SPACE_PLANETS } from '../../data/spaceData';
import { createBalloonTitle } from '../../ui/BalloonTitle';
import { createBofurBuddy } from '../../ui/BofurBuddy';
import { createWorldHub } from '../../ui/HubLayout';
import { createTopBar } from '../../ui/TopBar';
import './memory.css';

type DeckId = 'space' | 'letters' | 'numbers' | 'shapes';

interface CardFace {
  pairId: string;
  spoken: string;
  caption: string;
  renderFront: () => string;
}

const DIE_PIP_POSITIONS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function renderDiePips(n: number): string {
  const active = new Set(DIE_PIP_POSITIONS[n] ?? [4]);
  let html = '<span class="mem-dots">';
  for (let cell = 0; cell < 9; cell++) {
    html += active.has(cell) ? '<i class="is-pip"></i>' : '<b class="is-gap"></b>';
  }
  html += '</span>';
  return html;
}

function buildDeck(deck: DeckId, pairCount: number): CardFace[] {
  if (deck === 'space') {
    const picks = shuffle(SPACE_PLANETS).slice(0, pairCount);
    const out: CardFace[] = [];
    picks.forEach((p) => {
      const card: CardFace = {
        pairId: p.id,
        spoken: `${p.name}!`,
        caption: p.name,
        renderFront: () => `<img src="${getAsset(p.assetId).path}" alt="${p.name}">`,
      };
      out.push(card, { ...card });
    });
    return shuffle(out);
  }

  if (deck === 'letters') {
    const taught = storage.getPhonics().taught;
    const pool = taught.length >= pairCount ? taught : ALPHABET_ORDER;
    const letters = shuffle(pool).slice(0, pairCount);
    const out: CardFace[] = [];
    letters.forEach((ch) => {
      const L = PHONICS_LETTERS[ch];
      const upper = ch.toUpperCase();
      const card: CardFace = {
        pairId: ch,
        spoken: `Letter ${upper}, ${L.sound}!`,
        caption: `letter ${upper}`,
        renderFront: () => `<span class="mem-big-text">${upper}</span>`,
      };
      out.push(card, { ...card });
    });
    return shuffle(out);
  }

  if (deck === 'numbers') {
    const nums = shuffle([1, 2, 3, 4, 5, 6]).slice(0, pairCount);
    const out: CardFace[] = [];
    nums.forEach((n) => {
      const dotWord = n === 1 ? '1 dot' : `${n} dots`;
      out.push(
        {
          pairId: String(n),
          spoken: `${n}!`,
          caption: String(n),
          renderFront: () => `<span class="mem-big-text">${n}</span>`,
        },
        {
          pairId: String(n),
          spoken: `${dotWord}!`,
          caption: dotWord,
          renderFront: () => renderDiePips(n),
        },
      );
    });
    return shuffle(out);
  }

  // Shapes & Colours
  const pairs: Array<{ kind: ShapeKind; fill: string; name: string }> = [
    { kind: 'circle', fill: SHAPE_FILLS.coral, name: 'Circle' },
    { kind: 'triangle', fill: SHAPE_FILLS.sunny, name: 'Triangle' },
    { kind: 'square', fill: SHAPE_FILLS.sky, name: 'Square' },
    { kind: 'rectangle', fill: SHAPE_FILLS.mint, name: 'Rectangle' },
    { kind: 'star', fill: SHAPE_FILLS.sunny, name: 'Star' },
    { kind: 'heart', fill: SHAPE_FILLS.coral, name: 'Heart' },
  ];
  const picks = shuffle(pairs).slice(0, pairCount);
  const out: CardFace[] = [];
  picks.forEach((item) => {
    const card: CardFace = {
      pairId: item.kind,
      spoken: `${item.name}!`,
      caption: item.name,
      renderFront: () => shapeSVG(item.kind, item.fill),
    };
    out.push(card, { ...card });
  });
  return shuffle(out);
}

export function mountMemory(
  container: HTMLElement,
  view: string,
  signal: AbortSignal,
): void {
  const isHub = view === 'hub';
  container.appendChild(
    createTopBar({
      world: 'memory',
      backLabel: isHub ? 'HOME' : 'MEMORY',
      backColor: isHub ? 'coral' : 'sunny',
      onBack: () => (isHub ? router.go('home') : router.go('memory', 'hub')),
      signal,
    }),
  );

  if (isHub) {
    container.appendChild(
      createWorldHub({
        planetAssetId: 'planet-memory',
        planetGlowRgba: 'rgba(155, 93, 229, 0.5)',
        title: 'MEMORY',
        titleAccent: 'grape',
        greetingId: 'memory.hub',
        bofurTapId: 'memory.bofurTap',
        gridVariant: '4',
        destinations: [
          { id: 'space', label: 'SPACE FRIENDS', accent: 'sky', assetId: 'hub-memory-space', previewSymbol: '✦', onSelect: () => router.go('memory', 'space') },
          { id: 'letters', label: 'LETTER PAIRS', accent: 'sunny', assetId: 'hub-memory-letters', previewSymbol: 'A·A', onSelect: () => router.go('memory', 'letters') },
          { id: 'numbers', label: 'NUMBERS & DOTS', accent: 'mint', assetId: 'hub-memory-numbers', previewSymbol: '3·•••', onSelect: () => router.go('memory', 'numbers') },
          { id: 'shapes', label: 'SHAPES & COLOURS', accent: 'coral', assetId: 'hub-memory-shapes', previewSymbol: '△ □', onSelect: () => router.go('memory', 'shapes') },
        ],
        signal,
      }),
    );
    return;
  }

  const deck: DeckId = ['space', 'letters', 'numbers', 'shapes'].includes(view) ? (view as DeckId) : 'space';
  const stage = document.createElement('main');
  stage.className = 'world-stage';
  container.appendChild(stage);

  const head = document.createElement('div');
  head.className = 'view-head';
  const deckTitle = deck === 'space' ? 'SPACE FRIENDS' : deck === 'letters' ? 'LETTER PAIRS' : deck === 'numbers' ? 'NUMBERS & DOTS' : 'SHAPES & COLOURS';
  const deckAccent: AssetAccent = deck === 'space' ? 'sky' : deck === 'letters' ? 'sunny' : deck === 'numbers' ? 'mint' : 'coral';
  const h = createBalloonTitle(deckTitle, {
    size: 'activity',
    accent: deckAccent,
    className: 'view-balloon-title',
  });
  head.append(h, createBofurBuddy({ initialText: 'Tap two star cards to find a match!', initialPose: 'listening', compact: true, signal }));

  // Adaptive default pair count (L1 -> 2 pairs/4 cards, L2 -> 3 pairs/6 cards, L3 -> 6 pairs/12 cards)
  const lvl = storage.levelOf('memory_matching');
  let pairCount = lvl >= 3 ? 6 : lvl === 2 ? 3 : 2;

  const sizeTabs = document.createElement('div');
  sizeTabs.className = 'subtabs';
  const sizeDefs = [
    { pairs: 2, label: '4 CARDS', color: 'mint' },
    { pairs: 3, label: '6 CARDS', color: 'sunny' },
    { pairs: 6, label: '12 CARDS', color: 'coral' },
  ];
  const sizeBtns: HTMLButtonElement[] = [];

  const boardWrap = document.createElement('div');
  boardWrap.className = 'space-panel memory-board-wrap';
  const grid = document.createElement('div');
  boardWrap.appendChild(grid);

  const actions = document.createElement('div');
  actions.className = 'action-row';
  const playAgain = document.createElement('button');
  playAgain.type = 'button';
  playAgain.className = 'toy-pill toy-pill--sunny toy-pill--action';
  playAgain.textContent = '↻ PLAY AGAIN';
  actions.appendChild(playAgain);

  stage.append(head, sizeTabs, boardWrap, actions);

  let roundCtrl: AbortController | null = null;

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    playAgain.classList.remove('is-cta-ready');
    sizeBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.pairs) === pairCount));
    const totalCards = pairCount * 2;
    grid.className = `memory-grid memory-grid--${totalCards}`;
    grid.innerHTML = '';

    const cards = buildDeck(deck, pairCount);
    const backAsset = getAsset('memory-card-back');
    let first: { el: HTMLButtonElement; card: CardFace } | null = null;
    let busy = false;
    let matches = 0;
    let mismatches = 0;

    cards.forEach((card, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mem-card';
      btn.setAttribute('aria-label', `Star card ${i + 1}`);
      btn.innerHTML = `
        <span class="mem-card-inner">
          <span class="mem-face mem-back">
            ${backAsset.ready ? `<img src="${backAsset.path}" alt="">` : '<span class="mem-back-star">★</span>'}
          </span>
          <span class="mem-face mem-front">${card.renderFront()}</span>
        </span>
      `;

      btn.addEventListener('click', () => {
        if (busy || btn.classList.contains('is-flipped') || btn.classList.contains('is-matched')) return;
        audio.ensureAudio();
        btn.classList.add('is-flipped');
        popElement(btn);
        audio.playNote(523.25 + (i % 5) * 60, 0.16, 0, 'triangle', 0.12);

        if (!first) {
          first = { el: btn, card };
          return;
        }

        const prev = first;
        first = null;

        if (prev.card.pairId === card.pairId) {
          matches++;
          prev.el.classList.add('is-matched');
          btn.classList.add('is-matched');
          audio.happyChime();
          burstElement(btn, 14);
          burstElement(prev.el, 14);

          if (matches >= pairCount) {
            storage.recordSkill('memory_matching', mismatches <= pairCount);
            playAgain.classList.add('is-cta-ready');
            audio.celebrateChime();
            burstElement(boardWrap, 26);
            void audio.sayId('memory.win');
          } else {
            const matchClipId =
              deck === 'space'
                ? `sp-name-${card.pairId}`
                : deck === 'letters'
                  ? `ltr-${card.pairId}`
                  : deck === 'numbers'
                    ? `num-${card.pairId}`
                    : `sh-name-${card.pairId}`;
            const matchSpoken =
              deck === 'letters'
                ? card.pairId === 'z'
                  ? 'Zed!'
                  : `${card.pairId.toUpperCase()}!`
                : deck === 'numbers'
                  ? `${card.pairId}!`
                  : `${card.caption}!`;
            void audio.sayText(matchSpoken, 'happy', {
              id: matchClipId,
              bubbleText: `Yay! You matched ${card.caption}!`,
            });
          }
        } else {
          mismatches++;
          busy = true;
          audio.tryChime();
          window.setTimeout(() => {
            if (rSig.aborted) return;
            wobbleElement(prev.el);
            wobbleElement(btn);
            prev.el.classList.remove('is-flipped');
            btn.classList.remove('is-flipped');
            busy = false;
          }, 1050);
        }
      }, { signal: rSig });

      grid.appendChild(btn);
    });

    void audio.sayId('memory.start', audio.shouldSpeakIntro('memory.start') ? undefined : { silentBubbleOnly: true });
  };

  sizeDefs.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.pairs = String(s.pairs);
    b.className = `toy-pill toy-pill--${s.color} subtab`;
    b.textContent = s.label;
    b.addEventListener('click', () => {
      pairCount = s.pairs;
      popElement(b);
      audio.happyChime();
      startRound();
    }, { signal });
    sizeTabs.appendChild(b);
    sizeBtns.push(b);
  });

  playAgain.addEventListener('click', () => { popElement(playAgain); audio.happyChime(); startRound(); }, { signal });
  startRound();
}
