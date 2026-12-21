/**
 * Colours World — Painterly RYB Mixing, Musical Rainbow, 24-Picture Draw &
 * Colour Studio (with drag-swatch-to-fill & parental-gated save), and RGB Lab.
 */
import { Capacitor } from '@capacitor/core';
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, popElement, prefersReducedMotion, spawnBurst } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { pick } from '../../core/utils';
import {
  COLOUR_TEMPLATES,
  DRAW_PALETTE,
  PAINTS,
  RAINBOW_BANDS,
  RGB_PRESETS,
  RGB_TARGETS,
  hexToRgb,
  mixPaints,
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

/* ================= 1. MIX PAINTS (RYB) ================= */
function renderMix(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('MIX COLOURS!', 'coral', 'Pick two or three paints to mix in the bowl!', signal));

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
  actions.append(clearBtn, surpriseBtn);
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
  resultPill.textContent = 'PICK PAINTS!';
  bowlWrap.append(slotsEl, bowlStage, resultPill);

  layout.append(tray, bowlWrap);
  stage.appendChild(layout);

  let chosen: PaintPigment[] = [];
  const paintBtns: HTMLButtonElement[] = [];

  const updateView = (announce: boolean) => {
    paintBtns.forEach((btn, i) => {
      const p = PAINTS[i];
      btn.classList.toggle('is-chosen', chosen.includes(p));
      btn.classList.toggle('is-full', chosen.length >= 3 && !chosen.includes(p));
    });

    slotsEl.innerHTML = '';
    for (let s = 0; s < 3; s++) {
      const slot = document.createElement('button');
      slot.type = 'button';
      const p = chosen[s];
      slot.className = `mix-slot${p ? ' is-filled' : ''}`;
      if (p) {
        slot.style.background = p.hex;
        slot.setAttribute('aria-label', `Remove ${p.name}`);
        slot.addEventListener('click', () => {
          chosen.splice(s, 1);
          popElement(slot);
          updateView(true);
        }, { signal });
      } else {
        slot.textContent = String(s + 1);
        slot.setAttribute('aria-label', `Empty slot ${s + 1}`);
        slot.addEventListener('click', () => audio.sayId('colours.mixPickFirst'), { signal });
      }
      slotsEl.appendChild(slot);
    }

    if (!chosen.length) {
      bowl.style.background = 'var(--space-2)';
      resultPill.textContent = 'PICK PAINTS!';
      resultPill.style.background = 'var(--sunny)';
      resultPill.style.color = 'var(--space)';
      if (announce) audio.sayId('colours.mix', { silentBubbleOnly: true });
      return;
    }

    const mixed = mixPaints(chosen)!;
    const name = chosen.length === 1 ? chosen[0].name : nearestColourName(mixed);
    bowl.style.background = rgbCss(mixed);
    resultPill.textContent = `${name.toUpperCase()}!`;
    resultPill.style.background = rgbCss(mixed);
    resultPill.style.color = textOn(mixed);

    if (announce) {
      if (chosen.length === 1) {
        audio.sayText(`${chosen[0].name}! Pick another paint to mix!`, 'listening');
      } else {
        const names = chosen.map((p) => p.name).join(' and ');
        audio.sayText(`Woof! ${names} make ${name}!`, 'happy');
        popElement(bowl);
        burstElement(bowl, 16);
        audio.happyChime();
      }
    }
  };

  PAINTS.forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'paint-btn';
    btn.style.background = p.hex;
    btn.setAttribute('aria-label', `${p.name} paint`);
    btn.addEventListener('click', () => {
      if (isClickSuppressed()) return;
      audio.ensureAudio();
      popElement(btn);
      audio.colourNote(idx);
      const at = chosen.indexOf(p);
      if (at >= 0) chosen.splice(at, 1);
      else if (chosen.length < 3) { chosen.push(p); burstElement(btn, 8); }
      else { audio.sayId('colours.mixFull'); return; }
      updateView(true);
    }, { signal });

    attachGhostDrag({
      handle: btn,
      createGhost: () => {
        const g = document.createElement('div');
        g.className = 'drag-ghost-paint';
        g.style.background = p.hex;
        return g;
      },
      getDropTargets: () => [{ el: bowl, pad: 22 }, { el: slotsEl, pad: 18 }],
      onDrop: (_x, _y, hit) => {
        if (!hit) return;
        audio.ensureAudio();
        audio.colourNote(idx);
        if (chosen.includes(p)) { audio.sayText(`${p.name} is already in the bowl!`, 'idle'); return; }
        if (chosen.length >= 3) { audio.sayId('colours.mixFull'); return; }
        chosen.push(p);
        burstElement(bowl, 10);
        updateView(true);
      },
      signal,
    });

    grid.appendChild(btn);
    paintBtns.push(btn);
  });

  clearBtn.addEventListener('click', () => { chosen = []; popElement(clearBtn); updateView(false); audio.sayId('colours.mixClear'); }, { signal });
  surpriseBtn.addEventListener('click', () => {
    popElement(surpriseBtn);
    const pool = PAINTS.slice(0, 15);
    const want = Math.random() < 0.35 ? 3 : 2;
    const picks: PaintPigment[] = [];
    while (picks.length < want) {
      const p = pick(pool);
      if (!picks.includes(p)) picks.push(p);
    }
    chosen = picks;
    updateView(true);
  }, { signal });
  bowl.addEventListener('click', () => {
    popElement(bowl);
    if (!chosen.length) { audio.sayId('colours.mixPickFirst'); return; }
    const mixed = mixPaints(chosen)!;
    const name = chosen.length === 1 ? chosen[0].name : nearestColourName(mixed);
    audio.sayText(`${name}!`, 'happy');
    audio.colourNote(name.length);
    burstElement(bowl, 12);
  }, { signal });

  updateView(false);
  audio.sayId('colours.mix');
}

