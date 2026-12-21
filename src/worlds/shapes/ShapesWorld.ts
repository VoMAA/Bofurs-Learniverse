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
import { getAsset, type AssetAccent } from '../../data/assets';
import {
  CITY_PIECES,
  ROLL_SOLIDS,
  SHAPE_DEFS,
  SHAPE_FILLS,
  SHAPE_PUZZLES,
  SPOT_PROMPTS,
  STAMP_SOLIDS,
  basePoints,
  faceSVG,
  ptsAttr,
  shapeSVG,
  solidSVG,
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
          { id: 'sticks', label: 'BUILD A SHAPE!', accent: 'mint', assetId: 'hub-shapes-sticks', previewSymbol: '⬡', onSelect: () => router.go('shapes', 'sticks') },
          { id: 'puzzle', label: 'SHAPE PUZZLES!', accent: 'grape', assetId: 'hub-shapes-puzzle', previewSymbol: '◆ ◇', onSelect: () => router.go('shapes', 'puzzle') },
          { id: 'lab', label: 'ROLL OR STACK?', accent: 'sky', assetId: 'hub-shapes-lab', previewSymbol: '● ◫', onSelect: () => router.go('shapes', 'lab') },
          { id: 'spotter', label: 'FIND THE SHAPE!', accent: 'coral', assetId: 'hub-shapes-spotter', previewSymbol: '◎', onSelect: () => router.go('shapes', 'spotter') },
          { id: 'city', label: 'MY SHAPE CITY', accent: 'sunny', assetId: 'hub-shapes-city', previewSymbol: '▲ ■', onSelect: () => router.go('shapes', 'city') },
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
    case 'detective': renderDetective(stage, param === 'corners' ? 'corners' : param === 'sort' ? 'sort' : 'sides', signal); break;
    case 'sticks': renderSticks(stage, signal); break;
    case 'puzzle': renderPuzzle(stage, signal); break;
    case 'lab': renderLab(stage, param === 'stamp', signal); break;
    case 'spotter': renderSpotter(stage, signal); break;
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

      binA.innerHTML = `<span class="bin-icon">${shapeSVG(byCorners ? 'triangle' : 'hexagon', byCorners ? SHAPE_FILLS.sunny : SHAPE_FILLS.mint)}</span><span class="toy-pill toy-pill--sky toy-pill--sm toy-pill--banner">${byCorners ? '3 CORNERS' : 'STRAIGHT SIDES'}</span><span class="bin-items"></span>`;
      binB.innerHTML = `<span class="bin-icon">${shapeSVG(byCorners ? 'square' : 'circle', byCorners ? SHAPE_FILLS.sky : SHAPE_FILLS.coral)}</span><span class="toy-pill toy-pill--grape toy-pill--sm toy-pill--banner">${byCorners ? '4 CORNERS' : 'CURVY SIDE'}</span><span class="bin-items"></span>`;
      layout.append(binA, pile, binB);

      const nextRow = document.createElement('div'); nextRow.className = 'action-row';
      const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);
      body.append(layout, nextRow);

      const items = shuffle<{ k: ShapeKind; bin: 'a' | 'b' }>(
        byCorners
          ? [
              { k: 'triangle', bin: 'a' }, { k: 'triangle', bin: 'a' }, { k: 'triangle', bin: 'a' },
              { k: 'square', bin: 'b' }, { k: 'rectangle', bin: 'b' }, { k: 'diamond', bin: 'b' },
            ]
          : [
              { k: 'triangle', bin: 'a' }, { k: 'square', bin: 'a' }, { k: 'hexagon', bin: 'a' },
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
            audio.sayId('shapes.sortWin');
          }
        } else {
          wobbleElement(chip);
          if (!recorded) { storage.recordSkill('attributes_sides_corners', false); recorded = true; }
          const d = SHAPE_DEFS[kind];
          audio.gentleTry(d.curved ? 'A circle is curvy all the way round!' : `A ${d.name} has ${d.corners} corners and ${d.straight} straight sides!`);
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
        chip.innerHTML = shapeSVG(item.k, pick(CANDY_FILLS), { rot: randInt(-24, 24) });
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
      audio.sayId(byCorners ? 'shapes.sortCorners' : 'shapes.sortCurvy');
      return;
    }

    // COUNT SIDES or COUNT CORNERS
    const lvl = Math.max(storage.levelOf('attributes_sides_corners'), storage.levelOf('shapes_2d_varied'));
    const pool: ShapeKind[] = mode === 'sides' ? ['triangle', 'square', 'rectangle', 'hexagon', 'circle'] : ['triangle', 'square', 'rectangle', 'hexagon'];
    const kind = pick(pool);
    const fill = pick(CANDY_FILLS);
    const rot = storage.guidesOn('attributes_sides_corners') || lvl === 1 ? 0 : lvl === 2 ? randInt(-35, 35) : randInt(-65, 65);
    const sx = lvl === 1 ? 1 : 0.8 + Math.random() * 0.4;
    const sy = lvl === 1 ? 1 : 0.8 + Math.random() * 0.4;
    const lean = lvl >= 3 ? pick(['', 'right', 'scalene'] as const) : '';

    const stageBox = document.createElement('div'); stageBox.className = 'space-panel det-stage';
    const banner = document.createElement('div'); banner.className = 'toy-pill toy-pill--sunny toy-pill--banner'; banner.style.alignSelf = 'center';
    const choices = document.createElement('div'); choices.className = 'action-row';
    const nextRow = document.createElement('div'); nextRow.className = 'action-row';
    const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
    nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
    nextRow.appendChild(nextBtn);
    body.append(stageBox, banner, choices, nextRow);

    let counted = 0;
    let recorded = false;
    let done = false;

    if (kind === 'circle') {
      stageBox.innerHTML = `<svg viewBox="0 0 200 200"><ellipse class="det-shape-main det-curve" cx="100" cy="100" rx="${72 * sx}" ry="${72 * sy}" fill="${fill}" style="cursor:pointer" transform="rotate(${rot} 100 100)"/>${faceSVG()}</svg>`;
      banner.textContent = 'TAP THE CURVY SIDE!';
      audio.sayId('shapes.detCircle');
      stageBox.querySelector('.det-curve')!.addEventListener('click', (ev) => {
        if (done) return;
        done = true;
        const el = ev.currentTarget as SVGElement;
        el.style.stroke = 'var(--sunny)';
        el.style.strokeWidth = '14';
        if (!recorded) { storage.recordSkill('attributes_sides_corners', true); storage.recordSkill('shapes_2d_varied', true); recorded = true; }
        banner.textContent = '0 STRAIGHT SIDES — IT’S A CIRCLE!';
        audio.celebrateChime();
        burstElement(stageBox, 18);
        nextBtn.hidden = false;
        audio.sayId('shapes.detCircleWin');
      }, { signal: sSig });
      return;
    }

    const pts = xformPoints(basePoints(kind, lean), rot, sx, sy);
    let svgHtml = `<svg viewBox="0 0 200 200"><polygon class="det-shape-main" points="${ptsAttr(pts)}" fill="${fill}"/>${faceSVG()}`;
    if (mode === 'sides') {
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length];
        svgHtml += `<line class="det-edge" data-i="${i}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
      });
    } else {
      pts.forEach((p, i) => {
        svgHtml += `<circle class="det-corner-hit" data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="24"/><circle class="det-corner-dot" data-dot="${i}" cx="${p[0]}" cy="${p[1]}" r="12" style="display:none"/>`;
      });
    }
    svgHtml += '</svg>';
    stageBox.innerHTML = svgHtml;
    banner.textContent = mode === 'sides' ? 'TAP EACH SIDE!' : 'TAP EACH CORNER!';
    audio.sayId(mode === 'sides' ? 'shapes.detSides' : 'shapes.detCorners');

    stageBox.querySelectorAll<SVGElement>(mode === 'sides' ? '.det-edge' : '.det-corner-hit').forEach((el) => {
      el.addEventListener('click', () => {
        if (done || el.dataset.done === '1') return;
        el.dataset.done = '1';
        if (mode === 'sides') el.classList.add('is-lit');
        else {
          const dot = stageBox.querySelector<SVGElement>(`[data-dot="${el.dataset.i}"]`);
          if (dot) dot.style.display = '';
        }
        counted++;
        popElement(stageBox);
        audio.playNote(460 + counted * 52, 0.14, 0, 'triangle', 0.12);
        audio.sayText(`${counted}!`, 'listening');
        if (counted >= pts.length) {
          const d = SHAPE_DEFS[kind];
          const said = mode === 'sides' ? d.straight : d.corners;
          banner.textContent = `${said} ${mode === 'sides' ? 'SIDES' : 'CORNERS'}! WHAT SHAPE IS IT?`;
          audio.sayText(`You counted ${said}! What shape is it?`, 'thinking');
          const others = shuffle((Object.keys(SHAPE_DEFS) as ShapeKind[]).filter((k) => k !== kind && k !== 'trapezoid')).slice(0, 2);
          shuffle([kind, ...others]).forEach((k) => {
            choices.appendChild(
              makeShapeChoice(
                k,
                k === kind ? fill : pick(CANDY_FILLS),
                (btn, picked) => {
                  if (done) return;
                  if (picked === kind) {
                    done = true;
                    btn.classList.add('is-correct');
                    if (!recorded) { storage.recordSkill('attributes_sides_corners', true); storage.recordSkill('shapes_2d_varied', true); recorded = true; }
                    banner.textContent = `${d.straight} SIDES, ${d.corners} CORNERS — ${d.name.toUpperCase()}!`;
                    audio.celebrateChime();
                    burstElement(btn, 18);
                    nextBtn.hidden = false;
                    audio.sayText(`${d.straight} straight sides and ${d.corners} corners — it’s a ${d.name}!`, 'happy');
                  } else {
                    wobbleElement(btn);
                    if (!recorded) { storage.recordSkill('attributes_sides_corners', false); storage.recordSkill('shapes_2d_varied', false); recorded = true; }
                    audio.gentleTry(`That’s a ${SHAPE_DEFS[picked].name}. Look closely — this shape has ${said}!`);
                  }
                },
                sSig,
              ),
            );
          });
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

  const tray = document.createElement('div'); tray.className = 'build-tray';
  const actions = document.createElement('div'); actions.className = 'action-row';
  const clearBtn = document.createElement('button'); clearBtn.type = 'button'; clearBtn.className = 'toy-pill toy-pill--coral toy-pill--action'; clearBtn.textContent = '↻ START AGAIN';
  const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--sunny toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
  actions.append(clearBtn, nextBtn);
  stage.append(stageBox, banner, recapRow, tray, actions);

  let roundCtrl: AbortController | null = null;

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const lvl = storage.levelOf('compose_shapes');
    const kind = pick<ShapeKind>(lvl >= 2 ? ['triangle', 'square', 'rectangle', 'hexagon'] : ['triangle', 'square']);
    const pts = basePoints(kind);
    const total = pts.length;
    const prebuilt = lvl >= 2 && total >= 4 && Math.random() < 0.5 ? randInt(1, total - 2) : 0;
    const fill = pick(CANDY_FILLS);

    let built = Array.from({ length: prebuilt }, (_, i) => i);
    let done = false;
    let recorded = false;
    let preview: 'side' | 'corner' | null = null;
    let confirm: { type: 'side' | 'corner'; upto: number } | null = null;

    nextBtn.hidden = true;
    recapRow.hidden = true;
    banner.textContent = prebuilt ? `FINISH THE ${SHAPE_DEFS[kind].name.toUpperCase()}!` : `BUILD A ${SHAPE_DEFS[kind].name.toUpperCase()}!`;

    const draw = () => {
      recapRow.hidden = !done;
      if (done) {
        sidesPill.textContent = `▬ ${total} SIDES`;
        cornersPill.textContent = `● ${SHAPE_DEFS[kind].corners} CORNERS`;
      }
      let svg = '<svg viewBox="0 0 200 200">';
      if (done) {
        svg += `<polygon points="${ptsAttr(pts)}" fill="${fill}" stroke="#141B3D" stroke-width="6" stroke-linejoin="round"/><g transform="translate(100 106) scale(0.58) translate(-100 -100)">${faceSVG()}</g>`;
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
          if (done) return;
          const idx = Number(el.dataset.i);
          if (built.includes(idx)) return;
          built.push(idx);
          audio.playNote(460 + built.length * 55, 0.16, 0, 'triangle', 0.12);
          if (built.length >= total) {
            done = true;
            if (!recorded) { storage.recordSkill('compose_shapes', true); recorded = true; }
            banner.textContent = `YOU BUILT A ${SHAPE_DEFS[kind].name.toUpperCase()}!`;
            audio.sayText(`Woof-hoo! You built a ${SHAPE_DEFS[kind].name}!`, 'happy');
            runConfirm();
          } else {
            draw();
            popElement(stageBox);
          }
        }, { signal: rSig });
      });

      const left = total - built.length;
      tray.innerHTML = done
        ? '<span class="build-tray-label">ALL DONE!</span>'
        : `${'<span class="tray-stick"></span>'.repeat(left)}<span class="build-tray-label">${left} ${left === 1 ? 'STICK' : 'STICKS'} TO GO!</span>`;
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
        nextBtn.hidden = false;
        audio.celebrateChime();
        burstElement(stageBox, 20);
        audio.sayText(`A ${SHAPE_DEFS[kind].name} has ${total} sides and ${SHAPE_DEFS[kind].corners} corners!`, 'happy');
      };
      window.setTimeout(stepSide, prefersReducedMotion() ? 180 : 600);
    };

    sidesPill.onclick = () => { preview = preview === 'side' ? null : 'side'; popElement(sidesPill); audio.happyChime(); draw(); };
    cornersPill.onclick = () => { preview = preview === 'corner' ? null : 'corner'; popElement(cornersPill); audio.happyChime(); draw(); };
    clearBtn.onclick = () => { popElement(clearBtn); built = Array.from({ length: prebuilt }, (_, i) => i); done = false; confirm = null; preview = null; nextBtn.hidden = true; draw(); };
    nextBtn.onclick = () => { popElement(nextBtn); startRound(); };

    draw();
    audio.sayText(`Build a ${SHAPE_DEFS[kind].name}! Tap the glowing lines to put sticks in!`, 'listening');
  };

  startRound();
}

/* ================= 3. SHAPE PUZZLES (TANGRAM + 45° ROTATE) ================= */
function angleDiff(a: number, b: number, sym: number): number {
  const d = Math.abs((((a - b) % sym) + sym) % sym);
  return Math.min(d, sym - d);
}

function renderPuzzle(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('SHAPE PUZZLES!', 'grape', 'Drag the pieces into the picture!', signal));

  const box = document.createElement('div');
  box.className = 'space-panel puzzle-box';
  const actions = document.createElement('div');
  actions.className = 'action-row';
  const rotateBtn = document.createElement('button'); rotateBtn.type = 'button'; rotateBtn.className = 'toy-pill toy-pill--sunny toy-pill--action'; rotateBtn.textContent = '↻ TURN IT!';
  const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
  actions.append(rotateBtn, nextBtn);
  stage.append(box, actions);

  let roundCtrl: AbortController | null = null;

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const lvl = storage.levelOf('compose_shapes');
    const puzzle = lvl >= 3 ? SHAPE_PUZZLES[2] : pick(SHAPE_PUZZLES.slice(0, 2));
    const blank = lvl >= 2 && !storage.guidesOn('compose_shapes');
    let recorded = false;
    let done = false;

    const pieces = puzzle.pieces.map((p) => ({
      ...p,
      slotX: p.slot[0],
      slotY: p.slot[1],
      slotRot: p.rot,
      x: p.start[0],
      y: p.start[1],
      rot: p.srot,
      placed: false,
    }));
    let selected: (typeof pieces)[number] | null = null;
    let activePiecePid: number | null = null;
    nextBtn.hidden = true;

    const pieceMarkup = (p: (typeof pieces)[number]) =>
      p.circle
        ? `<circle r="${p.circle}" fill="${p.fill}" stroke="#141B3D" stroke-width="7"/>`
        : `<polygon points="${ptsAttr(p.pts!)}" fill="${p.fill}" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/>`;

    const checkDone = () => {
      if (!pieces.every((p) => p.placed)) return;
      done = true;
      if (!recorded) { storage.recordSkill('compose_shapes', true); recorded = true; }
      nextBtn.hidden = false;
      audio.celebrateChime();
      burstElement(box, 22);
      audio.sayText(`Woof-hoo! You built the ${puzzle.name}!`, 'happy');
    };

    const trySnap = (p: (typeof pieces)[number]) => {
      const dist = Math.hypot(p.x - p.slotX, p.y - p.slotY);
      const sym = p.circle ? 360 : p.id === 'base' || p.id === 'body' ? 90 : p.id === 'door' ? 180 : 360;
      const ad = p.circle ? 0 : angleDiff(p.rot, p.slotRot, sym);
      // Generous touch-normalized magnetic snap (44 SVG units & 24 deg)
      if (dist <= 44 && ad <= 24) {
        p.x = p.slotX; p.y = p.slotY; p.rot = p.slotRot; p.placed = true;
        audio.happyChime();
        audio.sayId('shapes.puzzleFits');
        checkDone();
        return;
      }
      const nearOther = pieces.some((o) => o !== p && Math.hypot(p.x - o.slotX, p.y - o.slotY) <= 36);
      if (nearOther) {
        if (!recorded) { storage.recordSkill('compose_shapes', false); recorded = true; }
        audio.tryChime();
        audio.sayId('shapes.puzzleWrongHole');
      } else if (dist <= 74 && ad > 24) {
        audio.sayId('shapes.puzzleTurnHint');
      }
    };

    const draw = () => {
      let svgHtml = '<svg viewBox="0 0 640 430" id="puzzle-board">';
      pieces.forEach((p) => {
        svgHtml += `<g class="puzzle-slot${blank ? ' is-blank' : ''}" transform="translate(${p.slotX} ${p.slotY}) rotate(${p.slotRot})">${pieceMarkup(p)}</g>`;
      });
      pieces.forEach((p) => {
        svgHtml += `<g class="puzzle-piece${p.placed ? ' is-placed' : ''}${selected === p ? ' is-selected' : ''}" data-id="${p.id}" transform="translate(${p.x} ${p.y}) rotate(${p.rot})">${pieceMarkup(p)}</g>`;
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

      board.querySelectorAll<SVGGElement>('.puzzle-piece').forEach((el) => {
        el.addEventListener('pointerdown', (ev: PointerEvent) => {
          const p = pieces.find((x) => x.id === el.dataset.id);
          if (!p || p.placed || done || activePiecePid !== null) return;
          ev.preventDefault();
          audio.ensureAudio();
          selected = p;
          activePiecePid = ev.pointerId;
          board.querySelectorAll('.puzzle-piece').forEach((g) => g.classList.toggle('is-selected', g === el));
          board.appendChild(el); // bring dragged piece to front
          const start = toSvg(ev);
          const offX = p.x - start.x;
          const offY = p.y - start.y;
          const pid = ev.pointerId;
          let moved = false;
          try { el.setPointerCapture(pid); } catch { /* ignore */ }

          const move = (e2: PointerEvent) => {
            if (e2.pointerId !== pid) return;
            e2.preventDefault();
            moved = true;
            const pt = toSvg(e2);
            // Clamp inside SVG board with safe margin so rotated corners never clip off-screen
            p.x = Math.max(58, Math.min(582, Math.round(pt.x + offX)));
            p.y = Math.max(58, Math.min(372, Math.round(pt.y + offY)));
            el.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.rot})`);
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

    rotateBtn.onclick = () => {
      if (!selected || selected.placed) { audio.sayId('shapes.puzzlePickFirst'); return; }
      popElement(rotateBtn);
      selected.rot = (selected.rot + 45) % 360;
      audio.playNote(560, 0.12, 0, 'triangle', 0.12);
      trySnap(selected);
      draw();
    };
    nextBtn.onclick = () => { popElement(nextBtn); startRound(); };

    draw();
    audio.sayText(`Drag the pieces to build the ${puzzle.name}! Tap Turn It to spin a piece!`, 'listening');
  };

  startRound();
}

