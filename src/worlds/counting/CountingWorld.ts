/**
 * Counting World — Count Them & Give Bofur, Quick Peek Subitizing,
 * Number Bonds (Shake & Spill + Hiding Cave), Number Hop & More/Fewer,
 * Catch Bofur (Silly Bofur), and Count Up (+1/+10/+100 Place Value).
 */
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, popElement, prefersReducedMotion, wobbleElement } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { numberToWords, pick, randInt, shuffle } from '../../core/utils';
import { getAsset, type AssetAccent, type AssetId } from '../../data/assets';
import { createBalloonTitle } from '../../ui/BalloonTitle';
import { createBofurBuddy } from '../../ui/BofurBuddy';
import { createWorldHub } from '../../ui/HubLayout';
import { createTopBar } from '../../ui/TopBar';
import './counting.css';

interface CountableType {
  id: string;
  assetId: AssetId;
  singular: string;
  plural: string;
}

const COUNTABLE_TYPES: readonly CountableType[] = [
  { id: 'moons', assetId: 'home-moon', singular: 'moon', plural: 'moons' },
  { id: 'rockets', assetId: 'home-rocket', singular: 'rocket', plural: 'rockets' },
  { id: 'stars', assetId: 'counting-star-buddy', singular: 'star', plural: 'stars' },
  { id: 'ufos', assetId: 'counting-ufo-buddy', singular: 'spaceship', plural: 'spaceships' },
];

const STONE_COLOURS = ['#FF6B6B', '#FFC93C', '#4ECDC4', '#9B5DE5', '#4EA8FF'];

function countableSrc(t: CountableType): string {
  const a = getAsset(t.assetId);
  if (a.ready) return a.path;
  return a.fallbackId ? getAsset(a.fallbackId as AssetId).path : a.path;
}

function makeItemBtn(t: CountableType): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'count-item';
  b.setAttribute('aria-label', t.singular);
  b.innerHTML = `<img src="${countableSrc(t)}" alt="" draggable="false"><span class="tag" aria-hidden="true"></span>`;
  return b;
}

