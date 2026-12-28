/**
 * Home Page — The Golden Reference Screen of Bofur's Learniverse.
 * Preserves the exact foil-balloon title, rocket + Bofur + moon toys,
 * first-open intro overlay, and 6 floating planet worlds with Option A soft pill banners.
 */
import { audio } from '../../core/audio';
import { burstElement, nudgeSoundBtnIfMuted, popElement, prefersReducedMotion } from '../../core/feedback';
import { router, type WorldId } from '../../core/router';
import { storage } from '../../core/storage';
import { getAsset, type AssetAccent, type AssetId } from '../../data/assets';
import { createTopBar } from '../../ui/TopBar';
import './home.css';

interface PlanetConfig {
  world: WorldId;
  label: string;
  assetId: AssetId;
  pill: AssetAccent;
  alt: string;
}

const HOME_PLANETS: readonly PlanetConfig[] = [
  { world: 'phonics', label: 'PHONICS', assetId: 'planet-phonics', pill: 'sunny', alt: 'Smiling sunny yellow Sun with letters A and single-storey a' },
  { world: 'counting', label: 'COUNTING', assetId: 'planet-counting', pill: 'mint', alt: 'Smiling mint crescent moon cradling counting spheres 1, 2, and 3' },
  { world: 'space', label: 'SPACE', assetId: 'planet-space', pill: 'sky', alt: 'Smiling blue ringed gas giant with a coral toy rocket' },
  { world: 'colours', label: 'COLOURS', assetId: 'planet-colours', pill: 'coral', alt: 'Smiling rainbow paint nebula cloud with a wooden paintbrush' },
  { world: 'shapes', label: 'SHAPES', assetId: 'planet-shapes', pill: 'sunny', alt: 'Smiling yellow star-asteroid with blue square, coral triangle, and mint circle' },
  { world: 'memory', label: 'MEMORY', assetId: 'planet-memory', pill: 'grape', alt: 'Smiling purple shooting comet carrying matching star cards' },
];

