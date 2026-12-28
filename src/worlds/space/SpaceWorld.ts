/**
 * Space World — Build Solar System Orrery, Day & Night Earth Spin,
 * Planet Detective, Rocky vs. Giant Sort & Size Line-Up, Moon Shapes &
 * Space Spotter, and My Space Station Sandbox.
 */
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, nudgeSoundBtnIfMuted, popElement, prefersReducedMotion, wobbleElement } from '../../core/feedback';
import { router } from '../../core/router';
import { storage } from '../../core/storage';
import { pick, sample, shuffle } from '../../core/utils';
import { getAsset, type AssetAccent } from '../../data/assets';
import {
  SPACE_PLANETS,
  STATION_TREASURES,
  planetById,
  type PlanetInfo,
} from '../../data/spaceData';
import { createBalloonTitle } from '../../ui/BalloonTitle';
import { createBofurBuddy } from '../../ui/BofurBuddy';
import { createWorldHub } from '../../ui/HubLayout';
import { createTopBar } from '../../ui/TopBar';
import './space.css';

function makeSpaceHubVisual(html: string): () => HTMLElement {
  return () => {
    const el = document.createElement('span');
    el.className = 'space-sym';
    el.innerHTML = html;
    return el;
  };
}

export function mountSpace(
  container: HTMLElement,
  view: string,
  param: string | undefined,
  signal: AbortSignal,
): void {
  const isHub = view === 'hub';
  container.appendChild(
    createTopBar({
      world: 'space',
      backLabel: isHub ? 'HOME' : 'SPACE',
      backColor: isHub ? 'coral' : 'sunny',
      onBack: () => (isHub ? router.go('home') : router.go('space', 'hub')),
      signal,
    }),
  );

  if (isHub) {
    const sun = getAsset('space-sun').path;
    const earth = getAsset('space-earth').path;
    const saturn = getAsset('space-saturn').path;
    const jupiter = getAsset('space-jupiter').path;
    const mars = getAsset('space-mars').path;
    const mercury = getAsset('space-mercury').path;
    const cres = getAsset('home-moon').path;
    const sat = getAsset('space-satellite').path;
    const rocket = getAsset('home-rocket').path;
    const star = getAsset('space-shooting-star').path;

    container.appendChild(
      createWorldHub({
        planetAssetId: 'planet-space',
        planetGlowRgba: 'rgba(78, 168, 255, 0.5)',
        title: 'SPACE',
        titleAccent: 'sky',
        greetingId: 'space.hub',
        bofurTapId: 'space.bofurTap',
        destinations: [
          {
            id: 'build', label: 'BUILD IT!', accent: 'sunny',
            ...(getAsset('hub-space-build').ready
              ? { assetId: 'hub-space-build' as const }
              : {
                  customVisual: makeSpaceHubVisual(
                    `<span class="orbit-ring orbit-ring-a"></span><span class="orbit-ring orbit-ring-b"></span><img class="sym-center-sun" src="${sun}" alt=""><span class="orbiter orbiter-a"><img src="${earth}" alt=""></span><span class="orbiter orbiter-b"><img src="${saturn}" alt=""></span>`,
                  ),
                }),
            onSelect: () => router.go('space', 'build'),
          },
          {
            id: 'spin', label: 'DAY & NIGHT!', accent: 'sky',
            ...(getAsset('hub-space-spin').ready
              ? { assetId: 'hub-space-spin' as const }
              : {
                  customVisual: makeSpaceHubVisual(
                    `<img style="left:2%;top:50%;width:30%;transform:translateY(-50%)" src="${sun}" alt=""><img style="left:50%;top:50%;width:46%;transform:translate(-50%,-50%)" src="${earth}" alt=""><img style="right:2%;top:8%;width:24%" src="${cres}" alt="">`,
                  ),
                }),
            onSelect: () => router.go('space', 'spin'),
          },
          {
            id: 'detective', label: 'WHO AM I?', accent: 'grape',
            ...(getAsset('hub-space-detective').ready
              ? { assetId: 'hub-space-detective' as const }
              : {
                  customVisual: makeSpaceHubVisual(
                    `<img style="left:2%;bottom:6%;width:42%" src="${jupiter}" alt=""><img style="left:36%;bottom:14%;width:46%" src="${saturn}" alt=""><img style="right:2%;bottom:4%;width:28%" src="${mars}" alt="">`,
                  ),
                }),
            onSelect: () => router.go('space', 'detective'),
          },
          {
            id: 'sort', label: 'SORT & LINE UP!', accent: 'mint',
            ...(getAsset('hub-space-sort').ready
              ? { assetId: 'hub-space-sort' as const }
              : {
                  customVisual: makeSpaceHubVisual(
                    `<img style="left:3%;bottom:8%;width:16%" src="${mercury}" alt=""><img style="left:22%;bottom:8%;width:22%" src="${mars}" alt=""><img style="left:45%;bottom:8%;width:29%" src="${earth}" alt=""><img style="right:2%;bottom:4%;width:38%" src="${jupiter}" alt="">`,
                  ),
                }),
            onSelect: () => router.go('space', 'sort'),
          },
          {
            id: 'station', label: 'MY STATION', accent: 'coral',
            ...(getAsset('hub-space-station').ready
              ? { assetId: 'hub-space-station' as const }
              : {
                  customVisual: makeSpaceHubVisual(
                    `<img style="left:26%;top:16%;width:50%" src="${sat}" alt=""><img style="left:2%;bottom:4%;width:28%" src="${rocket}" alt=""><img style="right:2%;top:0;width:34%" src="${star}" alt="">`,
                  ),
                }),
            onSelect: () => router.go('space', 'station'),
          },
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
    case 'build': renderBuild(stage, signal); break;
    case 'spin': renderSpin(stage, signal); break;
    case 'detective': renderDetective(stage, signal); break;
    case 'sort': renderSort(stage, param === 'size', signal); break;
    case 'station': renderStation(stage, signal); break;
    default: router.go('space', 'hub');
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

/* ================= 1. BUILD SOLAR SYSTEM (PANORAMIC VISTA) ================= */
function renderBuild(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('BUILD IT!', 'sunny', 'Drag each planet onto its ring around the Sun!', signal));

  const layout = document.createElement('div');
  layout.className = 'build-layout';
  const orrery = document.createElement('div');
  orrery.className = 'space-panel orrery';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'orrery-rings');
  svg.setAttribute('viewBox', '0 0 1120 420');
  svg.setAttribute('preserveAspectRatio', 'none');
  const sunDiv = document.createElement('div');
  sunDiv.className = 'orrery-sun';
  sunDiv.innerHTML = `<img src="${getAsset('space-sun').path}" alt="The Sun">`;
  const ghostLayer = document.createElement('div');
  ghostLayer.className = 'orrery-layer';
  const placedLayer = document.createElement('div');
  placedLayer.className = 'orrery-layer';
  orrery.append(svg, sunDiv, ghostLayer, placedLayer);

  const side = document.createElement('div');
  side.className = 'space-panel build-side';
  const tray = document.createElement('div');
  tray.className = 'build-tray space-build-tray';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready';
  nextBtn.textContent = 'NEXT ➜';
  nextBtn.hidden = true;
  side.append(tray, nextBtn);

  layout.append(orrery, side);
  stage.appendChild(layout);

  const BOX_W = 1120;
  const BOX_H = 420;
  const SUN_X = -130;
  const SUN_Y = 210;
  let roundCtrl: AbortController | null = null;
  let placedMap: Record<string, HTMLElement> = {};
  let startTs = 0;

  const placeDesign = (el: HTMLElement, x: number, y: number, size: number) => {
    el.style.left = `${(x / BOX_W) * 100}%`;
    el.style.top = `${(y / BOX_H) * 100}%`;
    el.style.width = `${(size / BOX_W) * 100}%`;
  };

  const vistaPos = (p: PlanetInfo, angleDeg: number) => {
    const a = (angleDeg * Math.PI) / 180;
    return { x: SUN_X + p.vistaR * Math.cos(a), y: SUN_Y + p.vistaR * Math.sin(a) };
  };

  const tick = (ts: number) => {
    if (signal.aborted) return;
    requestAnimationFrame(tick);
    if (!startTs) startTs = ts;
    const tSec = (ts - startTs) / 1000;
    const amp = prefersReducedMotion() ? 0 : 5.2;
    SPACE_PLANETS.forEach((p, idx) => {
      const el = placedMap[p.id];
      if (!el) return;
      const sway = Math.sin(tSec * (0.45 + p.speed * 0.025) + idx * 1.1) * amp;
      const pos = vistaPos(p, p.vistaAngle + sway);
      placeDesign(el, pos.x, pos.y, p.vistaSize);
    });
  };
  requestAnimationFrame(tick);

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const buildSet = SPACE_PLANETS.map((p) => p.id);
    placedMap = {};
    let mistakes = 0;
    let selected: string | null = null;

    nextBtn.hidden = true;
    tray.hidden = false;
    svg.innerHTML = '';
    ghostLayer.innerHTML = '';
    placedLayer.innerHTML = '';
    tray.innerHTML = '';

    const NS = 'http://www.w3.org/2000/svg';
    const orbitCircles: Record<string, SVGCircleElement> = {};
    buildSet.forEach((id, idx) => {
      const p = planetById(id)!;
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', String(SUN_X));
      c.setAttribute('cy', String(SUN_Y));
      c.setAttribute('r', String(p.vistaR));
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke', 'rgba(255,246,229,0.5)');
      c.setAttribute('stroke-width', '3.5');
      c.setAttribute('stroke-dasharray', '12 12');
      svg.appendChild(c);
      orbitCircles[id] = c;

      // Crisp orbit number pill near the bottom of each arc (1–8)
      const labelY = 390;
      const dy = labelY - SUN_Y;
      if (p.vistaR > dy) {
        const lx = SUN_X + Math.sqrt(p.vistaR * p.vistaR - dy * dy);
        const badge = document.createElementNS(NS, 'circle');
        badge.setAttribute('cx', lx.toFixed(1));
        badge.setAttribute('cy', String(labelY));
        badge.setAttribute('r', '18');
        badge.setAttribute('fill', '#1F2A5C');
        badge.setAttribute('stroke', 'rgba(255,246,229,0.82)');
        badge.setAttribute('stroke-width', '3.5');
        svg.appendChild(badge);
        const txt = document.createElementNS(NS, 'text');
        txt.setAttribute('x', lx.toFixed(1));
        txt.setAttribute('y', String(labelY + 1));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('dominant-baseline', 'central');
        txt.setAttribute('fill', '#FFC93C');
        txt.setAttribute('font-size', '22');
        txt.setAttribute('font-weight', '800');
        txt.setAttribute('font-family', 'inherit');
        txt.textContent = String(idx + 1);
        svg.appendChild(txt);
      }

      if (storage.guidesOn('planet_order_8')) {
        const g = document.createElement('div');
        g.className = 'ghost-planet';
        g.dataset.ghost = id;
        g.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="">`;
        const pos = vistaPos(p, p.vistaAngle);
        placeDesign(g, pos.x, pos.y, p.vistaSize);
        ghostLayer.appendChild(g);
      }
    });

    const clearOrbitHover = () => {
      for (const c of Object.values(orbitCircles)) {
        c.setAttribute('stroke', 'rgba(255,246,229,0.5)');
        c.setAttribute('stroke-width', '3.5');
        c.setAttribute('stroke-dasharray', '12 12');
      }
    };

    const previewHover = (dragId: string, clientX: number, clientY: number) => {
      clearOrbitHover();
      const r = orrery.getBoundingClientRect();
      if (clientX < r.left - 34 || clientX > r.right + 34 || clientY < r.top - 34 || clientY > r.bottom + 34) return;
      const dx = ((clientX - r.left) * BOX_W) / Math.max(1, r.width);
      const dy = ((clientY - r.top) * BOX_H) / Math.max(1, r.height);
      const dist = Math.hypot(dx - SUN_X, dy - SUN_Y);
      const ownP = planetById(dragId);
      // Prioritize the dragged planet's own ring within generous 68-unit tolerance so nearby rings never steal hover!
      if (ownP && !placedMap[dragId] && Math.abs(dist - ownP.vistaR) <= 68) {
        const ring = orbitCircles[dragId];
        if (ring) {
          ring.setAttribute('stroke', '#FFC93C');
          ring.setAttribute('stroke-width', '7');
          ring.removeAttribute('stroke-dasharray');
        }
        return;
      }
      let nearestId: string | null = null;
      let nearestDiff = Infinity;
      for (const oid of buildSet) {
        if (placedMap[oid]) continue;
        const op = planetById(oid)!;
        const diff = Math.abs(dist - op.vistaR);
        if (diff < nearestDiff) { nearestDiff = diff; nearestId = oid; }
      }
      if (nearestId && nearestDiff <= 54) {
        const ring = orbitCircles[nearestId];
        if (ring) {
          ring.setAttribute('stroke', '#FFC93C');
          ring.setAttribute('stroke-width', '7');
          ring.removeAttribute('stroke-dasharray');
        }
      }
    };

    const checkDone = () => {
      if (Object.keys(placedMap).length < buildSet.length) return;
      storage.recordSkill('planet_order_8', mistakes === 0);
      audio.celebrateChime();
      burstElement(orrery, 22);
      void audio.sayText('Yay! You built the whole solar system!', 'happy', { id: 'sp-built-solar' });
      tray.hidden = true;
      nextBtn.hidden = false;
    };

    const placePlanet = (p: PlanetInfo) => {
      tray.querySelector(`[data-tray="${p.id}"]`)?.remove();
      ghostLayer.querySelector(`[data-ghost="${p.id}"]`)?.remove();
      if (selected === p.id) selected = null;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'placed-planet';
      el.setAttribute('aria-label', p.name);
      el.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="">`;
      el.addEventListener('click', () => {
        popElement(el);
        void audio.sayText(p.fact, 'happy', { id: `sp-fact-${p.id}` });
      }, { signal: rSig });
      placedLayer.appendChild(el);
      placedMap[p.id] = el;
      const pos = vistaPos(p, p.vistaAngle);
      placeDesign(el, pos.x, pos.y, p.vistaSize);
      audio.happyChime();
      burstElement(el, 12);
      const isLast = Object.keys(placedMap).length >= buildSet.length;
      if (isLast) {
        checkDone();
      } else {
        void audio.sayText(`${p.name}!`, 'happy', { id: `sp-name-${p.id}`, bubbleText: p.fact });
      }
    };

    const attemptPlace = (id: string, clientX: number, clientY: number) => {
      const r = orrery.getBoundingClientRect();
      if (clientX < r.left - 34 || clientX > r.right + 34 || clientY < r.top - 34 || clientY > r.bottom + 34) return;
      const dx = ((clientX - r.left) * BOX_W) / Math.max(1, r.width);
      const dy = ((clientY - r.top) * BOX_H) / Math.max(1, r.height);
      const p = planetById(id);
      if (!p || placedMap[id]) return;
      const dist = Math.hypot(dx - SUN_X, dy - SUN_Y);
      // Prioritize the planet's own ring within generous 68-unit tolerance so nearby unplaced rings never reject a good drop!
      if (Math.abs(dist - p.vistaR) <= 68) {
        placePlanet(p);
        return;
      }
      mistakes++;
      wobbleElement(tray.querySelector(`[data-tray="${id}"]`));
      const targetRing = orbitCircles[id];
      if (targetRing) {
        targetRing.setAttribute('stroke', '#FFC93C');
        targetRing.setAttribute('stroke-width', '7');
        targetRing.removeAttribute('stroke-dasharray');
        window.setTimeout(() => { if (!rSig.aborted) clearOrbitHover(); }, 950);
      }
      const farther = dist < p.vistaR;
      const hintSpoken = farther ? 'Try a ring farther out!' : 'Try a ring closer to the Sun!';
      void audio.gentleTry(hintSpoken, hintSpoken, {
        id: farther ? 'sp-ring-farther' : 'sp-ring-closer',
        bubbleText: `${p.name} is #${buildSet.indexOf(id) + 1} (${p.orderWord}) from the Sun! ${hintSpoken}`,
      });
    };

    shuffle(buildSet).forEach((id) => {
      const p = planetById(id)!;
      const orderNum = buildSet.indexOf(id) + 1;
      const src = getAsset(p.assetId).path;

      const showOrderBadge = storage.levelOf('planet_order_8') < 3 || storage.guidesOn('planet_order_8');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tray-planet';
      b.dataset.tray = id;
      b.innerHTML = `${showOrderBadge ? `<i class="tray-planet-order" aria-hidden="true">${orderNum}</i>` : ''}<img src="${src}" alt=""><span>${p.name.toUpperCase()}</span>`;
      b.addEventListener('click', () => {
        if (isClickSuppressed()) return;
        selected = selected === id ? null : id;
        tray.querySelectorAll('.tray-planet').forEach((x) => x.classList.toggle('is-selected', x === b && selected === id));
        popElement(b);
        audio.happyChime();
        if (selected === id) {
          void audio.sayText(`${p.name}!`, 'listening', { id: `sp-name-${p.id}` });
        }
      }, { signal: rSig });

      attachGhostDrag({
        handle: b,
        createGhost: () => {
          const g = document.createElement('div');
          g.style.width = '92px'; g.style.height = '92px';
          g.innerHTML = `<img src="${src}" alt="">`;
          return g;
        },
        onMove: (x, y) => previewHover(id, x, y),
        onCancel: clearOrbitHover,
        onDrop: (x, y) => { clearOrbitHover(); attemptPlace(id, x, y); },
        signal: rSig,
      });

      tray.appendChild(b);
    });

    orrery.addEventListener('click', (ev) => {
      if (!selected) return;
      attemptPlace(selected, ev.clientX, ev.clientY);
    }, { signal: rSig });

    void audio.sayId('space.build', audio.shouldSpeakIntro('space.build') ? undefined : { silentBubbleOnly: true });
  };

  nextBtn.addEventListener('click', () => { popElement(nextBtn); audio.happyChime(); startRound(); }, { signal });
  startRound();
}

/* ================= 2. DAY & NIGHT (SPIN EARTH) ================= */
function renderSpin(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('DAY & NIGHT!', 'sky', 'Spin the Earth and watch day turn into night!', signal));

  const targetPill = document.createElement('div');
  targetPill.className = 'toy-pill toy-pill--grape toy-pill--banner';
  targetPill.style.alignSelf = 'center';

  const layout = document.createElement('div');
  layout.className = 'spin-layout';
  const sun = document.createElement('div');
  sun.className = 'spin-sun';
  sun.innerHTML = `<img src="${getAsset('space-sun').path}" alt="Shining Sun">`;

  const earthWrap = document.createElement('div');
  earthWrap.className = 'space-panel spin-earth-wrap';
  earthWrap.innerHTML = `<div class="spin-rays"></div><div class="spin-earth"><img src="${getAsset('space-earth').path}" alt="Earth"></div><div class="spin-shadow"></div>`;
  const earthInner = earthWrap.querySelector<HTMLElement>('.spin-earth')!;
  const house = document.createElement('span');
  house.className = 'house-marker';
  const houseAsset = getAsset('space-house-marker');
  house.innerHTML = houseAsset.ready
    ? `<span class="house-lamp"></span><img src="${houseAsset.path}" alt="" style="width:76%;height:76%;object-fit:contain">`
    : `<span class="house-lamp"></span>🏠`;
  earthWrap.appendChild(house);

  const skyWin = document.createElement('div');
  skyWin.className = 'space-panel sky-window';
  const skyImg = document.createElement('img');
  skyImg.alt = '';
  const skyLabel = document.createElement('span');
  skyLabel.className = 'toy-pill toy-pill--sunny toy-pill--sm toy-pill--banner';
  const holdBtn = document.createElement('button');
  holdBtn.type = 'button';
  holdBtn.className = 'toy-pill toy-pill--coral toy-pill--action spin-hold-btn';
  holdBtn.textContent = 'SPIN ↺';
  holdBtn.style.touchAction = 'none';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready';
  nextBtn.textContent = 'NEXT ➜';
  nextBtn.hidden = true;
  skyWin.append(skyImg, skyLabel, holdBtn, nextBtn);

  layout.append(sun, earthWrap, skyWin);
  stage.append(targetPill, layout);

  let angle = 0;
  let target: 'day' | 'night' = 'night';
  let done = false;
  let holding = false;
  let dragPid: number | null = null;
  let moved = 0;
  let pressMovedStart = 0;
  let impulseRemaining = 0;
  let dwell = 0;
  let isDay = true;
  let lastTs = 0;
  let roundCount = 0;

  const houseIsDay = () => {
    const a = (((180 + angle) % 360) + 360) % 360;
    return a > 90 && a < 270;
  };

  const updateVisual = (force: boolean) => {
    earthInner.style.transform = `rotate(${angle}deg)`;
    const rad = ((180 + angle) * Math.PI) / 180;
    // Place house directly on Earth's solid globe surface (21% radius, inside Earth's disk rather than outer clouds)
    house.style.left = `${50 + 21 * Math.cos(rad)}%`;
    house.style.top = `${50 + 21 * Math.sin(rad)}%`;
    const day = houseIsDay();
    house.classList.toggle('is-night', !day);
    if (force || day !== isDay) {
      isDay = day;
      skyImg.src = day ? getAsset('space-sun').path : getAsset('home-moon').path;
      skyLabel.textContent = day ? 'DAYTIME!' : 'NIGHTTIME!';
      skyLabel.className = `toy-pill toy-pill--sm toy-pill--banner ${day ? 'toy-pill--sunny' : 'toy-pill--grape'}`;
      if (!force) {
        if (day) audio.birdChirp();
        else audio.playNote(392, 0.36, 0, 'sine', 0.11);
      }
    }
  };

  const startRound = () => {
    done = false; dwell = 0; moved = 0; impulseRemaining = 0;
    holdBtn.hidden = false;
    nextBtn.hidden = true;
    target = roundCount === 0 ? (Math.random() < 0.5 ? 'night' : 'day') : target === 'night' ? 'day' : 'night';
    angle = target === 'night' ? 0 : 180;
    targetPill.textContent = target === 'night' ? 'MAKE IT NIGHT! 🌙' : 'MAKE IT DAY! ☀️';
    updateVisual(true);
    const first = roundCount === 0 && audio.shouldSpeakIntro('space.spin');
    roundCount += 1;
    if (first) {
      void audio.sayId(target === 'night' ? 'space.spinNight' : 'space.spinDay');
    } else {
      void audio.sayText(
        target === 'night' ? 'Make it nighttime!' : 'Make it daytime!',
        'listening',
        { id: target === 'night' ? 'sp-make-night' : 'sp-make-day' },
      );
    }
  };

  const complete = () => {
    if (done) return;
    done = true;
    holding = false;
    holdBtn.hidden = true;
    nextBtn.hidden = false;
    storage.recordSkill('day_night_rotation', true);
    audio.celebrateChime();
    burstElement(earthWrap, 22);
    void audio.sayText(
      target === 'night'
        ? 'Nighttime! The Sun is shining on the other side of Earth!'
        : 'Daytime! The warm Sun is shining on our house!',
      'happy',
      { id: target === 'night' ? 'sp-night-win' : 'sp-day-win' },
    );
  };

  const releaseCheck = () => {
    if (done || moved <= 30) return;
    if ((target === 'day') === isDay) complete();
  };

  nextBtn.addEventListener('click', () => {
    popElement(nextBtn);
    audio.happyChime();
    startRound();
  }, { signal });

  let lastAngle: number | null = null;
  const pointerAngle = (ev: PointerEvent): number | null => {
    const r = earthWrap.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = ev.clientX - cx;
    const dy = ev.clientY - cy;
    if (Math.hypot(dx, dy) < 14) return null;
    return Math.atan2(dy, dx);
  };

  earthWrap.addEventListener('pointerdown', (ev: PointerEvent) => {
    if (done || dragPid !== null) return;
    audio.ensureAudio();
    ev.preventDefault();
    dragPid = ev.pointerId;
    pressMovedStart = moved;
    impulseRemaining = 0;
    lastAngle = pointerAngle(ev);
    try { earthWrap.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
  }, { signal });

  earthWrap.addEventListener('pointermove', (ev: PointerEvent) => {
    if (ev.pointerId !== dragPid || done) return;
    ev.preventDefault();
    const a1 = pointerAngle(ev);
    if (a1 === null) return;
    if (lastAngle === null) {
      lastAngle = a1;
      return;
    }
    let delta = a1 - lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    lastAngle = a1;
    const deg = (delta * 180) / Math.PI;
    angle = (angle + deg + 360) % 360;
    moved += Math.abs(deg);
    updateVisual(false);
  }, { signal });

  const endEarthDrag = (ev: PointerEvent, cancelled: boolean) => {
    if (ev.pointerId !== dragPid) return;
    try { if (earthWrap.hasPointerCapture(ev.pointerId)) earthWrap.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
    dragPid = null;
    lastAngle = null;
    if (!cancelled) {
      if (moved - pressMovedStart < 18 && !done) {
        impulseRemaining = prefersReducedMotion() ? 60 : 75;
      } else {
        releaseCheck();
      }
    }
  };
  earthWrap.addEventListener('pointerup', (ev) => endEarthDrag(ev, false), { signal });
  earthWrap.addEventListener('pointercancel', (ev) => endEarthDrag(ev, true), { signal });
  earthWrap.addEventListener('lostpointercapture', (ev) => endEarthDrag(ev, true), { signal });

  let holdPid: number | null = null;
  holdBtn.addEventListener('pointerdown', (ev: PointerEvent) => {
    if (holdPid !== null) return;
    audio.ensureAudio();
    ev.preventDefault();
    holdPid = ev.pointerId;
    pressMovedStart = moved;
    impulseRemaining = 0;
    holding = true;
    popElement(holdBtn);
    try { holdBtn.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
  }, { signal });
  const endHold = (ev: PointerEvent, cancelled: boolean) => {
    if (ev.pointerId !== holdPid) return;
    try { if (holdBtn.hasPointerCapture(ev.pointerId)) holdBtn.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
    holdPid = null;
    if (holding) {
      holding = false;
      if (!cancelled) {
        if (moved - pressMovedStart < 25 && !done) {
          impulseRemaining = prefersReducedMotion() ? 60 : 75;
        } else {
          releaseCheck();
        }
      }
    }
  };
  holdBtn.addEventListener('pointerup', (ev) => endHold(ev, false), { signal });
  holdBtn.addEventListener('pointercancel', (ev) => endHold(ev, true), { signal });
  holdBtn.addEventListener('lostpointercapture', (ev) => endHold(ev, true), { signal });

  const frame = (ts: number) => {
    if (signal.aborted) return;
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (holding && !done) {
      const step = 62 * dt * (prefersReducedMotion() ? 0.4 : 1);
      // True counter-clockwise West-to-East Earth rotation as viewed from above the North Pole!
      angle = (angle - step + 360) % 360;
      moved += step;
      updateVisual(false);
    } else if (impulseRemaining > 0 && !done) {
      const step = Math.min(impulseRemaining, 170 * dt);
      impulseRemaining -= step;
      angle = (angle - step + 360) % 360;
      moved += step;
      updateVisual(false);
      if (impulseRemaining <= 0.1) {
        impulseRemaining = 0;
        releaseCheck();
      }
    }
    if (!done && (target === 'day') === isDay && moved > 30) {
      dwell += dt;
      if (dwell >= 0.65) complete();
    } else {
      dwell = 0;
    }
  };

  startRound();
  requestAnimationFrame(frame);
}

/* ================= 3. PLANET DETECTIVE (WHO AM I?) ================= */
function renderDetective(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('WHO AM I?', 'grape', 'Listen closely to my planet clue!', signal));

  const cluePill = document.createElement('button');
  cluePill.type = 'button';
  cluePill.className = 'toy-pill toy-pill--grape det-clue det-clue-btn';
  const choicesRow = document.createElement('div');
  choicesRow.className = 'det-choices';
  const nextRow = document.createElement('div');
  nextRow.className = 'action-row';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready';
  nextBtn.textContent = 'NEXT ➜';
  nextBtn.hidden = true;
  nextRow.appendChild(nextBtn);
  stage.append(cluePill, choicesRow, nextRow);

  const startRound = () => {
    nextBtn.hidden = true;
    choicesRow.innerHTML = '';
    const sk = storage.getSkill('planet_traits');
    const count = sk.missStreak >= 2 ? 2 : sk.level <= 1 ? 3 : 4;
    const target = pick(SPACE_PLANETS);
    const choices = shuffle([target, ...sample(SPACE_PLANETS, count - 1, [target])]);
    cluePill.textContent = target.clue;
    let mistakes = 0;
    let done = false;
    let targetBtn: HTMLButtonElement | null = null;
    cluePill.onclick = () => {
      if (done) return;
      popElement(cluePill);
      nudgeSoundBtnIfMuted(audio.isMuted());
      void audio.sayText(target.clue, 'thinking', {
        id: `sp-clue-${target.id}`,
        bubbleText: `Who am I? ${target.clue}`,
      });
    };

    choices.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'det-planet';
      if (p.id === target.id) targetBtn = b;
      b.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="${p.name}"><span class="toy-pill toy-pill--sunny toy-pill--sm">${p.name.toUpperCase()}</span>`;
      b.addEventListener('click', () => {
        if (done) return;
        audio.ensureAudio();
        popElement(b);
        if (p.id === target.id) {
          done = true;
          b.classList.add('is-right');
          storage.recordSkill('planet_traits', mistakes === 0);
          audio.celebrateChime();
          burstElement(b, 20);
          void audio.sayText(target.fact, 'happy', { id: `sp-fact-${target.id}` });
          nextBtn.hidden = false;
        } else {
          mistakes++;
          wobbleElement(b);
          if (mistakes >= 2 && targetBtn) targetBtn.classList.add('is-hint');
          const hintSpoken = `Look for ${target.trait}!`;
          void audio.gentleTry(hintSpoken, hintSpoken, {
            id: `sp-det-hint-${target.id}`,
            bubbleText: `That’s ${p.name}! ${hintSpoken}`,
          });
        }
      }, { signal });
      choicesRow.appendChild(b);
    });
    void audio.sayText(target.clue, 'thinking', {
      id: `sp-clue-${target.id}`,
      bubbleText: `Who am I? ${target.clue}`,
    });
  };

  nextBtn.addEventListener('click', () => { popElement(nextBtn); audio.happyChime(); startRound(); }, { signal });
  startRound();
}

/* ================= 4. SORT & SIZE LINE-UP ================= */
function renderSort(stage: HTMLElement, startSize: boolean, signal: AbortSignal): void {
  stage.appendChild(makeHead('SORT & LINE UP!', 'mint', 'Rocky or giant? Drag or tap its home!', signal));

  let isSize = startSize;
  let subCtrl: AbortController | null = null;

  const tabs = document.createElement('div');
  tabs.className = 'subtabs';
  const tabSort = document.createElement('button');
  tabSort.type = 'button'; tabSort.className = 'toy-pill toy-pill--mint subtab'; tabSort.textContent = 'SORT IT!';
  const tabSize = document.createElement('button');
  tabSize.type = 'button'; tabSize.className = 'toy-pill toy-pill--sunny subtab'; tabSize.textContent = 'BIGGEST LINE-UP!';
  tabs.append(tabSort, tabSize);

  const body = document.createElement('div');
  body.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;';
  stage.append(tabs, body);

  const runSub = () => {
    subCtrl?.abort();
    subCtrl = new AbortController();
    const sSig = AbortSignal.any([signal, subCtrl.signal]);
    tabSort.classList.toggle('is-active', !isSize);
    tabSize.classList.toggle('is-active', isSize);
    body.innerHTML = '';

    if (!isSize) {
      const queue = shuffle(SPACE_PLANETS).slice(0, 6);
      const total = queue.length;
      let sortedN = 0;
      let mistakes = 0;
      let current: PlanetInfo | null = null;

      const curHost = document.createElement('div');
      curHost.className = 'sort-stage';
      const bins = document.createElement('div');
      bins.className = 'space-sort-bins';

      const binRocky = document.createElement('button');
      binRocky.type = 'button'; binRocky.className = 'space-panel space-sort-bin space-sort-bin--rocky';
      binRocky.innerHTML = `<span class="bin-emblem"><img src="${getAsset('space-asteroid').path}" alt="" draggable="false"></span><span class="bin-head"><span class="toy-pill toy-pill--sky toy-pill--sm toy-pill--banner">SMALL &amp; ROCKY</span></span><span class="bin-items"></span>`;

      const binGiant = document.createElement('button');
      binGiant.type = 'button'; binGiant.className = 'space-panel space-sort-bin space-sort-bin--giant';
      binGiant.innerHTML = `<span class="bin-emblem bin-emblem--giant"><img src="${getAsset('planet-space').path}" alt="" draggable="false"></span><span class="bin-head"><span class="toy-pill toy-pill--grape toy-pill--sm toy-pill--banner">GIANT GAS &amp; ICE</span></span><span class="bin-items"></span>`;

      bins.append(binRocky, binGiant);

      const prog = document.createElement('p');
      prog.className = 'next-line';
      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);

      body.append(curHost, bins, prog, nextRow);

      const answer = (kind: 'rocky' | 'giant') => {
        if (!current) return;
        const p = current;
        if (p.kind === kind) {
          sortedN++;
          const targetBin = kind === 'rocky' ? binRocky : binGiant;
          const img = document.createElement('img');
          img.src = getAsset(p.assetId).path;
          img.alt = p.name;
          targetBin.querySelector('.bin-items')!.appendChild(img);
          audio.happyChime();
          burstElement(targetBin, 12);
          current = null;
          curHost.innerHTML = '';
          prog.textContent = `${sortedN} of ${total} sorted`;
          window.setTimeout(() => { if (!sSig.aborted) nextItem(); }, prefersReducedMotion() ? 160 : 280);
        } else {
          mistakes++;
          audio.tryChime();
          wobbleElement(curHost.firstElementChild);
          const rightBin = p.kind === 'rocky' ? binRocky : binGiant;
          rightBin.classList.add('is-hint');
          window.setTimeout(() => rightBin.classList.remove('is-hint'), 900);
          const giantSubtype = p.id === 'uranus' || p.id === 'neptune' ? 'giant ice planet' : 'giant gas planet';
          void audio.sayText(
            p.kind === 'rocky' ? `${p.name} is small and rocky!` : `${p.name} is a ${giantSubtype}!`,
            'try-again',
            { silentBubbleOnly: true },
          );
        }
      };

      const nextItem = () => {
        curHost.innerHTML = '';
        prog.textContent = `${sortedN} of ${total} sorted`;
        if (!queue.length) {
          current = null;
          storage.recordSkill('rocky_vs_giant', mistakes === 0);
          audio.celebrateChime();
          burstElement(bins, 20);
          void audio.sayText('All sorted! Small rocky planets close in, giant planets far out!', 'happy', { id: 'sp-all-sorted' });
          nextBtn.hidden = false;
          return;
        }
        current = queue.shift()!;
        const p = current;
        const b = document.createElement('button');
        b.type = 'button'; b.className = `big-planet big-planet--${p.kind}`; b.setAttribute('aria-label', p.name);
        b.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="${p.name}">`;
        b.addEventListener('click', () => {
          if (!isClickSuppressed()) {
            popElement(b);
            void audio.sayText(`${p.name}!`, 'thinking', { id: `sp-name-${p.id}` });
          }
        }, { signal: sSig });
        attachGhostDrag({
          handle: b,
          createGhost: () => {
            const g = document.createElement('div');
            const sz = p.kind === 'giant' ? 120 : 90;
            g.style.width = `${sz}px`; g.style.height = `${sz}px`;
            g.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="">`;
            return g;
          },
          getDropTargets: () => [
            { el: binRocky, pad: 16, id: 'rocky' },
            { el: binGiant, pad: 16, id: 'giant' },
          ],
          onDrop: (_x, _y, hit) => {
            if (hit?.id === 'rocky' || hit?.id === 'giant') answer(hit.id);
          },
          signal: sSig,
        });
        curHost.appendChild(b);
        if (sortedN === 0 && audio.shouldSpeakIntro('space.sort')) {
          void audio.sayText('Rocky or giant? Drag it or tap its home!', 'thinking', {
            id: 'sp-rocky-or-giant',
            bubbleText: `${p.name}! Rocky or giant?`,
          });
        } else {
          void audio.sayText(`${p.name}!`, 'thinking', {
            id: `sp-name-${p.id}`,
            bubbleText: `${p.name}! Rocky or giant?`,
          });
        }
      };

      binRocky.addEventListener('click', () => { popElement(binRocky); answer('rocky'); }, { signal: sSig });
      binGiant.addEventListener('click', () => { popElement(binGiant); answer('giant'); }, { signal: sSig });
      nextItem();
    } else {
      // BIGGEST LINE-UP — samples 3 distinct size tiers across all 8 planets (including Uranus & Neptune!)
      const tiers: PlanetInfo[][] = [
        [planetById('mercury')!, planetById('mars')!],
        [planetById('venus')!, planetById('earth')!],
        [planetById('neptune')!, planetById('uranus')!],
        [planetById('saturn')!, planetById('jupiter')!],
      ];
      const trio = sample(tiers, 3).map((tier) => pick(tier));
      const sorted = trio.slice().sort((a, b) => a.sizeD - b.sizeD);
      const orderMode = storage.levelOf('rocky_vs_giant') >= 2 && Math.random() < 0.6;
      const biggest = Math.random() < 0.5;
      const tapTarget = biggest ? sorted[2] : sorted[0];
      const picks: PlanetInfo[] = [];
      let mistakes = 0;
      let done = false;

      const banner = document.createElement('div');
      banner.className = 'toy-pill toy-pill--sunny toy-pill--banner det-clue';
      banner.textContent = orderMode ? '• ● ⬤  SMALLEST FIRST!' : biggest ? '⬤  TAP THE BIGGEST!' : '•  TAP THE SMALLEST!';

      const sizeStage = document.createElement('div');
      sizeStage.className = 'size-stage';
      const sizeLine = document.createElement('div');
      sizeLine.className = 'size-line';
      sizeLine.hidden = true;
      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action is-cta-ready'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);

      const planetBtnMap = new Map<string, HTMLButtonElement>();
      shuffle(trio).forEach((p) => {
        const sizeNorm = Math.max(0, Math.min(1, (p.sizeD - 112) / (320 - 112))).toFixed(3);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'size-planet';
        b.setAttribute('aria-label', p.name);
        b.style.setProperty('--size-norm', sizeNorm);
        b.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="${p.name}">`;
        planetBtnMap.set(p.id, b);
        b.addEventListener('click', () => {
          if (done) return;
          popElement(b);
          const want = orderMode ? sorted[picks.length] : tapTarget;
          planetBtnMap.forEach((btn) => btn.classList.remove('is-hint'));
          if (p.id === want.id) {
            audio.happyChime();
            burstElement(b, 12);
            picks.push(p);
            if (orderMode) {
              b.classList.add('is-in-line');
              sizeLine.hidden = false;
              const img = document.createElement('img');
              img.src = getAsset(p.assetId).path;
              img.alt = p.name;
              img.className = 'size-line-planet';
              img.style.setProperty('--size-norm', sizeNorm);
              sizeLine.appendChild(img);
            }
            if (!orderMode || picks.length === 3) {
              done = true;
              if (orderMode) {
                sizeStage.hidden = true;
                sizeLine.classList.add('is-complete');
              }
              storage.recordSkill('rocky_vs_giant', mistakes === 0);
              audio.celebrateChime();
              burstElement(orderMode ? sizeLine : sizeStage, 20);
              if (orderMode) {
                void audio.sayText('Awesome! Smallest to biggest!', 'happy', {
                  id: 'sp-line-up-win',
                  bubbleText: `You lined them up: ${sorted[0].name}, ${sorted[1].name}, and ${sorted[2].name}!`,
                });
              } else {
                void audio.sayText(p.fact, 'happy', { id: `sp-fact-${p.id}` });
              }
              nextBtn.hidden = false;
            } else {
              void audio.sayText(`${p.name}!`, 'happy', {
                id: `sp-name-${p.id}`,
                bubbleText: `${p.name}! Now pick the next bigger planet!`,
              });
            }
          } else {
            mistakes++;
            wobbleElement(b);
            planetBtnMap.get(want.id)?.classList.add('is-hint');
            audio.tryChime();
            if (orderMode && mistakes === 1) {
              void audio.sayText('Smallest first!', 'try-again', { id: 'sp-smallest-first' });
            } else {
              void audio.sayText(
                orderMode ? 'Pick the smallest one left!' : biggest ? 'Tap the biggest planet!' : 'Tap the smallest planet!',
                'try-again',
                { silentBubbleOnly: true },
              );
            }
          }
        }, { signal: sSig });
        sizeStage.appendChild(b);
      });

      body.append(banner, sizeStage, sizeLine, nextRow);
      const promptId = orderMode ? 'sp-line-up-prompt' : biggest ? 'sp-tap-biggest' : 'sp-tap-smallest';
      const promptText = orderMode ? 'Line them up from smallest to biggest!' : biggest ? 'Tap the BIGGEST planet!' : 'Tap the SMALLEST planet!';
      void audio.sayText(promptText, 'thinking', { id: promptId });
    }
  };

  tabSort.addEventListener('click', () => { isSize = false; audio.happyChime(); runSub(); }, { signal });
  tabSize.addEventListener('click', () => { isSize = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 5. MY SPACE STATION SANDBOX ================= */
const MAX_STATION_STICKERS = 24;

function renderStation(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('MY STATION', 'sunny', 'Drag space treasures into the sky — drag back to put away!', signal));

  const layout = document.createElement('div');
  layout.className = 'station-layout';
  const scene = document.createElement('div');
  scene.className = 'space-panel station-scene';
  const trayPanel = document.createElement('div');
  trayPanel.className = 'space-panel station-tray';
  const trayItems = document.createElement('div');
  trayItems.className = 'station-items';
  const clearBtn = document.createElement('button');
  clearBtn.type = 'button'; clearBtn.className = 'toy-pill toy-pill--coral toy-pill--sm'; clearBtn.textContent = 'CLEAR SPACE';
  trayPanel.append(trayItems, clearBtn);
  layout.append(scene, trayPanel);
  stage.appendChild(layout);

  let selected: string | null = null;
  let clearArmed = false;
  let clearArmTimer = 0;
  let renderCtrl: AbortController | null = null;
  signal.addEventListener('abort', () => window.clearTimeout(clearArmTimer), { once: true });

  const disarmClear = () => {
    clearArmed = false;
    window.clearTimeout(clearArmTimer);
    clearBtn.textContent = 'CLEAR SPACE';
  };

  const drawAll = () => {
    renderCtrl?.abort();
    renderCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, renderCtrl.signal]);

    const st = storage.getStation();
    trayItems.innerHTML = '';
    scene.innerHTML = '';

    const placeTreasure = (kind: string, xPct: number, yPct: number) => {
      disarmClear();
      if (st.placed.length >= MAX_STATION_STICKERS) {
        st.placed.shift();
      }
      st.placed.push({ kind, x: Math.min(91, Math.max(9, xPct)), y: Math.min(89, Math.max(11, yPct)) });
      storage.save();
      selected = null;
      audio.happyChime();
      drawAll();
      if (scene.lastElementChild) burstElement(scene.lastElementChild, 10);
    };

    STATION_TREASURES.forEach((item) => {
      const src = getAsset(item.assetId).path;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `station-item${selected === item.id ? ' is-selected' : ''}`;
      b.setAttribute('aria-label', item.name);
      b.innerHTML = `<img src="${src}" alt="${item.name}">`;
      b.addEventListener('click', () => {
        if (isClickSuppressed()) return;
        disarmClear();
        popElement(b);
        selected = selected === item.id ? null : item.id;
        drawAll();
        audio.happyChime();
      }, { signal: rSig });

      attachGhostDrag({
        handle: b,
        canDrag: () => true,
        createGhost: () => {
          const g = document.createElement('div');
          const gw = Math.round(item.w * 1.15);
          g.style.width = `${gw}px`; g.style.height = `${gw}px`;
          g.innerHTML = `<img src="${src}" alt="">`;
          return g;
        },
        getDropTargets: () => [{ el: scene, pad: 8 }],
        onDrop: (x, y, hit) => {
          if (!hit) return;
          const r = scene.getBoundingClientRect();
          placeTreasure(item.id, ((x - r.left) / r.width) * 100, ((y - r.top) / r.height) * 100);
        },
        signal: rSig,
      });

      trayItems.appendChild(b);
    });

    st.placed.forEach((p, idx) => {
      const item = STATION_TREASURES.find((t) => t.id === p.kind);
      if (!item) return;
      const el = document.createElement('div');
      el.className = 'station-placed';
      el.style.setProperty('--item-w', String(item.w));
      el.style.left = `${p.x}%`;
      el.style.top = `${p.y}%`;
      el.innerHTML = `<img src="${getAsset(item.assetId).path}" alt="${item.name}">`;

      let pid: number | null = null;
      let moved = false;
      let sx = 0, sy = 0;

      el.addEventListener('pointerdown', (ev: PointerEvent) => {
        if (pid !== null) return;
        ev.preventDefault();
        ev.stopPropagation();
        audio.ensureAudio();
        pid = ev.pointerId;
        sx = ev.clientX; sy = ev.clientY; moved = false;
        try { el.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
      }, { signal: rSig });

      el.addEventListener('pointermove', (ev: PointerEvent) => {
        if (ev.pointerId !== pid) return;
        ev.preventDefault();
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 12) moved = true;
        if (!moved) return;
        const r = scene.getBoundingClientRect();
        p.x = Math.min(95, Math.max(5, ((ev.clientX - r.left) / r.width) * 100));
        p.y = Math.min(92, Math.max(8, ((ev.clientY - r.top) / r.height) * 100));
        el.style.left = `${p.x}%`;
        el.style.top = `${p.y}%`;
        const tr = trayPanel.getBoundingClientRect();
        const overTray = ev.clientX >= tr.left - 14 && ev.clientX <= tr.right + 14 && ev.clientY >= tr.top - 14 && ev.clientY <= tr.bottom + 14;
        trayPanel.classList.toggle('is-over', overTray);
      }, { signal: rSig });

      const finish = (ev: PointerEvent, cancelled: boolean) => {
        if (ev.pointerId !== pid) return;
        try { if (el.hasPointerCapture(ev.pointerId)) el.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
        pid = null;
        trayPanel.classList.remove('is-over');
        if (cancelled) {
          storage.save();
          return;
        }
        const tr = trayPanel.getBoundingClientRect();
        const overTray = ev.clientX >= tr.left - 14 && ev.clientX <= tr.right + 14 && ev.clientY >= tr.top - 14 && ev.clientY <= tr.bottom + 14;
        if (moved && overTray) {
          // Intentional drag back into treasure tray puts the sticker away!
          st.placed.splice(idx, 1);
          storage.save();
          audio.happyChime();
          drawAll();
        } else if (!moved) {
          if (selected) {
            const r = scene.getBoundingClientRect();
            placeTreasure(selected, ((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100);
          } else {
            // Non-destructive tap: joyful bounce + sparkle instead of deleting the child's art!
            popElement(el);
            burstElement(el, 10);
            audio.happyChime();
          }
        } else {
          storage.save();
        }
      };
      el.addEventListener('pointerup', (ev) => finish(ev, false), { signal: rSig });
      el.addEventListener('pointercancel', (ev) => finish(ev, true), { signal: rSig });
      el.addEventListener('lostpointercapture', (ev) => finish(ev, true), { signal: rSig });
      scene.appendChild(el);
    });

    scene.addEventListener('click', (ev) => {
      if (!selected) return;
      if ((ev.target as HTMLElement).closest('.station-placed')) return;
      const r = scene.getBoundingClientRect();
      placeTreasure(selected, ((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100);
    }, { signal: rSig });
  };

  clearBtn.addEventListener('click', () => {
    popElement(clearBtn);
    if (!storage.getStation().placed.length) {
      disarmClear();
      return;
    }
    if (!clearArmed) {
      clearArmed = true;
      clearBtn.textContent = 'TAP AGAIN TO CLEAR';
      audio.tryChime();
      window.clearTimeout(clearArmTimer);
      clearArmTimer = window.setTimeout(disarmClear, 3200);
      return;
    }
    disarmClear();
    audio.happyChime();
    storage.getStation().placed = [];
    storage.save();
    drawAll();
  }, { signal });

  drawAll();
  void audio.sayId('space.stationHub', audio.shouldSpeakIntro('space.station') ? undefined : { silentBubbleOnly: true });
}
