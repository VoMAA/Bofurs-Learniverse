/**
 * Tactile Visual Feedback Engine:
 * - Squash-and-stretch (<100ms)
 * - Star spark bursts using DESIGN_SYSTEM tokens
 * - Ambient twinkling starlight glints
 * - Reduced motion detection
 */

import { storage } from './storage';

const BURST_COLORS = ['#FFC93C', '#FF6B6B', '#4ECDC4', '#9B5DE5', '#4EA8FF', '#FFF6E5'] as const;

let colorCycle = 0;

export function prefersReducedMotion(): boolean {
  return (
    storage.getCalmMode() ||
    Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

export function popElement(el: Element | null): void {
  if (!el || !(el instanceof HTMLElement)) return;
  el.classList.remove('is-popped');
  void el.offsetWidth;
  el.classList.add('is-popped');
  window.setTimeout(() => el.classList.remove('is-popped'), 380);
}

export function wobbleElement(el: Element | null): void {
  if (!el || !(el instanceof HTMLElement)) return;
  el.classList.remove('is-wobble');
  void el.offsetWidth;
  el.classList.add('is-wobble');
  window.setTimeout(() => el.classList.remove('is-wobble'), 480);
}

export function nudgeSoundBtnIfMuted(isMuted: boolean): boolean {
  if (!isMuted || typeof document === 'undefined') return false;
  wobbleElement(document.querySelector('.top-sound-btn'));
  return true;
}

export function spawnBurst(x: number, y: number, count = 12): void {
  const layer = document.getElementById('burst-layer');
  if (!layer) return;
  const reduced = prefersReducedMotion();
  const n = reduced ? Math.min(5, count) : count;

  for (let i = 0; i < n; i++) {
    const spark = document.createElement('span');
    const angle = (Math.PI * 2 * i) / n + (Math.random() * 0.35 - 0.17);
    const dist = (reduced ? 26 : 48) + Math.random() * 44;
    spark.className = 'burst-spark' + (i % 2 === 0 ? ' is-big' : '');
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.background = BURST_COLORS[(i + colorCycle) % BURST_COLORS.length];
    spark.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    spark.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
    spark.style.setProperty('--rot', `${Math.round(Math.random() * 180 - 90)}deg`);
    layer.appendChild(spark);
    window.setTimeout(() => spark.remove(), 680);
  }
  colorCycle = (colorCycle + 1) % BURST_COLORS.length;
}

export function burstElement(el: Element | null, count = 12): void {
  if (!el) return;
  const r = el.getBoundingClientRect();
  spawnBurst(r.left + r.width / 2, r.top + r.height / 2, count);
}

export function populateTwinkleLayer(layer: HTMLElement): void {
  layer.innerHTML = '';
  const spots: ReadonlyArray<[number, number, number, boolean]> = [
    [7, 14, 7, true],
    [19, 44, 6, false],
    [32, 11, 7, false],
    [44, 52, 5, true],
    [67, 12, 8, true],
    [74, 48, 6, false],
    [91, 41, 7, true],
    [11, 88, 6, false],
    [48, 92, 6, true],
    [88, 86, 7, false],
    [58, 37, 5, false],
    [26, 76, 6, true],
  ];
  spots.forEach(([x, y, size, sunny], idx) => {
    const dot = document.createElement('span');
    dot.className = 'twinkle-dot' + (sunny ? ' is-sunny' : '');
    dot.style.left = `${x}%`;
    dot.style.top = `${y}%`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.animationDelay = `${(-(idx * 0.45)).toFixed(2)}s`;
    dot.style.animationDuration = `${2.8 + (idx % 3) * 0.8}s`;
    layer.appendChild(dot);
  });

  // Storybook 4-point diamond stars matching references/home-screen-target.webp
  const diamonds: ReadonlyArray<[number, number, number, boolean]> = [
    [5, 28, 22, false],
    [93, 18, 24, false],
    [15, 72, 18, true],
    [84, 64, 22, false],
    [62, 16, 18, true],
    [36, 86, 20, false],
  ];
  diamonds.forEach(([x, y, size, cream], idx) => {
    const star = document.createElement('span');
    star.className = 'twinkle-star' + (cream ? ' is-cream' : '');
    star.textContent = '✦';
    star.style.left = `${x}%`;
    star.style.top = `${y}%`;
    star.style.fontSize = `${size}px`;
    star.style.animationDelay = `${(-(idx * 0.65)).toFixed(2)}s`;
    star.style.animationDuration = `${3.2 + (idx % 3) * 0.9}s`;
    layer.appendChild(star);
  });
}
