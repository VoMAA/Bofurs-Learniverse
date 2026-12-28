/**
 * Shared World Hub Renderer — ensures all 6 learning worlds share the exact
 * Home Page design language: floating world planet + radial glow + pill title
 * banner + BofurBuddy + asymmetric floating destinations.
 */
import { audio } from '../core/audio';
import { burstElement, popElement, prefersReducedMotion } from '../core/feedback';
import { getAsset, type AssetAccent, type AssetId } from '../data/assets';
import type { BofurLineId } from '../data/bofurVoice';
import { createArtSlot } from './ArtSlot';
import { createBalloonTitle } from './BalloonTitle';
import { createBofurBuddy } from './BofurBuddy';

export interface HubDestination {
  id: string;
  label: string;
  accent: AssetAccent;
  assetId?: AssetId;
  previewSymbol?: string;
  customVisual?: () => HTMLElement;
  onSelect: () => void;
}

export interface WorldHubOptions {
  planetAssetId: AssetId;
  planetGlowRgba: string;
  title: string;
  titleAccent: AssetAccent;
  greetingId: BofurLineId;
  bofurTapId: BofurLineId;
  destinations: HubDestination[];
  gridVariant?: '6' | '5' | '4';
  signal: AbortSignal;
}

const ACCENT_GLOW: Record<AssetAccent, string> = {
  sunny: 'rgba(255, 201, 60, 0.44)',
  mint: 'rgba(78, 205, 196, 0.44)',
  sky: 'rgba(78, 168, 255, 0.46)',
  coral: 'rgba(255, 107, 107, 0.46)',
  grape: 'rgba(155, 93, 229, 0.48)',
};

export function createWorldHub(opts: WorldHubOptions): HTMLElement {
  const wrap = document.createElement('section');
  wrap.className = 'world-stage';
  wrap.setAttribute('aria-label', `${opts.title} hub`);

  const head = document.createElement('div');
  head.className = 'hub-head';

  const brand = document.createElement('div');
  brand.className = 'hub-brand';

  const planetBtn = document.createElement('button');
  planetBtn.type = 'button';
  planetBtn.className = 'hub-planet-btn';
  planetBtn.setAttribute('aria-label', `${opts.title} planet`);
  const glow = document.createElement('span');
  glow.className = 'hub-planet-glow';
  glow.style.background = `radial-gradient(circle, ${opts.planetGlowRgba} 0%, transparent 72%)`;
  const planetImg = document.createElement('img');
  planetImg.src = getAsset(opts.planetAssetId).path;
  planetImg.alt = `${opts.title} planet`;
  planetImg.draggable = false;
  planetBtn.append(glow, planetImg);
  planetBtn.addEventListener(
    'click',
    () => {
      audio.ensureAudio();
      popElement(planetBtn);
      burstElement(planetBtn, 12);
      audio.happyChime();
    },
    { signal: opts.signal },
  );

  const titleEl = createBalloonTitle(opts.title, {
    size: 'hub',
    accent: opts.titleAccent,
    tag: 'h1',
    className: 'hub-balloon-title',
  });
  brand.append(planetBtn, titleEl);

  const bofur = createBofurBuddy({
    initialText: '',
    initialPose: 'waving',
    onTap: () => audio.sayId(opts.bofurTapId),
    signal: opts.signal,
  });

  head.append(brand, bofur);

  const grid = document.createElement('nav');
  const variant = opts.gridVariant ?? (opts.destinations.length === 4 ? '4' : opts.destinations.length === 5 ? '5' : '6');
  grid.className = `hub-grid${variant === '4' ? ' hub-grid--4' : variant === '5' ? ' hub-grid--5' : ''}`;
  grid.setAttribute('aria-label', `${opts.title} activities`);

  let navigating = false;
  opts.destinations.forEach((d, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `hub-dest hub-dest--bob-${(idx % 3) + 1}`;
    btn.setAttribute('aria-label', d.label);

    const bob = document.createElement('span');
    bob.className = 'hub-dest-bob';

    const visual = document.createElement('span');
    visual.className = 'hub-dest-visual';
    visual.setAttribute('aria-hidden', 'true');

    const destGlow = document.createElement('span');
    destGlow.className = 'hub-dest-glow';
    destGlow.style.background = `radial-gradient(circle, ${ACCENT_GLOW[d.accent]} 0%, transparent 72%)`;
    visual.appendChild(destGlow);

    if (d.customVisual) {
      visual.appendChild(d.customVisual());
    } else if (d.assetId) {
      visual.appendChild(createArtSlot({ assetId: d.assetId, previewSymbol: d.previewSymbol }));
    }

    const label = document.createElement('span');
    label.className = `toy-pill toy-pill--${d.accent} hub-dest-banner`;
    label.textContent = d.label;

    bob.append(visual, label);
    btn.appendChild(bob);
    btn.addEventListener(
      'click',
      () => {
        if (navigating) return;
        navigating = true;
        audio.ensureAudio();
        popElement(btn);
        burstElement(btn, 12);
        audio.happyChime();
        window.setTimeout(() => {
          if (!opts.signal.aborted) d.onSelect();
        }, prefersReducedMotion() ? 60 : 150);
      },
      { signal: opts.signal },
    );
    grid.appendChild(btn);
  });

  wrap.append(head, grid);
  void audio.sayId(opts.greetingId, { silentBubbleOnly: true });
  return wrap;
}
