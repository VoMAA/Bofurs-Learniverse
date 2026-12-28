/**
 * Single-Page Application Router + Android Hardware Back Button Bridge.
 *
 * Route format:
 *   #home
 *   #grownups
 *   #<world>                    (world hub: phonics | counting | space | colours | shapes | memory)
 *   #<world>/<view>             (sub-activity)
 *   #<world>/<view>/<param>     (e.g. #phonics/letter/a or #counting/hop/compare)
 */
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export type WorldId = 'home' | 'grownups' | 'phonics' | 'counting' | 'space' | 'colours' | 'shapes' | 'memory';

export interface Route {
  world: WorldId;
  view: string;
  param?: string;
}

const VALID_WORLDS: ReadonlySet<string> = new Set([
  'home',
  'grownups',
  'phonics',
  'counting',
  'space',
  'colours',
  'shapes',
  'memory',
]);

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { world: 'home', view: 'hub' };
  const parts = clean.split('/').filter(Boolean);
  const rawToken = parts[0]?.toLowerCase() ?? 'home';
  const rawWorld = rawToken === 'grown-ups' ? 'grownups' : rawToken;
  const world: WorldId = VALID_WORLDS.has(rawWorld) ? (rawWorld as WorldId) : 'home';
  const view = parts[1]?.toLowerCase() || 'hub';
  const param = parts[2] ? decodeURIComponent(parts[2]) : undefined;
  return { world, view, param };
}

export function formatRoute(route: Route): string {
  if (route.world === 'home') return '#home';
  if (route.world === 'grownups') return '#grownups';
  if (!route.view || route.view === 'hub') return `#${route.world}`;
  return route.param
    ? `#${route.world}/${route.view}/${encodeURIComponent(route.param)}`
    : `#${route.world}/${route.view}`;
}

type RouteListener = (route: Route) => void;

class Router {
  private current: Route = { world: 'home', view: 'hub' };
  private listeners = new Set<RouteListener>();
  private initialized = false;
  private grownupsAccessGranted = false;

  public grantGrownupsAccess(): void {
    this.grownupsAccessGranted = true;
  }

  public consumeGrownupsAccess(): boolean {
    const ok = this.grownupsAccessGranted;
    this.grownupsAccessGranted = false;
    return ok;
  }

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.current = parseHash(window.location.hash);

    window.addEventListener('hashchange', () => {
      const next = parseHash(window.location.hash);
      this.current = next;
      this.notify();
    });

    if (Capacitor.isNativePlatform()) {
      void CapApp.addListener('backButton', () => {
        this.goUp();
      });
    }
  }

  public getRoute(): Route {
    return this.current;
  }

  public go(world: WorldId, view = 'hub', param?: string): void {
    const wasGrownups = this.current.world === 'grownups';
    const next: Route = { world, view, param };
    const hash = formatRoute(next);
    this.current = next;
    if (wasGrownups && world !== 'grownups') {
      try {
        window.history.replaceState(null, '', hash);
      } catch {
        window.location.hash = hash;
        return;
      }
      this.notify();
      return;
    }
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      this.notify();
    }
  }

  private lastHomeBackAt = 0;
  private exitToastTimer = 0;

  private showExitToast(): void {
    let toast = document.getElementById('exit-guard-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'exit-guard-toast';
      toast.className = 'exit-guard-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = "Press back again to leave Bofur's Learniverse";
    toast.hidden = false;
    window.clearTimeout(this.exitToastTimer);
    this.exitToastTimer = window.setTimeout(() => {
      if (toast) toast.hidden = true;
    }, 2400);
  }

  /** Step up one hierarchy level: Activity -> World Hub -> Home (double-back to exit) */
  public goUp(): void {
    const r = this.current;
    if (r.world === 'home') {
      if (Capacitor.isNativePlatform()) {
        const now = Date.now();
        if (now - this.lastHomeBackAt < 2400) {
          this.lastHomeBackAt = 0;
          const toast = document.getElementById('exit-guard-toast');
          if (toast) toast.hidden = true;
          void CapApp.minimizeApp().catch(() => {});
        } else {
          this.lastHomeBackAt = now;
          this.showExitToast();
        }
      }
      return;
    }
    if (r.world === 'grownups') {
      this.go('home');
      return;
    }
    if (r.view !== 'hub') {
      this.go(r.world, 'hub');
      return;
    }
    this.go('home');
  }

  public onChange(fn: RouteListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn(this.current));
  }
}

export const router = new Router();
