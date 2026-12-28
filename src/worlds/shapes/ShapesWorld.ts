/**
 * Shapes World — Sides & Corners Detective + Sort, Build a Shape Sticks,
 * Tangram Shape Puzzles (45° rotate + touch-normalized magnetic snap),
 * Roll/Stack & Stamp It Solids Lab, Spatial Spotter, and My Shape City.
 */
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, popElement, prefersReducedMotion, wobbleElement } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { pick, randInt, shuffle } from '../../core/utils';
import { type AssetAccent } from '../../data/assets';
import {
  CITY_PIECES,
  CORE_SHAPES,
  ROLL_SOLIDS,
  SHAPE_DEFS,
  SHAPE_FILLS,
  SHAPE_PUZZLES,
  STAMP_SOLIDS,
  basePoints,
  ptsAttr,
  rampSolidSVG,
  shapeSVG,
  stampSolidSVG,
  xformPoints,
  type ShapeKind,
} from '../../data/shapesData';
import { createBalloonTitle } from '../../ui/BalloonTitle';
import { createBofurBuddy } from '../../ui/BofurBuddy';
import { createWorldHub } from '../../ui/HubLayout';
import { createTopBar } from '../../ui/TopBar';
import './shapes.css';

const CANDY_FILLS = [SHAPE_FILLS.sunny, SHAPE_FILLS.coral, SHAPE_FILLS.mint, SHAPE_FILLS.grape, SHAPE_FILLS.sky];