export function mountHome(container: HTMLElement, signal: AbortSignal): void {
  const topBar = createTopBar({
    world: 'home',
    hideBack: true,
    signal,
  });

  const stage = document.createElement('main');
  stage.className = 'home-stage';

  // ---- Top Hero Row: Rocket + Bofur | Foil Balloon Title | Smiling Moon ----
  const header = document.createElement('header');
  header.className = 'home-top';

  const heroCluster = document.createElement('div');
  heroCluster.className = 'hero-cluster';
  heroCluster.innerHTML = `<div class="hero-glow" aria-hidden="true"></div>`;

  const rocketBtn = document.createElement('button');
  rocketBtn.type = 'button';
  rocketBtn.className = 'scene-toy-btn rocket-btn';
  rocketBtn.setAttribute('aria-label', 'Coral space rocket');
  rocketBtn.innerHTML = `<img src="${getAsset('home-rocket').path}" alt="Smiling coral space rocket" draggable="false">`;
  rocketBtn.addEventListener(
    'click',
    () => {
      audio.ensureAudio();
      popElement(rocketBtn);
      burstElement(rocketBtn, 14);
      audio.rocketLaunch();
    },
    { signal },
  );

  const bofurBtn = document.createElement('button');
  bofurBtn.type = 'button';
  bofurBtn.className = 'scene-toy-btn bofur-btn';
  bofurBtn.setAttribute('aria-label', 'Bofur the astronaut corgi');
  bofurBtn.innerHTML = `<img src="${getAsset('bofur-astronaut').path}" alt="Bofur the corgi waving in a space suit" draggable="false">`;
  bofurBtn.addEventListener(
    'click',
    () => {
      audio.ensureAudio();
      popElement(bofurBtn);
      burstElement(bofurBtn, 14);
      nudgeSoundBtnIfMuted(audio.isMuted());
      audio.puppyChirp();
      void audio.sayId('home.bofurTap');
    },
    { signal },
  );

  heroCluster.append(rocketBtn, bofurBtn);

  const title = document.createElement('h1');
  title.className = 'learniverse-title';
  title.setAttribute('aria-label', "Bofur's Learniverse");
  title.innerHTML = `
    <span class="line line--bofur" aria-hidden="true"><span class="ltr" data-ltr="B" style="--lc:var(--coral);--dy:.05em;--rot:-3.5deg;--sc:1.04;--d:0s">B</span><span class="ltr" data-ltr="o" style="--lc:var(--sunny);--dy:.02em;--rot:-2deg;--sc:1;--d:-.4s">o</span><span class="ltr" data-ltr="f" style="--lc:var(--mint);--dy:0em;--rot:-.7deg;--sc:1.02;--d:-.8s">f</span><span class="ltr" data-ltr="u" style="--lc:var(--sky);--dy:0em;--rot:.7deg;--sc:1;--d:-1.2s">u</span><span class="ltr" data-ltr="r" style="--lc:var(--grape);--dy:.02em;--rot:2deg;--sc:1.02;--d:-1.6s">r</span><span class="star-apos">&#9733;</span><span class="ltr" data-ltr="s" style="--lc:var(--coral);--dy:.05em;--rot:3.5deg;--sc:1.03;--d:-2s">s</span></span>
    <span class="line line--learniverse" aria-hidden="true"><span class="ltr ltr--ringed" data-ltr="L" style="--lc:var(--mint);--dy:.055em;--rot:-4deg;--sc:1.02;--d:-.2s"><span class="ring-glow"></span><span class="ring ring--back"></span>L<span class="ring ring--front"></span></span><span class="ltr" data-ltr="e" style="--lc:var(--grape);--dy:.035em;--rot:-3.2deg;--sc:1;--d:-.6s">e</span><span class="ltr" data-ltr="a" style="--lc:var(--coral);--dy:.02em;--rot:-2.4deg;--sc:1.03;--d:-1s">a</span><span class="ltr" data-ltr="r" style="--lc:var(--sunny);--dy:.009em;--rot:-1.6deg;--sc:1;--d:-1.4s">r</span><span class="ltr" data-ltr="n" style="--lc:var(--mint);--dy:.002em;--rot:-.8deg;--sc:1.02;--d:-1.8s">n</span><span class="ltr ltr--i" data-ltr="&#305;" style="--lc:var(--sky);--dy:0em;--rot:0deg;--sc:1;--d:-2.2s">&#305;<span class="star-dot">&#9733;</span></span><span class="ltr" data-ltr="v" style="--lc:var(--grape);--dy:.002em;--rot:.8deg;--sc:1.02;--d:-2.6s">v</span><span class="ltr" data-ltr="e" style="--lc:var(--coral);--dy:.009em;--rot:1.6deg;--sc:1;--d:-3s">e</span><span class="ltr" data-ltr="r" style="--lc:var(--sunny);--dy:.02em;--rot:2.4deg;--sc:1.02;--d:-.5s">r</span><span class="ltr" data-ltr="s" style="--lc:var(--sky);--dy:.035em;--rot:3.2deg;--sc:1;--d:-.9s">s</span><span class="ltr" data-ltr="e" style="--lc:var(--grape);--dy:.055em;--rot:4deg;--sc:1.02;--d:-1.3s">e</span></span>
  `;

  const moonBtn = document.createElement('button');
  moonBtn.type = 'button';
  moonBtn.className = 'scene-toy-btn moon-btn';
  moonBtn.setAttribute('aria-label', 'Smiling crescent moon');
  moonBtn.innerHTML = `<img src="${getAsset('home-moon').path}" alt="Smiling crescent moon" draggable="false">`;
  moonBtn.addEventListener(
    'click',
    () => {
      audio.ensureAudio();
      popElement(moonBtn);
      burstElement(moonBtn, 12);
      audio.moonChime();
    },
    { signal },
  );

  header.append(heroCluster, title, moonBtn);

  // ---- Six Floating Planet Destinations ----
  const nav = document.createElement('nav');
  nav.className = 'planets-stage';
  nav.setAttribute('aria-label', 'Learning Worlds');

  let navigating = false;
  HOME_PLANETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `planet-dest planet-dest--${p.world}`;
    btn.setAttribute('aria-label', p.label);
    btn.innerHTML = `
      <span class="planet-bob">
        <span class="planet-art-wrap">
          <span class="planet-glow" aria-hidden="true"></span>
          <img class="planet-art" src="${getAsset(p.assetId).path}" alt="${p.alt}" draggable="false">
        </span>
        <span class="toy-pill toy-pill--${p.pill} planet-banner">${p.label}</span>
      </span>
    `;
    btn.addEventListener(
      'click',
      () => {
        if (navigating) return;
        navigating = true;
        audio.ensureAudio();
        popElement(btn);
        burstElement(btn, 14);
        audio.happyChime();
        window.setTimeout(() => {
          if (!signal.aborted) router.go(p.world, 'hub');
        }, prefersReducedMotion() ? 70 : 170);
      },
      { signal },
    );
    nav.appendChild(btn);
  });

  stage.append(header, nav);
  container.append(topBar, stage);

  // ---- Optional First-Open Intro Video Overlay ----
  maybeMountIntro(container, signal);
}

