# Bofur's Learniverse — Session Handoff

**Date:** January 1, 2027  
**Branch / HEAD:** `main` & `rebuild/unified-learniverse` @ `2811d45` *(this handoff commit sits immediately on top)*  
**Live GitHub Pages (`gh-pages` @ `fc44797`):**
- App: https://vomaa.github.io/Bofurs-Learniverse/
- Privacy Policy: https://vomaa.github.io/Bofurs-Learniverse/privacy.html

---

## 1. What's Completed

- **6 Offline Learning Worlds + `Home` & `Grown-Ups`:** `Phonics`, `Counting`, `Space`, `Colours`, `Shapes`, and `Memory` — 100% free, ad-free, account-free, zero external runtime requests, non-punitive pre-reader UX following `DESIGN.md` (deep space navy `#141B3D` / `#1F2A5C`, warm cream `#FFF6E5`, full-saturation candy pills, `>= 20px` type, `>= 88px` tap targets, single-storey manuscript lowercase `a` everywhere).
- **Multi-Viewport Responsive UI:** Verified across 10" tablet landscape (`1280×800`), compact landscape (`800×590`), Samsung Galaxy Z Fold 6 unfolded (`712×780`), and narrow portrait phones (`390×844`).
- **Offline Visual & Video Assets (`20 MB` total `dist/`):** All celestial bodies, Bofur astronaut poses, hub icons, 8 storybook colouring pages, starry memory card backs, and first-open Voice-E-dubbed rocket intro video (`public/assets/video/intro-bofur-rocket.mp4`).
- **Bofur Offline Studio Voice Pack (`897 / 897` MP3s, `13 MB` in `public/assets/audio/bofur/`):**
  - 100% single-model `gemini-3.8-flash-tts` **Voice E** (`voice_eeazq2ac1vy4`) single-take clips (`0` multi-clip Franken-stitching, `0` missing, `0` orphans), session-gated tutorials, and quiet creative/sandbox taps.
  - Canadian `"zed"`, Science-of-Reading pure phonemes, rounded Canadian short-`o` (`/ɒ/` across `dog, mop, top, pot, hot, log, fog, cob`), and **52 single-take 4-token coarticulated `Blend It` packs** (`ph-blend-<word>.mp3` + `src/data/phonicsBlendTimings.ts`) scheduled on a monotonic WebAudio timeline (`src/core/audio.ts`).
- **5-Pass Daycare & Canadian Kindergarten Self-Refinement Loop + `GROWN-UPS` Update (`5cad3e9` → `2811d45`):**
  - School-direction manuscript letter tracing (`advanceFrontier` with 2-try fallback) and 2-page zero-scroll `A–M | N–Z` Tracing Studio.
  - Offline **Daycare Space Cubbies** (up to 8 picture-badged learner cubbies + `Class Free Play`), Educator A–Z scope presets (`A–F`, `A–M`, `ALL A–Z`), `L1/L2/L3` skill overrides, Calm Mode, Voice Speed (`Slow-Friendly` / `Normal`), local-only custom trace name, and Storypark/Seesaw observation export inside `src/ui/GrownUpsView.ts`.
  - Top-right `TopBar` button restored to static **`🔒 GROWN-UPS`** (`src/ui/TopBar.ts`) — shows in full on `#home` and all 6 World Hubs on `390×844` phones, collapsing to `🔒` only on 4-button sub-activity headers (`.top-bar--sub`). Locked behind **1 simple `2..5 × 2..5` multiplication question** with `88px` bold answer pills and the one-time `router.grantGrownupsAccess()` route token.
- **Android & Play Store Prep (`android/`, `store-assets/`, `docs/PLAY_STORE_LISTING.md`):**
  - Capacitor 7 Android project targeting **Android 16 (API 36)** (`compileSdkVersion = 36`, `targetSdkVersion = 36`, `minSdkVersion = 23`), 16 KB page-size compliant (`0` native `.so` libs), edge-to-edge system bars, background audio stop on backgrounding, `allowBackup="false"`, zero `AD_ID` / dangerous permissions.
  - Store icon, feature graphic, adaptive launcher icons, launch splash, 14 phone/tablet screenshots in `store-assets/screenshots/`, and green CI baseline (`npm run typecheck` -> `0` errors; `npm test` -> `31 / 31` passing; `android:sync` synced).

---

## 2. Open Issues & Decisions

- **No blocking code, layout, or audio bugs remain.**
- **Store Asset & Listing Copy Refresh (Decide Before Play Console Upload):**
  - `store-assets/screenshots/{phone,tablet}/*.png` were captured Dec 22, 2026 (before the Dec 28–29 5-Pass Daycare UI polish and `🔒 GROWN-UPS` top-bar update). Re-capture with `scripts/capture-store-screenshots.py` if you want the listing to show the latest UI.
  - `docs/PLAY_STORE_LISTING.md` line 70 still mentions `(4×4–9×9)` for the parental gate (now single-question `2×2–5×5`); optionally mention Daycare Space Cubbies and Educator A–Z scoping in the full description.
- **Voice Pack Invariant:**
  - `tests/core.test.ts` enforces strict 1-to-1 parity between `PUCK_CLIPS` (`src/data/puckCatalog.ts`) and `public/assets/audio/bofur/*.mp3`. Do not edit spoken text unless re-synthesizing with `GEMINI_API_KEY` using strictly `gemini-3.8-flash-tts` + Voice E (`voice_eeazq2ac1vy4`) via `scripts/generate-puck-voice.mjs` (`scripts/.bofur-voice-e-manifest.json` is git-ignored).
- **Owner-Side Release Steps (January Launch):**
  - Run an offline (Airplane Mode ON) real-finger test on your Android phone/tablet via Android Studio (`npm run android:sync && npm run android:open`).
  - Create your private upload keystore **outside** this repo and generate the signed `app-release.aab`.
  - Complete Google Play Console setup (*Designed for Families*, target age `5 and under`) and run the **12+ testers for 14 consecutive days** Closed Testing requirement.

---

## 3. Exact Next Step to Resume Cleanly in a Fresh Conversation

1. **Read first:** `AGENTS.md` → `DESIGN.md` (mandatory before any UI work), `docs/HANDOFF.md`, `docs/PLAY_STORE_LISTING.md`, and `docs/QA_REPORT.md`.
2. **Verify baseline health:**
   ```bash
   npm install   # only if node_modules is missing
   npm run typecheck && npm test
   ```
   *(Expect `0` TypeScript errors and `31 passed (31)` in `tests/core.test.ts`.)*
3. **Copy-paste starter prompt for the next conversation:**
   > Read `AGENTS.md`, `DESIGN.md`, `docs/HANDOFF.md`, `docs/PLAY_STORE_LISTING.md`, and `docs/QA_REPORT.md`, then run `npm run typecheck && npm test` to confirm the baseline (`31/31` passing). Next, refresh the 14 Play Store phone/tablet screenshots (`scripts/capture-store-screenshots.py`), update `docs/PLAY_STORE_LISTING.md` to reflect the single-question `2×2–5×5` parental gate and Daycare Space Cubbies, run a native Gradle `npm run android:aab` check, and address any new real-device/tester feedback I share.
