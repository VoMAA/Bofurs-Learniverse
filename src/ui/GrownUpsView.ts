/**
 * Unified Grown-Ups Progress & Local Settings Dashboard.
 *
 * - Displays Phonics A–Z mastery, Counting/Space/Shapes/Memory readiness skills
 * - Local-only optional Custom Tracing Name (Option A — Play Store Families safe)
 * - Copy JSON Snapshot + Two-Tap Reset All Progress
 */
import { audio } from '../core/audio';
import { popElement } from '../core/feedback';
import { router } from '../core/router';
import { ALL_SKILLS, storage, type SkillId } from '../core/storage';
import { ALPHABET_ORDER } from '../data/phonicsData';
import { createBalloonTitle } from './BalloonTitle';
import { createBofurBuddy } from './BofurBuddy';
import { createTopBar } from './TopBar';

export function mountGrownUps(container: HTMLElement, signal: AbortSignal): void {
  const topBar = createTopBar({
    world: 'grownups',
    backLabel: 'HOME',
    backColor: 'coral',
    hideGrownups: true,
    onBack: () => router.go('home'),
    signal,
  });

  const stage = document.createElement('main');
  stage.className = 'world-stage';

  const head = document.createElement('div');
  head.className = 'view-head';
  const banner = createBalloonTitle('GROWN-UPS', { size: 'activity', accent: 'grape', tag: 'h1' });
  const bofur = createBofurBuddy({
    initialText: 'Grown-ups corner! Adjust comfort settings or check progress.',
    initialPose: 'idle',
    compact: true,
    signal,
  });
  head.append(banner, bofur);

  const panel = document.createElement('section');
  panel.className = 'space-panel grownups-scroll';
  panel.setAttribute('aria-label', 'Progress and settings');

  const renderContent = () => {
    panel.innerHTML = '';
    const snap = storage.getSnapshot();

    // 1. Voice Speed & Calm Mode Comfort Settings
    const comfortSec = document.createElement('div');
    comfortSec.innerHTML = `<h2 class="gu-section-title">Voice &amp; Sensory Comfort</h2>`;
    const comfortRow = document.createElement('div');
    comfortRow.className = 'gu-toggle-row';

    const speedGroup = document.createElement('div');
    speedGroup.className = 'gu-setting-card';
    const speedLbl = document.createElement('span');
    speedLbl.className = 'gu-setting-label';
    speedLbl.textContent = "Bofur's Voice Speed";
    const speedBtns = document.createElement('div');
    speedBtns.className = 'gu-btn-pair';
    const slowBtn = document.createElement('button');
    slowBtn.type = 'button';
    slowBtn.className = `toy-pill toy-pill--sm ${snap.voiceSpeed === 'slow' ? 'toy-pill--mint is-selected' : 'toy-pill--navy'}`;
    slowBtn.textContent = 'SLOW-FRIENDLY';
    slowBtn.setAttribute('aria-pressed', String(snap.voiceSpeed === 'slow'));
    const normBtn = document.createElement('button');
    normBtn.type = 'button';
    normBtn.className = `toy-pill toy-pill--sm ${snap.voiceSpeed === 'normal' ? 'toy-pill--mint is-selected' : 'toy-pill--navy'}`;
    normBtn.textContent = 'NORMAL';
    normBtn.setAttribute('aria-pressed', String(snap.voiceSpeed === 'normal'));

    slowBtn.addEventListener('click', () => {
      popElement(slowBtn);
      storage.setVoiceSpeed('slow');
      audio.happyChime();
      void audio.sayText('Slow and clear voice is on!', 'happy', { id: 'gu-slow-on' });
      renderContent();
    });
    normBtn.addEventListener('click', () => {
      popElement(normBtn);
      storage.setVoiceSpeed('normal');
      audio.happyChime();
      void audio.sayText('Normal voice speed is on!', 'happy', { id: 'gu-normal-on' });
      renderContent();
    });
    speedBtns.append(slowBtn, normBtn);
    speedGroup.append(speedLbl, speedBtns);

    const calmGroup = document.createElement('div');
    calmGroup.className = 'gu-setting-card';
    const calmLbl = document.createElement('span');
    calmLbl.className = 'gu-setting-label';
    calmLbl.textContent = 'Calm Mode (Gentle Motion)';
    const calmBtn = document.createElement('button');
    calmBtn.type = 'button';
    calmBtn.className = `toy-pill toy-pill--sm ${snap.calmMode ? 'toy-pill--mint is-selected' : 'toy-pill--navy'}`;
    calmBtn.textContent = snap.calmMode ? 'CALM MODE: ON' : 'CALM MODE: OFF';
    calmBtn.setAttribute('aria-pressed', String(snap.calmMode));
    calmBtn.addEventListener('click', () => {
      popElement(calmBtn);
      const next = !storage.getCalmMode();
      storage.setCalmMode(next);
      audio.happyChime();
      void audio.sayText(
        next ? 'Calm mode is on! Everything floats nice and still.' : 'Playful floating animations are back on!',
        'happy',
        { silentBubbleOnly: true },
      );
      renderContent();
    });
    calmGroup.append(calmLbl, calmBtn);

    comfortRow.append(speedGroup, calmGroup);
    comfortSec.appendChild(comfortRow);
    panel.appendChild(comfortSec);

    // 2. Local-only custom tracing name
    const nameSec = document.createElement('div');
    nameSec.innerHTML = `<h2 class="gu-section-title">Custom Name for Phonics Tracing (Stored Only on This Device)</h2>`;
    const form = document.createElement('div');
    form.className = 'gu-name-form';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 14;
    input.placeholder = 'Optional (e.g. Sam)';
    input.value = snap.customTraceName;
    input.className = 'gu-name-input';
    input.setAttribute('aria-label', 'Optional custom name for tracing');

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'toy-pill toy-pill--mint toy-pill--sm';
    saveBtn.textContent = 'SAVE NAME';
    saveBtn.addEventListener('click', () => {
      popElement(saveBtn);
      const saved = storage.setCustomTraceName(input.value);
      input.value = saved;
      audio.happyChime();
      void audio.sayText(
        saved ? `Added ${saved} to Phonics Tracing!` : 'Cleared custom tracing name!',
        'happy',
        { silentBubbleOnly: true },
      );
    });

    const clearNameBtn = document.createElement('button');
    clearNameBtn.type = 'button';
    clearNameBtn.className = 'toy-pill toy-pill--sky toy-pill--sm';
    clearNameBtn.textContent = 'CLEAR';
    clearNameBtn.addEventListener('click', () => {
      popElement(clearNameBtn);
      storage.setCustomTraceName('');
      input.value = '';
      audio.happyChime();
      void audio.sayText('Cleared custom tracing name!', 'happy', { silentBubbleOnly: true });
    });
    form.append(input, saveBtn, clearNameBtn);
    nameSec.appendChild(form);
    panel.appendChild(nameSec);

    // 3. Phonics Letters A–Z (pure alphabetical order)
    const phSec = document.createElement('div');
    phSec.innerHTML = `<h2 class="gu-section-title">Phonics Letters (${snap.phonics.taught.length} / 26 Learned · A–Z Order)</h2>`;
    const letterGrid = document.createElement('div');
    letterGrid.className = 'gu-letters-grid';
    ALPHABET_ORDER.forEach((ch) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const taught = snap.phonics.taught.includes(ch);
      const sk = snap.phonics.skills[ch];
      const started = Boolean(sk && (sk.heard || sk.word || sk.traced));
      chip.className = `gu-letter-chip${taught ? ' is-taught' : started ? ' is-started' : ''}`;
      chip.textContent = ch.toUpperCase();
      chip.setAttribute('aria-label', `Practise letter ${ch.toUpperCase()}`);
      chip.addEventListener('click', () => {
        popElement(chip);
        audio.happyChime();
        router.go('phonics', 'letter', ch);
      });
      letterGrid.appendChild(chip);
    });
    phSec.appendChild(letterGrid);
    panel.appendChild(phSec);

    // 4. Adaptive Readiness Skills across Counting, Space, Shapes, Memory
    const skillSec = document.createElement('div');
    skillSec.innerHTML = `<h2 class="gu-section-title">Kindergarten Readiness Skills (Auto-adapts Levels 1–3)</h2>`;
    const headRow = document.createElement('div');
    headRow.className = 'gu-row gu-row--head';
    headRow.innerHTML = '<span>Skill</span><span>Level</span><span>Tries</span><span>Last 5</span><span>Status</span>';
    skillSec.appendChild(headRow);

    (Object.keys(ALL_SKILLS) as SkillId[]).forEach((id) => {
      const meta = ALL_SKILLS[id];
      const rec = snap.skills[id];
      const last5 = rec.history.slice(-5);
      const acc = last5.length ? Math.round((last5.filter(Boolean).length / last5.length) * 100) : null;
      const statusHtml =
        rec.attempts === 0
          ? '<span class="gu-badge-new">New</span>'
          : last5.length >= 3 && (acc ?? 0) >= 80
            ? '<span class="gu-badge-ready">Ready</span>'
            : '<span class="gu-badge-growing">Growing</span>';

      const row = document.createElement('div');
      row.className = 'gu-row';
      row.innerHTML = `<span>${meta.label}</span><span>L${rec.level} / 3</span><span>${rec.attempts}</span><span>${acc !== null ? `${acc}%` : '—'}</span><span>${statusHtml}</span>`;
      skillSec.appendChild(row);
    });
    panel.appendChild(skillSec);

    // 5. Actions
    const actions = document.createElement('div');
    actions.className = 'action-row';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'toy-pill toy-pill--sky toy-pill--action';
    copyBtn.textContent = 'COPY PROGRESS';
    copyBtn.addEventListener('click', () => {
      popElement(copyBtn);
      const text = JSON.stringify({ app: 'BofursLearniverse', exported: new Date().toISOString(), data: storage.getSnapshot() }, null, 2);
      const finish = () => {
        audio.happyChime();
        void audio.sayId('grownups.copied', { silentBubbleOnly: true });
        copyBtn.textContent = 'COPIED!';
        window.setTimeout(() => { copyBtn.textContent = 'COPY PROGRESS'; }, 1600);
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(finish, finish);
      else finish();
    });

    let resetArmedAt = 0;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'toy-pill toy-pill--coral toy-pill--action';
    resetBtn.textContent = 'RESET ALL PROGRESS';
    resetBtn.addEventListener('click', () => {
      popElement(resetBtn);
      if (Date.now() - resetArmedAt < 4000) {
        storage.resetAllProgress();
        resetArmedAt = 0;
        audio.happyChime();
        void audio.sayId('grownups.resetDone', { silentBubbleOnly: true });
        renderContent();
      } else {
        resetArmedAt = Date.now();
        resetBtn.textContent = 'TAP AGAIN TO ERASE ALL';
        window.setTimeout(() => {
          if (Date.now() - resetArmedAt >= 3900) {
            resetArmedAt = 0;
            resetBtn.textContent = 'RESET ALL PROGRESS';
          }
        }, 4000);
      }
    });

    actions.append(copyBtn, resetBtn);
    panel.appendChild(actions);

    // 6. Offline Privacy Pledge (Zero Ads, Zero Tracking, Zero External Links)
    const privacy = document.createElement('div');
    privacy.className = 'gu-privacy-card';
    privacy.innerHTML = `
      <strong>Privacy Pledge · Free, Ad-Free &amp; 100% Offline</strong>
      <p>Bofur's Learniverse collects zero personal data, shows zero ads, includes zero third-party analytics or tracking SDKs, and requests zero camera, microphone, location, or photo-gallery permissions. All progress, custom names, and saved drawings (${snap.artShelf.length}/6 on My Art Shelf) remain strictly on this device.</p>
    `;
    panel.appendChild(privacy);
  };

  renderContent();
  stage.append(head, panel);
  container.append(topBar, stage);
  audio.sayId('grownups.enter', { silentBubbleOnly: true });
}
