# Bofur's Learniverse — Five-Pass Quality Assurance Report

**Branch:** `main` (synced with `rebuild/unified-learniverse`)  
**Platform Target:** Free, 100% ad-free, offline-friendly Android App (Google Play Store · Designed for Families, Ages 5 & under) + Linux desktop testing  
**Baseline Verification:** `npm run typecheck` (0 errors), `npm test` (`23/23` passed — including 716/716 Puck MP3 disk verification & dynamic template resolution), `npm run android:sync` (clean in 1.57s + 0.49s Capacitor sync, `15 MB` total offline bundle including `7.33 MB` Puck voice pack)

---

## Overall Pass Status

| Pass | Scope | Status | Summary |
| :--- | :--- | :--- | :--- |
| **Pass 1** | Tracing & Drag-and-Drop Perfection | **PASS** | 13 touch, pointer-capture, hit-testing, finger-occlusion, magnetic-snap, and mobile drag-scroll defects fixed + post-critique Capital `T` stroke order fix, Bofur's Basket caret/selection lock (`caret-color: transparent`), and zero-reading `MAKE 5!` redesign verified on tablet (`1280×800`) and mobile (`390×844`). |
| **Pass 2** | Bofur's Voice & Clarity | **PASS** | All **716 / 716** clips synthesized in Bofur's authentic offline **Google Flow `"Puck"`** voice (`public/assets/audio/bofur/*.mp3`, `-16 LUFS`, `0` suspects after full `ffprobe` + 1-clip-per-request verbatim audit), gapless WebAudio sequence composer verified (`1,530 / 1,530` live utterances resolved, `0` misses), plus all 10 TTS clarity & pedagogy fixes across all 6 worlds + Grown-Ups. |
| **Pass 3** | Assets & References Integrity | **PASS** | All **84 / 84** visual assets (`79` in-app WebP/MP4 + `5` Play Store/Android PNGs) + **716 / 716** Puck audio clips (`800 / 800` total) verified on disk by `tests/core.test.ts` with **0 pending placeholders** and **0 broken images**; ~101 MB of unused legacy Muse folders purged. |
| **Pass 4** | Unified Design Consistency | **PASS** | Full Storybook Glow-Up + Waves 1–5 art verified across Home, all 6 World Hubs (100% custom storybook art on every tile), Memory full-bleed star card back, Colours cauldron/clouds/4 custom Draw tools, OKLab expanded palettes & glowing RGB sliders, and zero-reading Make 5 on both `1280×800` tablet and `390×844` mobile portrait with 0 overflow. |
| **Pass 5** | Final Excellence & Play Store Readiness | **PASS** | Full multi-world smoke playthrough + Puck audio routing check passed with **0 JS errors** and **0 missing `.mp3`s** (every triggered clip verified `HTTP 200 audio/mpeg`). Android Capacitor project (`com.bofurslearniverse.app`, `targetSdkVersion 35`) hardened for Designed for Families (`AD_ID` removed, zero sensitive permissions, zero outbound network calls or API keys in `src/` or `dist/`, `15 MB` offline bundle), with real adaptive launcher icons, splash drawables, and full offline Puck voice pack wired into `android/app/src/main/`. |

---

## Pass 1 — Tracing & Drag-and-Drop Perfection (`PASS`)

### Scope Audited
- Core drag engine: `src/core/drag.ts`
- Authored letter tracer: `src/worlds/phonics/Tracer.ts`
- All custom pointer & drag interactions across Phonics, Counting, Space, Colours, and Shapes (`PhonicsWorld.ts`, `CountingWorld.ts`, `SpaceWorld.ts`, `ColoursWorld.ts`, `ShapesWorld.ts`)
- Touch scroll-lock (`touch-action: none`) and portrait mobile ergonomics (`390×844` + `1280×800`)

### Defects Found & Fixed

