/**
 * Reusable 3D Candy Foil-Balloon Title Component.
 *
 * Brings the Home Page's signature arched, glossy, candy-coloured balloon
 * lettering (`Bofur's Learniverse`) to every World Hub, Activity screen,
 * and Grown-Ups header so the entire app shares one unmistakable storybook identity.
 */
import type { AssetAccent } from '../data/assets';

const CANDY_CYCLE: readonly AssetAccent[] = ['coral', 'sunny', 'mint', 'sky', 'grape'];

const ACCENT_VAR: Record<AssetAccent, string> = {
  coral: 'var(--coral)',
  sunny: 'var(--sunny)',
  mint: 'var(--mint)',
  sky: 'var(--sky)',
  grape: 'var(--grape)',
};

export interface BalloonTitleOptions {
  /** 'hub' = huge World Hub title; 'activity' = crisp Activity Header title */
  size?: 'hub' | 'activity';
  /** Starting candy accent so each world opens on its signature hue */
  accent?: AssetAccent;
  /** Semantic heading level (defaults to h1 for hub, h2 for activity) */
  tag?: 'h1' | 'h2';
  /** Extra CSS classes */
  className?: string;
}

export function createBalloonTitle(text: string, opts: BalloonTitleOptions = {}): HTMLElement {
  const size = opts.size ?? 'activity';
  const tag = opts.tag ?? 'h1';
  const startIdx = opts.accent ? Math.max(0, CANDY_CYCLE.indexOf(opts.accent)) : 0;

  const el = document.createElement(tag);
  el.className = `balloon-title balloon-title--${size}${opts.className ? ` ${opts.className}` : ''}`;
  el.setAttribute('aria-label', text);

  const words = text.trim().split(/\s+/);
  let letterIdx = 0;

  // Measure total letters across single-word titles for a gentle rainbow arch
  const cleanChars = text.replace(/\s+/g, '');
  const total = Math.max(1, cleanChars.length);

  words.forEach((word, wIdx) => {
    const wordSpan = document.createElement('span');
    wordSpan.className = 'bt-word';
    wordSpan.setAttribute('aria-hidden', 'true');

    const chars = Array.from(word);
    chars.forEach((ch) => {
      const span = document.createElement('span');
      span.className = 'ltr';
      span.dataset.ltr = ch;
      span.textContent = ch;

      // Subtle playful colour cycling (punctuation gets sunny starlight gold)
      const isAlphaNum = /[a-z0-9]/i.test(ch);
      const hue = isAlphaNum ? CANDY_CYCLE[(startIdx + letterIdx) % CANDY_CYCLE.length] : 'sunny';
      const norm = total > 1 ? (letterIdx / (total - 1)) * 2 - 1 : 0; // -1..1
      const dy = (norm * norm * 0.045).toFixed(3);
      const rot = ((letterIdx % 2 === 0 ? -1 : 1) * (1.8 + (letterIdx % 3) * 0.7)).toFixed(1);
      const sc = letterIdx % 3 === 0 ? '1.03' : '1';
      const delay = (-(letterIdx * 0.35)).toFixed(2);

      span.style.setProperty('--lc', ACCENT_VAR[hue]);
      span.style.setProperty('--dy', `${dy}em`);
      span.style.setProperty('--rot', `${rot}deg`);
      span.style.setProperty('--sc', sc);
      span.style.setProperty('--d', `${delay}s`);

      wordSpan.appendChild(span);
      letterIdx++;
    });

    el.appendChild(wordSpan);
    if (wIdx < words.length - 1) {
      el.appendChild(document.createTextNode(' '));
    }
  });

  return el;
}