/* ================= 4. ROLL OR STACK + STAMP IT ================= */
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

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tRoll.classList.toggle('is-active', !isStamp);
    tStamp.classList.toggle('is-active', isStamp);
    body.innerHTML = '';

    if (!isStamp) {
      const kind = pick(['sphere', 'cube', 'cylinder', 'cone'] as const);
      const spec = ROLL_SOLIDS[kind];
      let done = false;

      const labBox = document.createElement('div'); labBox.className = 'space-panel lab-stage';
      const drawRoll = (anim: boolean) => {
        labBox.innerHTML = `<svg viewBox="0 0 640 360"><polygon points="90,290 560,290 560,170" fill="#4EA8FF" stroke="#141B3D" stroke-width="7" stroke-linejoin="round"/><rect x="470" y="238" width="90" height="52" fill="#4ECDC4" stroke="#141B3D" stroke-width="6"/><g transform="translate(200 190)"><g id="roll-solid" class="lab-moving"><g id="roll-spin">${solidSVG(kind)}</g></g></g></svg>`;
        if (anim) {
          requestAnimationFrame(() => {
            const g = labBox.querySelector<SVGGElement>('#roll-solid')!;
            const spin = labBox.querySelector<SVGGElement>('#roll-spin')!;
            if (spec.behaviour === 'ROLL') { g.style.transform = 'translate(215px, 58px)'; spin.style.transition = 'transform 1.05s ease'; spin.style.transform = 'rotate(260deg)'; }
            else if (spec.behaviour === 'SLIDE') { g.style.transform = 'translate(215px, 58px)'; }
            else { g.style.transform = 'translate(315px, -24px)'; }
          });
        }
      };

      const row = document.createElement('div'); row.className = 'action-row';
      const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });

      const choiceBtns: HTMLButtonElement[] = [];
      (['ROLL', 'STACK', 'SLIDE'] as const).forEach((act, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `toy-pill toy-pill--${['mint', 'sunny', 'grape'][i]} toy-pill--action`;
        b.textContent = act === 'ROLL' ? 'ROLL! ↻' : act === 'SLIDE' ? 'SLIDE! ➜' : 'STACK!';
        b.addEventListener('click', () => {
          if (done) return;
          done = true;
          popElement(b);
          const right = act === spec.behaviour;
          storage.recordSkill('shapes_3d_solid', right);
          drawRoll(true);
          window.setTimeout(() => {
            if (sSig.aborted) return;
            choiceBtns.forEach((x) => { x.hidden = true; });
            nextBtn.hidden = false;
            if (right) { audio.celebrateChime(); burstElement(b, 18); }
            audio.sayText(`${right ? 'You guessed it! ' : 'Watch! '}${spec.why}`, right ? 'happy' : 'thinking');
          }, prefersReducedMotion() ? 300 : 1150);
        }, { signal: sSig });
        row.appendChild(b);
        choiceBtns.push(b);
      });
      row.appendChild(nextBtn);
      body.append(labBox, row);
      drawRoll(false);
      audio.sayText(`Here’s a ${spec.name}! Will it roll, stack, or slide?`, 'thinking');
    } else {
      // STAMP IT
      const st = pick(STAMP_SOLIDS);
      let stamped = false;
      let recorded = false;
      let done = false;

      const labBox = document.createElement('div'); labBox.className = 'space-panel lab-stage';
      const choices = document.createElement('div'); choices.className = 'action-row';
      const controls = document.createElement('div'); controls.className = 'action-row';
      const stampBtn = document.createElement('button'); stampBtn.type = 'button'; stampBtn.className = 'toy-pill toy-pill--coral toy-pill--action'; stampBtn.textContent = 'STAMP! ⬇';
      const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      controls.append(stampBtn, nextBtn);
      body.append(labBox, choices, controls);

      const drawStamp = (revealed: boolean) => {
        const mark =
          st.face === 'circle'
            ? `<circle r="62" fill="${st.colour}" stroke="#141B3D" stroke-width="7"/>`
            : st.face === 'square'
              ? `<rect x="-62" y="-62" width="124" height="124" fill="${st.colour}" stroke="#141B3D" stroke-width="7"/>`
              : `<rect x="-84" y="-48" width="168" height="96" fill="${st.colour}" stroke="#141B3D" stroke-width="7"/>`;
        labBox.innerHTML = `<svg viewBox="0 0 640 360"><rect class="stamp-paper" x="330" y="70" width="250" height="230" rx="18"/>${revealed ? `<g transform="translate(455 185)">${mark}</g>` : ''}<g transform="translate(150 165)"><g id="stamp-solid" class="lab-moving" style="cursor:grab">${solidSVG(st.solid)}</g></g></svg>`;
        if (!revealed) {
          const solidEl = labBox.querySelector<SVGElement>('#stamp-solid');
          const paperEl = labBox.querySelector<SVGElement>('.stamp-paper');
          if (solidEl) {
            attachGhostDrag({
              handle: solidEl,
              canDrag: () => !stamped,
              createGhost: () => {
                const g = document.createElement('div');
                g.style.width = '140px'; g.style.height = '140px';
                g.innerHTML = `<svg viewBox="-95 -95 190 190">${solidSVG(st.solid)}</svg>`;
                return g;
              },
              getDropTargets: () => (paperEl ? [{ el: paperEl, pad: 24 }] : [{ el: labBox, pad: 0 }]),
              onDrop: (x, _y, hit) => {
                const r = labBox.getBoundingClientRect();
                if (hit || x > r.left + r.width * 0.42) doStamp();
              },
              signal: sSig,
            });
          }
        }
      };

      const doStamp = () => {
        if (stamped) return;
        stamped = true;
        stampBtn.hidden = true;
        const g = labBox.querySelector<SVGGElement>('#stamp-solid');
        if (g) g.style.transform = 'translate(305px, 20px)';
        window.setTimeout(() => {
          if (sSig.aborted) return;
          drawStamp(true);
          audio.happyChime();
          audio.sayId('shapes.stampAsk');
          choices.innerHTML = '';
          shuffle(['circle', 'square', 'rectangle'] as const).forEach((k) => {
            choices.appendChild(
              makeShapeChoice(
                k,
                k === st.face ? SHAPE_FILLS.sunny : SHAPE_FILLS.sky,
                (btn, picked) => {
                  if (done) return;
                  if (picked === st.face) {
                    done = true;
                    btn.classList.add('is-correct');
                    if (!recorded) { storage.recordSkill('shapes_3d_solid', true); recorded = true; }
                    audio.celebrateChime();
                    burstElement(btn, 18);
                    nextBtn.hidden = false;
                    audio.sayText(`Yes! Stamping it makes a ${st.face}!`, 'happy');
                  } else {
                    wobbleElement(btn);
                    if (!recorded) { storage.recordSkill('shapes_3d_solid', false); recorded = true; }
                    audio.tryChime();
                    audio.sayId('shapes.stampTry');
                  }
                },
                sSig,
              ),
            );
          });
        }, prefersReducedMotion() ? 240 : 620);
      };

      stampBtn.addEventListener('click', () => { popElement(stampBtn); doStamp(); }, { signal: sSig });
      drawStamp(false);
      audio.sayId('shapes.stampPrompt');
    }
  };

  tRoll.addEventListener('click', () => { isStamp = false; audio.happyChime(); runSub(); }, { signal });
  tStamp.addEventListener('click', () => { isStamp = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 5. FIND THE SHAPE (SPATIAL SPOTTER) ================= */
function renderSpotter(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('FIND THE SHAPE!', 'coral', 'Listen carefully and find the shape!', signal));

  const scene = document.createElement('div');
  scene.className = 'space-panel spot-scene';
  const nextRow = document.createElement('div'); nextRow.className = 'action-row';
  const nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
  nextRow.appendChild(nextBtn);
  stage.append(scene, nextRow);

  const items = [
    { id: 'sun', label: 'circle', x: 25, y: 6, w: 88, html: shapeSVG('circle', SHAPE_FILLS.sunny, { face: true }) },
    { id: 'moon', label: 'circle', x: 85, y: 6, w: 90, html: `<img src="${getAsset('home-moon').path}" alt="">` },
    { id: 'star', label: 'star', x: 64, y: 8, w: 76, html: '<svg viewBox="0 0 200 200"><polygon points="100,18 124,76 186,80 138,120 154,182 100,148 46,182 62,120 14,80 76,76" fill="#FFC93C" stroke="#141B3D" stroke-width="8" stroke-linejoin="round"/></svg>' },
    { id: 'rocket', label: 'rocket', x: 25, y: 34, w: 104, html: `<img src="${getAsset('home-rocket').path}" alt="">` },
    { id: 'bofur', label: 'Bofur', x: 13, y: 58, w: 96, html: `<img src="${getAsset('bofur-astronaut').path}" alt="">` },
    { id: 'roof', label: 'triangle', x: 63, y: 22, w: 126, html: shapeSVG('triangle', SHAPE_FILLS.coral) },
    { id: 'house', label: 'square', x: 63, y: 45, w: 118, html: shapeSVG('square', SHAPE_FILLS.sky) },
    { id: 'door', label: 'rectangle', x: 63, y: 58, w: 48, html: shapeSVG('rectangle', SHAPE_FILLS.grape, { sy: 1.35 }) },
    { id: 'ball', label: 'circle', x: 27, y: 70, w: 74, html: shapeSVG('circle', SHAPE_FILLS.coral, { face: true }) },
    { id: 'planet', label: 'circle', x: 86, y: 50, w: 108, html: `<img src="${getAsset('planet-counting').path}" alt="">` },
    { id: 'box', label: 'square', x: 42, y: 47, w: 76, html: shapeSVG('square', SHAPE_FILLS.mint) },
  ];

  const startRound = () => {
    const prompt = pick(SPOT_PROMPTS);
    let recorded = false;
    let done = false;
    nextBtn.hidden = true;
    scene.innerHTML = '<span class="scene-ground" aria-hidden="true"></span>';

    items.forEach((item) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `spot-scene-item${item.id === 'door' ? ' spot-scene-item--door' : ''}`;
      b.dataset.id = item.id;
      b.style.left = `${item.x}%`;
      b.style.top = `${item.y}%`;
      b.style.width = `${item.w}px`;
      b.style.height = `${item.w}px`;
      b.style.transform = 'translateX(-50%)';
      if (item.id === 'roof') b.style.zIndex = '2';
      if (item.id === 'door') b.style.zIndex = '3';
      b.setAttribute('aria-label', item.label);
      b.innerHTML = item.html;
      b.addEventListener('click', () => {
        if (done) return;
        if (item.id === prompt.target) {
          done = true;
          b.classList.add('is-found');
          if (!recorded) { storage.recordSkill('spatial_positions', true); recorded = true; }
          audio.celebrateChime();
          burstElement(b, 18);
          nextBtn.hidden = false;
          audio.sayId('shapes.spotWin');
        } else {
          wobbleElement(b);
          if (!recorded) { storage.recordSkill('spatial_positions', false); recorded = true; }
          audio.gentleTry(`That’s the ${item.label}. ${prompt.say}`);
          const targetEl = scene.querySelector<HTMLElement>(`[data-id="${prompt.target}"]`);
          if (targetEl) { targetEl.classList.remove('is-hint'); void targetEl.offsetWidth; targetEl.classList.add('is-hint'); }
        }
      }, { signal });
      scene.appendChild(b);
    });
    audio.sayText(prompt.say, 'listening');
  };

  nextBtn.addEventListener('click', () => { popElement(nextBtn); startRound(); }, { signal });
  startRound();
}