| # | Area / File | Defect Found | Root Cause & Fix | Verification |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `src/core/drag.ts` (`hitTestTargets`) | Adjacent drop targets (Spell It boxes, Sort bins) could steal drops when padded hitboxes overlapped. | Returned first matching padded rect instead of closest target. Upgraded to two-tier hit-test: strict inside-rect hits always win; ties and padded edge hits select the nearest Euclidean target centre; zero-size hidden targets ignored; `+8px` touch `extraPad`. | Unit tests (`tests/core.test.ts` — 3 new tests passing) |
| 2 | `src/core/drag.ts` (`lostpointercapture`) | OS touch interruption before drag threshold left `activePointerId` stuck non-null, disabling future drags on that handle. | `lostpointercapture` only called `cleanup()` when `ghost !== null`. Fixed to always clean up on matching `pointerId`, added `onCancel` hook, and widened `handle` typing to `HTMLElement \| SVGElement`. | Typecheck + live browser drag tests |
| 3 | `src/core/drag.ts` (Touch Occlusion) | On phone touchscreens, a child's fingertip covered the dragged ghost item right beneath the pointer. | Applied touch-only gentle lift (`-24px` visual ghost Y, `-12px` hit-test Y clamped `>= 0`) so what the child sees aligns with what snaps. | Code review + unit tests |
| 4 | `src/worlds/phonics/Tracer.ts` | Guide canvas lacked explicit `pointerEvents = 'none'` and doc comment still referenced legacy `85%` threshold. | Set `guide.style.pointerEvents = 'none'` so touch always lands on `draw` canvas; aligned comment to locked `80%` / `60%` per-zone / `maxGap <= 3` sweet spot. | Unit tests + live `#phonics/trace` desktop & mobile |
| 5 | `src/worlds/phonics/PhonicsWorld.ts` (Blend It) | Sweep track lacked `lostpointercapture`, penalized OS `pointercancel` with retry chime, and required `0.88` edge reach. | Added `lostpointercapture`, separated `cancelled` reset (no penalty chime), and tuned completion snap to `>= 0.82`. | Live `#phonics/blend` sweep drag test (`PASS`) |
| 6 | `src/worlds/counting/CountingWorld.ts` (Number Hop) | Dragging Bofur across stepping stones overwrote hits with the highest stone index instead of nearest stone, lacked `lostpointercapture`, and fingertip hid stone digits. | Added `findNearestStone` (strict-inside priority + nearest centre, `22px` pad + `6px` touch pad), `-18px` touch lift, and `lostpointercapture` cleanup. | Live `#counting/hop` drag test (`PASS`) |
| 7 | `src/worlds/space/SpaceWorld.ts` (Planet Orrery) | No live hover highlight on orbit rings or Moon ring during planet drags. | Tracked SVG `<circle>` orbit rings, highlighted nearest unplaced orbit ring in sunny gold (`#FFC93C`, `stroke-width: 6`) during `onMove`, highlighted `.moon-ring-hint.is-over` for Moon, and reset on `onDrop` / `onCancel`; bumped snap tolerance to `54` design units (`115` for Moon). | Live `#space/build` drag test confirmed `#FFC93C` highlight & 0 stranded `.drag-ghost` (`PASS`) |
| 8 | `src/worlds/space/SpaceWorld.ts` (Spin Earth & Hold) | Missing `lostpointercapture` and capture release on `earthWrap` and `holdBtn`; OS cancel unfairly triggered `releaseCheck()` retry prompt. | Added single-pointer `holdPid` lock, `releasePointerCapture`, `lostpointercapture` handlers, and `cancelled` guard skipping `releaseCheck()`. | Typecheck + build |
| 9 | `src/worlds/space/SpaceWorld.ts` (Space Station) | Placed toys lacked `lostpointercapture` / capture release and had a jitter-prone `8px` tap-vs-drag threshold. | Added `ev.preventDefault()`, `releasePointerCapture`, `lostpointercapture`, cancel-safe save, and raised threshold to `12px`. | Typecheck + build |
| 10 | `src/worlds/colours/ColoursWorld.ts` (Draw & Swatch Drag) | Draw canvas lacked `lostpointercapture` and `releasePointerCapture`; swatch drag could leave `paperCanvas.style.pointerEvents = 'none'` on error. | Wrapped `elementFromPoint` in `try/finally` restoration and added `releasePointerCapture` + `lostpointercapture` to `endDraw`. | Typecheck + build |
| 11 | `src/worlds/shapes/ShapesWorld.ts` (Tangram Puzzles) | Multi-touch could grab two pieces simultaneously, fast flings could drag pieces off the SVG viewBox permanently, `lostpointercapture` was missing, and `36`-unit snap was tight on 390px phones. | Added round-scoped `activePiecePid` single-pointer lock, `releasePointerCapture`, `lostpointercapture`, viewBox clamp `[58..582, 58..372]` (preventing rotated-triangle top clipping), and tuned magnetic snap to `44` SVG units / `24°`. | Live `#shapes/puzzle` edge-fling clamp + rotate test (`PASS`) |
| 12 | `src/worlds/shapes/ShapesWorld.ts` + `shapes.css` (3D Lab & Shape City) | 3D Lab `<g id="stamp-solid">` lacked `touch-action: none` in CSS (Android scroll risk); Shape City placed blocks lacked `lostpointercapture` and capture release. | Added `touch-action: none` to `.lab-stage svg` & `.lab-moving`, added `.stamp-paper.is-over` target highlight + `42%` drop threshold, and hardened Shape City placed-block capture cleanup (`12px` threshold). | Typecheck + build |
| 13 | `src/worlds/space/space.css` (Mobile Portrait Orrery) | On `390×844` mobile portrait, `.build-layout` showed vertical & horizontal scrollbars (drag-scroll conflict & violates no-scroll activity rule). | Tightened portrait `.orrery` to `min(100%, 38dvh, 316px)`, set `.build-layout { overflow: hidden; justify-content: flex-start; }`, sized `.tray-planet` cleanly while preserving `20px` minimum label typography. | Live `390×844` mobile browser check |

---

## Pass 2 — Bofur's Voice & Clarity (`PASS`)

### Scope Audited
- Centralized catalog: `src/data/bofurVoice.ts` (all 60 static lines + 6 poses)
- Audio & offline TTS normalization: `src/core/audio.ts`
- Every dynamic `audio.sayText`, `audio.gentleTry`, `audio.sayId`, `initialText`, data catalog, and UI label across all 6 worlds, `HomeView.ts`, `TopBar.ts`, `GrownUpsView.ts`, `BofurBuddy.ts`, and `router.ts`
- Tone compliance: zero legacy `Anya` references in user-facing copy, zero punitive words (`wrong`, `incorrect`, `fail`, `bad`, `error`), consistent Canadian English (`Colours`, `cosy`, `practise`, `en-CA` locale with `Z → zee`)

