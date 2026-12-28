/**
 * Bofur's Learniverse — Unified SPA Entry Point.
 *
 * Mounts shared design tokens/components, twinkle/burst layers, offline audio/storage,
 * Capacitor native status bar polish, and clean per-route AbortController teardown
 * across Home, Grown-Ups, and all 6 learning worlds.
 */
import './ui/styles/tokens.css';
import './ui/styles/balloon-title.css';
import './ui/styles/components.css';

import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

import { audio } from './core/audio';
import { populateTwinkleLayer } from './core/feedback';
import { router, type Route, type WorldId } from './core/router';
import { storage, type LearniverseData, type SkillUpdatePayload } from './core/storage';

import { mountGrownUps } from './ui/GrownUpsView';
import { mountHome } from './worlds/home/HomeView';
import { mountPhonics } from './worlds/phonics/PhonicsWorld';
import { mountCounting } from './worlds/counting/CountingWorld';
import { mountSpace } from './worlds/space/SpaceWorld';
import { mountColours } from './worlds/colours/ColoursWorld';
import { mountShapes } from './worlds/shapes/ShapesWorld';
import { mountMemory } from './worlds/memory/MemoryWorld';

interface BofurLearniverseGlobal {
  getProgress: () => LearniverseData;
  subscribeSkills: (fn: (p: SkillUpdatePayload) => void) => () => void;
  go: (world: WorldId, view?: string, param?: string) => void;
  audio: typeof audio;
}

declare global {
  interface Window {
    BofurLearniverse?: BofurLearniverseGlobal;
  }
}

let activeController: AbortController | null = null;

function mountRoute(root: HTMLElement, route: Route): void {
  // Tear down previous screen's listeners, timers, drag handlers, and speech cleanly
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
  audio.stopSpeech();

  // Remove any stale parental gate overlay if open across a hash change
  document.getElementById('parental-gate')?.remove();

  const controller = new AbortController();
  activeController = controller;
  const { signal } = controller;

  if (route.world === 'grownups' && !router.consumeGrownupsAccess()) {
    try {
      window.history.replaceState(null, '', '#home');
    } catch {
      // ignore
    }
    route = { world: 'home', view: 'hub' };
  }

  root.innerHTML = '';
  root.dataset.world = route.world;
  root.dataset.view = route.view;
  document.body.dataset.world = route.world;

  switch (route.world) {
    case 'home':
      mountHome(root, signal);
      break;
    case 'grownups':
      mountGrownUps(root, signal);
      break;
    case 'phonics':
      mountPhonics(root, route.view, route.param, signal);
      break;
    case 'counting':
      mountCounting(root, route.view, route.param, signal);
      break;
    case 'space':
      mountSpace(root, route.view, route.param, signal);
      break;
    case 'colours':
      mountColours(root, route.view, signal);
      break;
    case 'shapes':
      mountShapes(root, route.view, route.param, signal);
      break;
    case 'memory':
      mountMemory(root, route.view, signal);
      break;
    default:
      mountHome(root, signal);
      break;
  }
}

function configureNativeShell(): void {
  const pauseMedia = () => {
    audio.stopSpeech();
    document.querySelectorAll('video').forEach((v) => {
      try { v.pause(); } catch { /* ignore */ }
    });
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') pauseMedia();
  });

  if (!Capacitor.isNativePlatform()) return;
  void StatusBar.setBackgroundColor({ color: '#141B3D' }).catch(() => {});
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  void StatusBar.hide().catch(() => {});
  void CapApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) pauseMedia();
  }).catch(() => {});
}

function unlockAudioOnFirstGesture(): void {
  const unlock = () => {
    audio.ensureAudio();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function installWakeLock(): void {
  const nav = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
  };
  if (!nav.wakeLock) return;
  let sentinel: { release: () => Promise<void> } | null = null;

  const acquire = () => {
    if (document.visibilityState !== 'visible' || sentinel) return;
    nav.wakeLock!.request('screen').then((s) => {
      sentinel = s;
    }).catch(() => {});
  };

  const release = () => {
    if (!sentinel) return;
    const s = sentinel;
    sentinel = null;
    void s.release().catch(() => {});
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') acquire();
    else release();
  });
  window.addEventListener('pointerdown', acquire, { passive: true });
}

function bootstrap(): void {
  const root = document.getElementById('app-root');
  if (!root) return;

  const calm = storage.getCalmMode();
  document.body.classList.toggle('is-calm', calm);
  document.body.classList.toggle('is-calm-mode', calm);

  const twinkleLayer = document.getElementById('twinkle-layer');
  if (twinkleLayer) {
    populateTwinkleLayer(twinkleLayer);
  }

  configureNativeShell();
  unlockAudioOnFirstGesture();
  installWakeLock();

  window.BofurLearniverse = {
    getProgress: () => storage.getSnapshot(),
    subscribeSkills: (fn) => storage.subscribeSkills(fn),
    go: (world, view = 'hub', param) => router.go(world, view, param),
    audio,
  };

  router.init();
  router.onChange((route) => mountRoute(root, route));
  mountRoute(root, router.getRoute());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
