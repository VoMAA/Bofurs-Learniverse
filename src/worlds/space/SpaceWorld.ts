/**
 * Space World — Build Solar System Orrery, Day & Night Earth Spin,
 * Planet Detective, Rocky vs. Giant Sort & Size Line-Up, Moon Shapes &
 * Space Spotter, and My Space Station Sandbox.
 */
import { audio } from '../../core/audio';
import { attachGhostDrag, isClickSuppressed } from '../../core/drag';
import { burstElement, popElement, prefersReducedMotion, wobbleElement } from '../../core/feedback';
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

const TREASURE_IDS = STATION_TREASURES.map((t) => t.id);

function winWithTreasure(base: string): string {
  const id = storage.awardStationItem(TREASURE_IDS);
  const item = id ? STATION_TREASURES.find((t) => t.id === id) : null;
  return item ? `${base} You won a ${item.name} for your Space Station!` : base;
}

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

/* ================= 1. BUILD SOLAR SYSTEM (ORRERY) ================= */
function renderBuild(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('BUILD IT!', 'sunny', 'Drag each planet onto its ring around the Sun!', signal));

  const layout = document.createElement('div');
  layout.className = 'build-layout';
  const orrery = document.createElement('div');
  orrery.className = 'space-panel orrery';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'orrery-rings');
  svg.setAttribute('viewBox', '0 0 740 740');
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
  tray.className = 'build-tray';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
  nextBtn.textContent = 'NEXT ➜';
  nextBtn.hidden = true;
  side.append(tray, nextBtn);

  layout.append(orrery, side);
  stage.appendChild(layout);

  const BOX = 740;
  const C = 370;
  let roundCtrl: AbortController | null = null;
  let placedMap: Record<string, HTMLElement> = {};
  const angles: Record<string, number> = {};
  let moonAngle = 300;
  let earthPos: { x: number; y: number } | null = null;
  let lastTs = 0;

  const placeDesign = (el: HTMLElement, x: number, y: number, size: number) => {
    el.style.left = `${(x / BOX) * 100}%`;
    el.style.top = `${(y / BOX) * 100}%`;
    el.style.width = `${(size / BOX) * 100}%`;
  };

  const orbitPos = (p: PlanetInfo) => {
    const a = ((angles[p.id] ?? p.angle) * Math.PI) / 180;
    return { x: C + p.orbitR * Math.cos(a), y: C + p.orbitR * Math.sin(a) };
  };

  const tick = (ts: number) => {
    if (signal.aborted) return;
    requestAnimationFrame(tick);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const scale = prefersReducedMotion() ? 0.25 : 1;
    for (const [id, el] of Object.entries(placedMap)) {
      const p = planetById(id);
      if (!p) continue;
      angles[id] = ((angles[id] ?? p.angle) + p.speed * dt * scale) % 360;
      const pos = orbitPos(p);
      placeDesign(el, pos.x, pos.y, p.placedSize);
      if (id === 'earth') earthPos = pos;
    }
    moonAngle = (moonAngle + 55 * dt * scale) % 360;
    if (earthPos) {
      const ep = planetById('earth')!;
      const rad = (moonAngle * Math.PI) / 180;
      const mx = earthPos.x + Math.cos(rad) * ep.placedSize * 0.72;
      const my = earthPos.y + Math.sin(rad) * ep.placedSize * 0.72;
      const hint = placedLayer.querySelector<HTMLElement>('.moon-ring-hint');
      if (hint) placeDesign(hint, earthPos.x, earthPos.y, ep.placedSize * 1.44);
      const mg = placedLayer.querySelector<HTMLElement>('.moon-ghost');
      if (mg) placeDesign(mg, mx, my, 44);
      const mp = placedLayer.querySelector<HTMLElement>('.placed-moon');
      if (mp) placeDesign(mp, mx, my, 44);
    }
  };
  requestAnimationFrame(tick);

  const startRound = () => {
    roundCtrl?.abort();
    roundCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, roundCtrl.signal]);

    const buildSet = SPACE_PLANETS.map((p) => p.id);
    const moonNeeded = false;
    placedMap = {};
    earthPos = null;
    SPACE_PLANETS.forEach((p) => { angles[p.id] = p.angle; });
    let moonPlaced = false;
    let mistakes = 0;
    let moonMistakes = 0;
    let selected: string | null = null;

    nextBtn.hidden = true;
    svg.innerHTML = '';
    ghostLayer.innerHTML = '';
    placedLayer.innerHTML = '';
    tray.innerHTML = '';

    const NS = 'http://www.w3.org/2000/svg';
    const orbitCircles: Record<string, SVGCircleElement> = {};
    buildSet.forEach((id) => {
      const p = planetById(id)!;
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', String(C));
      c.setAttribute('cy', String(C));
      c.setAttribute('r', String(p.orbitR));
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke', 'rgba(255,246,229,0.5)');
      c.setAttribute('stroke-width', '3');
      c.setAttribute('stroke-dasharray', '10 12');
      svg.appendChild(c);
      orbitCircles[id] = c;

      if (storage.guidesOn('planet_order_8')) {
        const g = document.createElement('div');
        g.className = 'ghost-planet';
        g.dataset.ghost = id;
        g.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="">`;
        const pos = orbitPos(p);
        placeDesign(g, pos.x, pos.y, p.placedSize);
        ghostLayer.appendChild(g);
      }
    });

    const clearOrbitHover = () => {
      for (const c of Object.values(orbitCircles)) {
        c.setAttribute('stroke', 'rgba(255,246,229,0.5)');
        c.setAttribute('stroke-width', '3');
        c.setAttribute('stroke-dasharray', '10 12');
      }
      placedLayer.querySelector<HTMLElement>('.moon-ring-hint')?.classList.remove('is-over');
    };

    const previewHover = (id: string, clientX: number, clientY: number) => {
      clearOrbitHover();
      const r = orrery.getBoundingClientRect();
      if (clientX < r.left - 34 || clientX > r.right + 34 || clientY < r.top - 34 || clientY > r.bottom + 34) return;
      const dx = ((clientX - r.left) * BOX) / Math.max(1, r.width);
      const dy = ((clientY - r.top) * BOX) / Math.max(1, r.height);

      if (id === 'moon') {
        if (!placedMap.earth) return;
        const ep = earthPos ?? orbitPos(planetById('earth')!);
        if (Math.hypot(dx - ep.x, dy - ep.y) < 115) {
          placedLayer.querySelector<HTMLElement>('.moon-ring-hint')?.classList.add('is-over');
        }
        return;
      }

      const dist = Math.hypot(dx - C, dy - C);
      let nearestId: string | null = null;
      let nearestDiff = Infinity;
      for (const oid of buildSet) {
        if (placedMap[oid]) continue;
        const op = planetById(oid)!;
        const diff = Math.abs(dist - op.orbitR);
        if (diff < nearestDiff) { nearestDiff = diff; nearestId = oid; }
      }
      if (nearestId && nearestDiff <= 32) {
        const ring = orbitCircles[nearestId];
        if (ring) {
          ring.setAttribute('stroke', '#FFC93C');
          ring.setAttribute('stroke-width', '6');
          ring.removeAttribute('stroke-dasharray');
        }
      }
    };

    const checkDone = () => {
      if (Object.keys(placedMap).length < buildSet.length) return;
      if (moonNeeded && !moonPlaced) return;
      storage.recordSkill('planet_order_8', mistakes === 0);
      audio.celebrateChime();
      burstElement(orrery, 22);
      audio.sayText(winWithTreasure('Yay! You built the whole solar system!'), 'happy');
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
      el.addEventListener('click', () => { popElement(el); audio.sayText(p.fact, 'happy'); }, { signal: rSig });
      placedLayer.appendChild(el);
      placedMap[p.id] = el;
      const pos = orbitPos(p);
      placeDesign(el, pos.x, pos.y, p.placedSize);
      if (p.id === 'earth') earthPos = pos;
      audio.happyChime();
      burstElement(el, 12);

      if (p.id === 'earth' && moonNeeded && !moonPlaced) {
        const hint = document.createElement('div');
        hint.className = 'moon-ring-hint';
        placedLayer.appendChild(hint);
        if (storage.guidesOn('planet_order_8')) {
          const mg = document.createElement('div');
          mg.className = 'moon-ghost';
          mg.style.opacity = '0.45';
          mg.innerHTML = `<img src="${getAsset('space-moon').path}" alt="">`;
          placedLayer.appendChild(mg);
        }
        audio.sayText(`${p.fact} Now place the Moon right beside Earth!`, 'happy');
      } else {
        audio.sayText(p.fact, 'happy');
      }
      checkDone();
    };

    const placeMoon = () => {
      tray.querySelector('[data-tray="moon"]')?.remove();
      placedLayer.querySelector('.moon-ghost')?.remove();
      placedLayer.querySelector('.moon-ring-hint')?.remove();
      const el = document.createElement('div');
      el.className = 'placed-moon';
      el.innerHTML = `<img src="${getAsset('space-moon').path}" alt="The Moon">`;
      placedLayer.appendChild(el);
      moonPlaced = true;
      audio.happyChime();
      burstElement(el, 12);
      storage.recordSkill('sun_earth_moon', moonMistakes === 0);
      audio.sayText('The Moon! It travels around Earth, again and again!', 'happy');
      checkDone();
    };

    const attemptPlace = (id: string, clientX: number, clientY: number) => {
      const r = orrery.getBoundingClientRect();
      if (clientX < r.left - 34 || clientX > r.right + 34 || clientY < r.top - 34 || clientY > r.bottom + 34) return;
      const dx = ((clientX - r.left) * BOX) / Math.max(1, r.width);
      const dy = ((clientY - r.top) * BOX) / Math.max(1, r.height);

      if (id === 'moon') {
        if (!placedMap.earth) { moonMistakes++; audio.tryChime(); audio.sayId('space.buildMoonFirst'); return; }
        const ep = earthPos ?? orbitPos(planetById('earth')!);
        if (Math.hypot(dx - ep.x, dy - ep.y) < 115) placeMoon();
        else { moonMistakes++; audio.tryChime(); audio.sayId('space.buildMoonClose'); }
        return;
      }

      const p = planetById(id);
      if (!p || placedMap[id]) return;
      const dist = Math.hypot(dx - C, dy - C);
      let nearestId: string | null = null;
      let nearestDiff = Infinity;
      for (const oid of buildSet) {
        if (placedMap[oid]) continue;
        const op = planetById(oid)!;
        const diff = Math.abs(dist - op.orbitR);
        if (diff < nearestDiff) { nearestDiff = diff; nearestId = oid; }
      }
      // Normalized snap tolerance (32 design units on nearest unplaced ring for 8 tight orbits)
      if (nearestId === id && Math.abs(dist - p.orbitR) <= 32) {
        placePlanet(p);
        return;
      }
      mistakes++;
      audio.gentleTry(`${p.name} is ${p.orderWord} from the Sun! ${dist < p.orbitR ? 'Try a ring farther out!' : 'Try a ring closer to the Sun!'}`);
    };

    const items = shuffle(buildSet);
    if (moonNeeded) items.push('moon');
    items.forEach((id) => {
      const isMoon = id === 'moon';
      const p = isMoon ? null : planetById(id)!;
      const name = isMoon ? 'Moon' : p!.name;
      const src = getAsset(isMoon ? 'space-moon' : p!.assetId).path;

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tray-planet';
      b.dataset.tray = id;
      b.innerHTML = `<img src="${src}" alt=""><span>${name.toUpperCase()}</span>`;
      b.addEventListener('click', () => {
        if (isClickSuppressed()) return;
        selected = selected === id ? null : id;
        tray.querySelectorAll('.tray-planet').forEach((x) => x.classList.toggle('is-selected', x === b && selected === id));
        popElement(b);
        audio.happyChime();
        audio.sayText(isMoon ? 'The Moon! It orbits Earth!' : p!.fact, 'listening');
      }, { signal: rSig });

      attachGhostDrag({
        handle: b,
        createGhost: () => {
          const g = document.createElement('div');
          g.style.width = '88px'; g.style.height = '88px';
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

    audio.sayId('space.build');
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
  holdBtn.className = 'toy-pill toy-pill--coral toy-pill--action';
  holdBtn.textContent = 'HOLD TO SPIN ↻';
  holdBtn.style.touchAction = 'none';
  skyWin.append(skyImg, skyLabel, holdBtn);

  layout.append(sun, earthWrap, skyWin);
  stage.append(targetPill, layout);

  let angle = 0;
  let target: 'day' | 'night' = 'night';
  let done = false;
  let wrongRelease = false;
  let holding = false;
  let dragPid: number | null = null;
  let moved = 0;
  let dwell = 0;
  let isDay = true;
  let lastTs = 0;

  const houseIsDay = () => {
    const a = (((180 + angle) % 360) + 360) % 360;
    return a > 90 && a < 270;
  };

  const updateVisual = (force: boolean) => {
    earthInner.style.transform = `rotate(${angle}deg)`;
    const rad = ((180 + angle) * Math.PI) / 180;
    house.style.left = `${50 + 36 * Math.cos(rad)}%`;
    house.style.top = `${50 + 36 * Math.sin(rad)}%`;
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
    done = false; wrongRelease = false; dwell = 0; moved = 0;
    target = Math.random() < 0.5 ? 'night' : 'day';
    angle = target === 'night' ? 0 : 180;
    targetPill.textContent = target === 'night' ? 'MAKE IT NIGHT! 🌙' : 'MAKE IT DAY! ☀️';
    updateVisual(true);
    audio.sayId(target === 'night' ? 'space.spinNight' : 'space.spinDay');
  };

  const complete = () => {
    if (done) return;
    done = true;
    holding = false;
    storage.recordSkill('day_night_rotation', !wrongRelease);
    storage.recordSkill('sun_earth_moon', !wrongRelease);
    audio.celebrateChime();
    burstElement(earthWrap, 22);
    const msg = winWithTreasure(
      target === 'night'
        ? 'Nighttime! The Sun is shining on the other side of Earth!'
        : 'Daytime! The warm Sun is shining on our house!',
    );
    void audio.sayText(msg, 'happy').then(() => {
      window.setTimeout(() => { if (!signal.aborted) startRound(); }, prefersReducedMotion() ? 500 : 1200);
    });
  };

  const releaseCheck = () => {
    if (done || moved <= 30) return;
    if ((target === 'day') === isDay) complete();
    else {
      wrongRelease = true;
      audio.tryChime();
      audio.sayId(target === 'night' ? 'space.spinMoreNight' : 'space.spinMoreDay');
    }
  };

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
    angle = (angle + deg) % 360;
    moved += Math.abs(deg);
    updateVisual(false);
  }, { signal });

  const endEarthDrag = (ev: PointerEvent, cancelled: boolean) => {
    if (ev.pointerId !== dragPid) return;
    try { if (earthWrap.hasPointerCapture(ev.pointerId)) earthWrap.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
    dragPid = null;
    lastAngle = null;
    if (!cancelled) releaseCheck();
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
      if (!cancelled) releaseCheck();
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
      angle = (angle + step) % 360;
      moved += step;
      updateVisual(false);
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

  const cluePill = document.createElement('div');
  cluePill.className = 'toy-pill toy-pill--grape toy-pill--banner det-clue';
  const choicesRow = document.createElement('div');
  choicesRow.className = 'det-choices';
  const nextRow = document.createElement('div');
  nextRow.className = 'action-row';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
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

    choices.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'det-planet';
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
          audio.sayText(winWithTreasure(`Yes! ${target.fact}`), 'happy');
          nextBtn.hidden = false;
        } else {
          mistakes++;
          wobbleElement(b);
          audio.gentleTry(`That’s ${p.name}! Look for ${target.trait}!`);
        }
      }, { signal });
      choicesRow.appendChild(b);
    });
    audio.sayText(`Who am I? ${target.clue}`, 'thinking');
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
      binRocky.type = 'button'; binRocky.className = 'space-panel space-sort-bin';
      binRocky.innerHTML = `<span class="bin-head"><img src="${getAsset('space-mercury').path}" alt=""><img src="${getAsset('space-earth').path}" alt=""><span class="toy-pill toy-pill--sky toy-pill--sm toy-pill--banner">SMALL &amp; ROCKY</span></span><span class="bin-items"></span>`;

      const binGiant = document.createElement('button');
      binGiant.type = 'button'; binGiant.className = 'space-panel space-sort-bin';
      binGiant.innerHTML = `<span class="bin-head"><img src="${getAsset('space-jupiter').path}" alt=""><img src="${getAsset('space-saturn').path}" alt=""><span class="toy-pill toy-pill--grape toy-pill--sm toy-pill--banner">GIANT GAS &amp; ICE</span></span><span class="bin-items"></span>`;

      bins.append(binRocky, binGiant);

      const prog = document.createElement('p');
      prog.className = 'next-line';
      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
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
          audio.sayText(kind === 'rocky' ? `${p.name} is small and rocky!` : `${p.name} is a giant ball of gas and ice!`, 'happy');
          window.setTimeout(() => { if (!sSig.aborted) nextItem(); }, prefersReducedMotion() ? 250 : 680);
        } else {
          mistakes++;
          wobbleElement(curHost.firstElementChild);
          audio.gentleTry(p.kind === 'rocky' ? `${p.name} is small and rocky like Earth!` : `${p.name} is a giant gas and ice planet!`);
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
          audio.sayText(winWithTreasure('All sorted! Small rocky planets close in, giant planets far out!'), 'happy');
          nextBtn.hidden = false;
          return;
        }
        current = queue.shift()!;
        const p = current;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'big-planet'; b.setAttribute('aria-label', p.name);
        b.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="${p.name}">`;
        b.addEventListener('click', () => { if (!isClickSuppressed()) { popElement(b); audio.sayText(p.fact, 'listening'); } }, { signal: sSig });
        attachGhostDrag({
          handle: b,
          createGhost: () => {
            const g = document.createElement('div');
            g.style.width = '104px'; g.style.height = '104px';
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
        audio.sayText(`${p.name}! Rocky or giant? Drag it or tap its home!`, 'thinking');
      };

      binRocky.addEventListener('click', () => { popElement(binRocky); answer('rocky'); }, { signal: sSig });
      binGiant.addEventListener('click', () => { popElement(binGiant); answer('giant'); }, { signal: sSig });
      nextItem();
    } else {
      // BIGGEST LINE-UP
      const trio = [
        pick([planetById('mercury')!, planetById('mars')!]),
        pick([planetById('venus')!, planetById('earth')!]),
        pick([planetById('jupiter')!, planetById('saturn')!]),
      ];
      const sorted = trio.slice().sort((a, b) => a.sizeD - b.sizeD);
      const orderMode = storage.levelOf('planet_traits') >= 2 && Math.random() < 0.6;
      const biggest = Math.random() < 0.5;
      const tapTarget = biggest ? sorted[2] : sorted[0];
      const picks: PlanetInfo[] = [];
      let mistakes = 0;
      let done = false;

      const banner = document.createElement('div');
      banner.className = 'toy-pill toy-pill--sunny toy-pill--banner det-clue';
      banner.textContent = orderMode ? 'SMALLEST FIRST — LINE THEM UP!' : biggest ? 'TAP THE BIGGEST!' : 'TAP THE SMALLEST!';

      const sizeStage = document.createElement('div');
      sizeStage.className = 'size-stage';
      const sizeLine = document.createElement('div');
      sizeLine.className = 'size-line';
      const nextRow = document.createElement('div');
      nextRow.className = 'action-row';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button'; nextBtn.className = 'toy-pill toy-pill--mint toy-pill--action'; nextBtn.textContent = 'NEXT ➜'; nextBtn.hidden = true;
      nextBtn.addEventListener('click', () => { popElement(nextBtn); runSub(); }, { signal: sSig });
      nextRow.appendChild(nextBtn);

      const scaleFactor = Math.min(1, (window.innerWidth - 80) / 860);
      shuffle(trio).forEach((p) => {
        const d = Math.max(76, Math.round(p.sizeD * scaleFactor));
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'size-planet'; b.setAttribute('aria-label', p.name);
        b.style.width = `${d}px`; b.style.height = `${d}px`;
        b.innerHTML = `<img src="${getAsset(p.assetId).path}" alt="${p.name}">`;
        b.addEventListener('click', () => {
          if (done) return;
          popElement(b);
          const want = orderMode ? sorted[picks.length] : tapTarget;
          if (p.id === want.id) {
            audio.happyChime();
            burstElement(b, 12);
            picks.push(p);
            if (orderMode) {
              b.classList.add('is-in-line');
              const img = document.createElement('img');
              img.src = getAsset(p.assetId).path;
              img.alt = p.name;
              img.style.width = `${Math.round(d * 0.65)}px`;
              img.style.height = `${Math.round(d * 0.65)}px`;
              sizeLine.appendChild(img);
            }
            if (!orderMode || picks.length === 3) {
              done = true;
              storage.recordSkill('planet_traits', mistakes === 0);
              audio.celebrateChime();
              burstElement(sizeStage, 20);
              audio.sayText(
                winWithTreasure(
                  orderMode
                    ? `You lined them up: ${sorted[0].name}, ${sorted[1].name}, and big ${sorted[2].name}!`
                    : `Yes! ${p.fact}`,
                ),
                'happy',
              );
              nextBtn.hidden = false;
            } else {
              audio.sayText(`${p.name}! Now pick the next bigger planet!`, 'happy');
            }
          } else {
            mistakes++;
            wobbleElement(b);
            audio.gentleTry(
              orderMode
                ? want.sizeD < p.sizeD ? `Smallest first! ${p.name} is too big to go next!` : `${p.name} comes later in the line!`
                : tapTarget.sizeD > p.sizeD ? `${p.name} is smaller! Find the biggest planet!` : `${p.name} is bigger! Find the tiniest planet!`,
            );
          }
        }, { signal: sSig });
        sizeStage.appendChild(b);
      });

      body.append(banner, sizeStage, sizeLine, nextRow);
      audio.sayText(
        orderMode ? 'Line them up from smallest to biggest!' : biggest ? 'Tap the BIGGEST planet!' : 'Tap the SMALLEST planet!',
        'thinking',
      );
    }
  };

  tabSort.addEventListener('click', () => { isSize = false; audio.happyChime(); runSub(); }, { signal });
  tabSize.addEventListener('click', () => { isSize = true; audio.happyChime(); runSub(); }, { signal });
  runSub();
}

/* ================= 5. MY SPACE STATION SANDBOX ================= */
function renderStation(stage: HTMLElement, signal: AbortSignal): void {
  stage.appendChild(makeHead('MY STATION', 'sunny', 'Drag your space treasures into the sky!', signal));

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

  const initSt = storage.getStation();
  if (initSt.placed.length === 0 && Object.keys(initSt.unlocked).length === 0) {
    initSt.unlocked.rover = 1;
    initSt.unlocked.satellite = 1;
    initSt.placed.push(
      { kind: 'rover', x: 34, y: 74 },
      { kind: 'satellite', x: 70, y: 30 },
    );
    storage.save();
  }

  let selected: string | null = null;
  let renderCtrl: AbortController | null = null;

  const stockOf = (id: string) => {
    const st = storage.getStation();
    const unlocked = st.unlocked[id] ?? 0;
    const placed = st.placed.filter((p) => p.kind === id).length;
    return Math.max(0, unlocked - placed);
  };

  const drawAll = () => {
    renderCtrl?.abort();
    renderCtrl = new AbortController();
    const rSig = AbortSignal.any([signal, renderCtrl.signal]);

    const st = storage.getStation();
    trayItems.innerHTML = '';
    scene.innerHTML = '';

    const placeTreasure = (kind: string, xPct: number, yPct: number) => {
      if (stockOf(kind) <= 0) { audio.tryChime(); audio.sayId('space.stationEmpty'); return; }
      st.placed.push({ kind, x: Math.min(95, Math.max(5, xPct)), y: Math.min(92, Math.max(8, yPct)) });
      storage.save();
      selected = null;
      audio.happyChime();
      drawAll();
      if (scene.lastElementChild) burstElement(scene.lastElementChild, 10);
    };

    STATION_TREASURES.forEach((item) => {
      const unlocked = st.unlocked[item.id] ?? 0;
      const stock = stockOf(item.id);
      const src = getAsset(item.assetId).path;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `station-item${unlocked === 0 ? ' is-locked' : ''}${selected === item.id ? ' is-selected' : ''}`;
      b.innerHTML = `<img src="${src}" alt="${item.name}"><span>${unlocked === 0 ? '🔒' : `×${stock}`}</span>`;
      b.addEventListener('click', () => {
        if (isClickSuppressed()) return;
        popElement(b);
        if (unlocked === 0) { audio.tryChime(); audio.sayId('space.stationLocked'); return; }
        selected = selected === item.id ? null : item.id;
        drawAll();
        audio.happyChime();
        audio.sayText(`${item.name}! Tap the sky to place it!`, 'happy');
      }, { signal: rSig });

      attachGhostDrag({
        handle: b,
        canDrag: () => stockOf(item.id) > 0,
        createGhost: () => {
          const g = document.createElement('div');
          const gw = Math.round(item.w * 1.25);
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
      el.style.width = `${Math.round(item.w * 1.25)}px`;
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
      }, { signal: rSig });

      const finish = (ev: PointerEvent, cancelled: boolean) => {
        if (ev.pointerId !== pid) return;
        try { if (el.hasPointerCapture(ev.pointerId)) el.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
        pid = null;
        if (cancelled) {
          storage.save();
          return;
        }
        if (!moved) {
          st.placed.splice(idx, 1);
          storage.save();
          audio.happyChime();
          audio.sayId('space.stationReturn');
          drawAll();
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
      if (!selected || ev.target !== scene) return;
      const r = scene.getBoundingClientRect();
      placeTreasure(selected, ((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100);
    }, { signal: rSig });
  };

  clearBtn.addEventListener('click', () => {
    popElement(clearBtn);
    audio.happyChime();
    storage.getStation().placed = [];
    storage.save();
    drawAll();
    audio.sayId('space.stationCleared');
  }, { signal });

  drawAll();
  audio.sayId('space.stationHub');
}