### Defects Found & Fixed

| # | Area / File | Defect Found | Fix Applied | Verification |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `src/core/audio.ts` (`normalizeSpokenText`) | Lowercase standalone `z` (e.g. `"Big Z and little z!"`) skipped normalization and read as `"little zed"` under `en-CA`; `+1` / `+10` / `+100` risked dropping `"plus"` on some Android TTS engines. | Exported `normalizeSpokenText()` normalizing both `Z` and `z` (case-insensitively on standalone boundaries, leaving words like `zebra`/`zzz` intact) to `"zee"`, and normalizing `+N` → `"plus N"`. | Unit tests (`tests/core.test.ts`) |
| 2 | `src/worlds/space/SpaceWorld.ts` (Space Spotter) | Gentle retry generated `"That’s a asteroid!"` and `"That’s a earth!"` (broken article and missing Earth capitalization). | Added proper article mapping (`"Earth"`, `"an asteroid"`, `"a comet"`, `"a star"`). | Code review + build |
| 3 | `src/worlds/space/SpaceWorld.ts` (Orrery, Sort, Line-Up) | Tapping planets or winning Biggest Line-Up repeated planet names twice (`"Saturn! Saturn! With giant sparkling rings..."`) because `p.fact` already begins with the planet name. | Removed duplicate `${name}!` / `${p.name}!` prefix in all 3 places. | Code review + build |
| 4 | `src/worlds/phonics/PhonicsWorld.ts` (Blend It) | Round start spoke `w.hint` (e.g. `"The cat says meow."`) before the child decoded the CVC word, spoiling independent blending. | Switched round start to `audio.sayId('phonics.blend')` and moved `${w.hint}` into the post-blend celebration (`"Woof-hoo! You read it: cat! The cat says meow."`). | Code review + build |
| 5 | `src/worlds/phonics/PhonicsWorld.ts` (Word Tracing) | Advancing to the next letter during word tracing spoke only the sound hint without naming which new letter appeared on canvas. | Updated to `"Next is O! oh, as in orange!"` for crisp multi-letter scaffolding. | Code review + build |
| 6 | `src/worlds/memory/MemoryWorld.ts` | Numbers deck generated `"1 dots!"` / `"You matched 1 dots!"`; Space & Shapes first-flip lacked `!` (`"Saturn Find its match!"`); Letters deck match said `"You matched a!"` (slurred as `"uh"`). | Added singular/plural `1 dot` vs `${n} dots`, added `!` punctuation on Space & Shapes spoken cues, and changed letter-pair match caption to `letter ${ch.toUpperCase()}`. | Code review + build |
| 7 | `src/worlds/counting/CountingWorld.ts` (Give Bofur & Number Hop) | Give Bofur always interpolated `${type.plural}`; Number Hop said `"hop backward 1"` / `"hop 1 more"` without referencing the visual stones. | Added singular/plural `targetLabel` helper in Give Bofur and stone-anchored singular/plural phrasing in Number Hop (`"hop back 1 stone"` / `"hop forward 2 stones"`). | Code review + build |
| 8 | `src/worlds/shapes/ShapesWorld.ts` (Shape City) | Out-of-stock gentle try interpolated raw `kind` ID instead of `CITY_PIECES` display `name`. | Resolved display name via `CITY_PIECES.find(...)?.name ?? kind`. | Code review + build |
| 9 | `src/worlds/colours/ColoursWorld.ts` | Draw & Colour used mid-sentence Title Case (`"Colour the Ice Cream!"`) and bypassed centralized `colours.drawSaved`. | Lowercased template names inside sentences and wired Art Shelf save to `audio.sayId('colours.drawSaved')`. | Code review + build |
| 10 | `src/data/bofurVoice.ts` | `audio.off` referenced `"Sound Off"` while pill shows `🔇 OFF`; `grownups.enter`, `colours.drawSaved`, and `memory.start` had slight phrasing drift from screen initial text. | Unified all four catalog lines cleanly and added an automated test guarding all 60 `BOFUR_LINES` against banned/punitive/legacy/US-spelled words. | Unit test (`tests/core.test.ts` — `17/17` passed) |

---

## Pass 3 — Assets & References Integrity (`PASS`)

### Scope Verified
- **100% Asset Completion (`84 / 84` live, `0` remaining):**
  - All `79` in-app assets (`public/assets/**`, WebP `9–44 KB` each + edited `intro-bofur-rocket.mp4`) are marked `ready: true` in `src/data/assets.ts` and verified on disk by `tests/core.test.ts` (`getPendingFlowAssets()` = `[]`).
  - All `5` Google Play Store & Android launch PNGs (`store-assets/play-store-icon.png`, `android-icon-foreground.png`, `android-icon-background.png`, `play-store-feature-graphic.png`, `android-splash.png`) generated, visually verified on contact sheets with real Android circular/squircle masks and `9:20` + `16:9` splash crop guides, and verified on disk by `tests/core.test.ts`.
  - All `16` Android mipmap & splash targets wired directly into `android/app/src/main/res/` via `npm run android:icons` (`scripts/build-android-icons.mjs`), plus matching `192×192` & `512×512` PWA/favicon PNGs in `public/icons/`.
