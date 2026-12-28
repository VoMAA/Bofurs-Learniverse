/**
 * BofurBuddy Component — reactive astronaut corgi mascot + chunky speech bubble.
 * Automatically updates Bofur's pose and bubble text whenever `audio.say*` fires.
 */
import { audio } from '../core/audio';
import { burstElement, popElement, wobbleElement } from '../core/feedback';
import { getAsset } from '../data/assets';
import { POSE_ASSET_MAP, type BofurPose } from '../data/bofurVoice';

export interface BofurBuddyOptions {
  initialText: string;
  initialPose?: BofurPose;
  compact?: boolean;
  onTap?: () => void;
  signal: AbortSignal;
}

export function createBofurBuddy(opts: BofurBuddyOptions): HTMLElement {
  const root = document.createElement('div');
  root.className = `bofur-buddy${opts.compact ? ' bofur-buddy--compact' : ''}`;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bofur-avatar-btn';
  btn.setAttribute('aria-label', 'Tap Bofur to hear him again');

  const halo = document.createElement('span');
  halo.className = 'bofur-halo';
  halo.setAttribute('aria-hidden', 'true');

  const img = document.createElement('img');
  img.alt = 'Bofur the astronaut corgi';
  img.draggable = false;

  btn.append(halo, img);

  const bubble = document.createElement('button');
  bubble.type = 'button';
  bubble.className = 'bofur-bubble';
  bubble.setAttribute('aria-live', 'polite');
  bubble.setAttribute('aria-label', 'Tap speech bubble to hear Bofur again');
  bubble.textContent = opts.initialText;

  let currentFallback = '';
  img.addEventListener(
    'error',
    () => {
      if (currentFallback && !img.src.endsWith(currentFallback)) {
        img.src = currentFallback;
      }
    },
    { signal: opts.signal },
  );

  const setPose = (pose: BofurPose) => {
    btn.dataset.pose = pose;
    const asset = getAsset(POSE_ASSET_MAP[pose]);
    const fallback = asset.fallbackId ? getAsset(asset.fallbackId as import('../data/assets').AssetId) : asset;
    currentFallback = fallback.path;
    img.src = asset.ready ? asset.path : fallback.path;
  };

  setPose(opts.initialPose ?? 'waving');

  const handleTap = (sourceEl: HTMLElement) => {
    audio.ensureAudio();
    popElement(sourceEl);
    if (sourceEl !== btn) popElement(btn);
    if (audio.isMuted()) {
      const soundBtn = document.querySelector<HTMLElement>('.top-sound-btn');
      if (soundBtn) wobbleElement(soundBtn);
      return;
    }
    burstElement(sourceEl, 10);
    audio.puppyChirp();
    if (opts.onTap) {
      opts.onTap();
    } else {
      audio.repeatLast();
    }
  };

  btn.addEventListener('click', () => handleTap(btn), { signal: opts.signal });
  bubble.addEventListener('click', () => handleTap(bubble), { signal: opts.signal });

  const unsub = audio.onSpeech((line) => {
    bubble.textContent = line.text;
    setPose(line.pose);
    popElement(bubble);
  });
  opts.signal.addEventListener('abort', unsub);

  root.append(btn, bubble);
  return root;
}