function maybeMountIntro(container: HTMLElement, signal: AbortSignal): void {
  const hashQuery = window.location.hash.includes('?') ? window.location.hash.slice(window.location.hash.indexOf('?')) : '';
  const searchParams = new URLSearchParams(window.location.search || '');
  const hashParams = new URLSearchParams(hashQuery);
  const forceIntro = searchParams.get('intro') === '1' || hashParams.get('intro') === '1';
  const skipIntro = searchParams.get('skipIntro') === '1' || hashParams.get('skipIntro') === '1';
  const introAsset = getAsset('intro-video');
  if (skipIntro || (!forceIntro && (!introAsset.ready || storage.isIntroSeen() || prefersReducedMotion()))) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'intro-overlay';

  const video = document.createElement('video');
  video.className = 'intro-video';
  video.autoplay = true;
  video.muted = audio.isMuted();
  video.playsInline = true;
  video.preload = 'auto';
  video.src = introAsset.path;

  const unmuteBtn = document.createElement('button');
  unmuteBtn.type = 'button';
  unmuteBtn.className = 'toy-pill toy-pill--sky intro-unmute';
  unmuteBtn.textContent = '🔊 TAP FOR SOUND';
  unmuteBtn.hidden = true;

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'toy-pill toy-pill--sunny intro-skip';
  skip.textContent = 'PLAY!';
  skip.setAttribute('aria-label', 'Start exploring');

  let closing = false;
  let safetyTimer = 0;

  const close = () => {
    if (closing) return;
    closing = true;
    window.clearTimeout(safetyTimer);
    storage.markIntroSeen();
    overlay.classList.add('is-hiding');
    try { video.pause(); } catch { /* ignore */ }
    window.setTimeout(() => overlay.remove(), 460);
  };

  // Generous safety timeout so the full ~6.9s voice + chime clip always finishes cleanly
  safetyTimer = window.setTimeout(close, 9500);
  video.addEventListener(
    'loadedmetadata',
    () => {
      if (Number.isFinite(video.duration) && video.duration > 1) {
        window.clearTimeout(safetyTimer);
        safetyTimer = window.setTimeout(close, Math.ceil(video.duration * 1000) + 1800);
      }
    },
    { signal },
  );

  signal.addEventListener('abort', () => {
    window.clearTimeout(safetyTimer);
    try { video.pause(); } catch { /* ignore */ }
    overlay.remove();
  });

  video.addEventListener('ended', close, { signal });
  video.addEventListener('error', close, { signal });

  unmuteBtn.addEventListener(
    'click',
    (ev) => {
      ev.stopPropagation();
      audio.ensureAudio();
      video.muted = false;
      unmuteBtn.hidden = true;
      popElement(unmuteBtn);
      void video.play().catch(() => {});
    },
    { signal },
  );

  skip.addEventListener(
    'click',
    (ev) => {
      ev.stopPropagation();
      audio.ensureAudio();
      popElement(skip);
      audio.happyChime();
      close();
    },
    { signal },
  );
  overlay.addEventListener(
    'click',
    () => {
      audio.ensureAudio();
      if (video.muted && !audio.isMuted()) {
        video.muted = false;
        unmuteBtn.hidden = true;
        void video.play().catch(() => {});
      } else {
        close();
      }
    },
    { signal },
  );

  overlay.append(video, unmuteBtn, skip);
  container.appendChild(overlay);

  // Try unmuted autoplay first (works on Capacitor Android & permitted browsers);
  // gracefully fall back to muted autoplay + TAP FOR SOUND pill if blocked by browser policy
  video.play().catch(() => {
    if (!video.muted) {
      video.muted = true;
      if (!audio.isMuted()) unmuteBtn.hidden = false;
      video.play().catch(close);
    } else {
      close();
    }
  });
}