function makeNumChoices(
  host: HTMLElement,
  answer: number,
  maxN: number,
  withDots: boolean,
  onPick: (btn: HTMLButtonElement, n: number) => void,
  signal: AbortSignal,
): void {
  host.innerHTML = '';
  const opts: number[] = [answer];
  for (const c of [answer - 1, answer + 1, answer + 2, answer - 2, answer + 3]) {
    if (c >= 1 && c <= Math.max(maxN, answer) + 2 && !opts.includes(c) && opts.length < 3) opts.push(c);
  }
  while (opts.length < 3) {
    const c = randInt(1, Math.max(5, answer + 2));
    if (!opts.includes(c)) opts.push(c);
  }
  shuffle(opts).forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'num-card';
    b.dataset.num = String(n);
    b.setAttribute('aria-label', `Number ${n}`);
    let html = `<span class="num">${n}</span>`;
    if (withDots && n <= 20) {
      html += `<span class="dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
    }
    b.innerHTML = html;
    b.addEventListener('click', () => { popElement(b); onPick(b, n); }, { signal });
    host.appendChild(b);
  });
}

function highlightNumChoice(host: HTMLElement, n: number): void {
  host.querySelectorAll<HTMLElement>('.num-card').forEach((c) => {
    c.classList.toggle('is-hint', Number(c.dataset.num) === n);
  });
}

let countSeqGen = 0;

function countAloudSequence(
  els: HTMLElement[],
  startAt: number,
  signal: AbortSignal,
  done: () => void,
): void {
  const gen = ++countSeqGen;
  let i = 0;
  const step = () => {
    if (signal.aborted || gen !== countSeqGen) {
      els.forEach((e) => e.classList.remove('is-counting'));
      return;
    }
    if (i > 0 && els[i - 1]) els[i - 1].classList.remove('is-counting');
    if (i >= els.length) { done(); return; }
    const el = els[i];
    el.classList.add('is-counting');
    popElement(el);
    const num = startAt + i;
    audio.playNote(440 + i * 44, 0.16, 0, 'triangle', 0.12);
    audio.sayText(`${num}!`, 'listening', { id: `count-${num}`, silentBubbleOnly: true });
    i++;
    window.setTimeout(step, prefersReducedMotion() ? 240 : 540);
  };
  step();
}

export function mountCounting(
  container: HTMLElement,
  view: string,
  param: string | undefined,
  signal: AbortSignal,
): void {
  const isHub = view === 'hub';
  container.appendChild(
    createTopBar({
      world: 'counting',
      backLabel: isHub ? 'HOME' : 'COUNTING',
      backColor: isHub ? 'coral' : 'sunny',
      onBack: () => (isHub ? router.go('home') : router.go('counting', 'hub')),
      signal,
    }),
  );

  if (isHub) {
    container.appendChild(
      createWorldHub({
        planetAssetId: 'planet-counting',
        planetGlowRgba: 'rgba(78, 205, 196, 0.5)',
        title: 'COUNTING',
        titleAccent: 'mint',
        greetingId: 'counting.hub',
        bofurTapId: 'counting.bofurTap',
        destinations: [
          { id: 'count', label: 'COUNT!', accent: 'mint', assetId: 'hub-counting-count', previewSymbol: '1·2·3', onSelect: () => router.go('counting', 'count') },
          { id: 'peek', label: 'HOW MANY DOTS?', accent: 'sunny', assetId: 'hub-counting-peek', previewSymbol: '⚄ ?', onSelect: () => router.go('counting', 'peek') },
          { id: 'bonds', label: 'MAKE 5!', accent: 'grape', assetId: 'hub-counting-bonds', previewSymbol: '3+2=5', onSelect: () => router.go('counting', 'bonds') },
          { id: 'hop', label: 'NUMBER HOP!', accent: 'sky', assetId: 'hub-counting-hop', previewSymbol: '1→2→3', onSelect: () => router.go('counting', 'hop') },
          { id: 'silly', label: 'CATCH BOFUR!', accent: 'coral', assetId: 'hub-counting-silly', previewSymbol: '1·2·4?', onSelect: () => router.go('counting', 'silly') },
          { id: 'up', label: 'COUNT UP!', accent: 'sunny', assetId: 'hub-counting-up', previewSymbol: '+1 +10', onSelect: () => router.go('counting', 'up') },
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
    case 'count': renderCountMode(stage, param === 'give', signal); break;
    case 'peek': renderPeekMode(stage, signal); break;
    case 'bonds': renderBondsMode(stage, param === 'cave', signal); break;
    case 'hop': renderHopMode(stage, param === 'compare', signal); break;
    case 'silly': renderSillyMode(stage, signal); break;
    case 'up': renderUpMode(stage, param === 'target', signal); break;
    default: router.go('counting', 'hub');
  }
}

function makeHead(title: string, color: string, initialText: string, signal: AbortSignal): HTMLElement {
  const head = document.createElement('div');
  head.className = 'view-head';
  const h = createBalloonTitle(title, {
    size: 'activity',
    accent: color as AssetAccent,
    className: 'view-balloon-title',
  });
  head.append(h, createBofurBuddy({ initialText, initialPose: 'listening', compact: true, signal }));
  return head;
}

/* ================= 1. COUNT THEM + GIVE BOFUR ================= */
function renderCountMode(stage: HTMLElement, startGive: boolean, signal: AbortSignal): void {
  stage.appendChild(makeHead('COUNT!', 'mint', 'Tap each one and count with me!', signal));

  let isGive = startGive;
  let subCtrl: AbortController | null = null;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tabCount = document.createElement('button');
  tabCount.type = 'button';
  tabCount.className = 'toy-pill toy-pill--mint subtab';
  tabCount.textContent = 'COUNT THEM!';
  const tabGive = document.createElement('button');
  tabGive.type = 'button';
  tabGive.className = 'toy-pill toy-pill--sunny subtab';
  tabGive.textContent = 'GIVE BOFUR!';
  tabs.append(tabCount, tabGive);

  const body = document.createElement('div');
  body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;';
  stage.append(tabs, body);

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tabCount.classList.toggle('is-active', !isGive);
    tabGive.classList.toggle('is-active', isGive);
    body.innerHTML = '';

    if (!isGive) {
      const baseSkill = 'correspondence_10' as const;
      const max = storage.maxCountFor(baseSkill);
      const n = storage.levelOf(baseSkill) >= 3 ? randInt(11, 20) : randInt(Math.min(3, max), max);
      const skill = n > 10 ? ('teens_11_20' as const) : baseSkill;
      const type = pick(COUNTABLE_TYPES);

      const field = document.createElement('div');
      field.className = 'space-panel count-field';
      const choices = document.createElement('div');
      choices.className = 'action-row';

      let tagged = 0;
      let recorded = false;
      let done = false;
      const els: HTMLButtonElement[] = [];

      for (let i = 0; i < n; i++) {
        const el = makeItemBtn(type);
        if (n <= 10) el.style.transform = `rotate(${randInt(-10, 10)}deg)`;
        el.addEventListener('click', () => {
          if (el.classList.contains('is-tagged') || done) return;
          audio.ensureAudio();
          el.classList.add('is-tagged');
          tagged++;
          const tag = el.querySelector('.tag');
          if (tag) tag.textContent = String(tagged);
          popElement(el);
          audio.playNote(440 + tagged * 35, 0.16, 0, 'triangle', 0.12);
          audio.sayText(`${tagged}!`, 'listening');
          if (tagged === n) {
            window.setTimeout(() => {
              if (sSig.aborted) return;
              audio.sayId('counting.howMany');
              makeNumChoices(
                choices,
                n,
                storage.maxCountFor('correspondence_10'),
                storage.guidesOn('correspondence_10'),
                (btn, picked) => {
                  if (done) return;
                  if (picked === n) {
                    done = true;
                    btn.classList.add('is-correct');
                    if (!recorded) { storage.recordSkill(skill, true); recorded = true; }
                    audio.celebrateChime();
                    burstElement(btn, 18);
                    audio.sayText(`Woof-hoo! ${n}! The last number tells how many!`, 'happy');
                    window.setTimeout(() => { if (!sSig.aborted) runSub(); }, prefersReducedMotion() ? 550 : 1500);
                  } else {
                    wobbleElement(btn);
                    if (!recorded) { storage.recordSkill(skill, false); recorded = true; }
                    audio.tryChime();
                    audio.sayId('counting.countTogether');
                    countAloudSequence(els, 1, sSig, () => {
                      audio.sayText(`There are ${n}. Tap ${n}!`, 'thinking');
                      highlightNumChoice(choices, n);
                    });
                  }
                },
                sSig,
              );
            }, 420);
          }
        }, { signal: sSig });
        field.appendChild(el);
        els.push(el);
      }

      body.append(field, choices);
      audio.sayText(`Tap each ${type.singular} and count with me!`, 'listening');
    } else {
      // GIVE BOFUR (bidirectional drag + tap)
      const skill = 'cardinality_give_n' as const;
      const max = storage.maxCountFor('correspondence_10');
      const target = storage.levelOf(skill) >= 3 ? randInt(11, 16) : randInt(2, Math.min(10, Math.max(5, max)));
      const type = pick(COUNTABLE_TYPES);
      const poolN = Math.min(target + 4, 18);

      const layout = document.createElement('div');
      layout.className = 'give-layout';
      const tray = document.createElement('div');
      tray.className = 'space-panel count-field';
      const basket = document.createElement('div');
      basket.className = 'space-panel give-basket';
      basket.innerHTML = `<span class="basket-label">BOFUR’S BASKET</span>`;
      const basketItems = document.createElement('div');
      basketItems.className = 'basket-items';
      basket.appendChild(basketItems);
      layout.append(tray, basket);

      const bottom = document.createElement('div');
      bottom.className = 'action-row';
      const wantPill = document.createElement('span');
      wantPill.className = 'toy-pill toy-pill--grape toy-pill--banner';
      wantPill.textContent = `I WANT ${target}!`;
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
      doneBtn.textContent = 'DONE! ✓';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'toy-pill toy-pill--sunny toy-pill--action';
      nextBtn.textContent = 'NEXT ➜';
      nextBtn.hidden = true;
      bottom.append(wantPill, doneBtn, nextBtn);
      body.append(layout, bottom);

      let given = 0;
      let recorded = false;
      let done = false;

      const giveItem = (sourceEl: HTMLButtonElement) => {
        if (done || sourceEl.dataset.inBasket === '1') return;
        sourceEl.dataset.inBasket = '1';
        sourceEl.style.opacity = '0.28';
        sourceEl.style.pointerEvents = 'none';

        const placed = document.createElement('button');
        placed.type = 'button';
        placed.className = 'basket-item';
        placed.setAttribute('aria-label', `Take back ${type.singular}`);
        placed.innerHTML = `<img src="${countableSrc(type)}" alt="" draggable="false">`;

        const putBack = () => {
          if (done || !placed.parentNode) return;
          placed.remove();
          sourceEl.dataset.inBasket = '';
          sourceEl.style.opacity = '';
          sourceEl.style.pointerEvents = '';
          given--;
          audio.playNote(380 + given * 20, 0.12, 0, 'sine', 0.1);
        };

        placed.addEventListener('click', () => { if (!isClickSuppressed()) putBack(); }, { signal: sSig });
        attachGhostDrag({
          handle: placed,
          canDrag: () => !done,
          createGhost: () => {
            const g = document.createElement('div');
            g.style.width = '88px'; g.style.height = '88px';
            g.innerHTML = `<img src="${countableSrc(type)}" alt="" draggable="false">`;
            return g;
          },
          getDropTargets: () => [{ el: tray, pad: 18 }],
          onDrop: (_x, _y, hit) => { if (hit) putBack(); },
          signal: sSig,
        });

        basketItems.appendChild(placed);
        given++;
        popElement(placed);
        audio.playNote(460 + given * 34, 0.14, 0, 'triangle', 0.12);
        audio.sayText(`${given}!`, 'happy');
      };

      for (let i = 0; i < poolN; i++) {
        const el = makeItemBtn(type);
        el.addEventListener('click', () => { if (!isClickSuppressed()) giveItem(el); }, { signal: sSig });
        attachGhostDrag({
          handle: el,
          canDrag: () => !done && el.dataset.inBasket !== '1',
          createGhost: () => {
            const g = document.createElement('div');
            g.style.width = '98px'; g.style.height = '98px';
            g.innerHTML = `<img src="${countableSrc(type)}" alt="" draggable="false">`;
            return g;
          },
          getDropTargets: () => [{ el: basket, pad: 24 }],
          onDrop: (_x, _y, hit) => { if (hit) giveItem(el); },
          signal: sSig,
        });
        tray.appendChild(el);
      }

      const targetLabel = target === 1 ? type.singular : type.plural;

      doneBtn.addEventListener('click', () => {
        if (done) return;
        popElement(doneBtn);
        const placedEls = Array.from(basketItems.children) as HTMLElement[];
        if (given === target) {
          done = true;
          if (!recorded) { storage.recordSkill(skill, true); recorded = true; }
          audio.celebrateChime();
          burstElement(basket, 20);
          doneBtn.hidden = true;
          nextBtn.hidden = false;
          audio.sayText(`Yum! Exactly ${target} ${targetLabel}! Thank you!`, 'happy');
        } else {
          if (!recorded) { storage.recordSkill(skill, false); recorded = true; }
          audio.tryChime();
          if (!placedEls.length) {
            audio.sayText(`My basket is empty! Give me ${target} ${targetLabel}!`, 'try-again');
            return;
          }
          const diff = target - given;
          countAloudSequence(placedEls, 1, sSig, () => {
            audio.sayText(
              diff > 0
                ? `That’s ${given}! I need ${diff} more to make ${target}!`
                : `That’s ${given}! Take ${Math.abs(diff)} back out to make ${target}!`,
              'try-again',
            );
          });
        }
      }, { signal: sSig });

      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      audio.sayText(`I want ${target} ${targetLabel}! Drag or tap them into my basket, then tap Done!`, 'waving');
    }
  };

  tabCount.addEventListener('click', () => { isGive = false; audio.happyChime(); runSub(); }, { signal });
  tabGive.addEventListener('click', () => { isGive = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 2. QUICK PEEK SUBITIZING ================= */
const DICE_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
};

function renderPeekMode(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('HOW MANY DOTS?', 'sunny', 'Quick look! How many sunny dots do you see?', signal));

  const peekBox = document.createElement('div');
  peekBox.className = 'space-panel peek-stage';
  const dotsGrid = document.createElement('div');
  dotsGrid.className = 'peek-dots';
  const cover = document.createElement('div');
  cover.className = 'peek-cover is-hidden';
  cover.innerHTML = `<img src="${getAsset('home-moon').path}" alt="" draggable="false"><span class="peek-cover-text">PEEK!</span>`;
  peekBox.append(dotsGrid, cover);

  const choices = document.createElement('div');
  choices.className = 'action-row';
  stage.append(peekBox, choices);

  let timer = 0;
  let roundCtrl: AbortController | null = null;
  signal.addEventListener('abort', () => window.clearTimeout(timer));

  const startRound = () => {
    window.clearTimeout(timer);
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const n = randInt(1, 5);
    let recorded = false;
    let done = false;
    dotsGrid.innerHTML = '';
    choices.innerHTML = '';
    cover.classList.add('is-hidden');

    const activeDots: HTMLElement[] = [];
    for (let i = 0; i < 9; i++) {
      const d = document.createElement('span');
      const on = DICE_LAYOUTS[n].includes(i);
      d.className = `peek-dot${on ? '' : ' is-off'}`;
      if (on) activeDots.push(d);
      dotsGrid.appendChild(d);
    }

    audio.sayId('counting.peekLook');
    timer = window.setTimeout(() => {
      if (rSig.aborted) return;
      cover.classList.remove('is-hidden');
      audio.sayId('counting.peekAsk');
      makeNumChoices(
        choices,
        n,
        5,
        storage.guidesOn('subitizing_5'),
        (btn, picked) => {
          if (done) return;
          if (picked === n) {
            done = true;
            btn.classList.add('is-correct');
            if (!recorded) { storage.recordSkill('subitizing_5', true); recorded = true; }
            cover.classList.add('is-hidden');
            audio.celebrateChime();
            burstElement(btn, 18);
            audio.sayText(`Wow, fast space eyes! It was ${n}!`, 'happy');
            timer = window.setTimeout(() => { if (!rSig.aborted) startRound(); }, prefersReducedMotion() ? 550 : 1450);
          } else {
            wobbleElement(btn);
            if (!recorded) { storage.recordSkill('subitizing_5', false); recorded = true; }
            cover.classList.add('is-hidden');
            audio.tryChime();
            audio.sayId('counting.peekTogether');
            countAloudSequence(activeDots, 1, rSig, () => {
              audio.sayText(`It was ${n}. Tap ${n}!`, 'thinking');
              highlightNumChoice(choices, n);
            });
          }
        },
        rSig,
      );
    }, prefersReducedMotion() ? 2500 : 1750);
  };

  startRound();
}

/* ================= 3. MAKE 5! (VISUAL NUMBER BONDS + MYSTERY ? BOX) ================= */
function renderBondsMode(stage: HTMLElement, startCave: boolean, signal: AbortSignal): void {
  stage.appendChild(makeHead('MAKE 5!', 'grape', 'Let’s see two parts make five!', signal));

  let isCave = startCave;
  let subCtrl: AbortController | null = null;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tabSpill = document.createElement('button');
  tabSpill.type = 'button';
  tabSpill.className = 'toy-pill toy-pill--coral subtab';
  tabSpill.textContent = '★ TWO BOXES!';
  const tabCave = document.createElement('button');
  tabCave.type = 'button';
  tabCave.className = 'toy-pill toy-pill--grape subtab';
  tabCave.innerHTML = '<span class="subtab-q">?</span> HIDING!';
  tabs.append(tabSpill, tabCave);

  const body = document.createElement('div');
  body.className = 'bonds-body';
  stage.append(tabs, body);

  const makeTotalMedallion = (total: number) => {
    const wrap = document.createElement('div');
    wrap.className = 'bond-total';
    wrap.setAttribute('aria-label', `Makes ${total}`);
    const num = document.createElement('span');
    num.className = 'bond-total-num';
    num.textContent = String(total);
    const dots = document.createElement('span');
    dots.className = 'bond-total-dots';
    dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<i></i>'.repeat(total);
    wrap.append(num, dots);
    return wrap;
  };

  const makeTappableSprites = (
    host: HTMLElement,
    count: number,
    type: CountableType,
    sSig: AbortSignal,
    startNum = 1,
  ) => {
    const els: HTMLButtonElement[] = [];
    for (let i = 0; i < count; i++) {
      const el = makeItemBtn(type);
      el.className = 'bond-sprite';
      const idx = i;
      el.addEventListener(
        'click',
        () => {
          audio.ensureAudio();
          popElement(el);
          audio.playNote(440 + idx * 38, 0.14, 0, 'triangle', 0.11);
          audio.sayText(`${startNum + idx}!`, 'listening');
        },
        { signal: sSig },
      );
      host.appendChild(el);
      els.push(el);
    }
    return els;
  };

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tabSpill.classList.toggle('is-active', !isCave);
    tabCave.classList.toggle('is-active', isCave);
    body.innerHTML = '';

    const use10 = storage.levelOf('bonds_10') > 1 || (!isCave && storage.levelOf('bonds_5') >= 2 && Math.random() < 0.5);
    const total = use10 ? 10 : 5;
    const skill = use10 ? ('bonds_10' as const) : ('bonds_5' as const);
    const type = pick(COUNTABLE_TYPES);
    const labelPlural = type.plural;

    if (!isCave) {
      // TWO BOXES — colour-coded glowing spotlight equation: [Red Box] + [Blue Box] = [Total]
      const a = randInt(1, total - 1);
      const b = total - a;
      let recorded = false;
      let done = false;

      const eq = document.createElement('div');
      eq.className = 'bond-equation';

      const makePod = (tone: 'coral' | 'sky', count: number) => {
        const pod = document.createElement('div');
        pod.className = `space-panel bond-pod bond-pod--${tone}`;
        const items = document.createElement('div');
        items.className = 'bond-items';
        const sprites = makeTappableSprites(items, count, type, sSig, 1);
        const badge = document.createElement('div');
        badge.className = `bond-badge bond-badge--${tone}`;
        badge.textContent = '?';
        pod.append(items, badge);
        return { pod, items, sprites, badge };
      };

      const podA = makePod('coral', a);
      const plus = document.createElement('span');
      plus.className = 'bond-op';
      plus.textContent = '+';
      const podB = makePod('sky', b);
      const equals = document.createElement('span');
      equals.className = 'bond-op';
      equals.textContent = '=';
      const totalBadge = makeTotalMedallion(total);
      const resGroup = document.createElement('div');
      resGroup.className = 'bond-result-group';
      resGroup.append(equals, totalBadge);

      eq.append(podA.pod, plus, podB.pod, resGroup);

      const choices = document.createElement('div');
      choices.className = 'action-row';

      const controls = document.createElement('div');
      controls.className = 'action-row';
      const shakeBtn = document.createElement('button');
      shakeBtn.type = 'button';
      shakeBtn.className = 'toy-pill toy-pill--grape toy-pill--action';
      shakeBtn.textContent = '🎲 SHAKE!';
      shakeBtn.addEventListener('click', () => { popElement(shakeBtn); audio.happyChime(); runSub(); }, { signal: sSig });
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
      nextBtn.textContent = 'NEXT ➜';
      nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      controls.append(shakeBtn, nextBtn);

      body.append(eq, choices, controls);

      const setSpotlight = (which: 'a' | 'b' | 'both') => {
        podA.pod.classList.toggle('is-active-box', which === 'a');
        podA.pod.classList.toggle('is-waiting-box', which === 'b');
        podA.badge.classList.toggle('is-asking', which === 'a');

        podB.pod.classList.toggle('is-active-box', which === 'b');
        podB.pod.classList.toggle('is-waiting-box', which === 'a');
        podB.badge.classList.toggle('is-asking', which === 'b');

        if (which === 'both') {
          podA.pod.classList.add('is-solved');
          podB.pod.classList.add('is-solved');
        }
      };

      const ask = (which: 'a' | 'b') => {
        setSpotlight(which);
        const ans = which === 'a' ? a : b;
        const activeSprites = which === 'a' ? podA.sprites : podB.sprites;
        makeNumChoices(
          choices,
          ans,
          total,
          true,
          (btn, picked) => {
            if (done) return;
            if (picked === ans) {
              btn.classList.add('is-correct');
              audio.happyChime();
              burstElement(btn, 10);
              if (which === 'a') {
                podA.badge.textContent = String(a);
                podA.badge.classList.add('is-filled');
                popElement(podA.badge);
                audio.sayText(`${a} in the red box! Now how many ${labelPlural} are in the glowing blue box?`, 'thinking');
                window.setTimeout(() => { if (!sSig.aborted) ask('b'); }, 650);
              } else {
                done = true;
                podB.badge.textContent = String(b);
                podB.badge.classList.add('is-filled');
                popElement(podB.badge);
                setSpotlight('both');
                if (!recorded) { storage.recordSkill(skill, true); recorded = true; }
                choices.innerHTML = '';
                shakeBtn.hidden = true;
                nextBtn.hidden = false;
                audio.celebrateChime();
                burstElement(totalBadge, 22);
                popElement(totalBadge);
                audio.sayText(`Woof-hoo! ${a} and ${b} make ${total}!`, 'happy');
              }
            } else {
              wobbleElement(btn);
              if (!recorded) { storage.recordSkill(skill, false); recorded = true; }
              audio.tryChime();
              audio.sayId('counting.countTogether');
              countAloudSequence(activeSprites, 1, sSig, () => {
                audio.sayText(`That is ${ans}. Tap ${ans}!`, 'thinking');
                highlightNumChoice(choices, ans);
              });
            }
          },
          sSig,
        );
      };

      audio.sayText(`Let’s make ${total}! How many ${labelPlural} are in the glowing red box?`, 'thinking');
      ask('a');
    } else {
      // MYSTERY ? BOX — [Visible Box (visible)] + [Glowing ? Box] = [Total]
      const hiddenN = randInt(1, total - 1);
      const visible = total - hiddenN;
      let recorded = false;
      let wrongTries = 0;
      let done = false;

      const eq = document.createElement('div');
      eq.className = 'bond-equation';

      // Visible pod (sky blue)
      const visPod = document.createElement('div');
      visPod.className = 'space-panel bond-pod bond-pod--sky';
      const visItems = document.createElement('div');
      visItems.className = 'bond-items';
      const visEls = makeTappableSprites(visItems, visible, type, sSig, 1);
      const visBadge = document.createElement('div');
      visBadge.className = 'bond-badge bond-badge--sky is-filled';
      visBadge.textContent = String(visible);
      visPod.append(visItems, visBadge);

      const plus = document.createElement('span');
      plus.className = 'bond-op';
      plus.textContent = '+';

      // Mystery ? pod (grape purple with giant bouncy sunny '?' lid)
      const mysteryPod = document.createElement('div');
      mysteryPod.className = 'space-panel bond-pod bond-pod--mystery is-active-box';
      const mysteryStage = document.createElement('div');
      mysteryStage.className = 'mystery-stage';

      const hidItems = document.createElement('div');
      hidItems.className = 'bond-items mystery-hidden-items';

      const lid = document.createElement('button');
      lid.type = 'button';
      lid.className = 'mystery-lid';
      lid.setAttribute('aria-label', 'Mystery box — how many are hiding?');
      lid.innerHTML = `<span class="mystery-spark mystery-spark--a" aria-hidden="true">✦</span><span class="mystery-q">?</span><span class="mystery-spark mystery-spark--b" aria-hidden="true">✦</span>`;
      lid.addEventListener(
        'click',
        () => {
          if (done) return;
          wobbleElement(lid);
          audio.playNote(520, 0.14, 0, 'sine', 0.11);
          audio.sayText(`There are ${total} ${labelPlural} altogether! We see ${visible}. How many are hiding behind the question mark?`, 'thinking');
        },
        { signal: sSig },
      );

      mysteryStage.append(hidItems, lid);
      const mysteryBadge = document.createElement('div');
      mysteryBadge.className = 'bond-badge bond-badge--grape bond-badge--slot';
      mysteryBadge.setAttribute('aria-label', 'Hidden count');
      mysteryBadge.textContent = '';
      mysteryPod.append(mysteryStage, mysteryBadge);

      const equals = document.createElement('span');
      equals.className = 'bond-op';
      equals.textContent = '=';
      const totalBadge = makeTotalMedallion(total);
      const resGroup = document.createElement('div');
      resGroup.className = 'bond-result-group';
      resGroup.append(equals, totalBadge);

      eq.append(visPod, plus, mysteryPod, resGroup);

      const choices = document.createElement('div');
      choices.className = 'action-row';
      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
      nextBtn.textContent = 'NEXT ➜';
      nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);

      body.append(eq, choices, nextRow);

      audio.sayText(`There are ${total} ${labelPlural} altogether! We see ${visible}. How many are hiding behind the question mark?`, 'thinking');
      makeNumChoices(
        choices,
        hiddenN,
        total,
        true,
        (btn, picked) => {
          if (done) return;
          if (picked === hiddenN) {
            done = true;
            btn.classList.add('is-correct');
            if (!recorded) { storage.recordSkill(skill, true); recorded = true; }
            const hidEls = makeTappableSprites(hidItems, hiddenN, type, sSig, visible + 1);
            lid.classList.add('is-open');
            mysteryPod.classList.remove('is-active-box');
            mysteryPod.classList.add('is-solved');
            mysteryBadge.classList.remove('bond-badge--slot');
            mysteryBadge.classList.add('is-filled');
            mysteryBadge.textContent = String(hiddenN);
            popElement(mysteryBadge);
            choices.innerHTML = '';
            nextBtn.hidden = false;
            audio.celebrateChime();
            burstElement(mysteryPod, 20);
            popElement(totalBadge);
            countAloudSequence(hidEls, visible + 1, sSig, () => {
              audio.sayText(`Woof-hoo! ${visible} and ${hiddenN} make ${total}!`, 'happy');
            });
          } else {
            wrongTries++;
            wobbleElement(btn);
            wobbleElement(lid);
            if (!recorded) { storage.recordSkill(skill, false); recorded = true; }
            audio.tryChime();
            audio.sayId('counting.caveTogether');
            countAloudSequence(visEls, 1, sSig, () => {
              audio.sayText(`We see ${visible}, and altogether there are ${total}. How many are hiding?`, 'thinking');
              if (wrongTries >= 2) highlightNumChoice(choices, hiddenN);
            });
          }
        },
        sSig,
      );
    }
  };

  tabSpill.addEventListener('click', () => { isCave = false; audio.happyChime(); runSub(); }, { signal });
  tabCave.addEventListener('click', () => { isCave = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 4. NUMBER HOP + MORE OR FEWER ================= */
function renderHopMode(stage: HTMLElement, startCompare: boolean, signal: AbortSignal): void {
  stage.appendChild(makeHead('NUMBER HOP!', 'sky', 'Hop, hop, count on!', signal));

  let isCompare = startCompare;
  let subCtrl: AbortController | null = null;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tabHop = document.createElement('button');
  tabHop.type = 'button';
  tabHop.className = 'toy-pill toy-pill--sky subtab';
  tabHop.textContent = 'HOP & COUNT ON!';
  const tabComp = document.createElement('button');
  tabComp.type = 'button';
  tabComp.className = 'toy-pill toy-pill--coral subtab';
  tabComp.textContent = 'MORE OR FEWER?';
  tabs.append(tabHop, tabComp);

  const body = document.createElement('div');
  body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;';
  stage.append(tabs, body);

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tabHop.classList.toggle('is-active', !isCompare);
    tabComp.classList.toggle('is-active', isCompare);
    body.innerHTML = '';

    if (!isCompare) {
      const skill = 'counting_on_back' as const;
      const pathMax = storage.levelOf(skill) >= 3 ? 20 : 10;
      const backward = Math.random() < 0.4;
      const start = backward ? randInt(5, pathMax) : randInt(1, pathMax - 3);
      const hops = backward ? randInt(2, Math.min(4, start - 1)) : randInt(2, Math.min(4, pathMax - start));
      const land = backward ? start - hops : start + hops;

      let at = start;
      let recorded = false;
      let done = false;

      const path = document.createElement('div');
      path.className = 'space-panel hop-path';
      const bofur = document.createElement('img');
      bofur.src = getAsset('bofur-astronaut').path;
      bofur.alt = 'Bofur';
      bofur.className = 'hop-bofur';
      bofur.draggable = false;
      path.appendChild(bofur);

      const stones: HTMLButtonElement[] = [];
      const moveBofurTo = (num: number) => {
        const st = stones[num - 1];
        if (!st) return;
        const pr = path.getBoundingClientRect();
        const sr = st.getBoundingClientRect();
        bofur.style.left = `${sr.left - pr.left + sr.width / 2 - bofur.offsetWidth / 2}px`;
        bofur.style.top = `${sr.top - pr.top - bofur.offsetHeight * 0.62}px`;
      };

      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
      nextBtn.textContent = 'NEXT ➜';
      nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);

      let hopping = false;
      const animateHop = (onFinish: () => void) => {
        hopping = true;
        const seq: number[] = [];
        let cur = start;
        const dir = backward ? -1 : 1;
        while (cur !== land) { cur += dir; seq.push(cur); }
        let idx = 0;
        const step = () => {
          if (sSig.aborted) return;
          if (idx >= seq.length) { hopping = false; onFinish(); return; }
          const n = seq[idx++];
          at = n;
          const st = stones[n - 1];
          st.classList.add('is-lit');
          moveBofurTo(n);
          popElement(st);
          audio.playNote(480 + idx * 70, 0.16, 0, 'triangle', 0.12);
          window.setTimeout(step, prefersReducedMotion() ? 220 : 500);
        };
        step();
      };

      const onStonePick = (btn: HTMLButtonElement, num: number) => {
        if (done || hopping) return;
        if (num === land) {
          done = true;
          btn.classList.add('is-correct');
          if (!recorded) { storage.recordSkill(skill, true); recorded = true; }
          animateHop(() => {
            audio.celebrateChime();
            burstElement(btn, 18);
            nextBtn.hidden = false;
            audio.sayText(`Woof-hoo! You landed right on ${land}!`, 'happy');
          });
        } else {
          wobbleElement(btn);
          if (!recorded) { storage.recordSkill(skill, false); recorded = true; }
          audio.tryChime();
          audio.sayId('counting.hopTogether');
          animateHop(() => {
            stones[land - 1].style.outline = '6px solid var(--starlight)';
            audio.sayText(`We landed on ${land}. Tap ${land}!`, 'thinking');
          });
        }
      };

      for (let n = 1; n <= pathMax; n++) {
        const s = document.createElement('button');
        s.type = 'button';
        s.className = `stone${n === start ? ' is-start' : ''}`;
        s.style.background = STONE_COLOURS[(n - 1) % STONE_COLOURS.length];
        s.textContent = String(n);
        s.addEventListener('click', () => onStonePick(s, n), { signal: sSig });
        path.appendChild(s);
        stones.push(s);
      }

      // Pointer-captured Bofur drag across stepping stones
      let dragPid: number | null = null;
      let dragPointerType = 'mouse';

      const findNearestStone = (
        clientX: number,
        clientY: number,
        extraPad: number,
      ): { el: HTMLButtonElement; num: number } | null => {
        const pad = 22 + extraPad;
        let bestStrict: { el: HTMLButtonElement; num: number } | null = null;
        let bestStrictDist2 = Infinity;
        let bestPadded: { el: HTMLButtonElement; num: number } | null = null;
        let bestPaddedDist2 = Infinity;

        for (let idx = 0; idx < stones.length; idx++) {
          const st = stones[idx];
          const r = st.getBoundingClientRect();
          const cx = (r.left + r.right) / 2;
          const cy = (r.top + r.bottom) / 2;
          const d2 = (clientX - cx) * (clientX - cx) + (clientY - cy) * (clientY - cy);
          if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
            if (d2 < bestStrictDist2) {
              bestStrictDist2 = d2;
              bestStrict = { el: st, num: idx + 1 };
            }
          } else if (
            clientX >= r.left - pad &&
            clientX <= r.right + pad &&
            clientY >= r.top - pad &&
            clientY <= r.bottom + pad
          ) {
            if (d2 < bestPaddedDist2) {
              bestPaddedDist2 = d2;
              bestPadded = { el: st, num: idx + 1 };
            }
          }
        }
        return bestStrict ?? bestPadded;
      };

      bofur.addEventListener('pointerdown', (ev: PointerEvent) => {
        if (done || hopping || dragPid !== null) return;
        ev.preventDefault();
        audio.ensureAudio();
        dragPid = ev.pointerId;
        dragPointerType = ev.pointerType;
        bofur.classList.add('is-dragging');
        try { bofur.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
      }, { signal: sSig });

      bofur.addEventListener('pointermove', (ev: PointerEvent) => {
        if (ev.pointerId !== dragPid) return;
        ev.preventDefault();
        const isTouch = dragPointerType === 'touch';
        const liftY = isTouch ? 18 : 0;
        const pr = path.getBoundingClientRect();
        bofur.style.left = `${ev.clientX - pr.left - bofur.offsetWidth / 2}px`;
        bofur.style.top = `${ev.clientY - liftY - pr.top - bofur.offsetHeight / 2}px`;
        const hit = findNearestStone(ev.clientX, ev.clientY - (isTouch ? 10 : 0), isTouch ? 6 : 0);
        stones.forEach((st) => st.classList.toggle('is-over', hit?.el === st));
      }, { signal: sSig });

      const finishBofurDrag = (ev: PointerEvent, cancelled: boolean) => {
        if (ev.pointerId !== dragPid) return;
        try { if (bofur.hasPointerCapture(ev.pointerId)) bofur.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
        dragPid = null;
        bofur.classList.remove('is-dragging');
        stones.forEach((st) => st.classList.remove('is-over'));
        const isTouch = dragPointerType === 'touch';
        const hit = cancelled ? null : findNearestStone(ev.clientX, ev.clientY - (isTouch ? 10 : 0), isTouch ? 6 : 0);
        if (hit && hit.num !== at) {
          onStonePick(hit.el, hit.num);
        } else {
          moveBofurTo(at);
        }
      };
      bofur.addEventListener('pointerup', (ev) => finishBofurDrag(ev, false), { signal: sSig });
      bofur.addEventListener('pointercancel', (ev) => finishBofurDrag(ev, true), { signal: sSig });
      bofur.addEventListener('lostpointercapture', (ev) => finishBofurDrag(ev, true), { signal: sSig });
      window.addEventListener('resize', () => moveBofurTo(at), { signal: sSig });

      body.append(path, nextRow);
      requestAnimationFrame(() => moveBofurTo(start));
      const stoneWord = hops === 1 ? 'stone' : 'stones';
      audio.sayText(
        backward
          ? `Start on ${start} and hop back ${hops} ${stoneWord}! Where do we land?`
          : `Start on ${start} and hop forward ${hops} ${stoneWord}! Where do we land?`,
        'listening',
      );
    } else {
      // MORE OR FEWER
      const max = Math.min(10, storage.maxCountFor('compare_sets'));
      const a = randInt(1, max);
      const q = pick(['MORE', 'FEWER', 'SAME'] as const);
      let b = q === 'SAME' ? a : randInt(1, max);
      if (q !== 'SAME' && Math.random() < 0.25) b = a;

      let recorded = false;
      let done = false;
      let checking = false;

      const layout = document.createElement('div');
      layout.className = 'compare-layout';

      const makeSide = (count: number, label: string) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'space-panel compare-side';
        btn.setAttribute('aria-label', label);
        const type = pick(COUNTABLE_TYPES);
        const imgs: HTMLImageElement[] = [];
        for (let i = 0; i < count; i++) {
          const img = document.createElement('img');
          img.src = countableSrc(type);
          img.alt = '';
          img.draggable = false;
          btn.appendChild(img);
          imgs.push(img);
        }
        return { btn, imgs };
      };

      const left = makeSide(a, 'Left group');
      const right = makeSide(b, 'Right group');
      const mid = document.createElement('div');
      mid.className = 'compare-mid';
      const qPill = document.createElement('span');
      qPill.className = 'toy-pill toy-pill--coral toy-pill--banner';
      qPill.textContent = q === 'SAME' ? 'THE SAME?' : `WHICH HAS ${q}?`;
      const sameBtn = document.createElement('button');
      sameBtn.type = 'button';
      sameBtn.className = 'toy-pill toy-pill--sunny toy-pill--action';
      sameBtn.textContent = 'THE SAME!';
      mid.append(qPill, sameBtn);
      layout.append(left.btn, mid, right.btn);

      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
      nextBtn.textContent = 'NEXT ➜';
      nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);

      const answer = (side: 'LEFT' | 'RIGHT' | 'SAME', el: HTMLElement) => {
        if (done || checking) return;
        checking = true;
        popElement(el);
        const correctSide = a === b ? 'SAME' : q === 'MORE' ? (a > b ? 'LEFT' : 'RIGHT') : (a < b ? 'LEFT' : 'RIGHT');
        const ok = side === correctSide;
        if (!recorded) { storage.recordSkill('compare_sets', ok); recorded = true; }

        const pairs = Math.min(a, b);
        let idx = 0;
        const pairStep = () => {
          if (sSig.aborted) return;
          if (idx < pairs) {
            left.imgs[idx].classList.add('is-paired');
            right.imgs[idx].classList.add('is-paired');
            audio.playNote(580 + idx * 55, 0.12, 0, 'triangle', 0.11);
            idx++;
            window.setTimeout(pairStep, 190);
            return;
          }
          for (let x = pairs; x < a; x++) left.imgs[x].classList.add('is-extra');
          for (let y = pairs; y < b; y++) right.imgs[y].classList.add('is-extra');
          window.setTimeout(() => {
            if (sSig.aborted) return;
            checking = false;
            if (ok) {
              done = true;
              audio.celebrateChime();
              burstElement(el, 18);
              nextBtn.hidden = false;
              audio.sayText(a === b ? 'Woof! They are the exact same!' : `Yes! That side has ${q.toLowerCase()}!`, 'happy');
            } else {
              audio.tryChime();
              audio.sayId('counting.compareTry');
            }
          }, 300);
        };
        pairStep();
      };

      left.btn.addEventListener('click', () => answer('LEFT', left.btn), { signal: sSig });
      right.btn.addEventListener('click', () => answer('RIGHT', right.btn), { signal: sSig });
      sameBtn.addEventListener('click', () => answer('SAME', sameBtn), { signal: sSig });

      body.append(layout, nextRow);
      audio.sayId(q === 'MORE' ? 'counting.compareMore' : q === 'FEWER' ? 'counting.compareFewer' : 'counting.compareSame');
    }
  };

  tabHop.addEventListener('click', () => { isCompare = false; audio.happyChime(); runSub(); }, { signal });
  tabComp.addEventListener('click', () => { isCompare = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 5. CATCH BOFUR (SILLY BOFUR) ================= */
function renderSillyMode(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('CATCH BOFUR!', 'coral', 'Watch me count! Tell me if I get silly!', signal));

  const field = document.createElement('div');
  field.className = 'space-panel count-field';
  const saidPill = document.createElement('div');
  saidPill.className = 'toy-pill toy-pill--sunny toy-pill--banner';
  saidPill.style.alignSelf = 'center';
  const row = document.createElement('div');
  row.className = 'action-row';
  stage.append(field, saidPill, row);

  let roundCtrl: AbortController | null = null;

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const n = randInt(4, 7);
    const type = pick(COUNTABLE_TYPES);
    const mistake = pick(['none', 'skip', 'double', 'order'] as const);
    let recorded = false;
    let done = false;
    let teaching = false;
    let teachCount = 0;

    field.innerHTML = '';
    row.innerHTML = '';
    saidPill.textContent = 'READY?';

    const els: HTMLButtonElement[] = [];
    for (let i = 0; i < n; i++) {
      const el = makeItemBtn(type);
      el.addEventListener('click', () => {
        if (!teaching || el.classList.contains('is-tagged')) return;
        el.classList.add('is-tagged');
        teachCount++;
        const tag = el.querySelector('.tag');
        if (tag) tag.textContent = String(teachCount);
        popElement(el);
        audio.playNote(460 + teachCount * 42, 0.14, 0, 'triangle', 0.12);
        audio.sayText(`${teachCount}!`, 'listening');
        if (teachCount === n) {
          teaching = false;
          done = true;
          saidPill.textContent = `YOU DID IT! ${n}!`;
          nextBtn.hidden = false;
          audio.celebrateChime();
          burstElement(el, 18);
          audio.sayText(`Perfect counting! One number for each one — ${n}!`, 'happy');
        }
      }, { signal: rSig });
      field.appendChild(el);
      els.push(el);
    }

    const watchBtn = document.createElement('button');
    watchBtn.type = 'button';
    watchBtn.className = 'toy-pill toy-pill--sky toy-pill--action';
    watchBtn.textContent = '▶ WATCH BOFUR COUNT!';

    const waitBtn = document.createElement('button');
    waitBtn.type = 'button';
    waitBtn.className = 'toy-pill toy-pill--coral toy-pill--action';
    waitBtn.textContent = 'WAIT! COUNT AGAIN!';
    waitBtn.hidden = true;

    const goodBtn = document.createElement('button');
    goodBtn.type = 'button';
    goodBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
    goodBtn.textContent = 'GOOD JOB! ✓';
    goodBtn.hidden = true;

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
    nextBtn.textContent = 'NEXT ➜';
    nextBtn.hidden = true;

    const buildSeq = (): Array<[number, number]> => {
      const seq: Array<[number, number]> = [];
      if (mistake === 'skip') {
        const skipAt = randInt(1, n - 2);
        for (let i = 0; i < n; i++) if (i !== skipAt) seq.push([i, seq.length + 1]);
      } else if (mistake === 'double') {
        const dbl = randInt(0, n - 2);
        for (let i = 0; i < n; i++) {
          seq.push([i, seq.length + 1]);
          if (i === dbl) seq.push([i, seq.length + 1]);
        }
      } else if (mistake === 'order' && n >= 4) {
        seq.push([0, 1], [1, 2], [2, 4], [3, 3]);
        for (let i = 4; i < n; i++) seq.push([i, i + 1]);
      } else {
        for (let i = 0; i < n; i++) seq.push([i, i + 1]);
      }
      return seq;
    };

    watchBtn.addEventListener('click', () => {
      if (done) return;
      watchBtn.hidden = true;
      const seq = buildSeq();
      let idx = 0;
      const step = () => {
        if (rSig.aborted) return;
        els.forEach((e) => e.classList.remove('is-counting'));
        if (idx >= seq.length) {
          saidPill.textContent = `I SAID: ${seq.map((s) => s[1]).join(', ')}`;
          waitBtn.hidden = false;
          goodBtn.hidden = false;
          audio.sayId('counting.sillyAsk');
          return;
        }
        const [itemIdx, spoken] = seq[idx++];
        const item = els[itemIdx];
        item.classList.add('is-counting');
        popElement(item);
        saidPill.textContent = `${spoken}!`;
        audio.playNote(450 + spoken * 45, 0.16, 0, 'triangle', 0.12);
        audio.sayText(`${spoken}!`, 'thinking', { silentBubbleOnly: true });
        window.setTimeout(step, prefersReducedMotion() ? 320 : 750);
      };
      step();
    }, { signal: rSig });

    waitBtn.addEventListener('click', () => {
      popElement(waitBtn);
      if (mistake === 'none') {
        if (!recorded) { storage.recordSkill('correspondence_10', false); recorded = true; }
        audio.tryChime();
        audio.sayId('counting.sillyRightOops');
        waitBtn.hidden = true; goodBtn.hidden = true; watchBtn.hidden = false;
        return;
      }
      if (!recorded) { storage.recordSkill('correspondence_10', true); recorded = true; }
      waitBtn.hidden = true; goodBtn.hidden = true;
      saidPill.textContent = 'SHOW BOFUR!';
      teaching = true; teachCount = 0;
      els.forEach((el) => { el.classList.remove('is-tagged', 'is-counting'); const t = el.querySelector('.tag'); if (t) t.textContent = ''; });
      audio.happyChime();
      audio.sayId('counting.sillyCaught');
    }, { signal: rSig });

    goodBtn.addEventListener('click', () => {
      popElement(goodBtn);
      if (mistake === 'none') {
        if (!recorded) { storage.recordSkill('correspondence_10', true); recorded = true; }
        done = true;
        waitBtn.hidden = true; goodBtn.hidden = true; nextBtn.hidden = false;
        saidPill.textContent = `I DID IT! ${n}!`;
        audio.celebrateChime();
        burstElement(goodBtn, 18);
        audio.sayId('counting.sillyGoodWin');
      } else {
        if (!recorded) { storage.recordSkill('correspondence_10', false); recorded = true; }
        audio.tryChime();
        audio.sayId('counting.sillyMissed');
        waitBtn.hidden = true; goodBtn.hidden = true; watchBtn.hidden = false;
      }
    }, { signal: rSig });

    nextBtn.addEventListener('click', () => { popElement(nextBtn); startRound(); }, { signal: rSig });

    row.append(watchBtn, waitBtn, goodBtn, nextBtn);
    audio.sayId('counting.sillyWatch');
  };

  startRound();
}

/* ================= 6. COUNT UP (+1 / +10 / +100 PLACE VALUE) ================= */
function renderUpMode(stage: HTMLElement, startTarget: boolean, signal: AbortSignal): void {
  stage.appendChild(makeHead('COUNT UP!', 'sunny', 'Tap +1, +10, or +100 and watch it grow!', signal));

  let mode: 'free' | 'target' = startTarget ? 'target' : 'free';
  let total = 0;
  let target = 0;
  let history: number[] = [];
  let recorded = false;
  let done = false;
  let overshot = false;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tabFree = document.createElement('button');
  tabFree.type = 'button'; tabFree.className = 'toy-pill toy-pill--sunny subtab'; tabFree.textContent = 'COUNT UP!';
  const tabTarget = document.createElement('button');
  tabTarget.type = 'button'; tabTarget.className = 'toy-pill toy-pill--grape subtab'; tabTarget.textContent = 'GET THERE!';
  tabs.append(tabFree, tabTarget);

  const topRow = document.createElement('div');
  topRow.className = 'up-top';
  const totalEl = document.createElement('span');
  totalEl.className = 'up-total';
  const breakdownEl = document.createElement('span');
  breakdownEl.className = 'toy-pill toy-pill--mint toy-pill--sm toy-pill--banner';
  const targetEl = document.createElement('span');
  targetEl.className = 'toy-pill toy-pill--grape toy-pill--sm toy-pill--banner';
  topRow.append(totalEl, breakdownEl, targetEl);

  const board = document.createElement('div');
  board.className = 'space-panel up-board';
  const makeZone = (label: string, color: string) => {
    const z = document.createElement('div');
    z.className = 'up-zone';
    z.innerHTML = `<span class="toy-pill toy-pill--${color} toy-pill--sm toy-pill--banner">${label}</span>`;
    const units = document.createElement('div');
    units.className = 'up-units';
    z.appendChild(units);
    return { z, units };
  };
  const zH = makeZone('100', 'grape');
  const zT = makeZone('10', 'sky');
  const zO = makeZone('1', 'coral');
  board.append(zH.z, zT.z, zO.z);

  const sayLine = document.createElement('p');
  sayLine.className = 'up-say';

  const btns = document.createElement('div');
  btns.className = 'up-buttons';
  const add1 = document.createElement('button'); add1.type = 'button'; add1.className = 'up-btn up-btn-1'; add1.textContent = '+1';
  const add10 = document.createElement('button'); add10.type = 'button'; add10.className = 'up-btn up-btn-10'; add10.textContent = '+10';
  const add100 = document.createElement('button'); add100.type = 'button'; add100.className = 'up-btn up-btn-100'; add100.textContent = '+100';
  btns.append(add1, add10, add100);

  const controls = document.createElement('div');
  controls.className = 'action-row';
  const backBtn = document.createElement('button'); backBtn.type = 'button'; backBtn.className = 'toy-pill toy-pill--coral toy-pill--sm'; backBtn.textContent = '← BACK';
  const resetBtn = document.createElement('button'); resetBtn.type = 'button'; resetBtn.className = 'toy-pill toy-pill--sky toy-pill--sm'; resetBtn.textContent = '↻ AGAIN';
  const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--sm'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
  controls.append(backBtn, resetBtn, nextBtn);

  stage.append(tabs, topRow, board, sayLine, btns, controls);

  const digits = () => ({ h: Math.floor(total / 100), t: Math.floor(total / 10) % 10, o: total % 10 });

  const renderBoard = (regroup?: 'tens' | 'hundreds') => {
    const d = digits();
    totalEl.textContent = String(total);
    const parts: string[] = [];
    if (d.h) parts.push(`${d.h} ${d.h === 1 ? 'HUNDRED' : 'HUNDREDS'}`);
    if (d.t) parts.push(`${d.t} ${d.t === 1 ? 'TEN' : 'TENS'}`);
    parts.push(`${d.o} ${d.o === 1 ? 'ONE' : 'ONES'}`);
    breakdownEl.textContent = `${parts.join(' + ')} = ${total}`;

    const fill = (host: HTMLElement, count: number, make: () => HTMLElement) => {
      host.innerHTML = '';
      if (!count) {
        const s = document.createElement('span'); s.className = 'up-none'; s.textContent = '0'; host.appendChild(s); return;
      }
      for (let i = 0; i < count; i++) host.appendChild(make());
    };
    fill(zH.units, d.h, () => { const e = document.createElement('span'); e.className = 'up-flat'; return e; });
    fill(zT.units, d.t, () => { const e = document.createElement('span'); e.className = 'up-ten'; e.innerHTML = '<i></i>'.repeat(10); return e; });
    fill(zO.units, d.o, () => { const e = document.createElement('span'); e.className = 'up-one'; return e; });

    [zH.z, zT.z, zO.z].forEach((z) => z.classList.remove('is-regroup'));
    if (regroup === 'tens') { void zT.z.offsetWidth; zT.z.classList.add('is-regroup'); }
    if (regroup === 'hundreds') { void zH.z.offsetWidth; zH.z.classList.add('is-regroup'); }

    targetEl.hidden = mode !== 'target';
    if (mode === 'target') targetEl.textContent = `GET TO ${target}!`;
  };

  const resetRound = (nextMode: 'free' | 'target') => {
    mode = nextMode;
    tabFree.classList.toggle('is-active', mode === 'free');
    tabTarget.classList.toggle('is-active', mode === 'target');
    total = 0; history = []; recorded = false; done = false; overshot = false;
    nextBtn.hidden = true;
    if (mode === 'target') {
      const lvl = storage.levelOf('counting_on_back');
      target = lvl >= 3 ? randInt(112, 260) : lvl === 2 ? randInt(24, 130) : pick([14, 23, 27, 34, 36, 42, 47, 53, 58, 64]);
      sayLine.textContent = 'Big jumps first! +100, then +10, then +1.';
      audio.sayText(`Can you get to ${target}? Tap +100, +10, and +1!`, 'thinking');
    } else {
      sayLine.textContent = '10 ones make a ten. 10 tens make a hundred!';
      audio.sayId('counting.upFree');
    }
    renderBoard();
  };

  const doAdd = (step: number, btn: HTMLButtonElement) => {
    if (done) return;
    if (total + step > 999) { audio.sayId('counting.upMax'); return; }
    const before = digits();
    history.push(step);
    total += step;
    popElement(btn);
    burstElement(btn, 8);
    audio.playNote(420 + step * 2, 0.14, 0, 'triangle', 0.12);

    let regroup: 'tens' | 'hundreds' | undefined;
    let why = '';
    if (step === 1 && before.o === 9) { regroup = 'tens'; why = '10 ones make a ten!'; }
    if (step === 10 && before.t === 9) { regroup = 'hundreds'; why = '10 tens make a hundred!'; }
    if (step === 1 && before.o === 9 && before.t === 9) { regroup = 'hundreds'; why = '10 ones make a ten, and 10 tens make a hundred!'; }
    renderBoard(regroup);

    if (mode === 'target') {
      if (total === target) {
        done = true;
        if (!recorded) { storage.recordSkill('counting_on_back', !overshot); recorded = true; }
        nextBtn.hidden = false;
        audio.celebrateChime();
        burstElement(totalEl, 20);
        sayLine.textContent = `You reached ${target}!`;
        audio.sayText(`Woof-hoo! You made ${numberToWords(target)}!`, 'happy');
        return;
      }
      if (total > target) {
        overshot = true;
        sayLine.textContent = 'A little too far! Tap BACK and try a smaller jump!';
        audio.tryChime();
        audio.sayId('counting.upTooFar');
        return;
      }
      sayLine.textContent = why || `Now you have ${total}. Get to ${target}!`;
      audio.sayText(why ? `${why} ${numberToWords(total)}!` : `${numberToWords(total)}!`, 'happy');
      return;
    }

    sayLine.textContent = why || `${numberToWords(total)}!`;
    audio.sayText(why ? `${why} Now it’s ${numberToWords(total)}!` : `${numberToWords(total)}!`, 'happy');
  };

  add1.addEventListener('click', () => doAdd(1, add1), { signal });
  add10.addEventListener('click', () => doAdd(10, add10), { signal });
  add100.addEventListener('click', () => doAdd(100, add100), { signal });
  backBtn.addEventListener('click', () => {
    if (done || !history.length) return;
    popElement(backBtn);
    total -= history.pop()!;
    if (mode === 'target') overshot = total > target;
    renderBoard();
    sayLine.textContent = `Back to ${total}!`;
    audio.sayText(`${numberToWords(total)}!`, 'idle');
  }, { signal });
  resetBtn.addEventListener('click', () => { popElement(resetBtn); audio.happyChime(); resetRound(mode); }, { signal });
  nextBtn.addEventListener('click', () => { popElement(nextBtn); resetRound('target'); }, { signal });
  tabFree.addEventListener('click', () => { audio.happyChime(); resetRound('free'); }, { signal });
  tabTarget.addEventListener('click', () => { audio.happyChime(); resetRound('target'); }, { signal });

  resetRound(mode);
}