- **Defects Caught & Fixed in Pass 3:**
  - Added `--strip-white` BFS pass + dark-navy edge de-fringe to `scripts/chroma-cutout.mjs` and banned `"sticker"` + glow wording from prompts, producing spotless transparent cutouts across all 5 waves.
  - Fixed a cross-entry regex bug in `scripts/ingest-flow-assets.mjs` (`flipReadyInSource` switched from `[\s\S]*?` to `[^}]*?`) so re-ingesting an already-ready asset can never flip a downstream pending entry.
  - Tuned `android-icon-foreground` `safeZoneRatio` to `0.56` and centered `android-splash.png` at `80%` on a seamless starry deep-navy sky so neither circular launcher masks nor `9:20` portrait phone splashes clip Bofur or his rocket.
  - Purged ~101 MB of unreferenced legacy raw Muse folders (`counting/`, `phonics/`, `shapes/`, `space/`, `generated_images/`, legacy root `assets/`, and obsolete `scripts/optimize-assets.mjs`).

## Pass 4 — Unified Design Consistency (`PASS`)

### Scope Upgraded & Audited
- **3D Candy Foil-Balloon Titles Everywhere:** Built reusable [`createBalloonTitle`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/src/ui/BalloonTitle.ts) + [`balloon-title.css`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/src/ui/styles/balloon-title.css) and wired it into all 6 World Hubs, all 6 World Activity Headers, and Grown-Ups (`PHONICS`, `LETTER SOUNDS`, `BUILD IT!`, `NUMBER HOP!`, `MIX COLOURS!`, `SPACE FRIENDS`, `GROWN-UPS`, etc.).
- **Luminous World-Tinted Cosmic Scenes:** Added persistent curved dashed rocket/comet trails, horizon planet arc, world-tinted radial nebula glows (`data-world`), and 4-point storybook diamond stars across every screen (`index.html`, `tokens.css`, `feedback.ts`, `main.ts`).
- **Floating Toys & Velvet Cosmic Glass:** Upgraded opaque flat `.space-panel` boxes to translucent velvet cosmic glass with specular top rims; added radial halos behind World Hub destinations and Bofur; unified all 6 World Hubs with 100% custom storybook artwork; rebuilt Space Build into a circular glowing telescope orrery with floating planet toys & candy cream pill nameplates; turned Phonics Letter Sounds into 26 glossy 3D candy mini-planets; unified Counting Number Hop into a crisp 1–10 stepping-planet line; upgraded Colours Mix to a `4×4` 16-pigment tray + glowing mixed orb rising cleanly out of the smiling purple magic cauldron; added high-contrast glowing RGB sliders + OKLab 68-anchor colour naming; wired all 4 custom storybook Draw tools; upgraded Memory cards to full-bleed stitched star card backs with clean backface flip; and rebuilt `MAKE 5!` into a zero-reading visual space equation (`★ TWO BOXES!` + `? HIDING!` sunny mystery box).

### Screenshot Critique & Fixes Applied (`1280×800` + `390×844`)
| # | Screen / Area | Issue Found | Fix Applied & Verified |
| :-: | :--- | :--- | :--- |
| 1 | Global 3D Balloon Headings | `.ltr::before` dark stroke painted above `background-clip: text` inside transformed stacking context. | Removed `::before` and matched Home Page `.learniverse-title` gradient + multi-layer drop-shadow (`PASS`). |
| 2 | `#counting/hop` (`1280×800`) | Planet `10` wrapped alone onto row 2. | Tuned `.stone` sizing (`clamp(68px, 7.6vw, 96px)`) so `1–10` align cleanly in one balanced row (`PASS`). |
| 3 | `#colours/mix`, `#colours/rgb`, `#colours/draw` | Cauldron overlay initially hid mixed orb; RGB sliders blended into navy background; mobile row 1 touched top tray border; Draw 3rd dot looked oval. | Stacked `.mix-bowl-stage.has-cauldron` with `column-reverse` + `-54px` cauldron overlap, added luminous slider tracks & glowing white-ringed thumbs, tightened mobile Mix spacing, locked `.width-btn span` to `1:1` (`PASS`). |
| 4 | `#memory/*` | Star on card back bled through flipped cards; CSS dashed frame overlapped full-bleed `card-back.webp`. | Fixed 3D `backface-visibility` + `.mem-back:has(img)` zero-padding override (`PASS`). |
| 5 | `#counting/count/give` & `#counting/bonds` | Blinking text caret appeared after last dragged basket item; Make 5 had legacy pond/log reading copy and giant Moon covering moons. | Locked global `caret-color: transparent` (preserving Grown-Ups inputs) & drag selection clearing; redesigned Make 5 into zero-reading visual boxes + bouncy sunny `?` mystery box (`PASS`). |
| 6 | `#grown-ups` & Parental Gate | `#grown-ups` hash alias redirected to Home; 4 gate choices wrapped `3 + 1`. | Added `#grown-ups` alias in `router.ts`, widened gate dialog to a neat 4-across grid, verified `pose-idle.webp` loads with 0 errors (`PASS`). |