/* ================= 2. RAINBOW ================= */
function renderRainbow(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('RAINBOW!', 'sunny', 'Tap any rainbow stripe to hear its name and note!', signal));

  const layout = document.createElement('div');
  layout.className = 'rainbow-layout';

  const wrap = document.createElement('div');
  wrap.className = 'space-panel rainbow-wrap';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'rainbow-svg');
  svg.setAttribute('viewBox', '0 0 640 360');
  wrap.appendChild(svg);
  const cloudAsset = getAsset('colours-rainbow-cloud');
  if (cloudAsset.ready) {
    const leftCloud = document.createElement('img');
    leftCloud.src = cloudAsset.path;
    leftCloud.alt = '';
    leftCloud.className = 'rainbow-cloud rainbow-cloud--left';
    leftCloud.draggable = false;
    const rightCloud = document.createElement('img');
    rightCloud.src = cloudAsset.path;
    rightCloud.alt = '';
    rightCloud.className = 'rainbow-cloud rainbow-cloud--right';
    rightCloud.draggable = false;
    wrap.append(leftCloud, rightCloud);
  }

  const side = document.createElement('div');
  side.className = 'rainbow-side';
  const big = document.createElement('div');
  big.className = 'rainbow-big';
  big.textContent = 'TAP!';
  const singBtn = document.createElement('button');
  singBtn.type = 'button'; singBtn.className = 'toy-pill toy-pill--grape toy-pill--action'; singBtn.textContent = '🎵 SING RAINBOW';
  side.append(big, singBtn);
  layout.append(wrap, side);

  const dotsRow = document.createElement('div');
  dotsRow.className = 'rainbow-dots';
  stage.append(layout, dotsRow);

  const bands: SVGPathElement[] = [];
  const dots: HTMLButtonElement[] = [];

  const light = (idx: number, announce: boolean) => {
    bands.forEach((b, j) => b.classList.toggle('is-lit', j === idx));
    dots.forEach((d, j) => d.classList.toggle('is-lit', j === idx));
    const c = RAINBOW_BANDS[idx];
    big.style.background = c.hex;
    big.style.color = textOn(hexToRgb(c.hex));
    big.textContent = `${c.name.toUpperCase()}!`;
    popElement(big);
    popElement(dots[idx]);
    audio.colourNote(idx);
    burstElement(big, 10);
    if (announce) audio.sayText(`${c.name}!`, 'happy');
  };

  RAINBOW_BANDS.forEach((c, i) => {
    const r = 292 - i * 40;
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M ${320 - r} 330 A ${r} ${r} 0 0 1 ${320 + r} 330`);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', c.hex);
    path.setAttribute('stroke-width', '38');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('class', 'rainbow-band');
    path.style.color = c.hex;
    path.addEventListener('click', () => light(i, true), { signal });
    svg.appendChild(path);
    bands.push(path);

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'rainbow-dot';
    dot.style.background = c.hex;
    dot.setAttribute('aria-label', c.name);
    dot.innerHTML = `<span>${c.name.toUpperCase()}</span>`;
    dot.addEventListener('click', () => light(i, true), { signal });
    dotsRow.appendChild(dot);
    dots.push(dot);
  });

  let singing = false;
  singBtn.addEventListener('click', () => {
    if (singing) return;
    singing = true;
    popElement(singBtn);
    audio.sayId('colours.rainbowSing');
    let i = 0;
    const step = () => {
      if (signal.aborted) return;
      if (i >= RAINBOW_BANDS.length) {
        singing = false;
        burstElement(wrap, 22);
        audio.celebrateChime();
        return;
      }
      light(i++, false);
      window.setTimeout(step, prefersReducedMotion() ? 240 : 420);
    };
    step();
  }, { signal });

  audio.sayId('colours.rainbow');
}

/* ================= 3. DRAW & COLOUR STUDIO ================= */
function renderDraw(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('DRAW & COLOUR!', 'mint', 'Pick a picture and a colour, then tap or draw!', signal));

  const layout = document.createElement('div');
  layout.className = 'draw-layout';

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
    shelfBtn.textContent = n > 0 ? `🖼 ${n}/6` : '🖼 ART';
    shelfBtn.setAttribute('aria-label', n > 0 ? `My Art Shelf (${n} of 6 saved)` : 'Open My Art Shelf');
  };
  syncShelfLabel();
  drawActions.append(undoBtn, clearBtn, saveBtn, shelfBtn);
  toolsPanel.append(toolGroup, widthGroup, drawActions);

  const mainCol = document.createElement('div');
  mainCol.className = 'draw-main';
  const paperWrap = document.createElement('div');
  paperWrap.className = 'paper-wrap';
  const NS = 'http://www.w3.org/2000/svg';
  const paperSvg = document.createElementNS(NS, 'svg');
  paperSvg.setAttribute('class', 'paper-svg');
  paperSvg.setAttribute('viewBox', '0 0 1200 800');
  const paperCanvas = document.createElement('canvas');
  paperCanvas.className = 'paper-canvas';
  paperCanvas.width = 1200;
  paperCanvas.height = 800;
  paperWrap.append(paperSvg, paperCanvas);
  const paletteEl = document.createElement('div');
  paletteEl.className = 'draw-palette';
  mainCol.append(paperWrap, paletteEl);

  const picsPanel = document.createElement('div');
  picsPanel.className = 'space-panel draw-pics';
  const picsGrid = document.createElement('div'); picsGrid.className = 'pics-grid';
  const pager = document.createElement('div'); pager.className = 'pics-pager';
  const prevPage = document.createElement('button'); prevPage.type = 'button'; prevPage.className = 'toy-pill toy-pill--sunny toy-pill--sm'; prevPage.textContent = '▲';
  const nextPage = document.createElement('button'); nextPage.type = 'button'; nextPage.className = 'toy-pill toy-pill--sunny toy-pill--sm'; nextPage.textContent = '▼';
  pager.append(prevPage, nextPage);
  picsPanel.append(picsGrid, pager);

  layout.append(toolsPanel, mainCol, picsPanel);
  stage.appendChild(layout);

  const ctx = paperCanvas.getContext('2d')!;
  type DrawTool = 'fill' | 'brush' | 'crayon' | 'stamp-star' | 'stamp-heart' | 'eraser';
  let drawColour = DRAW_PALETTE[0].hex;
  let drawTool: DrawTool = 'fill';
  let brushWidth = 26;
  let curTemplate = 0;
  const history: Array<{ template: number; fills: string[]; canvas: string }> = [];

  const snapshot = () => ({
    template: curTemplate,
    fills: Array.from(paperSvg.querySelectorAll('.region')).map((r) => r.getAttribute('fill') ?? '#FFFDF6'),
    canvas: paperCanvas.toDataURL(),
  });
  const pushHistory = () => {
    history.push(snapshot());
    if (history.length > 25) history.shift();
  };

  const checkDone = () => {
    if (curTemplate < 0) return;
    const regions = Array.from(paperSvg.querySelectorAll('.region'));
    const filled = regions.filter((r) => r.getAttribute('fill') !== '#FFFDF6').length;
    if (regions.length && filled === regions.length) {
      burstElement(paperWrap, 22);
      audio.celebrateChime();
      audio.sayText(`Wow! You coloured the whole ${COLOUR_TEMPLATES[curTemplate].name.toLowerCase()}!`, 'happy');
    }
  };

  const fillRegion = (el: Element) => {
    pushHistory();
    el.setAttribute('fill', drawColour);
    popElement(paperWrap);
    const idx = DRAW_PALETTE.findIndex((c) => c.hex === drawColour);
    audio.colourNote(idx >= 0 ? idx : 0);
    audio.sayText(`${DRAW_PALETTE[idx >= 0 ? idx : 0].name}!`, 'happy');
    checkDone();
  };

  const buildTemplate = (idx: number) => {
    paperSvg.innerHTML = '';
    if (idx < 0) return;
    COLOUR_TEMPLATES[idx].parts.forEach((part) => {
      const el = document.createElementNS(NS, part.tag);
      for (const [k, v] of Object.entries(part.attrs)) el.setAttribute(k, String(v));
      el.setAttribute('class', 'region');
      el.setAttribute('fill', '#FFFDF6');
      el.setAttribute('stroke', '#141B3D');
      el.setAttribute('stroke-width', '7');
      el.setAttribute('stroke-linejoin', 'round');
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (drawTool === 'fill' || drawTool === 'brush') fillRegion(el);
      });
      paperSvg.appendChild(el);
    });
  };

  // Pictures picker (Blank + 24 templates)
  const picBtns: HTMLButtonElement[] = [];
  const addPicBtn = (label: string, idx: number) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pic-btn';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1200 800');
    if (idx < 0) {
      svg.innerHTML = '<rect x="120" y="110" width="960" height="580" rx="40" fill="#FFFDF6" stroke="#141B3D" stroke-width="26"/>';
    } else {
      COLOUR_TEMPLATES[idx].parts.forEach((part) => {
        const el = document.createElementNS(NS, part.tag);
        for (const [k, v] of Object.entries(part.attrs)) el.setAttribute(k, String(v));
        el.setAttribute('fill', '#FFFDF6');
        el.setAttribute('stroke', '#141B3D');
        el.setAttribute('stroke-width', '26');
        svg.appendChild(el);
      });
    }
    const span = document.createElement('span');
    span.textContent = label.toUpperCase();
    b.append(svg, span);
    b.addEventListener('click', () => {
      pushHistory();
      curTemplate = idx;
      buildTemplate(idx);
      ctx.clearRect(0, 0, 1200, 800);
      picBtns.forEach((x, j) => x.classList.toggle('is-active', (j === 0 ? -1 : j - 1) === curTemplate));
      popElement(b);
      audio.colourNote(2);
      if (idx < 0) audio.sayId('colours.drawBlank');
      else audio.sayText(`Colour the ${label.toLowerCase()}!`, 'waving');
    }, { signal });
    picsGrid.appendChild(b);
    picBtns.push(b);
  };
  addPicBtn('Blank', -1);
  COLOUR_TEMPLATES.forEach((t, i) => addPicBtn(t.name, i));

  let picPage = 0;
  const PER_PAGE = 8;
  const showPage = () => {
    const pages = Math.ceil(picBtns.length / PER_PAGE);
    picPage = ((picPage % pages) + pages) % pages;
    picBtns.forEach((b, i) => { b.style.display = i >= picPage * PER_PAGE && i < (picPage + 1) * PER_PAGE ? '' : 'none'; });
  };
  prevPage.addEventListener('click', () => { picPage--; showPage(); audio.colourNote(0); }, { signal });
  nextPage.addEventListener('click', () => { picPage++; showPage(); audio.colourNote(2); }, { signal });
  showPage();

  // Tools
  const TOOLS: Array<{ id: DrawTool; label: string; icon: string; assetId?: AssetId }> = [
    { id: 'fill', label: 'FILL', icon: '🪣', assetId: 'colours-tool-fill' },
    { id: 'brush', label: 'BRUSH', icon: '🖌️', assetId: 'colours-tool-brush' },
    { id: 'crayon', label: 'CRAYON', icon: '🖍️', assetId: 'colours-tool-crayon' },
    { id: 'stamp-star', label: 'STAR', icon: '★' },
    { id: 'stamp-heart', label: 'HEART', icon: '♥' },
    { id: 'eraser', label: 'ERASE', icon: '⌫', assetId: 'colours-tool-eraser' },
  ];
  const toolBtns: HTMLButtonElement[] = [];
  const selectTool = (id: DrawTool) => {
    drawTool = id;
    paperCanvas.style.pointerEvents = id === 'fill' ? 'none' : 'auto';
    toolBtns.forEach((x) => x.classList.toggle('is-active', x.dataset.tool === id));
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
    b.addEventListener('click', () => { popElement(b); selectTool(t.id); audio.colourNote(1); audio.sayText(`${t.label}!`, 'idle'); }, { signal });
    toolGroup.appendChild(b);
    toolBtns.push(b);
  });

  // Brush widths
  [14, 26, 46].forEach((w) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `width-btn${w === brushWidth ? ' is-active' : ''}`;
    b.innerHTML = `<span style="width:${Math.max(10, w * 0.55)}px;height:${Math.max(10, w * 0.55)}px"></span>`;
    b.addEventListener('click', () => {
      brushWidth = w;
      popElement(b);
      widthGroup.querySelectorAll('.width-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      audio.colourNote(3);
    }, { signal });
    widthGroup.appendChild(b);
  });

  // 24-colour palette (tap OR drag directly onto any SVG region!)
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
      audio.colourNote(i);
      audio.sayText(`${c.name}!`, 'happy');
    }, { signal });

    attachGhostDrag({
      handle: b,
      createGhost: () => {
        const g = document.createElement('div');
        g.className = 'drag-ghost-paint';
        g.style.width = '68px'; g.style.height = '68px';
        g.style.background = c.hex;
        return g;
      },
      getDropTargets: () => [{ el: paperWrap, pad: 6 }],
      onDrop: (x, y, hit) => {
        if (!hit) return;
        selectSwatch();
        // Temporarily ensure canvas doesn't mask SVG region hit-test
        const prevPe = paperCanvas.style.pointerEvents;
        paperCanvas.style.pointerEvents = 'none';
        let region: Element | null = null;
        try {
          const target = document.elementFromPoint(x, y);
          region = target?.closest?.('.region') ?? null;
        } finally {
          if (!region) paperCanvas.style.pointerEvents = prevPe;
        }
        if (region) {
          selectTool('fill');
          fillRegion(region);
        } else {
          audio.sayText(`${c.name}!`, 'happy');
        }
      },
      signal,
    });
    paletteEl.appendChild(b);
    colourBtns.push(b);
  });

  // Canvas drawing with pointer capture & coalesced events
  let activePid: number | null = null;
  let lastPt: { x: number; y: number } | null = null;

  const toCanvas = (cx: number, cy: number) => {
    const r = paperCanvas.getBoundingClientRect();
    return { x: ((cx - r.left) * 1200) / Math.max(1, r.width), y: ((cy - r.top) * 800) / Math.max(1, r.height) };
  };

  const drawStamp = (x: number, y: number, kind: 'stamp-star' | 'stamp-heart') => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = drawColour;
    ctx.strokeStyle = '#141B3D';
    ctx.lineWidth = 5;
    const s = brushWidth * 1.5;
    ctx.beginPath();
    if (kind === 'stamp-heart') {
      ctx.moveTo(0, s * 0.75);
      ctx.bezierCurveTo(-s * 1.2, -s * 0.15, -s * 0.55, -s * 1.05, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.2, -s * 0.15, 0, s * 0.75);
    } else {
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? s * 0.5 : s;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawSeg = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.strokeStyle = drawColour;
      ctx.globalAlpha = drawTool === 'crayon' ? 0.74 : 1;
    }
    ctx.lineWidth = drawTool === 'crayon' ? brushWidth * 0.8 : brushWidth;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  };

  paperCanvas.addEventListener('pointerdown', (ev: PointerEvent) => {
    if (drawTool === 'fill' || activePid !== null) return;
    audio.ensureAudio();
    ev.preventDefault();
    pushHistory();
    const p = toCanvas(ev.clientX, ev.clientY);
    if (drawTool === 'stamp-star' || drawTool === 'stamp-heart') {
      drawStamp(p.x, p.y, drawTool);
      audio.colourNote(4);
      spawnBurst(ev.clientX, ev.clientY, 8);
      return;
    }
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
    popElement(undoBtn);
    const s = history.pop();
    if (!s) { audio.sayId('colours.drawUndoEmpty'); return; }
    curTemplate = s.template;
    buildTemplate(s.template);
    paperSvg.querySelectorAll('.region').forEach((r, i) => { if (s.fills[i]) r.setAttribute('fill', s.fills[i]); });
    const img = new Image();
    img.onload = () => { ctx.clearRect(0, 0, 1200, 800); ctx.drawImage(img, 0, 0, 1200, 800); };
    img.src = s.canvas;
    audio.sayId('colours.drawUndo');
  }, { signal });

  clearBtn.addEventListener('click', () => {
    pushHistory();
    popElement(clearBtn);
    ctx.clearRect(0, 0, 1200, 800);
    buildTemplate(curTemplate);
    audio.happyChime();
    audio.sayId('colours.drawClear');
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
      octx.fillStyle = '#FFF6E5';
      octx.fillRect(0, 0, w, h);
      const svgText = new XMLSerializer().serializeToString(paperSvg);
      const img = new Image();
      img.onload = () => {
        octx.drawImage(img, 0, 0, w, h);
        octx.drawImage(paperCanvas, 0, 0, w, h);
        onReady(out.toDataURL(mime, quality));
      };
      img.onerror = onFail;
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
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
    const label = curTemplate >= 0 ? COLOUR_TEMPLATES[curTemplate].name : 'Free Drawing';
    renderDrawingDataUrl(
      600,
      400,
      'image/jpeg',
      0.84,
      (url) => {
        storage.saveArtwork(url, label);
        syncShelfLabel();
        audio.celebrateChime();
        burstElement(paperWrap, 16);
        audio.sayId('colours.drawSaved');
      },
      () => audio.sayId('colours.drawSaveFail'),
    );
  }, { signal });

  shelfBtn.addEventListener('click', () => {
    popElement(shelfBtn);
    audio.happyChime();
    openArtShelf();
  }, { signal });

  buildTemplate(0);
  picBtns[1].classList.add('is-active');
  selectTool('fill');
  audio.sayId('colours.draw');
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
    const letter = document.createElement('span');
    letter.className = `rgb-letter rgb-letter-${ch}`;
    letter.textContent = ch.toUpperCase();
    const input = document.createElement('input');
    input.type = 'range'; input.min = '0'; input.max = '255'; input.value = String(init);
    input.className = `rgb-slider rgb-slider-${ch}`;
    input.setAttribute('aria-label', label);
    const val = document.createElement('span');
    val.className = 'rgb-value';
    val.textContent = String(init);
    row.append(letter, input, val);
    slidersPanel.appendChild(row);
    return { input, val };
  };

  const rRow = makeRow('r', 255, 'Red');
  const gRow = makeRow('g', 107, 'Green');
  const bRow = makeRow('b', 107, 'Blue');

  const presetsRow = document.createElement('div');
  presetsRow.className = 'rgb-presets';
  slidersPanel.appendChild(presetsRow);

  const preview = document.createElement('div');
  preview.className = 'rgb-preview-wrap';
  const bigBlob = document.createElement('button');
  bigBlob.type = 'button'; bigBlob.className = 'rgb-big-blob';
  bigBlob.innerHTML = `<span class="mix-bowl-shine"></span>`;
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

  preview.append(bigBlob, namePill, gameRow);
  layout.append(slidersPanel, preview);
  stage.appendChild(layout);

  let targetRgb: RgbTuple = pick(RGB_TARGETS);
  let celebrated = false;
  let sayTimer = 0;
  signal.addEventListener('abort', () => window.clearTimeout(sayTimer));

  const currentRgb = (): RgbTuple => [Number(rRow.input.value), Number(gRow.input.value), Number(bRow.input.value)];

  const update = (announce: boolean) => {
    const rgb = currentRgb();
    rRow.val.textContent = String(rgb[0]);
    gRow.val.textContent = String(rgb[1]);
    bRow.val.textContent = String(rgb[2]);
    bigBlob.style.background = rgbCss(rgb);
    const name = nearestColourName(rgb);
    namePill.textContent = `${name.toUpperCase()}!`;
    namePill.style.background = rgbCss(rgb);
    namePill.style.color = textOn(rgb);

    const close =
      Math.abs(rgb[0] - targetRgb[0]) < 42 &&
      Math.abs(rgb[1] - targetRgb[1]) < 42 &&
      Math.abs(rgb[2] - targetRgb[2]) < 42;
    const justMatched = close && !celebrated;
    if (justMatched) {
      celebrated = true;
      popElement(bigBlob);
      burstElement(bigBlob, 22);
      audio.celebrateChime();
      audio.sayText(`Woof-hoo! You matched ${nearestColourName(targetRgb)}! Tap New Colour for another!`, 'happy');
    } else if (!close) {
      celebrated = false;
    }
    if (announce && !justMatched) audio.sayText(`${name}!`, 'happy');
  };

  signal.addEventListener('abort', () => window.clearTimeout(sayTimer), { once: true });

  [rRow, gRow, bRow].forEach((row) => {
    row.input.addEventListener('input', () => {
      update(false);
      window.clearTimeout(sayTimer);
      sayTimer = window.setTimeout(() => {
        if (!signal.aborted) audio.sayText(`${nearestColourName(currentRgb())}!`, 'happy');
      }, 600);
    }, { signal });
  });

  RGB_PRESETS.forEach((rgb, i) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'rgb-preset'; btn.style.background = rgbCss(rgb);
    btn.setAttribute('aria-label', nearestColourName(rgb));
    btn.addEventListener('click', () => {
      window.clearTimeout(sayTimer);
      rRow.input.value = String(rgb[0]);
      gRow.input.value = String(rgb[1]);
      bRow.input.value = String(rgb[2]);
      popElement(btn);
      audio.colourNote(i);
      burstElement(btn, 8);
      update(true);
    }, { signal });
    presetsRow.appendChild(btn);
  });

  const pickNewTarget = (announce: boolean) => {
    window.clearTimeout(sayTimer);
    const cur = currentRgb();
    const candidates = RGB_TARGETS.filter(
      (t) =>
        t !== targetRgb &&
        (Math.abs(t[0] - cur[0]) >= 48 || Math.abs(t[1] - cur[1]) >= 48 || Math.abs(t[2] - cur[2]) >= 48),
    );
    targetRgb = pick(candidates.length ? candidates : RGB_TARGETS);
    celebrated = false;
    targetBtn.style.background = rgbCss(targetRgb);
    update(false);
    if (announce) audio.sayText(`Copy this colour! It’s ${nearestColourName(targetRgb)}!`, 'thinking');
  };

  newTargetBtn.addEventListener('click', () => { popElement(newTargetBtn); audio.happyChime(); pickNewTarget(true); }, { signal });
  targetBtn.addEventListener('click', () => { popElement(targetBtn); audio.colourNote(5); audio.sayText(`Copy me! I am ${nearestColourName(targetRgb)}!`, 'thinking'); }, { signal });
  bigBlob.addEventListener('click', () => { popElement(bigBlob); burstElement(bigBlob, 10); audio.sayText(`${nearestColourName(currentRgb())}!`, 'happy'); }, { signal });

  pickNewTarget(false);
  audio.sayId('colours.rgb');
}
