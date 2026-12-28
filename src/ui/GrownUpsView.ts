/**
 * Unified Grown-Ups & Daycare Educator Dashboard.
 *
 * - Picture-badged offline Daycare Space Cubbies (up to 8 learner cubbies + "Class Free Play")
 * - Voice Speed & Calm Mode sensory comfort controls
 * - Per-cubby local-only optional Custom Tracing Name (Play Store Families safe)
 * - In-place Educator Phonics A–Z Scope Toggles + Monthly Presets (A–F, A–M, ALL A–Z, CLEAR)
 * - Teacher L1 / L2 / L3 Skill Differentiation Overrides + Bulk Presets
 * - Canadian Kindergarten Observation Summary + Base64-Clean JSON Backup + Two-Tap Cubby Reset
 */
import { audio } from '../core/audio';
import { popElement } from '../core/feedback';
import { router } from '../core/router';
import { ALL_SKILLS, storage, type SkillId } from '../core/storage';
import { getAsset } from '../data/assets';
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
    initialText: 'Grown-ups & teachers corner! Switch cubbies, scope letters, or copy observation notes.',
    initialPose: 'idle',
    compact: true,
    signal,
  });
  head.append(banner, bofur);

  const panel = document.createElement('section');
  panel.className = 'space-panel grownups-scroll';
  panel.setAttribute('aria-label', 'Daycare cubbies, curriculum controls, and progress');

  const renderContent = () => {
    panel.innerHTML = '';
    const snap = storage.getSnapshot();
    const cubbies = storage.getCubbies();
    const activeCubby = storage.getActiveCubby();

    // 1. Daycare Space Cubbies (Shared-Tablet Multi-Learner Switcher + Class Free Play)
    const cubbySec = document.createElement('div');
    cubbySec.innerHTML = `<h2 class="gu-section-title">Daycare Space Cubbies (Shared Tablet · Stored Only on This Device)</h2>`;
    const cubbyGrid = document.createElement('div');
    cubbyGrid.className = 'gu-cubbies-grid';

    cubbies.forEach((c) => {
      const isAct = c.id === activeCubby.id;
      const preview = storage.getCubbyPreview(c.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `gu-cubby-card${isAct ? ' is-active' : ''}${c.isFreePlay ? ' is-free-play' : ''}`;
      card.setAttribute('aria-pressed', String(isAct));
      const title = !c.isFreePlay && preview.customName ? `${c.label} · ${preview.customName}` : c.label;
      const sub = c.isFreePlay
        ? `Shared drop-in play · ${preview.taughtCount}/26 letters`
        : `${preview.taughtCount}/26 letters · ${preview.artCount}/6 art`;
      card.innerHTML =
        `<img class="gu-cubby-img" src="${getAsset(c.icon).path}" alt="" draggable="false">` +
        `<span class="gu-cubby-title">${title}</span>` +
        `<span class="gu-cubby-sub">${sub}</span>`;
      card.addEventListener('click', () => {
        popElement(card);
        storage.selectCubby(c.id);
        audio.resetSessionIntros();
        audio.happyChime();
        void audio.sayText(`Switched to ${title}!`, 'happy', { silentBubbleOnly: true });
        renderContent();
      });
      cubbyGrid.appendChild(card);
    });

    const learnerCount = cubbies.filter((c) => !c.isFreePlay).length;
    if (learnerCount < 8) {
      const addCard = document.createElement('button');
      addCard.type = 'button';
      addCard.className = 'gu-cubby-card gu-cubby-add';
      addCard.innerHTML =
        `<span class="gu-cubby-plus" aria-hidden="true">+</span>` +
        `<span class="gu-cubby-title">NEW CUBBY</span>` +
        `<span class="gu-cubby-sub">${learnerCount}/8 cubbies</span>`;
      addCard.addEventListener('click', () => {
        popElement(addCard);
        const created = storage.addCubby();
        if (created) {
          audio.resetSessionIntros();
          audio.happyChime();
          void audio.sayText(`Added ${created.label} cubby!`, 'happy', { silentBubbleOnly: true });
          renderContent();
        }
      });
      cubbyGrid.appendChild(addCard);
    }
    cubbySec.appendChild(cubbyGrid);
    panel.appendChild(cubbySec);

    // 2. Voice Speed & Calm Mode Comfort Settings (scoped to active cubby)
    const comfortSec = document.createElement('div');
    comfortSec.innerHTML = `<h2 class="gu-section-title">Voice &amp; Sensory Comfort (${activeCubby.label})</h2>`;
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
    calmLbl.textContent = 'Calm Mode (Pause Idle Motion)';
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

    // 3. Local-only custom tracing name for individual learner cubbies (hidden on shared Class Free Play)
    if (!activeCubby.isFreePlay) {
      const nameSec = document.createElement('div');
      nameSec.innerHTML = `<h2 class="gu-section-title">Custom Tracing Name for ${activeCubby.label} (Local Only)</h2>`;
      const form = document.createElement('div');
      form.className = 'gu-name-form';
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 14;
      input.placeholder = 'Optional first name (e.g. Sam)';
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
          saved ? `Added ${saved} to ${activeCubby.label}!` : 'Cleared custom tracing name!',
          'happy',
          { silentBubbleOnly: true },
        );
        renderContent();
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
        renderContent();
      });
      form.append(input, saveBtn, clearNameBtn);
      nameSec.appendChild(form);
      panel.appendChild(nameSec);
    }

    // 4. Educator Phonics Scope Controls (In-Place Click-to-Toggle + Classroom Presets)
    const phSec = document.createElement('div');
    const phHead = document.createElement('div');
    phHead.className = 'gu-sec-head';
    phHead.innerHTML = `<h2 class="gu-section-title">Phonics Letters (${snap.phonics.taught.length} / 26 Learned · Tap to Toggle Scope)</h2>`;

    const scopeRow = document.createElement('div');
    scopeRow.className = 'gu-preset-row';
    const presets: ReadonlyArray<{ label: string; letters: readonly string[]; color: string }> = [
      { label: 'SCOPE A–F', letters: ALPHABET_ORDER.slice(0, 6), color: 'sky' },
      { label: 'SCOPE A–M', letters: ALPHABET_ORDER.slice(0, 13), color: 'sky' },
      { label: 'ALL A–Z', letters: ALPHABET_ORDER, color: 'mint' },
      { label: 'CLEAR LETTERS', letters: [], color: 'navy' },
    ];
    presets.forEach((pr) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `toy-pill toy-pill--${pr.color} gu-mini-pill`;
      b.textContent = pr.label;
      b.addEventListener('click', () => {
        popElement(b);
        storage.setTaughtLetters(pr.letters);
        audio.happyChime();
        renderContent();
      });
      scopeRow.appendChild(b);
    });

    const nextUntaught = ALPHABET_ORDER.find((c) => !snap.phonics.taught.includes(c)) ?? 'a';
    const openLessonBtn = document.createElement('button');
    openLessonBtn.type = 'button';
    openLessonBtn.className = 'toy-pill toy-pill--sunny gu-mini-pill';
    openLessonBtn.textContent = `OPEN ${nextUntaught.toUpperCase()} LESSON ↗`;
    openLessonBtn.addEventListener('click', () => {
      popElement(openLessonBtn);
      audio.happyChime();
      router.go('phonics', 'letter', nextUntaught);
    });
    scopeRow.appendChild(openLessonBtn);
    phHead.appendChild(scopeRow);
    phSec.appendChild(phHead);

    const legend = document.createElement('p');
    legend.className = 'gu-legend';
    legend.textContent = 'Mint = Learned (active in Blend/Spell/Games) · Yellow = Started · Navy = Not yet';
    phSec.appendChild(legend);

    const letterGrid = document.createElement('div');
    letterGrid.className = 'gu-letters-grid';
    ALPHABET_ORDER.forEach((ch) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const taught = snap.phonics.taught.includes(ch);
      const sk = snap.phonics.skills[ch];
      const started = Boolean(sk && (sk.heard || sk.word || sk.traced));
      chip.className = `gu-letter-chip${taught ? ' is-taught' : started ? ' is-started' : ''}`;
      chip.textContent = `${ch.toUpperCase()}${ch}`;
      chip.setAttribute('aria-pressed', String(taught));
      chip.setAttribute('aria-label', `Toggle letter ${ch.toUpperCase()} learned`);
      chip.addEventListener('click', () => {
        popElement(chip);
        storage.toggleLetterTaught(ch);
        audio.happyChime();
        renderContent();
      });
      letterGrid.appendChild(chip);
    });
    phSec.appendChild(letterGrid);
    panel.appendChild(phSec);

    // 5. Adaptive Readiness Skills + Teacher L1 / L2 / L3 Differentiation Controls
    const skillSec = document.createElement('div');
    const skHead = document.createElement('div');
    skHead.className = 'gu-sec-head';
    skHead.innerHTML = `<h2 class="gu-section-title">Kindergarten Readiness Skills (Auto-Adapts or Set L1–L3)</h2>`;

    const bulkLvlRow = document.createElement('div');
    bulkLvlRow.className = 'gu-preset-row';
    ([1, 2, 3] as const).forEach((lvl) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toy-pill toy-pill--navy gu-mini-pill';
      b.textContent = `ALL L${lvl}`;
      b.addEventListener('click', () => {
        popElement(b);
        storage.setAllSkillLevels(lvl);
        audio.happyChime();
        renderContent();
      });
      bulkLvlRow.appendChild(b);
    });
    skHead.appendChild(bulkLvlRow);
    skillSec.appendChild(skHead);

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
      const labelEl = document.createElement('span');
      labelEl.textContent = meta.label;

      const lvlWrap = document.createElement('span');
      lvlWrap.className = 'gu-lvl-pills';
      ([1, 2, 3] as const).forEach((lvl) => {
        const lb = document.createElement('button');
        lb.type = 'button';
        lb.className = `gu-lvl-btn${rec.level === lvl ? ' is-active' : ''}`;
        lb.textContent = `L${lvl}`;
        lb.setAttribute('aria-pressed', String(rec.level === lvl));
        lb.setAttribute('aria-label', `Set ${meta.label} to Level ${lvl}`);
        lb.addEventListener('click', () => {
          popElement(lb);
          storage.setSkillLevel(id, lvl);
          audio.happyChime();
          renderContent();
        });
        lvlWrap.appendChild(lb);
      });

      const triesEl = document.createElement('span');
      triesEl.textContent = String(rec.attempts);
      const accEl = document.createElement('span');
      accEl.textContent = acc !== null ? `${acc}%` : '—';
      const statusEl = document.createElement('span');
      statusEl.innerHTML = statusHtml;

      row.append(labelEl, lvlWrap, triesEl, accEl, statusEl);
      skillSec.appendChild(row);
    });
    panel.appendChild(skillSec);

    // 6. Portfolio Observation Export, Base64-Clean JSON Backup, and Scoped Cubby Reset
    const actions = document.createElement('div');
    actions.className = 'action-row';

    const copyNoteBtn = document.createElement('button');
    copyNoteBtn.type = 'button';
    copyNoteBtn.className = 'toy-pill toy-pill--mint toy-pill--action';
    copyNoteBtn.textContent = 'COPY OBSERVATION NOTE';
    copyNoteBtn.addEventListener('click', () => {
      popElement(copyNoteBtn);
      const text = storage.buildObservationSummary();
      const finish = () => {
        audio.happyChime();
        void audio.sayId('grownups.copied', { silentBubbleOnly: true });
        copyNoteBtn.textContent = 'NOTE COPIED!';
        window.setTimeout(() => { copyNoteBtn.textContent = 'COPY OBSERVATION NOTE'; }, 1700);
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(finish, finish);
      else finish();
    });

    const copyJsonBtn = document.createElement('button');
    copyJsonBtn.type = 'button';
    copyJsonBtn.className = 'toy-pill toy-pill--sky toy-pill--action';
    copyJsonBtn.textContent = 'COPY BACKUP JSON';
    copyJsonBtn.addEventListener('click', () => {
      popElement(copyJsonBtn);
      const text = storage.getBackupJson();
      const finish = () => {
        audio.happyChime();
        void audio.sayId('grownups.copied', { silentBubbleOnly: true });
        copyJsonBtn.textContent = 'JSON COPIED!';
        window.setTimeout(() => { copyJsonBtn.textContent = 'COPY BACKUP JSON'; }, 1700);
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(finish, finish);
      else finish();
    });

    let resetArmedAt = 0;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'toy-pill toy-pill--coral toy-pill--action';
    resetBtn.textContent = `RESET ${activeCubby.label.toUpperCase()}`;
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
        resetBtn.textContent = 'TAP AGAIN TO ERASE CUBBY';
        window.setTimeout(() => {
          if (Date.now() - resetArmedAt >= 3900) {
            resetArmedAt = 0;
            resetBtn.textContent = `RESET ${activeCubby.label.toUpperCase()}`;
          }
        }, 4000);
      }
    });

    actions.append(copyNoteBtn, copyJsonBtn, resetBtn);
    panel.appendChild(actions);

    // 7. Offline Privacy Pledge (Zero Ads, Zero Tracking, Zero External Links)
    const privacy = document.createElement('div');
    privacy.className = 'gu-privacy-card';
    privacy.innerHTML = `
      <strong>Privacy Pledge · Free, Ad-Free &amp; 100% Offline Daycare Ready</strong>
      <p>Bofur's Learniverse collects zero personal data, shows zero ads, includes zero third-party analytics or tracking SDKs, and requests zero camera, microphone, location, or photo-gallery permissions. All cubbies, progress, custom names, and saved drawings (${snap.artShelf.length}/6 in ${activeCubby.label}) remain strictly on this device.</p>
    `;
    panel.appendChild(privacy);
  };

  renderContent();
  stage.append(head, panel);
  container.append(topBar, stage);
  audio.sayId('grownups.enter', { silentBubbleOnly: true });
}