export function mountShapes(
  container: HTMLElement,
  view: string,
  param: string | undefined,
  signal: AbortSignal,
): void {
  const isHub = view === 'hub';
  container.appendChild(
    createTopBar({
      world: 'shapes',
      backLabel: isHub ? 'HOME' : 'SHAPES',
      backColor: isHub ? 'coral' : 'sunny',
      onBack: () => (isHub ? router.go('home') : router.go('shapes', 'hub')),
      signal,
    }),
  );

  if (isHub) {
    container.appendChild(
      createWorldHub({
        planetAssetId: 'planet-shapes',
        planetGlowRgba: 'rgba(255, 201, 60, 0.5)',
        title: 'SHAPES',
        titleAccent: 'sunny',
        greetingId: 'shapes.hub',
        bofurTapId: 'shapes.bofurTap',
        destinations: [
          { id: 'detective', label: 'SIDES & CORNERS!', accent: 'sunny', assetId: 'hub-shapes-detective', previewSymbol: '△ □', onSelect: () => router.go('shapes', 'detective') },
          { id: 'sticks', label: 'BUILD A SHAPE!', accent: 'mint', assetId: 'hub-shapes-sticks', previewSymbol: '△ ■', onSelect: () => router.go('shapes', 'sticks') },
          { id: 'puzzle', label: 'SHAPE PUZZLES!', accent: 'grape', assetId: 'hub-shapes-puzzle', previewSymbol: '★ ♥', onSelect: () => router.go('shapes', 'puzzle') },
          { id: 'lab', label: 'ROLL OR STACK?', accent: 'sky', assetId: 'hub-shapes-lab', previewSymbol: '● ◫', onSelect: () => router.go('shapes', 'lab') },
          { id: 'city', label: 'MY SHAPE CITY', accent: 'coral', assetId: 'hub-shapes-city', previewSymbol: '▲ ■', onSelect: () => router.go('shapes', 'city') },
        ],
        gridVariant: '5',
        signal,
      }),
    );
    return;
  }

  const stage = document.createElement('main');
  stage.className = 'world-stage';
  container.appendChild(stage);

  switch (view) {
    case 'detective': renderDetective(stage, param === 'corners' ? 'corners' : param === 'sort' ? 'sort' : 'sides', signal); break;
    case 'sticks': renderSticks(stage, signal); break;
    case 'puzzle': renderPuzzle(stage, signal); break;
    case 'lab': renderLab(stage, param === 'stamp', signal); break;
    case 'city': renderCity(stage, signal); break;
    default: router.go('shapes', 'hub');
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

function makeShapeChoice(
  kind: ShapeKind,
  fill: string,
  onPick: (btn: HTMLButtonElement, kind: ShapeKind) => void,
  signal: AbortSignal,
): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'shape-choice';
  b.setAttribute('aria-label', SHAPE_DEFS[kind].name);
  b.innerHTML = shapeSVG(kind, fill);
  b.addEventListener('click', () => { popElement(b); onPick(b, kind); }, { signal });
  return b;
}

/* ================= 1. SIDES & CORNERS DETECTIVE + SORT ================= */
function renderDetective(stage: HTMLElement, initialMode: 'sides' | 'corners' | 'sort', signal: AbortSignal): void {
  stage.appendChild(makeHead('SIDES & CORNERS!', 'sunny', 'Tap each side and count with me!', signal));

  let mode = initialMode;
  let subCtrl: AbortController | null = null;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tSides = document.createElement('button'); tSides.type = 'button'; tSides.className = 'toy-pill toy-pill--sunny subtab'; tSides.textContent = 'COUNT SIDES!';
  const tCorners = document.createElement('button'); tCorners.type = 'button'; tCorners.className = 'toy-pill toy-pill--mint subtab'; tCorners.textContent = 'COUNT CORNERS!';
  const tSort = document.createElement('button'); tSort.type = 'button'; tSort.className = 'toy-pill toy-pill--grape subtab'; tSort.textContent = 'SORT IT!';
  tabs.append(tSides, tCorners, tSort);

  const body = document.createElement('div');
  body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;';
  stage.append(tabs, body);

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tSides.classList.toggle('is-active', mode === 'sides');
    tCorners.classList.toggle('is-active', mode === 'corners');
    tSort.classList.toggle('is-active', mode === 'sort');
    body.innerHTML = '';

    if (mode === 'sort') {
      const byCorners = Math.random() < 0.5;
      let recorded = false;
      let doneN = 0;
      let selected: HTMLButtonElement | null = null;

      const layout = document.createElement('div');
      layout.className = 'shape-sort-layout';
      const binA = document.createElement('button'); binA.type = 'button'; binA.className = 'space-panel shape-sort-bin';
      const pile = document.createElement('div'); pile.className = 'space-panel sort-pile';
      const binB = document.createElement('button'); binB.type = 'button'; binB.className = 'space-panel shape-sort-bin';

      binA.innerHTML = byCorners
        ? `<span class="bin-icon">${shapeSVG('triangle', SHAPE_FILLS.sunny)}</span><span class="toy-pill toy-pill--sky toy-pill--sm toy-pill--banner">3 CORNERS</span><span class="bin-items"></span>`
        : `<span class="bin-icon bin-icon--pair">${shapeSVG('triangle', SHAPE_FILLS.sunny)}${shapeSVG('square', SHAPE_FILLS.mint)}</span><span class="toy-pill toy-pill--sky toy-pill--sm toy-pill--banner">STRAIGHT SIDES</span><span class="bin-items"></span>`;
      binB.innerHTML = `<span class="bin-icon">${shapeSVG(byCorners ? 'square' : 'circle', byCorners ? SHAPE_FILLS.sky : SHAPE_FILLS.coral)}</span><span class="toy-pill toy-pill--grape toy-pill--sm toy-pill--banner">${byCorners ? '4 CORNERS' : 'ROUND &amp; CURVY'}</span><span class="bin-items"></span>`;
      layout.append(binA, pile, binB);

      const nextRow = document.createElement('div'); nextRow.className = 'action-row';
      const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);
      body.append(layout, nextRow);

      const items = shuffle<{ k: ShapeKind; bin: 'a' | 'b' }>(
        byCorners
          ? [
              { k: 'triangle', bin: 'a' }, { k: 'triangle', bin: 'a' }, { k: 'triangle', bin: 'a' },
              { k: 'square', bin: 'b' }, { k: 'rectangle', bin: 'b' }, { k: 'square', bin: 'b' },
            ]
          : [
              { k: 'triangle', bin: 'a' }, { k: 'square', bin: 'a' }, { k: 'rectangle', bin: 'a' },
              { k: 'circle', bin: 'b' }, { k: 'circle', bin: 'b' }, { k: 'circle', bin: 'b' },
            ],
      );

      const sortInto = (bin: 'a' | 'b', chip: HTMLButtonElement | null) => {
        if (!chip || chip.classList.contains('is-sorted')) return;
        const kind = chip.dataset.kind as ShapeKind;
        if (chip.dataset.bin === bin) {
          chip.classList.add('is-sorted');
          chip.classList.remove('is-selected');
          selected = null;
          const host = (bin === 'a' ? binA : binB).querySelector('.bin-items')!;
          const mini = document.createElement('span');
          mini.innerHTML = shapeSVG(kind, SHAPE_FILLS.starlight);
          host.appendChild(mini);
          doneN++;
          audio.happyChime();
          burstElement(chip, 10);
          if (doneN >= items.length) {
            if (!recorded) { storage.recordSkill('attributes_sides_corners', true); recorded = true; }
            audio.celebrateChime();
            burstElement(bin === 'a' ? binA : binB, 18);
            nextBtn.hidden = false;
            void audio.sayId('shapes.sortWin');
          }
        } else {
          wobbleElement(chip);
          if (!recorded) { storage.recordSkill('attributes_sides_corners', false); recorded = true; }
          const sortHints: Record<string, string> = {
            circle: 'A circle is curvy all the way round!',
            triangle: 'A triangle has 3 sides and 3 corners!',
            square: 'A square has 4 equal sides and 4 corners!',
            rectangle: 'A rectangle has 2 long sides, 2 short sides, and 4 corners!',
          };
          const hintText = sortHints[kind] ?? 'Look closely at the sides and corners!';
          void audio.gentleTry(hintText, hintText, { id: `sh-hint-${kind}` });
          const rightBin = chip.dataset.bin === 'a' ? binA : binB;
          rightBin.classList.add('is-hint');
          window.setTimeout(() => rightBin.classList.remove('is-hint'), 900);
        }
      };

      items.forEach((item) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'sort-chip';
        chip.dataset.bin = item.bin;
        chip.dataset.kind = item.k;
        chip.innerHTML = shapeSVG(item.k, pick(CANDY_FILLS));
        chip.addEventListener('click', () => {
          if (isClickSuppressed() || chip.classList.contains('is-sorted')) return;
          pile.querySelectorAll('.sort-chip').forEach((c) => c.classList.remove('is-selected'));
          chip.classList.add('is-selected');
          selected = chip;
          popElement(chip);
          audio.happyChime();
        }, { signal: sSig });

        attachGhostDrag({
          handle: chip,
          canDrag: () => !chip.classList.contains('is-sorted'),
          createGhost: () => {
            const g = chip.cloneNode(true) as HTMLElement;
            g.style.width = '92px'; g.style.height = '92px';
            return g;
          },
          getDropTargets: () => [{ el: binA, pad: 16, id: 'a' }, { el: binB, pad: 16, id: 'b' }],
          onDrop: (_x, _y, hit) => { if (hit?.id === 'a' || hit?.id === 'b') sortInto(hit.id, chip); },
          signal: sSig,
        });
        pile.appendChild(chip);
      });

      binA.addEventListener('click', () => sortInto('a', selected), { signal: sSig });
      binB.addEventListener('click', () => sortInto('b', selected), { signal: sSig });
      const sortIntroId = byCorners ? 'shapes.sortCorners' : 'shapes.sortCurvy';
      void audio.sayId(sortIntroId, audio.shouldSpeakIntro(sortIntroId) ? undefined : { silentBubbleOnly: true });
      return;
    }

    // COUNT SIDES or COUNT CORNERS (clean simple upright shapes, zero tilting, zero faces)
    const pool: ShapeKind[] = CORE_SHAPES.slice();
    const kind = pick(pool);
    const fill = pick(CANDY_FILLS);
    const rot = 0;
    const lean: '' | 'right' = '';

    const stageBox = document.createElement('div'); stageBox.className = 'space-panel det-stage';
    const banner = document.createElement('div'); banner.className = 'toy-pill toy-pill--sunny toy-pill--banner'; banner.style.alignSelf = 'center';
    const choices = document.createElement('div'); choices.className = 'action-row';
    const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
    nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
    body.append(stageBox, banner, choices);

    let counted = 0;
    let recorded = false;
    let done = false;

    if (kind === 'circle') {
      choices.appendChild(nextBtn);
      stageBox.innerHTML = `<svg viewBox="0 0 200 200"><circle class="det-shape-main det-curve" cx="100" cy="100" r="70" fill="${fill}" style="cursor:pointer"/></svg>`;
      banner.textContent = 'TAP THE ROUND CIRCLE!';
      void audio.sayId('shapes.detCircle', audio.shouldSpeakIntro('shapes.detCircle') ? undefined : { silentBubbleOnly: true });
      stageBox.querySelector('.det-curve')!.addEventListener('click', (ev) => {
        if (done) return;
        done = true;
        const el = ev.currentTarget as SVGElement;
        el.style.stroke = 'var(--sunny)';
        el.style.strokeWidth = '14';
        if (!recorded) { storage.recordSkill('attributes_sides_corners', true); storage.recordSkill('shapes_2d_varied', true); recorded = true; }
        banner.textContent = '0 STRAIGHT SIDES, 0 CORNERS — IT’S A CIRCLE!';
        audio.celebrateChime();
        burstElement(stageBox, 18);
        nextBtn.hidden = false;
        void audio.sayId('shapes.detCircleWin');
      }, { signal: sSig });
      return;
    }

    const pts = xformPoints(basePoints(kind, lean), rot, 1, 1);
    let svgHtml = `<svg viewBox="0 0 200 200"><polygon class="det-shape-main" points="${ptsAttr(pts)}" fill="${fill}"/>`;
    if (mode === 'sides') {
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length];
        svgHtml += `<line class="det-edge-cue" data-cue="${i}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line class="det-edge" data-i="${i}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
      });
    } else {
      pts.forEach((p, i) => {
        svgHtml += `<circle class="det-corner-cue" data-cue="${i}" cx="${p[0]}" cy="${p[1]}" r="16"/><circle class="det-corner-hit" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="34"/><circle class="det-corner-dot" data-dot="${i}" cx="${p[0]}" cy="${p[1]}" r="13" style="display:none"/>`;
      });
    }
    svgHtml += '</svg>';
    stageBox.innerHTML = svgHtml;
    banner.textContent = mode === 'sides' ? 'TAP EACH SIDE!' : 'TAP EACH CORNER!';
    const detIntroId = mode === 'sides' ? 'shapes.detSides' : 'shapes.detCorners';
    void audio.sayId(detIntroId, audio.shouldSpeakIntro(detIntroId) ? undefined : { silentBubbleOnly: true });

    stageBox.querySelectorAll<SVGElement>(mode === 'sides' ? '.det-edge' : '.det-corner-hit').forEach((el) => {
      el.addEventListener('click', () => {
        if (done || el.dataset.done === '1') return;
        el.dataset.done = '1';
        stageBox.querySelector<SVGElement>(`[data-cue="${el.dataset.i}"]`)?.remove();
        if (mode === 'sides') el.classList.add('is-lit');
        else {
          const dot = stageBox.querySelector<SVGElement>(`[data-dot="${el.dataset.i}"]`);
          if (dot) dot.style.display = '';
        }
        counted++;
        popElement(stageBox);
        audio.playNote(460 + counted * 52, 0.14, 0, 'triangle', 0.12);
        if (counted >= pts.length) {
          const d = SHAPE_DEFS[kind];
          const said = mode === 'sides' ? d.straight : d.corners;
          banner.textContent = `${said} ${mode === 'sides' ? 'SIDES' : 'CORNERS'}! WHAT SHAPE IS IT?`;
          const others = shuffle(CORE_SHAPES.filter((k) => k !== kind)).slice(0, 2);
          const choiceEls: HTMLElement[] = [];
          let rightChoiceEl: HTMLElement | null = null;
          shuffle([kind, ...others]).forEach((k) => {
            const cBtn = makeShapeChoice(
              k,
              fill,
              (btn, picked) => {
                if (done) return;
                if (picked === kind) {
                  done = true;
                  btn.classList.add('is-correct');
                  choiceEls.forEach((other) => { if (other !== btn) other.hidden = true; });
                  if (!recorded) { storage.recordSkill('attributes_sides_corners', true); storage.recordSkill('shapes_2d_varied', true); recorded = true; }
                  banner.textContent = `${d.straight} SIDES, ${d.corners} CORNERS — ${d.name.toUpperCase()}!`;
                  audio.celebrateChime();
                  burstElement(btn, 18);
                  nextBtn.hidden = false;
                  void audio.sayText(`Yes! That’s a ${d.name}!`, 'happy', {
                    id: `sh-det-win-${kind}`,
                    bubbleText: `${d.straight} straight sides and ${d.corners} corners — it’s a ${d.name}!`,
                  });
                } else {
                  wobbleElement(btn);
                  rightChoiceEl?.classList.add('is-hint');
                  if (!recorded) { storage.recordSkill('attributes_sides_corners', false); storage.recordSkill('shapes_2d_varied', false); recorded = true; }
                  audio.tryChime();
                  if (kind === 'square' && picked === 'rectangle') {
                    void audio.sayText(
                      'Close! Both have 4 sides, and this square has 4 equal sides!',
                      'try-again',
                      { id: 'sh-det-diff-square' },
                    );
                  } else if (kind === 'rectangle' && picked === 'square') {
                    void audio.sayText(
                      'Close! Both have 4 sides, and this rectangle has 2 long sides and 2 short sides!',
                      'try-again',
                      { id: 'sh-det-diff-rectangle' },
                    );
                  } else {
                    void audio.sayText(
                      `That’s a ${SHAPE_DEFS[picked].name}. Look closely — this shape has ${said} ${mode === 'sides' ? 'straight sides' : 'corners'}!`,
                      'try-again',
                      { silentBubbleOnly: true },
                    );
                  }
                }
              },
              sSig,
            );
            if (k === kind) rightChoiceEl = cBtn;
            choiceEls.push(cBtn);
            choices.appendChild(cBtn);
          });
          choices.appendChild(nextBtn);
          void audio.sayText(`${counted}!`, 'listening', { id: `num-${counted}`, ephemeral: true }).then((completed) => {
            if (!completed || sSig.aborted || done) return;
            void audio.sayText('What shape is it?', 'thinking', {
              id: 'sh-what-shape',
              bubbleText: `You counted ${said}! What shape is it?`,
              silentBubbleOnly: !audio.shouldSpeakIntro('shapes.whatShape'),
            });
          });
        } else {
          void audio.sayText(`${counted}!`, 'listening', { id: `num-${counted}`, ephemeral: true });
        }
      }, { signal: sSig });
    });
  };

  tSides.addEventListener('click', () => { mode = 'sides'; audio.happyChime(); runSub(); }, { signal });
  tCorners.addEventListener('click', () => { mode = 'corners'; audio.happyChime(); runSub(); }, { signal });
  tSort.addEventListener('click', () => { mode = 'sort'; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 2. BUILD A SHAPE (GLOWING STICKS) ================= */
function renderSticks(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('BUILD A SHAPE!', 'mint', 'Tap the glowing dashed lines to snap in sticks!', signal));

  const stageBox = document.createElement('div'); stageBox.className = 'space-panel det-stage';
  const banner = document.createElement('div'); banner.className = 'toy-pill toy-pill--mint toy-pill--banner'; banner.style.alignSelf = 'center';
  const recapRow = document.createElement('div'); recapRow.className = 'action-row'; recapRow.hidden = true;
  const sidesPill = document.createElement('button'); sidesPill.type = 'button'; sidesPill.className = 'toy-pill toy-pill--sky toy-pill--sm';
  const cornersPill = document.createElement('button'); cornersPill.type = 'button'; cornersPill.className = 'toy-pill toy-pill--grape toy-pill--sm';
  recapRow.append(sidesPill, cornersPill);

  const tray = document.createElement('div'); tray.className = 'sticks-tray';
  const actions = document.createElement('div'); actions.className = 'action-row';
  const clearBtn = document.createElement('button'); clearBtn.type = 'button'; clearBtn.className = 'toy-pill toy-pill--coral toy-pill--action'; clearBtn.textContent = '↻ START AGAIN';
  const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--sunny toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
  actions.append(clearBtn, nextBtn);
  stage.append(stageBox, banner, recapRow, tray, actions);

  let roundCtrl: AbortController | null = null;

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const lvl = storage.levelOf('compose_shapes');
    const kind = pick<ShapeKind>(lvl >= 2 ? ['triangle', 'square', 'rectangle'] : ['triangle', 'square']);
    const pts = basePoints(kind);
    const total = pts.length;
    const prebuilt = lvl >= 2 && total >= 4 && Math.random() < 0.5 ? randInt(1, total - 2) : 0;
    const fill = pick(CANDY_FILLS);

    let built = Array.from({ length: prebuilt }, (_, i) => i);
    let done = false;
    let recorded = false;
    let preview: 'side' | 'corner' | null = null;
    let confirm: { type: 'side' | 'corner'; upto: number } | null = null;

    clearBtn.hidden = false;
    nextBtn.hidden = true;
    recapRow.hidden = true;
    banner.textContent = prebuilt ? `FINISH THE ${SHAPE_DEFS[kind].name.toUpperCase()}!` : `BUILD A ${SHAPE_DEFS[kind].name.toUpperCase()}!`;

    const placeStickAt = (idx: number) => {
      if (done || idx < 0 || idx >= total || built.includes(idx)) return;
      audio.ensureAudio();
      built.push(idx);
      audio.playNote(460 + built.length * 55, 0.16, 0, 'triangle', 0.12);
      if (built.length >= total) {
        done = true;
        if (!recorded) { storage.recordPractice('compose_shapes'); recorded = true; }
        banner.textContent = `YOU BUILT A ${SHAPE_DEFS[kind].name.toUpperCase()}!`;
        runConfirm();
      } else {
        draw();
        popElement(stageBox);
      }
    };

    const placeNextUnbuiltStick = () => {
      for (let i = 0; i < total; i++) {
        if (!built.includes(i)) {
          placeStickAt(i);
          return;
        }
      }
    };

    const draw = () => {
      recapRow.hidden = !done;
      if (done) {
        sidesPill.textContent = `▬ ${total} SIDES`;
        cornersPill.textContent = `● ${SHAPE_DEFS[kind].corners} CORNERS`;
      }
      let svg = '<svg viewBox="0 0 200 200">';
      if (done) {
        svg += `<polygon points="${ptsAttr(pts)}" fill="${fill}" stroke="#141B3D" stroke-width="6" stroke-linejoin="round"/>`;
      }
      for (let i = 0; i < total; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % total];
        if (built.includes(i)) {
          svg += `<line class="build-line" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
        } else if (!done) {
          svg += `<line class="build-ghost-line" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line class="build-hit" data-i="${i}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
        }
      }
      const modeShow = confirm ? confirm.type : preview;
      const upto = confirm ? confirm.upto : total;
      if (done && modeShow === 'side') {
        for (let ci = 0; ci < upto; ci++) {
          const ea = pts[ci], eb = pts[(ci + 1) % total];
          const mx = (ea[0] + eb[0]) / 2, my = (ea[1] + eb[1]) / 2;
          svg += `<line class="build-confirm-line" x1="${ea[0]}" y1="${ea[1]}" x2="${eb[0]}" y2="${eb[1]}"/><circle cx="${mx}" cy="${my}" r="11" fill="#FFC93C" stroke="#141B3D" stroke-width="4"/><text class="build-num" x="${mx}" y="${my}">${ci + 1}</text>`;
        }
      } else if (done && modeShow === 'corner') {
        for (let ci = 0; ci < upto; ci++) {
          svg += `<circle cx="${pts[ci][0]}" cy="${pts[ci][1]}" r="12" fill="#FF6B6B" stroke="#141B3D" stroke-width="4"/><text class="build-num" x="${pts[ci][0]}" y="${pts[ci][1]}">${ci + 1}</text>`;
        }
      }
      pts.forEach((p) => { svg += `<circle class="build-dot" cx="${p[0]}" cy="${p[1]}" r="9"/>`; });
      svg += '</svg>';
      stageBox.innerHTML = svg;

      stageBox.querySelectorAll<SVGElement>('.build-hit').forEach((el) => {
        el.addEventListener('click', () => {
          placeStickAt(Number(el.dataset.i));
        }, { signal: rSig });
      });

      const left = total - built.length;
      tray.innerHTML = '';
      if (done) {
        const doneLbl = document.createElement('span');
        doneLbl.className = 'build-tray-label';
        doneLbl.textContent = 'ALL DONE!';
        tray.appendChild(doneLbl);
      } else {
        for (let k = 0; k < left; k++) {
          const stickBtn = document.createElement('button');
          stickBtn.type = 'button';
          stickBtn.className = 'tray-stick';
          stickBtn.setAttribute('aria-label', `Place stick ${k + 1}`);
          stickBtn.innerHTML = '<span class="tray-stick-bar"></span>';
          stickBtn.addEventListener('click', () => {
            if (isClickSuppressed() || done) return;
            popElement(stickBtn);
            placeNextUnbuiltStick();
          }, { signal: rSig });
          attachGhostDrag({
            handle: stickBtn,
            canDrag: () => !done,
            createGhost: () => {
              const g = document.createElement('div');
              g.className = 'tray-stick-bar is-ghost-stick';
              return g;
            },
            getDropTargets: () => [{ el: stageBox, pad: 24 }],
            onDrop: (_x, _y, hit) => {
              if (hit) placeNextUnbuiltStick();
            },
            signal: rSig,
          });
          tray.appendChild(stickBtn);
        }
        const remLbl = document.createElement('span');
        remLbl.className = 'build-tray-label';
        remLbl.textContent = `${left} ${left === 1 ? 'STICK' : 'STICKS'} TO GO!`;
        tray.appendChild(remLbl);
      }
    };

    const runConfirm = () => {
      confirm = { type: 'side', upto: 0 };
      draw();
      const stepSide = () => {
        if (rSig.aborted || !confirm) return;
        if (confirm.upto < total) {
          confirm.upto++;
          audio.playNote(500 + confirm.upto * 50, 0.14, 0, 'triangle', 0.12);
          draw();
          window.setTimeout(stepSide, prefersReducedMotion() ? 220 : 480);
          return;
        }
        banner.textContent = `${total} SIDES!`;
        confirm = { type: 'corner', upto: 0 };
        window.setTimeout(stepCorner, prefersReducedMotion() ? 250 : 700);
      };
      const stepCorner = () => {
        if (rSig.aborted || !confirm) return;
        if (confirm.upto < SHAPE_DEFS[kind].corners) {
          confirm.upto++;
          audio.playNote(560 + confirm.upto * 55, 0.14, 0, 'sine', 0.12);
          draw();
          window.setTimeout(stepCorner, prefersReducedMotion() ? 220 : 480);
          return;
        }
        confirm = null;
        draw();
        banner.textContent = `${total} SIDES AND ${SHAPE_DEFS[kind].corners} CORNERS!`;
        clearBtn.hidden = true;
        nextBtn.hidden = false;
        audio.celebrateChime();
        burstElement(stageBox, 20);
        void audio.sayText(
          `Yay! A ${SHAPE_DEFS[kind].name} has ${total} sides and ${SHAPE_DEFS[kind].corners} corners!`,
          'happy',
          { id: `sh-sticks-win-${kind}` },
        );
      };
      window.setTimeout(stepSide, prefersReducedMotion() ? 180 : 600);
    };

    sidesPill.onclick = () => { preview = preview === 'side' ? null : 'side'; popElement(sidesPill); audio.happyChime(); draw(); };
    cornersPill.onclick = () => { preview = preview === 'corner' ? null : 'corner'; popElement(cornersPill); audio.happyChime(); draw(); };
    clearBtn.onclick = () => {
      popElement(clearBtn);
      audio.happyChime();
      built = Array.from({ length: prebuilt }, (_, i) => i);
      done = false;
      confirm = null;
      preview = null;
      clearBtn.hidden = false;
      nextBtn.hidden = true;
      banner.textContent = prebuilt ? `FINISH THE ${SHAPE_DEFS[kind].name.toUpperCase()}!` : `BUILD A ${SHAPE_DEFS[kind].name.toUpperCase()}!`;
      draw();
      void audio.sayText(`Build a ${SHAPE_DEFS[kind].name}!`, 'listening', {
        id: `sh-sticks-ask-${kind}`,
        bubbleText: `Build a ${SHAPE_DEFS[kind].name}! Tap the glowing lines to put sticks in!`,
        silentBubbleOnly: true,
      });
    };
    nextBtn.onclick = () => { popElement(nextBtn); startRound(); };

    draw();
    void audio.sayText(`Build a ${SHAPE_DEFS[kind].name}!`, 'listening', {
      id: `sh-sticks-ask-${kind}`,
      bubbleText: `Build a ${SHAPE_DEFS[kind].name}! Tap the glowing lines to put sticks in!`,
    });
  };

  startRound();
}

/* ================= 3. SHAPE PUZZLES (DRAG & SNAP — ZERO ROTATION CHORE) ================= */
function renderPuzzle(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('SHAPE PUZZLES!', 'grape', 'Drag each shape right into its spot!', signal));

  const box = document.createElement('div');
  box.className = 'space-panel puzzle-box';
  const actions = document.createElement('div');
  actions.className = 'action-row';
  const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
  actions.append(nextBtn);
  stage.append(box, actions);

  let roundCtrl: AbortController | null = null;
  let puzzleIdx = Math.floor(Math.random() * SHAPE_PUZZLES.length);

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const lvl = storage.levelOf('compose_shapes');
    const puzzle = SHAPE_PUZZLES[puzzleIdx % SHAPE_PUZZLES.length];
    puzzleIdx++;
    const blank = lvl >= 3 && !storage.guidesOn('compose_shapes');
    let recorded = false;
    let done = false;

    const pieces = puzzle.pieces.map((p) => ({
      ...p,
      slotX: p.slot[0],
      slotY: p.slot[1],
      x: p.start[0],
      y: p.start[1],
      placed: false,
    }));
    let selected: (typeof pieces)[number] | null = null;
    let activePiecePid: number | null = null;
    nextBtn.hidden = true;

    const pieceMarkup = (p: (typeof pieces)[number]) =>
      p.circle
        ? `<circle r="${p.circle}" fill="${p.fill}" stroke="#141B3D" stroke-width="7"/>`
        : `<polygon points="${ptsAttr(p.pts!)}" fill="${p.fill}" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>`;

    const slotMarkup = (p: (typeof pieces)[number]) => {
      const fill = blank ? '#141B3D' : p.fill;
      const fillOp = blank ? '0.45' : '0.2';
      const dash = blank ? '' : ' stroke-dasharray="12 9"';
      return p.circle
        ? `<circle r="${p.circle}" fill="${fill}" fill-opacity="${fillOp}" stroke="#FFF6E5" stroke-width="5"${dash}/>`
        : `<polygon points="${ptsAttr(p.pts!)}" fill="${fill}" fill-opacity="${fillOp}" stroke="#FFF6E5" stroke-width="5" stroke-linejoin="round"${dash}/>`;
    };

    const checkDone = () => {
      if (!pieces.every((p) => p.placed)) return;
      done = true;
      if (!recorded) { storage.recordSkill('compose_shapes', true); recorded = true; }
      nextBtn.hidden = false;
      audio.celebrateChime();
      burstElement(box, 22);
      void audio.sayText(`Yay! You built the ${puzzle.name}!`, 'happy', {
        id: `sh-puz-win-${puzzle.name}`,
      });
    };

    const snapPiece = (p: (typeof pieces)[number]) => {
      p.x = p.slotX;
      p.y = p.slotY;
      p.placed = true;
      if (selected === p) selected = null;
      audio.happyChime();
      if (pieces.every((x) => x.placed)) {
        checkDone();
      }
    };

    const trySnap = (p: (typeof pieces)[number]) => {
      const dist = Math.hypot(p.x - p.slotX, p.y - p.slotY);
      if (dist <= 76) {
        snapPiece(p);
        return;
      }
      const nearOther = pieces.some((o) => o !== p && Math.hypot(p.x - o.slotX, p.y - o.slotY) <= 54);
      if (nearOther && !recorded) {
        storage.recordSkill('compose_shapes', false);
        recorded = true;
      }
      // Always spring unplaced misses back to their start spot so loose pieces never obscure empty cutouts!
      p.x = p.start[0];
      p.y = p.start[1];
      wobbleElement(box);
      audio.tryChime();
      if (nearOther) {
        void audio.sayId('shapes.puzzleWrongHole', { silentBubbleOnly: true });
      }
    };

    const draw = () => {
      let svgHtml = '<svg viewBox="0 0 640 430" id="puzzle-board">';
      pieces.forEach((p) => {
        if (p.placed) return;
        svgHtml += `<g class="puzzle-slot${blank ? ' is-blank' : ''}${selected === p ? ' is-target' : ''}" data-slot="${p.id}" transform="translate(${p.slotX} ${p.slotY})" style="cursor:pointer">${slotMarkup(p)}</g>`;
      });
      pieces.forEach((p) => {
        svgHtml += `<g class="puzzle-piece${p.placed ? ' is-placed' : ''}${selected === p ? ' is-selected' : ''}" data-id="${p.id}" transform="translate(${p.x} ${p.y})">${pieceMarkup(p)}</g>`;
      });
      svgHtml += '</svg>';
      box.innerHTML = svgHtml;

      const board = box.querySelector<SVGSVGElement>('#puzzle-board')!;
      const toSvg = (ev: PointerEvent) => {
        const pt = board.createSVGPoint();
        pt.x = ev.clientX;
        pt.y = ev.clientY;
        const ctm = board.getScreenCTM();
        return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
      };

      board.querySelectorAll<SVGGElement>('.puzzle-slot').forEach((slotEl) => {
        slotEl.addEventListener('click', () => {
          if (done || !selected) return;
          const sid = slotEl.dataset.slot;
          if (selected.id === sid) {
            snapPiece(selected);
            draw();
          } else {
            wobbleElement(box);
            audio.tryChime();
            void audio.sayId('shapes.puzzleWrongHole', { silentBubbleOnly: true });
          }
        }, { signal: rSig });
      });

      board.querySelectorAll<SVGGElement>('.puzzle-piece').forEach((el) => {
        el.addEventListener('pointerdown', (ev: PointerEvent) => {
          const p = pieces.find((x) => x.id === el.dataset.id);
          if (!p || p.placed || done || activePiecePid !== null) return;
          ev.preventDefault();
          audio.ensureAudio();
          selected = p;
          activePiecePid = ev.pointerId;
          board.querySelectorAll('.puzzle-piece').forEach((g) => g.classList.toggle('is-selected', g === el));
          board.appendChild(el);
          const start = toSvg(ev);
          const offX = p.x - start.x;
          const offY = p.y - start.y;
          const pid = ev.pointerId;
          let moved = false;
          try { el.setPointerCapture(pid); } catch { /* ignore */ }

          const move = (e2: PointerEvent) => {
            if (e2.pointerId !== pid) return;
            e2.preventDefault();
            const pt = toSvg(e2);
            if (Math.hypot(pt.x - start.x, pt.y - start.y) > 4) moved = true;
            p.x = Math.max(58, Math.min(582, Math.round(pt.x + offX)));
            p.y = Math.max(58, Math.min(372, Math.round(pt.y + offY)));
            el.setAttribute('transform', `translate(${p.x} ${p.y})`);
          };
          const end = (e2: PointerEvent, cancelled: boolean) => {
            if (e2.pointerId !== pid) return;
            try { if (el.hasPointerCapture(pid)) el.releasePointerCapture(pid); } catch { /* ignore */ }
            activePiecePid = null;
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('pointercancel', onCancel);
            el.removeEventListener('lostpointercapture', onCancel);
            if (moved && !cancelled) trySnap(p);
            draw();
          };
          const onUp = (e2: PointerEvent) => end(e2, false);
          const onCancel = (e2: PointerEvent) => end(e2, true);
          el.addEventListener('pointermove', move, { signal: rSig });
          el.addEventListener('pointerup', onUp, { signal: rSig });
          el.addEventListener('pointercancel', onCancel, { signal: rSig });
          el.addEventListener('lostpointercapture', onCancel, { signal: rSig });
        }, { signal: rSig });
      });
    };

    nextBtn.onclick = () => { popElement(nextBtn); startRound(); };

    draw();
    void audio.sayText('Drag each shape into its matching spot!', 'listening', {
      id: 'sh-puzzle-intro',
      bubbleText: `Drag each piece into the ${puzzle.name}!`,
      silentBubbleOnly: !audio.shouldSpeakIntro('shapes.puzzle'),
    });
  };

  startRound();
}

/* ================= 4. ROLL OR STACK (60FPS KINEMATICS) + STAMP IT ================= */
function renderLab(stage: HTMLElement, startStamp: boolean, signal: AbortSignal): void {
  stage.appendChild(makeHead('ROLL OR STACK?', 'sky', 'Will it roll, stack, or slide?', signal));

  let isStamp = startStamp;
  let subCtrl: AbortController | null = null;

  const tabs = document.createElement('div'); tabs.className = 'subtabs';
  const tRoll = document.createElement('button'); tRoll.type = 'button'; tRoll.className = 'toy-pill toy-pill--sky subtab'; tRoll.textContent = 'ROLL OR STACK?';
  const tStamp = document.createElement('button'); tStamp.type = 'button'; tStamp.className = 'toy-pill toy-pill--coral subtab'; tStamp.textContent = 'STAMP IT!';
  tabs.append(tRoll, tStamp);

  const body = document.createElement('div');
  body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;';
  stage.append(tabs, body);

  let rollIdx = 0;
  const rollOrder: ReadonlyArray<'sphere' | 'cube' | 'cylinder' | 'cone'> = shuffle(['sphere', 'cube', 'cylinder', 'cone']);

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tRoll.classList.toggle('is-active', !isStamp);
    tStamp.classList.toggle('is-active', isStamp);
    body.innerHTML = '';

    if (!isStamp) {
      const kind = rollOrder[rollIdx % rollOrder.length];
      rollIdx++;
      const spec = ROLL_SOLIDS[kind];
      let done = false;
      let recorded = false;
      let rafId = 0;
      sSig.addEventListener('abort', () => { if (rafId) cancelAnimationFrame(rafId); }, { once: true });

      const labBox = document.createElement('div'); labBox.className = 'space-panel lab-stage';
      // Ramp geometry: high left (80, 128) sloping down right to flat floor at (380, 290) -> floor ends (600, 290)
      const RAMP_X0 = 80, RAMP_Y0 = 128, RAMP_X1 = 380, FLOOR_Y = 290;
      const dx = RAMP_X1 - RAMP_X0, dy = FLOOR_Y - RAMP_Y0;
      const rampLen = Math.hypot(dx, dy);
      const tx = dx / rampLen, ty = dy / rampLen; // unit tangent down ramp
      const nx = ty, ny = -tx; // outward normal pointing up-right perpendicular to ramp
      const rampDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      const radius = kind === 'sphere' ? 40 : kind === 'cylinder' ? 38 : 36;
      const baseH = kind === 'cone' ? 30 : 36;

      const startX = RAMP_X0 + tx * 46 + nx * baseH;
      const startY = RAMP_Y0 + ty * 46 + ny * baseH;
      const stackStartX = 486;
      const stackStartY = 86;

      const uprightStackCylinderSvg =
        `<rect x="-34" y="-36" width="68" height="72" rx="6" fill="${SHAPE_FILLS.grape}" stroke="#141B3D" stroke-width="6"/>` +
        `<rect x="-31" y="-8" width="62" height="16" fill="${SHAPE_FILLS.sunny}"/>` +
        `<line x1="-32" y1="-26" x2="32" y2="-26" stroke="${SHAPE_FILLS.mint}" stroke-width="6"/>`;

      const renderScene = (
        x: number,
        y: number,
        rotDeg: number,
        showStackBase = false,
        useUprightCylinder = false,
        coneRolling = false,
      ) => {
        const solidInner = useUprightCylinder && kind === 'cylinder' ? uprightStackCylinderSvg : rampSolidSVG(kind, coneRolling);
        const baseRect = showStackBase
          ? `<rect x="436" y="${FLOOR_Y - 62}" width="100" height="62" rx="8" fill="#4ECDC4" stroke="#141B3D" stroke-width="6"/>`
          : '';
        labBox.innerHTML =
          `<svg viewBox="0 0 640 340">` +
          // Floor line
          `<rect x="24" y="${FLOOR_Y}" width="592" height="28" rx="12" fill="#1F2A5C" stroke="#141B3D" stroke-width="6"/>` +
          // Candy space ramp (neutral starting stage — zero pre-choice base block or arrow spoiler!)
          `<polygon points="${RAMP_X0},${FLOOR_Y} ${RAMP_X0},${RAMP_Y0} ${RAMP_X1},${FLOOR_Y}" fill="#9B5DE5" stroke="#141B3D" stroke-width="6" stroke-linejoin="round"/>` +
          `<line x1="${RAMP_X0}" y1="${RAMP_Y0}" x2="${RAMP_X1}" y2="${FLOOR_Y}" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"/>` +
          baseRect +
          `<g id="phys-solid" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotDeg.toFixed(1)})">${solidInner}</g>` +
          `</svg>`;
      };

      const neutralRot = kind === 'cube' || kind === 'cone' ? rampDeg : 0;
      renderScene(startX, startY, neutralRot, false, false);

      const animatePhysics = (chosenAct: 'ROLL' | 'STACK' | 'SLIDE', onDone: () => void) => {
        const fast = prefersReducedMotion();
        const solidEl = () => labBox.querySelector<SVGGElement>('#phys-solid');
        let startTs = 0;

        if (chosenAct === 'STACK') {
          // Reveal teal base block only AFTER child chooses STACK, then drop cleanly on flat face!
          renderScene(stackStartX, stackStartY, 0, true, true);
          const restY = FLOOR_Y - 62 - 36;
          const dur = fast ? 260 : 880;
          const step = (ts: number) => {
            if (sSig.aborted) return;
            if (!startTs) startTs = ts;
            const t = Math.min(1, (ts - startTs) / dur);
            let y = restY;
            let sx = 1, sy = 1;
            if (t < 0.52) {
              const p = t / 0.52;
              y = stackStartY + (restY - stackStartY) * (p * p);
            } else if (t < 0.68) {
              const p = (t - 0.52) / 0.16;
              const sq = Math.sin(p * Math.PI);
              sx = 1 + sq * 0.16;
              sy = 1 - sq * 0.16;
              y = restY + sq * 5;
            } else if (t < 0.88) {
              const p = (t - 0.68) / 0.2;
              const hop = Math.sin(p * Math.PI);
              y = restY - hop * 18;
            }
            solidEl()?.setAttribute('transform', `translate(${stackStartX} ${y.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
            if (t < 1) rafId = requestAnimationFrame(step);
            else onDone();
          };
          rafId = requestAnimationFrame(step);
          return;
        }

        // Ramp -> flat floor rigid-body kinematics for ROLL or SLIDE!
        if (chosenAct === 'SLIDE' && kind === 'cylinder') {
          renderScene(startX, startY, rampDeg, false, true, false);
        } else if (chosenAct === 'ROLL' && kind === 'cone') {
          renderScene(startX, startY, 0, false, false, true);
        }
        const effBaseH = chosenAct === 'ROLL' && kind === 'cone' ? 36 : baseH;
        const sStart = 46;
        const sEndRamp = rampLen;
        const flatLen = 175;
        const accel = fast ? 1400 : 390; // px/s² down ramp
        let s = sStart;
        let v = 0;
        let last = 0;

        const step = (ts: number) => {
          if (sSig.aborted) return;
          if (!last) last = ts;
          const dt = Math.min(0.05, (ts - last) / 1000);
          last = ts;
          if (s < sEndRamp) {
            v += accel * dt;
            s += v * dt;
          } else {
            // Flat floor gentle friction deceleration
            const decel = chosenAct === 'ROLL' ? 95 : 280;
            v = Math.max(0, v - decel * dt);
            s += v * dt;
          }
          const maxS = sEndRamp + flatLen;
          if (s >= maxS || (s > sEndRamp + 20 && v <= 4)) {
            onDone();
            return;
          }
          let px: number, py: number, rotDeg: number;
          if (s <= sEndRamp) {
            px = RAMP_X0 + tx * s + nx * effBaseH;
            py = RAMP_Y0 + ty * s + ny * effBaseH;
            rotDeg = chosenAct === 'ROLL'
              ? (((s - sStart) / radius) * 180) / Math.PI
              : rampDeg;
          } else {
            const sf = s - sEndRamp;
            px = RAMP_X1 + sf;
            py = FLOOR_Y - effBaseH;
            rotDeg = chosenAct === 'ROLL'
              ? (((s - sStart) / radius) * 180) / Math.PI
              : 0;
          }
          solidEl()?.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${rotDeg.toFixed(1)})`);
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
      };

      const row = document.createElement('div'); row.className = 'action-row';
      const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });

      const choiceBtns: HTMLButtonElement[] = [];
      (['ROLL', 'STACK', 'SLIDE'] as const).forEach((act, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `toy-pill toy-pill--${['mint', 'sunny', 'grape'][i]} toy-pill--action`;
        b.textContent = act === 'ROLL' ? 'ROLL! ↻' : act === 'SLIDE' ? 'SLIDE! ➜' : 'STACK!';
        b.addEventListener('click', () => {
          if (done) return;
          audio.ensureAudio();
          const valid = spec.behaviours.includes(act);
          if (!valid) {
            wobbleElement(b);
            if (!recorded) { storage.recordSkill('shapes_3d_solid', false); recorded = true; }
            audio.tryChime();
            let tryClip = 'sh-roll-try-flat';
            let tryText = 'Flat faces stack and slide — try another button!';
            if (kind === 'sphere' && act === 'SLIDE') {
              tryClip = 'sh-roll-try-sphere-slide';
              tryText = 'A sphere has no flat face to slide on — try another button!';
            } else if (kind === 'sphere' && act === 'STACK') {
              tryClip = 'sh-roll-try-sphere-stack';
              tryText = 'A sphere is curved all over, so it can’t stack — try another button!';
            } else if (kind === 'cone' && act === 'STACK') {
              tryClip = 'sh-roll-try-cone-stack';
              tryText = 'Blocks can’t stack on a cone’s pointy top — try another button!';
            }
            void audio.sayText(tryText, 'try-again', { id: tryClip });
            return;
          }
          done = true;
          popElement(b);
          if (!recorded) { storage.recordSkill('shapes_3d_solid', true); recorded = true; }
          choiceBtns.forEach((x) => { x.disabled = true; });
          animatePhysics(act, () => {
            if (sSig.aborted) return;
            choiceBtns.forEach((x) => { x.hidden = true; });
            nextBtn.hidden = false;
            audio.celebrateChime();
            burstElement(labBox, 18);
            void audio.sayText(spec.why, 'happy', {
              id: `sh-why-${kind}`,
              bubbleText: `Yes! ${spec.why}`,
            });
          });
        }, { signal: sSig });
        row.appendChild(b);
        choiceBtns.push(b);
      });
      row.appendChild(nextBtn);
      body.append(labBox, row);
      void audio.sayText('Will it roll, stack, or slide?', 'thinking', {
        id: 'sh-roll-stack-slide',
        bubbleText: `Here’s a ${spec.name}! Will it roll, stack, or slide?`,
        silentBubbleOnly: !audio.shouldSpeakIntro('shapes.rollAsk'),
      });
    } else {
      // STAMP IT — clear 3-stage Dip on Ink Pad → Move & Press Straight Down → Lift to Reveal Footprint!
      const st = pick(STAMP_SOLIDS);
      let stamped = false;
      let recorded = false;
      let done = false;
      let animRaf = 0;
      sSig.addEventListener('abort', () => { if (animRaf) cancelAnimationFrame(animRaf); }, { once: true });

      const labBox = document.createElement('div'); labBox.className = 'space-panel lab-stage';
      const choices = document.createElement('div'); choices.className = 'action-row';
      const controls = document.createElement('div'); controls.className = 'action-row';
      const stampBtn = document.createElement('button'); stampBtn.type = 'button'; stampBtn.className = 'toy-pill toy-pill--coral toy-pill--action'; stampBtn.textContent = 'STAMP! ⬇';
      const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      controls.append(stampBtn, nextBtn);
      body.append(labBox, choices, controls);

      const markSvg =
        st.face === 'circle'
          ? `<circle r="48" fill="${st.colour}" stroke="#141B3D" stroke-width="6"/>`
          : st.face === 'square'
            ? `<rect x="-46" y="-46" width="92" height="92" rx="4" fill="${st.colour}" stroke="#141B3D" stroke-width="6"/>`
            : st.face === 'triangle'
              ? `<polygon points="0,-52 56,44 -56,44" fill="${st.colour}" stroke="#141B3D" stroke-width="6" stroke-linejoin="round"/>`
              : `<rect x="-74" y="-36" width="148" height="72" rx="4" fill="${st.colour}" stroke="#141B3D" stroke-width="6"/>`;

      const buildStampSvg = () =>
        `<svg viewBox="0 0 640 340">` +
        // Glowing Paint Pad (left)
        `<ellipse cx="145" cy="262" rx="86" ry="26" fill="${st.colour}" stroke="#141B3D" stroke-width="6"/>` +
        `<ellipse cx="145" cy="256" rx="70" ry="18" fill="rgba(255,246,229,0.28)"/>` +
        `<text x="145" y="314" text-anchor="middle" font-family="inherit" font-size="20" font-weight="800" fill="#FFF6E5">PAINT PAD</text>` +
        // Clean upright Cream Paper Sheet (right — zero skew distortion!)
        `<rect class="stamp-paper" x="332" y="148" width="244" height="168" rx="22"/>` +
        // Revealed exact 1:1 un-squashed 2D footprint centered on paper
        `<g id="stamp-mark" transform="translate(454 232)" opacity="0">${markSvg}</g>` +
        // Animated splash pulse ring
        `<circle id="stamp-ring" cx="454" cy="232" r="42" fill="none" stroke="${st.colour}" stroke-width="6" opacity="0"/>` +
        // Flat-bottomed 3D Solid Block (dip -> arc -> press -> lift clear above paper!)
        `<g id="stamp-solid" transform="translate(145 158)" style="cursor:grab">${stampSolidSVG(st.solid)}</g>` +
        `</svg>`;

      labBox.innerHTML = buildStampSvg();

      const solidEl = labBox.querySelector<SVGGElement>('#stamp-solid')!;
      const markEl = labBox.querySelector<SVGGElement>('#stamp-mark')!;
      const ringEl = labBox.querySelector<SVGCircleElement>('#stamp-ring')!;
      const paperEl = labBox.querySelector<SVGElement>('.stamp-paper');

      const showChoices = () => {
        audio.happyChime();
        void audio.sayId('shapes.stampAsk', { silentBubbleOnly: !audio.shouldSpeakIntro('shapes.stampAsk') });
        choices.innerHTML = '';
        const distractors = shuffle(CORE_SHAPES.filter((k) => k !== st.face)).slice(0, 2);
        let rightStampBtn: HTMLElement | null = null;
        shuffle([st.face, ...distractors]).forEach((k) => {
          const cBtn = makeShapeChoice(
            k,
            // Uniform ink-pad colour across all 3 choices — zero yellow colour spoiler!
            st.colour,
            (btn, picked) => {
              if (done) return;
              if (picked === st.face) {
                done = true;
                btn.classList.add('is-correct');
                if (!recorded) { storage.recordSkill('shapes_3d_solid', true); recorded = true; }
                audio.celebrateChime();
                burstElement(btn, 18);
                nextBtn.hidden = false;
                void audio.sayText(`Yes! Stamping a ${st.label} makes a ${st.face}!`, 'happy', {
                  id: `sh-stamp-win-${st.solid}`,
                  bubbleText: `Yes! Stamping a ${st.label} makes a ${st.face}!`,
                });
              } else {
                wobbleElement(btn);
                rightStampBtn?.classList.add('is-hint');
                if (!recorded) { storage.recordSkill('shapes_3d_solid', false); recorded = true; }
                audio.tryChime();
                void audio.sayId('shapes.stampTry', { silentBubbleOnly: true });
              }
            },
            sSig,
          );
          if (k === st.face) rightStampBtn = cBtn;
          choices.appendChild(cBtn);
        });
      };

      const doStamp = () => {
        if (stamped) return;
        stamped = true;
        stampBtn.hidden = true;
        const dur = prefersReducedMotion() ? 450 : 1950;
        let t0 = 0;
        let splashPlayed = false;

        const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
        const step = (ts: number) => {
          if (sSig.aborted) return;
          if (!t0) t0 = ts;
          const u = Math.min(1, (ts - t0) / dur);
          let x = 145, y = 158, sx = 1, sy = 1;
          if (u < 0.22) {
            // Stage 1: Dip flat bottom onto paint pad
            const p = Math.sin((u / 0.22) * Math.PI);
            y = lerp(158, 210, p);
            sx = 1 + p * 0.08;
            sy = 1 - p * 0.08;
          } else if (u < 0.48) {
            // Stage 2a: Arc smoothly over to the upright paper
            const p = (u - 0.22) / 0.26;
            const e = p * p * (3 - 2 * p);
            x = lerp(145, 454, e);
            y = lerp(158, 134, e) - Math.sin(p * Math.PI) * 34;
          } else if (u < 0.68) {
            // Stage 2b: Press straight down onto paper center!
            const p = (u - 0.48) / 0.2;
            const e = p * p;
            x = 454;
            y = lerp(134, 198, e);
            if (p > 0.78) {
              const sq = (p - 0.78) / 0.22;
              sx = 1 + sq * 0.12;
              sy = 1 - sq * 0.12;
            }
          } else if (u < 0.88) {
            // Stage 3: Lift straight up clear above paper revealing exact 1:1 painted footprint!
            if (!splashPlayed) {
              splashPlayed = true;
              audio.playNote(320, 0.14, 0, 'triangle', 0.16);
              markEl.setAttribute('opacity', '1');
            }
            const p = (u - 0.68) / 0.2;
            const e = 1 - (1 - p) * (1 - p);
            x = 454;
            y = lerp(198, 86, e);
            ringEl.setAttribute('opacity', String(Math.max(0, 1 - p)));
            ringEl.setAttribute('r', String(42 + p * 48));
          } else {
            // Rest clearly above paper so both flat-bottom solid & exact footprint stay visible!
            x = 454;
            y = 86;
            ringEl.setAttribute('opacity', '0');
          }
          solidEl.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
          if (u < 1) animRaf = requestAnimationFrame(step);
          else showChoices();
        };
        animRaf = requestAnimationFrame(step);
      };

      attachGhostDrag({
        handle: solidEl,
        canDrag: () => !stamped,
        createGhost: () => {
          const g = document.createElement('div');
          g.style.width = '140px'; g.style.height = '140px';
          g.innerHTML = `<svg viewBox="-105 -85 210 170">${stampSolidSVG(st.solid)}</svg>`;
          return g;
        },
        getDropTargets: () => (paperEl ? [{ el: paperEl, pad: 24 }] : [{ el: labBox, pad: 0 }]),
        onDrop: (x, _y, hit) => {
          const r = labBox.getBoundingClientRect();
          if (hit || x > r.left + r.width * 0.42) doStamp();
        },
        signal: sSig,
      });

      solidEl.addEventListener('click', () => { if (!isClickSuppressed()) doStamp(); }, { signal: sSig });
      paperEl?.addEventListener('click', () => doStamp(), { signal: sSig });
      stampBtn.addEventListener('click', () => { popElement(stampBtn); doStamp(); }, { signal: sSig });
      void audio.sayId('shapes.stampPrompt', { silentBubbleOnly: !audio.shouldSpeakIntro('shapes.stampPrompt') });
    }
  };

  tRoll.addEventListener('click', () => { isStamp = false; audio.happyChime(); runSub(); }, { signal });
  tStamp.addEventListener('click', () => { isStamp = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 5. MY SHAPE CITY ================= */
function renderCity(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('MY SHAPE CITY', 'sunny', 'Drag blocks onto the skyline — drag back to put away!', signal));

  // Clear legacy Wave 1 auto-seeded 3-stamp starter city if untouched
  const savedCity = storage.getShapeCity();
  if (
    savedCity.length === 3 &&
    savedCity[0].kind === 'house' && savedCity[0].x === 16 && savedCity[0].y === 60 &&
    savedCity[1].kind === 'tower' && savedCity[1].x === 44 && savedCity[1].y === 58 &&
    savedCity[2].kind === 'dome' && savedCity[2].x === 70 && savedCity[2].y === 62
  ) {
    storage.setShapeCity([]);
  }

  const canvas = document.createElement('div');
  canvas.className = 'space-panel city-canvas';
  const trayRow = document.createElement('div');
  trayRow.className = 'city-tray-row';
  const tray = document.createElement('div');
  tray.className = 'city-tray';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
  resetBtn.textContent = '↻ CLEAR';
  trayRow.append(tray, resetBtn);
  stage.append(canvas, trayRow);

  const POOL = 5;
  let picked: string | null = null;
  let clearArmed = false;
  let clearArmTimer = 0;
  let drawCtrl: AbortController | null = null;
  signal.addEventListener('abort', () => window.clearTimeout(clearArmTimer), { once: true });

  const disarmClear = () => {
    clearArmed = false;
    window.clearTimeout(clearArmTimer);
    resetBtn.textContent = '↻ CLEAR';
  };

  const stockOf = (id: string) =>
    Math.max(0, POOL - storage.getShapeCity().filter((p) => p.kind === id).length);

  const drawAll = () => {
    drawCtrl?.abort();
    drawCtrl = new AbortController();
    const dSig = AbortSignal.any([signal, drawCtrl.signal]);

    const placed = storage.getShapeCity();
    canvas.innerHTML = '';
    tray.innerHTML = '';

    const placeAt = (kind: string, cx: number, cy: number) => {
      disarmClear();
      if (stockOf(kind) <= 0) {
        const pieceName = CITY_PIECES.find((c) => c.id === kind)?.name ?? kind;
        picked = null;
        audio.tryChime();
        void audio.sayText(
          `No more ${pieceName} pieces left! Drag one back to the tray to put it away!`,
          'thinking',
          { silentBubbleOnly: true },
        );
        drawAll();
        return;
      }
      const r = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(86, ((cx - r.left) / r.width) * 100 - 6));
      const y = Math.max(0, Math.min(72, ((cy - r.top) / r.height) * 100 - 10));
      placed.push({ kind, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
      storage.setShapeCity(placed);
      picked = null;
      audio.happyChime();
      drawAll();
      burstElement((canvas.lastElementChild as HTMLElement | null) ?? canvas, 10);
    };

    if (!placed.length) {
      const empty = document.createElement('div');
      empty.className = 'city-empty';
      empty.textContent = 'Drag a piece here to build!';
      canvas.appendChild(empty);
    }

    placed.forEach((st, idx) => {
      const def = CITY_PIECES.find((c) => c.id === st.kind) ?? CITY_PIECES[0];
      const d = document.createElement('div');
      d.className = 'city-piece-placed';
      d.style.left = `${st.x}%`;
      d.style.top = `${st.y}%`;
      d.innerHTML = def.svg;

      let pid: number | null = null;
      let sx = 0, sy = 0;
      let moved = false;

      d.addEventListener('pointerdown', (ev: PointerEvent) => {
        if (pid !== null) return;
        ev.preventDefault();
        ev.stopPropagation();
        audio.ensureAudio();
        pid = ev.pointerId; sx = ev.clientX; sy = ev.clientY; moved = false;
        try { d.setPointerCapture(pid); } catch { /* ignore */ }
      }, { signal: dSig });

      d.addEventListener('pointermove', (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        ev.preventDefault();
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 12) moved = true;
        if (!moved) return;
        const r = canvas.getBoundingClientRect();
        st.x = Math.round(Math.max(0, Math.min(86, ((ev.clientX - r.left) / r.width) * 100 - 6)) * 10) / 10;
        st.y = Math.round(Math.max(0, Math.min(72, ((ev.clientY - r.top) / r.height) * 100 - 10)) * 10) / 10;
        d.style.left = `${st.x}%`;
        d.style.top = `${st.y}%`;
        const tr = tray.getBoundingClientRect();
        tray.classList.toggle('is-over', ev.clientX >= tr.left && ev.clientX <= tr.right && ev.clientY >= tr.top - 16 && ev.clientY <= tr.bottom + 16);
      }, { signal: dSig });

      const end = (ev: PointerEvent, cancelled: boolean) => {
        if (ev.pointerId !== pid) return;
        try { if (d.hasPointerCapture(ev.pointerId)) d.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
        pid = null;
        tray.classList.remove('is-over');
        if (cancelled) {
          storage.setShapeCity(placed);
          return;
        }
        const tr = tray.getBoundingClientRect();
        const overTray = ev.clientX >= tr.left && ev.clientX <= tr.right && ev.clientY >= tr.top - 16 && ev.clientY <= tr.bottom + 16;
        if (moved && overTray) {
          // Intentional drag back to tray puts the building piece away!
          placed.splice(idx, 1);
          storage.setShapeCity(placed);
          audio.happyChime();
          drawAll();
        } else if (!moved) {
          if (picked) {
            placeAt(picked, ev.clientX, ev.clientY);
          } else {
            // Non-destructive tap: joyful bounce + sparkle instead of deleting the child's building!
            popElement(d);
            burstElement(d, 10);
            audio.happyChime();
          }
        } else {
          storage.setShapeCity(placed);
        }
      };
      d.addEventListener('pointerup', (ev) => end(ev, false), { signal: dSig });
      d.addEventListener('pointercancel', (ev) => end(ev, true), { signal: dSig });
      d.addEventListener('lostpointercapture', (ev) => end(ev, true), { signal: dSig });
      canvas.appendChild(d);
    });

    CITY_PIECES.forEach((def) => {
      const stock = stockOf(def.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tray-piece${picked === def.id ? ' is-active' : ''}${stock <= 0 ? ' is-empty' : ''}`;
      b.innerHTML = `${def.svg}<span class="left">${stock}</span>`;
      b.addEventListener('click', () => {
        if (isClickSuppressed()) return;
        disarmClear();
        if (stock <= 0) {
          audio.tryChime();
          void audio.sayText(`No more ${def.name} pieces left!`, 'thinking', { silentBubbleOnly: true });
          return;
        }
        picked = picked === def.id ? null : def.id;
        popElement(b);
        audio.happyChime();
        drawAll();
      }, { signal: dSig });

      attachGhostDrag({
        handle: b,
        canDrag: () => stockOf(def.id) > 0,
        createGhost: () => {
          const g = document.createElement('div');
          g.style.width = '124px'; g.style.height = '124px';
          g.innerHTML = def.svg;
          return g;
        },
        getDropTargets: () => [{ el: canvas, pad: 12 }],
        onDrop: (x, y, hit) => { if (hit) placeAt(def.id, x, y); },
        signal: dSig,
      });
      tray.appendChild(b);
    });

    canvas.addEventListener('click', (ev) => {
      if (isClickSuppressed() || !picked) return;
      if ((ev.target as HTMLElement).closest('.city-piece-placed')) return;
      placeAt(picked, ev.clientX, ev.clientY);
    }, { signal: dSig });
  };

  resetBtn.addEventListener('click', () => {
    popElement(resetBtn);
    if (!storage.getShapeCity().length) {
      disarmClear();
      return;
    }
    if (!clearArmed) {
      clearArmed = true;
      resetBtn.textContent = 'TAP AGAIN TO CLEAR';
      audio.tryChime();
      window.clearTimeout(clearArmTimer);
      clearArmTimer = window.setTimeout(disarmClear, 3200);
      return;
    }
    disarmClear();
    audio.happyChime();
    storage.setShapeCity([]);
    drawAll();
  }, { signal });

  drawAll();
  void audio.sayId('shapes.cityHub', { silentBubbleOnly: !audio.shouldSpeakIntro('shapes.cityHub') });
}