/* ================= 6. MY SHAPE CITY ================= */
function renderCity(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('MY SHAPE CITY', 'sunny', 'Drag blocks onto the skyline to build your Shape City!', signal));

  const canvas = document.createElement('div');
  canvas.className = 'space-panel city-canvas';
  const tray = document.createElement('div');
  tray.className = 'city-tray';
  stage.append(canvas, tray);

  const POOL = 5;
  let picked: string | null = null;
  let drawCtrl: AbortController | null = null;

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
      if (stockOf(kind) <= 0) {
        const pieceName = CITY_PIECES.find((c) => c.id === kind)?.name ?? kind;
        picked = null;
        audio.gentleTry(`No more ${pieceName} pieces left! Tap one on the city to put it back!`);
        drawAll();
        return;
      }
      const r = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(88, ((cx - r.left) / r.width) * 100 - 4));
      const y = Math.max(0, Math.min(76, ((cy - r.top) / r.height) * 100 - 8));
      placed.push({ kind, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
      storage.setShapeCity(placed);
      picked = null;
      audio.happyChime();
      burstElement(canvas, 10);
      audio.sayId('shapes.cityPlaced');
      drawAll();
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
        pid = ev.pointerId; sx = ev.clientX; sy = ev.clientY; moved = false;
        try { d.setPointerCapture(pid); } catch { /* ignore */ }
      }, { signal: dSig });

      d.addEventListener('pointermove', (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        ev.preventDefault();
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 12) moved = true;
        if (!moved) return;
        const r = canvas.getBoundingClientRect();
        st.x = Math.round(Math.max(0, Math.min(88, ((ev.clientX - r.left) / r.width) * 100 - 4)) * 10) / 10;
        st.y = Math.round(Math.max(0, Math.min(76, ((ev.clientY - r.top) / r.height) * 100 - 8)) * 10) / 10;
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
        if (!moved || overTray) {
          placed.splice(idx, 1);
          storage.setShapeCity(placed);
          audio.happyChime();
          audio.sayId('shapes.cityReturned');
          drawAll();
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
        if (stock <= 0) { audio.gentleTry(`No more ${def.name} pieces left!`); return; }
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
          g.style.width = '98px'; g.style.height = '98px';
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

  drawAll();
  audio.sayId('shapes.cityHub');
}