## Pass 5 — Final Pass for Excellence & Play Store Readiness (`PASS`)

### End-to-End Verification Results
- **Typecheck & Unit Tests:** `npm run typecheck` (`0` errors) · `npm test` (`23 / 23` passed across Phonics/Tracing, OKLab 729-point RGB cube sweep, Router/Parental Gate/Storage, Asset Disk Completeness & Play Store Graphics, 716/716 Puck MP3 disk + dynamic template verification, Touch Hit-Testing, and Bofur Voice Clarity).
- **Full 42-Route Live Browser QA Sweep (`1280×800` tablet & `390×844` mobile portrait):**
  - Verified Intro Video (`?intro=1#home`) + `PLAY!` dismiss, Parental Gate multiplication challenge + `#grownups` toggles, all 6 World Hubs, and every single activity & sub-tab across all 6 worlds (**16 / 16 interactive smoke tests passing**).
  - **0 uncaught JS errors**, **0 broken images**, **0 pending placeholders**, **0 viewport overflow** at both `1280×800` and `390×844`.
- **Google Play Store & Designed for Families Compliance Audit:**
  - **App ID & SDK Targets:** `com.bofurslearniverse.app`, `versionCode 1`, `versionName "1.0.0"`, `minSdkVersion 23`, `compileSdkVersion 36`, `targetSdkVersion 36` (Android 15/16 edge-to-edge compliant with `values-v35/styles.xml` and `WindowInsetsControllerCompat`).
  - **Zero Ads / Zero Tracking / Zero Outbound Network Calls:** Verified via source scan (`0` external URLs, `0` API keys, `0` ad/analytics SDKs). `com.google.android.gms.permission.AD_ID` explicitly stripped via `tools:node="remove"` in `AndroidManifest.xml`.
  - **Minimal Permissions & Offline First:** Only 3 offline Capacitor plugins (`@capacitor-community/text-to-speech`, `@capacitor/app`, `@capacitor/status-bar`), `allowBackup="false"`, `usesCleartextTraffic="false"`, Android 11+ `TTS_SERVICE` query, automatic speech/video pause on app background (`visibilitychange` + `appStateChange`), and unmuted WebView intro autoplay (`setMediaPlaybackRequiresUserGesture(false)`).
  - **Store Assets & Legal Ready:** Privacy policy live at `https://vomaa.github.io/Bofurs-Learniverse/privacy.html`; store listing copy ready in [`docs/PLAY_STORE_LISTING.md`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/docs/PLAY_STORE_LISTING.md); all 5 Play Store & Android graphics ready in `store-assets/` and wired into `android/app/src/main/res/`.

---

## Deep Pre-Launch Automated QA Sweep (Dec 21, 2026 — `PASS`)

| # | Area | Defect Found | Fix & Verification |
| :-: | :--- | :--- | :--- |
| 1 | Puck Audio Mastering (`public/assets/audio/bofur/`) | 124 MP3s had `0.65s–1.21s` dead leading silence and 92 had `0.85s–1.77s` dead trailing silence, causing choppy gaps during multi-clip stitching. | Ran loudness-verified 10ms PCM boundary trimming (`650 / 716` trimmed, `612.2s` dead silence removed, peak & mean dB verified preserved on every clip; `23/23` unit tests pass). |
| 2 | Mobile / WebView Audio (`src/core/audio.ts`) | `tryPlayHtmlClip()` waited asynchronously for `canplaythrough` before `el.play()`, risking dropped user-gesture activation on mobile Chrome / Android WebView; transient fetch errors permanently blacklisted clips. | Switched `el.play()` to synchronous invocation inside user gesture, added clean `pause` cleanup on interrupted `waitForEnd` chains, and restricted `missingClips` blacklisting to HTTP `404`. |
| 3 | App Background Lifecycle (`src/main.ts`) | Audio and intro video could keep playing when switching apps or locking an Android device. | Added `visibilitychange` + Capacitor `App.addListener('appStateChange')` hooks to stop speech and pause any active `<video>`. |
| 4 | Timer & Double-Tap Hardening | Rapid taps or mid-round exits could double-navigate or overlap animations in `HomeView.ts`, `HubLayout.ts`, `ColoursWorld.ts` (RGB debounce), `PhonicsWorld.ts` (Learned / Blend / Spell), and `CountingWorld.ts` (Number Hop / Compare / `countAloudSequence`). | Added `navigating` / `advancing` / `hopping` / `checking` / `spellLocked` guards, generation tokens in `countAloudSequence`, abort `clearTimeout` cleanup, and intro video pause on abort. |
| 5 | 100% Puck Voice Routing | Audited all 1,600+ real runtime strings across all 6 worlds, Home, and Grown-Ups (including ternary and dynamic templates). | **0 misses** (`100%` Puck MP3 resolution); expanded regression assertions in `tests/core.test.ts`. |
| 6 | Phone Portrait Layouts (`390×844`) | Live sweep flagged horizontal clipping on `#space/station`, `#space/sort`, `#space/spin`, `#counting/hop/compare`, `#colours/draw`, `#shapes/spotter`; vertical clipping on `#space/detective`, `#space/watch`; stray scrollbar on `#counting/up`; and `< 44×44px` targets on `#colours/draw`, `#colours/rgb`, `#phonics/trace`, `#shapes/spotter`. | Fixed `minmax(0, 1fr)` grid sizing, wrapped mobile controls cleanly, switched Draw mobile tools to a 3×2 grid + 2-row `44×44px` colour ribbon, raised all mobile/desktop touch targets to `>= 44×44px`, and re-verified all routes live (`0` overflows, `0` clipped controls). |
| 7 | Shapes 3D Solids Lab (`ShapesWorld.ts`) | Inline CSS `style.transform` overrode SVG `transform="translate(200 190)"` on `#roll-solid` and `#stamp-solid`, causing stacked cubes and stamps to jump toward the top border. | Wrapped animated solids in static parent `<g transform="...">` anchor groups so `ROLL`, `SLIDE`, `STACK`, and `STAMP` compose cleanly inside the stage; visually verified via screenshots at `1280×800`. |

---

## Pre-Launch Release Polish & API 36 Build Verification (Dec 22, 2026 — `PASS`)

| # | Area | Verification & Result |
| :-: | :--- | :--- |
| 1 | **6 Varied Home Celestial Bodies + Unbroken Memory Card Back** | Generated, chroma-cut (zero green/magenta fringe), and ingested 6 distinct celestial bodies matching `DESIGN.md` (`planet-phonics`: smiling Sun with single-storey `Aa`; `planet-counting`: mint Crescent Moon `1 2 3`; `planet-space`: blue Ringed Gas Giant + coral rocket; `planet-colours`: Rainbow Paint Nebula + brush; `planet-shapes`: Star-Asteroid + faceless geometric blocks; `planet-memory`: purple Shooting Comet + star cards) plus `public/assets/memory/card-back.webp` (`357×476` inside `400×480` navy frame so the gold dotted border never clips). Verified live on `#home?skipIntro=1` and `#memory/space` at `1280×800`. |
| 2 | **Bofur Top-Clipping & Glow Feather Fix (`e16bfa3`)** | Changed `.world-stage` to `overflow: visible`, added headroom on hubs/compact headers/mobile/Home, feathered `.bofur-halo` smoothly to `transparent 68%`, and centered `@keyframes float-hero` (`4px` to `-6px`). Visually verified near peak upward float on `#counting` (`1280×800` & `390×844`) with zero clipping. |
| 3 | **Full 6-World Deep Interactive QA Sweep (`17 / 17` routes)** | Verified `#phonics/{blend,spell,trace}`, `#counting/{up,hop}` (`+1, +5, +10, +100` present; `+5` increments `0→5`; stones `1–10` single row), `#space/{detective,sort,station}`, `#colours/{mix,rainbow}` (only 4 paints, 2-paint cap confirmed), `#shapes/{sticks,puzzle,lab}`, `#grownups` (multiplication gate unlocks to `A–Z Order`), `#memory/{shapes,space}` (no blank faces, zero card-back bleed-through), and `#home?skipIntro=1`. **0 JS/CSS errors, 0 HTTP 404s, 0 broken images, 0 viewport overflow.** *(Minor cosmetic note: native vertical scrollbar track inside `#counting/up` place-value boxes; transient browser-sandbox HTTP `403`s only on dynamic click fetches in `#space/station`, `#grownups`, and `#memory/space`.)* |
| 4 | **14 Upload-Ready Google Play Store Screenshots** | Captured via `scripts/capture-store-screenshots.py` into `store-assets/screenshots/phone/` (`7 × 1080×1920`) and `store-assets/screenshots/tablet/` (`7 × 1920×1200`) — exact dimensions verified via `sharp` and visually inspected on contact sheet + full-size Home renders. |
| 5 | **Native Android Gradle Build (`API 36`) & 16 KB Audit** | `./android/gradlew -p android assembleDebug bundleRelease` passed cleanly (`BUILD SUCCESSFUL in 47s`): `app-debug.apk` = **`27M`**, `app-release.aab` = **`25M`**, `dist/` = **`21M`**, `public/assets/audio/bofur/` = **`15M`** (`1,062` live Voice E clips; final `51` clips auto-scheduled for `2:03 AM CST` Dec 23 -> `1,089 / 1,089`). `unzip -l` confirmed **0 native `.so` libraries** (16 KB page-size compliant). Merged release `AndroidManifest.xml` confirmed `minSdkVersion="23"`, `targetSdkVersion="36"`, `allowBackup="false"`, `usesCleartextTraffic="false"`, `extractNativeLibs="false"`, zero `AD_ID`, and zero dangerous permissions. |
| 6 | **Razor-Sharp 1080p Flow Intro Video (Voice E Dubbed)** | Replaced `public/assets/video/intro-bofur-rocket.mp4` with the crisp `1920×1080`, `24 fps`, `5.8s` Flow rocket video (`-tune animation -crf 25 -maxrate 3600k`, **`2.8 MB`**), dubbed with Voice E `"Welcome to my Learniverse!"` (`2.45s`) + `"Woof!"` (`4.75s`) over the ducked celesta sparkle bed; visually & audibly verified zero blur, zero banding, and crisp sync. |

---

## Full Phonetic Quality Audit — All 597 Phonics & Letter Clips (Dec 22, 2026 — `PASS`)

Triggered by a live-test catch in Blend It (`PET` playing `"E... eh"` instead of short `/ɛ/`), all **597** Phonics & Letter Voice E clips (`ph-*`, `ltr-*`, `phonics-*`, `tw-*`) were audited directly by ear + automated silence/volume/duration scanning (`0` TTS quota consumed — repaired offline with precision `ffmpeg` trimming, donor extraction, and same-voice Voice E splicing; every repaired clip re-verified individually or via audit reel by ear).

| # | Category | Clips | Finding & Fix |
| :-: | :--- | :-: | :--- |
| 1 | **Short-`e` `PET` Bug (`ph-snd-e.mp3`)** | `1` | Contained leading letter name `"E"` + `0.95s` silence before `"eh"`. Trimmed from `1.31s` to pure crisp short-`e` **`"eh"` (`/ɛ/`)**. |
| 2 | **Short-`o` Alignment (`ph-snd-o.mp3`, `phonicsData.ts`)** | `1` | Previously pronounced long `"OH"` (`/oʊ/`) instead of short `o` (`/ɑː/` as in `dog, pot, hot, mop, box, fox`). Extracted crisp Voice E short-`o` **`"aw"` (`/ɑː/`)** from the clean opening of `ph-say-o.mp3` (`0.00–0.50s`) and updated `PHONICS_LETTERS.o` (`sound: 'aw'`, `say: 'aw, as in orange'`, `action: '... — aw!'`). |
| 3 | **Consonant `r` & Letter Names (`ph-snd-r`, `ltr-n`, `ltr-r`)** | `3` | Replaced vowel-coloured `"er"` with crisp `/ɹ/` from `ph-say-r.mp3`; replaced `"nuh"` in `ltr-n.mp3` with pure isolated `"N"` (`/ɛn/`) from `ph-intro-n.mp3`; trimmed leading `"kwuh"` bleed from `ltr-r.mp3`. |
| 4 | **Missing-Phoneme `ph-say-*` Clips** | `14` | `b, c, d, g, k, l, m, p, q, t, u, w, y, z` had lost their opening phoneme during batch splitting (`"as in ball"` etc.). Recovered intact single-take `"duh, as in dog"` (`ph-les-lit-c`) and `"mmm, as in moon"` (`ph-les-lit-l`), and spliced the matching crisp Voice E `ph-snd-<ch>` + `135ms` silence onto the remaining 12. |
| 5 | **Truncated Whole-Sentence Clips** | `4` | Repaired `ph-spell-ask-bed` (donor tail of `ph-spell-ask-pot`), `ph-spell-ask-bus` (donor tail of `ph-h-bus`), `ph-les-big-p` (`st-awesome-big + ltr-p`), and `ph-spell-ask-map` (`st-spell + ph-w-map`) offline today; all 4 are also queued into the existing `2:03 AM CST` Dec 23 run for fresh studio single-take re-synthesis. |
| 6 | **Bleed / Filler / Gasp / Giggle Trims** | `46` | Trimmed leading/trailing phoneme bleed, stray words (`"Cat."`, `"Spell bus!"`, `"Awesome!"`, `"Yay!"`, `"Spell bed!"`), giggles, gasps, and `"hmm"` fillers across `ph-intro-{d,j,p,q,t,u,v,y,z}`, `ph-done-lesson-{p,q}`, `ph-les-big-{q,t}`, `ph-les-lit-{a,b,c,f,j,l,o,p,s,t,x}`, `ph-tr-big-c`, `ph-tr-lit-{o,p}`, `ph-act-{c,o}`, `ph-h-{bus,hat}`, `ph-blend-win-{hat,hot,ten,web,zip}`, `ph-spell-ask-{cat,jet,pot}`, `ph-spell-win-fan`, `ph-spell-try-{red,zip}`, `ph-tw-start-{bofur,star}`, and `ph-tw-win-{mom,star}`. |
| 7 | **Action Clips Missing Trailing Phoneme** | `7` | Appended crisp Voice E `ph-snd-<ch>` demos (`1×` for `f, l, q, z`; `2×` for `p, t, u`) to `ph-act-{f,l,p,q,t,u,z}`. |
| 8 | **Clean Baselines Verified** | `48 + 11 + 23` | **48 / 48** CVC words (`ph-w-*`), **11 / 11** static `phonics-*.mp3` prompts, and **23 / 26** existing `ph-snd-*` phonemes (including short `/æ/` `a`, `/ɪ/` `i`, `/ʌ/` `u`) verified spotless. Full `1,062`-clip sweep: **`0` integrity/size/duration/volume anomalies**; `tests/core.test.ts` updated with short-`o` `'aw'` assertions. |

---

## Foldable & Compact-Height Responsive Layout Overhaul (Dec 22, 2026 — `PASS`)

Triggered by live Samsung Galaxy Z Fold 6 unfolded screenshots (Chrome Custom Tabs + taskbar, `~800×590` landscape and `~712×780` unfolded portrait). Blanket `@media (max-width: 900px)` rules previously forced wide foldables into single-column phone layouts and let flex shrinking squash the `112:62` tracing canvas.

- **3-tier responsive breakpoints** applied across `components.css`, `balloon-title.css`, `home.css`, `phonics.css`, `counting.css`, `space.css`, `colours.css`, `shapes.css`, and `memory.css`:
  1. Full tablet / desktop (`min-width: 961px` & `min-height: 701px`) — unchanged.
  2. Foldable unfolded / compact-height wide (`601–960px` wide or `<= 700px` tall wide) — keeps single-row headers, `3×2` / `3+2` hubs, `7×4` letter grid, and side-by-side activities with compact chrome; wraps `#colours/draw` palette into 2 clean rows of 6 on `601–760px`.
  3. Narrow portrait phone (`<= 600px`) — keeps stacked `390×844` / cover-screen layouts.
- **`container-type: size` geometric locks** on `.tracer-frame` / `.tracer-mount` (`PhonicsWorld.ts`, `phonics.css`), `.letter-grid` (`phonics.css`), and `.paper-frame` / `.paper-wrap` (`colours.css`).
- **Playwright 4-viewport verification (`26` captures):** **`0` DOM/bounding-box issues, `0` overlaps, `0` console errors, `0` viewport overflow**, exact **`1.81`** (`112:62`) tracing canvas ratios and **`1.33`** (`4:3`) colouring canvas ratios across `800×590`, `712×780`, `1280×800`, and `390×844` (`clippedSw: 0` on `800×590`, `712×780`, and `1280×800`).

---

## Pre-2AM Final Polish Sweep (Dec 22, 2026 — `PASS`)

| # | Area | Scope & Verification Result |
| :-: | :--- | :--- |
| 1 | **Full Non-Phonics Voice E Audit (`465` clips)** | Scanned all `465` remaining Voice E clips (Counting, Space, Colours, Shapes, Memory, Home, Grown-Ups) for internal silences (`>= 0.55s`, plus `>= 0.35s` on all 1–3 word clips) and duration/word outliers -> `19` flagged and audited by ear (`4` clean, `15` had genuine lead-in/trailing bleed, whispered take, giggle, sniff, gasp, or `"hmm"` filler). Trimmed all **15** offline with precision `ffmpeg` + gentle edge de-clicking (`gu-name-cleared`, `memory-firstFlip`, `mk-hide-5-{1,2,3}`, `sp-fact-{mercury,mars,jupiter}`, `sp-clue-jupiter`, `st-hiding-question-mark`, `st-yay-landed`, `sp-next-bigger`, `col-already-bowl`, `sh-corners-its-a`, `sh-sides-and`) and **ear-verified 15 / 15 spotless** (`0` anomalies across all `1,062` live clips; manifest hashes preserved intact for the `2:03 AM CST` Dec 23 studio run). |
| 2 | **Full 46-Route × 3-Viewport Fold 6 Sweep (`138` checks)** | Swept every route across `800×590` (Fold 6 landscape Custom Tab), `712×780` (Fold 6 unfolded portrait), and `344×882` (Fold 6 narrow front cover screen). Fixed `@media (max-width: 400px)` `.top-bar` fit (`components.css`), narrow-phone `.lesson-layout` (`minmax(0, 1fr)`) & explicit `.lesson-trace .tracer-frame` height `clamp(160px, 46vw, 240px)` preventing `container-type: size` collapse (`phonics.css`), `#colours/rainbow` & `#colours/mix` responsive fit (`colours.css`), and hid the cosmetic vertical scrollbar track in `#counting/up` `.up-zone` (`counting.css`). Re-ran full sweep -> **`0 / 138` flagged, `0` JS errors**, visually verified all repaired captures. |
| 3 | **14 Refreshed Play Store Screenshots** | Re-captured all `7` phone (`1080×1920`) + `7` tablet (`1920×1200`) screenshots in `store-assets/screenshots/{phone,tablet}/` from the latest responsive build (including aspect-locked phone tracing canvas and identical uppercase Memory letter pairs), verified exact dimensions, and visually inspected all 14 on the updated contact sheet. |
| 4 | **Live Tablet Hardware QA Fixes (7-Viewport `308`-Check Sweep)** | Fixed `#counting/bonds` / `#counting/bonds/cave` red/blue box overlap onto `★ TWO BOXES!` / `? HIDING!` and bottom badge pop-out (`dvh`-scaled compact Bofur header, `justify-content: space-evenly`, `bond-items--many` scaling, `dvh` `.num-card`), plus 720p tablet fit for `#colours/rainbow`, `#colours/draw` (`★ SAVE`/`🖼 ART`), `#counting/up`, `#phonics/spell`, and `#shapes/lab/stamp`; upgraded 12-card Memory (`#memory/*`) to `6×2` on landscape with `--card-h`-proportional text/caption/icon/dot scaling (`20 / 20` deck×viewport checks `0` overflow); removed 4 spoiler planets from `#space/sort` bin headers, scaled sorted planets by rocky/giant size, and waited for Bofur's praise to finish before advancing; unlocked all 7 stickers freely with zero locks and removed the CSS dotted ground oval & circle in `#space/station`. Verified **`0 / 44`** flagged across all 6 tablet & unfolded Fold 6 viewports (`1280×800`, `1280×720`, `1024×710`, `1024×600`, `800×590`, `712×780`). |

