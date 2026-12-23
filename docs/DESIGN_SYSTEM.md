# Bofur's Learniverse — Unified Design System

> Working memory distilled from `DESIGN.md`, the live Home Page (`index.html`, `shared/style.css`), and the approved Home Page screenshot. Every screen, component, and interaction in the unified rebuild MUST strictly match this system.

---

## 1. Audience & Core Ethos

- **Primary User:** Age 4–5 pre-reader (cannot read text instructions yet).
- **Comprehension Rule:** Every screen must be self-evident through **pictures, colour, size, motion, and Bofur's voice** alone. Text banners reinforce literacy and help grown-ups, never carry the only explanation.
- **Feel:** A friendly, squeezable **space adventure toy** — never a classroom worksheet, website, or spreadsheet.
- **Golden Reference:** The current Home Page (deep space navy sky, glowing candy colours, foil-balloon `Bofur's Learniverse` title, floating coral rocket + Bofur astronaut corgi + smiling crescent moon, 6 floating illustrated planets with chunky candy banners).

---

## 2. Colour Tokens (Strict — Invent No Others for UI Chrome)

| Token | Hex | Role |
|---|---|---|
| `--space` | `#141B3D` | Deep space navy stage, chunky outlines (`4px–5px`), dark text on bright candy pills |
| `--space-2` | `#1F2A5C` | Elevated activity panels & recessed containers |
| `--starlight` | `#FFF6E5` | Warm cream primary text on navy, speech bubbles, paper canvas (never pure `#FFFFFF` backgrounds) |
| `--coral` | `#FF6B6B` | Primary action, Back/Home button, Colours world accent, active tracing ring |
| `--sunny` | `#FFC93C` | Rewards, stars, highlights, focus outlines, Phonics & Shapes world accent |
| `--mint` | `#4ECDC4` | Secondary action, success/completion, Counting world accent |
| `--grape` | `#9B5DE5` | Magic, accents, Grown-Ups button, Memory world accent, tracing direction arrows |
| `--sky` | `#4EA8FF` | Links, info, Space world accent, watch/demo actions |

### Colour Discipline
- **Navy is the stage; candy colours are the actors.**
- **One dominant candy colour per world** (plus `--sunny` for rewards/stars):
  - Phonics: `--sunny`
  - Counting: `--mint`
  - Space: `--sky`
  - Colours: `--coral`
  - Shapes: `--sunny`
  - Memory: `--grape`
- **Banned:** Grey UI, white/light-grey cards, muted/pastel-washed tokens, flat navy backgrounds without space scenery.
- **Educational Content Exception:** Paint pigments, rainbow bands, and RGB lab colours inside the Colours world may use authentic pigment/spectrum values (`#FF2D2D`, `#FF8A00`, `#FFD500`, `#2ECC40`, `#2D7DFF`, `#4B1CC9`, `#8F00FF`, `#FF6FA5`, `#965F32`, `#343040`) strictly as learning content — never for app chrome.

---

## 3. Typography

- **Font Loading:** 100% local, zero external CDNs/fonts.
  - Bundled `Fredoka-SemiBold.woff2` (`600`/`700`) and `Fredoka-Bold.woff2` (`800`) (`@font-face` with `font-display: block` for authentic single-storey lowercase `a` across every glyph, title, and `<button>`/`<input>` control via `font-family: inherit`).
  - Stack: `"Fredoka", "Comic Sans MS", "Chalkboard SE", system-ui, sans-serif`.
- **Size & Weight Scale (Strict Floors):**
  - **Hero letters / numbers:** `font-weight: 800`, `>= 96px` (e.g., `clamp(84px, 10vw, 132px)` on desktop/tablet, scaling cleanly without dropping below legible hero scale on phone).
  - **Headings / World Banners:** `font-weight: 800`, `>= 40px` (`clamp(36px, 4.4vw, 56px)` on tablet/desktop).
  - **Buttons & Planet Banners:** `font-weight: 700–800`, `>= 28px` on Home/primary controls (`clamp(24px, 2.2vw, 34px)`).
  - **Absolute Minimum Font Size:** `20px` anywhere on screen (including Grown-Ups tables and labels).

### Foil Balloon Title Treatment (Home Page Signature)
Extracted from `shared/style.css` (`.learniverse-title`) — to be preserved verbatim on the Home screen and optionally reusable for celebration/world titles:
- Two lines: `.line--bofur` (`0.62em`, `rotate(-2deg) translateX(-0.2em)`) above `.line--learniverse`.
- Each letter (`.ltr`) has:
  - Per-letter candy token `--lc`, vertical arc offset `--dy`, playful tilt `--rot`, scale `--sc`, and staggered bob delay `--d`.
  - Inflated 3D balloon fill via `background-clip: text` linear gradient (`178deg`): top `color-mix(in srgb, var(--lc) 55%, var(--starlight))` → mid `var(--lc)` → bottom `color-mix(in srgb, var(--lc) 66%, var(--space))`.
  - Dual `drop-shadow`: tight coloured rim (`0 0.05em 0 color-mix(...)`) + soft cast shadow (`0 0.13em 0.13em rgba(0,0,0,0.45)`).
  - Specular highlight via `::after` (`content: attr(data-ltr)`, `rgba(255,255,255,0.65)`, `clip-path: ellipse(29% 16% at 35% 24%)`).
- **Star Accents:** Apostrophe (`★`) and dot of dotless `ı` (`★`) glow in `--sunny` with `star-glint` pulse.
- **Saturn Ring on `L`:** `.ring-glow` radial sunny halo + `.ring--back` (behind `L`, `z-index: -1`) + `.ring--front` (`clip-path: inset(57% 0 0 0)`, `z-index: 1`) tilted `-28deg`, masked into a buttery-sunny ring band.

---

## 4. Shape, Borders, Shadows & Tactile Toy Feel

- **Chunky Borders:** `4px solid var(--space)` (or `5px` on hero interactive circles/canvases). Thin `1px` borders are banned.
- **Pressable Toy Buttons & Banners (`.toy-btn` / `.toy-banner`):**
  - Chunky 3D depth:
    ```css
    border: 4px solid var(--space);
    box-shadow:
      inset 0 4px 0 rgba(255, 246, 229, 0.42),
      0 8px 0 rgba(0, 0, 0, 0.25),
      0 12px 24px rgba(0, 0, 0, 0.38);
    ```
  - **Hover / Focus:** `translateY(-3px) scale(1.03)`, shadow expands to `0 11px 0`, `outline: 4px solid var(--sunny); outline-offset: 4px`.
  - **Active / Pressed:** `translateY(4px) scale(0.97)`, shadow compresses to `0 3px 0` (within `80ms`).
  - **Text Contrast Pairing:**
    - `--sunny`, `--mint`, `--sky` backgrounds → `--space` ink.
    - `--coral`, `--grape` backgrounds → `--starlight` ink + `text-shadow: 0 2px 0 var(--space)`.
- **Banner & Button Corner Radius (Confirmed — Option A):**
  - Full pill radius (`border-radius: 999px`) on every button, planet banner, world banner, subtab, and Back/Home pill across the entire app (matching `DESIGN.md` and `references/home-screen-target.webp`). Sharp corners (`0`) are banned everywhere.
- **Panels (`.space-panel`):**
  - `background: var(--space-2); border: 4px solid var(--space); border-radius: 32px–36px;`
  - `box-shadow: inset 0 4px 0 rgba(255, 246, 229, 0.16), 0 10px 22px rgba(0, 0, 0, 0.35);`
- **Speech Bubble (`.bofur-bubble`):**
  - `background: var(--starlight); color: var(--space); border: 4px solid var(--space); border-radius: 28px; box-shadow: 0 6px 0 rgba(0, 0, 0, 0.25);` with a chunky directional pointer toward Bofur.

---

## 5. Touch Ergonomics & Responsive Layout (Mobile/Tablet-First)

- **Minimum Tap Targets:**
  - Standard interactive controls: **`>= 88px × 88px`** on tablets, adapting safely to **`>= 56px–64px`** only on compact phone viewports when dense pickers (e.g., 26-letter grid or 14-colour palette) must fit without scrolling.
  - Primary destinations & hero targets: **`>= 120px × 120px`**.
  - Minimum gaps: **`>= 24px`** between main tappable items (prevents fat-finger accidental hits by 4–5-year-olds).
- **Zero Scroll per Activity Screen:**
  - Root viewport locked to `height: 100dvh; overflow: hidden;` with `overscroll-behavior: none;` and `touch-action: manipulation` globally (`touch-action: none` on canvases, sliders, and draggables).
  - Safe-area insets respected everywhere: `env(safe-area-inset-top|right|bottom|left)` for Android punch-hole cameras, gesture navigation bars, and curved corners.
- **Background Scene Layer (Every Screen):**
  - `bg-space-scene` WebP artwork + subtle radial depth vignette (`radial-gradient(ellipse at 50% 48%, rgba(20,27,61,0.14) 0%, rgba(20,27,61,0.56) 68%, rgba(20,27,61,0.88) 100%)`).
  - Ambient `.twinkle-layer` with 12 staggered twinkling starlight/sunny dots.
  - Global `.burst-layer` (`z-index: 80`) for celebratory star sparks.
- **Consistent Top Navigation Chrome:**
  - **Top-Left (Fixed):** Big chunky `← HOME` button (`--coral`, `>= 72px` tall) on World Hubs; becomes `← [WORLD]` (`--sunny`) inside sub-activities (with Home always 1–2 taps away, and Android hardware Back mapped identically).
  - **Top-Right (Fixed):** Global `SOUND ON/OFF` toggle (`--sunny` / `--space-2`) + `GROWN-UPS` button (`--grape`, guarded by a child-safe hold/tap-twice gate so kids don't stumble into settings).
- **Responsive Breakpoints (Phone, Tablet Portrait, Tablet Landscape, Linux Desktop):**
  - **Tablet Landscape & Desktop (`>= 960px` wide):** Full spacious stage matching the Home Page (`3×2` asymmetric floating planets; spacious side-by-side activity layouts).
  - **Tablet Portrait (`640px–959px` or tall aspect):** `2×3` floating planet layout; stacked activity columns tuned to `100dvh` without scroll.
  - **Android Phone Landscape/Portrait (`< 640px` or `max-height: 540px`):** Compact header chrome (`56px–64px`), responsive `clamp()` sizing so every game remains 100% playable without clipping or overflow.
- **Asymmetry & Picture-First Rule:**
  - Destination hubs show **illustrated floating objects/scenes with short banners underneath** (`translateY` offsets and `±1°–1.5°` tilts), never identical sterile card grids.

---

## 6. Motion, Audio & Feedback Language

| Event | Visual Feedback | Audio Feedback |
|---|---|---|
| **Any Tap (<100ms)** | `squash-pop` (`1 → 0.92 → 1.05 → 1`, `360ms`) + button press compression | Gentle WebAudio triangle/sine chime |
| **Correct / Win** | Star spark burst (`12–22` candy sparks), `--sunny` glow, Bofur switches to `happy` pose | Ascending celebratory triad/arpeggio + Bofur cheer |
| **Gentle Retry (Wrong)** | Soft horizontal wobble (`±4deg`, `450ms`), Bofur switches to `try-again` pose, correct option softly glows `--sunny`. **NO red X, NO harsh buzzer, NO fail sound.** | Soft descending gentle two-note chime + encouraging hint |
| **Idle Ambient** | Staggered slow float (`4.8s–7.4s`) on Bofur, rocket, moon, and planets; twinkling stars | Silent |
| **Drag Start / Over Drop Zone** | Lifted ghost (`scale(1.06) rotate(-3deg)`, deep drop shadow), source dims to `0.35`, drop target outlines `5px solid var(--sunny)` | Soft pickup pop |
| **Reduced Motion (`prefers-reduced-motion: reduce`)** | Disables ambient loops; keeps crisp tap brightness/scale feedback and simplified `5`-spark bursts | Unchanged |

---

## 7. Art & Mascot Consistency Rules

- **No Hand-Authored Character/Scene Art:** Never hand-code SVG characters, planets, rockets, or CSS-shape cartoons as final art. (Geometric learning primitives in Shapes, colouring book region templates in Colours, and mathematical letter-tracing centrelines in Phonics are functional educational geometry, not character art.)
- **Flow / Nano Banana 3 Style Lock:** Modern children's picture-book illustration, chunky dark navy (`#141B3D`) outlines, soft squeezable volumes, glowing candy palette from Section 2, faces on friendly objects (planets, rockets, moons, toys), transparent background for sprites/objects.
- **Bofur Mascot Continuity:** Tricolour fluffy Pembroke Corgi in a cream space suit with coral, mint, and sunny patches (`assets/reference-sheet.png`). Supports 6 expressive poses wired to app state (`idle`, `waving`, `happy`, `listening`, `thinking`, `try-again`) — currently all 6 pose files exist as opaque white-background JPEGs misnamed `.png` and will be replaced with clean transparent Flow cutouts in Phase 2.
- **Placeholder Protocol (Phase 1):** Any missing or legacy-emoji/CSS-shape visual asset uses a styled `<ArtSlot>` placeholder displaying its exact Asset ID, target dimensions, and aspect ratio while matching the navy/candy palette, ready for zero-code swap in Phase 2.

---

## 8. Shared UI Component Library (Phase 1 Blueprint)

All screens compose from one shared `src/ui/` library:
1. `SpaceStage` — full-viewport `100dvh` scene background, twinkle layer, burst layer, safe-area padding.
2. `TopBar` — fixed `HOME` / world-back pill, world title banner, `SOUND ON/OFF` toggle, `GROWN-UPS` gate button.
3. `BofurBuddy` — reactive Bofur mascot (pose-driven + tap-to-repeat) with chunky cream speech bubble.
4. `BalloonTitle` — Home Page foil-balloon `Bofur's Learniverse` header with Saturn-ring `L` and twinkling stars.
5. `PlanetDest` — floating illustrated object + radial token glow + banner + tap pop/burst.
6. `ToyButton` / `ToyTabs` — pressable chunky candy buttons and sub-activity tab switches.
7. `ArtSlot` — resilient image loader with exact target path, aspect ratio, and clean labeled placeholder fallback for Phase 2 Flow swaps.
8. `DragEngine` — unified pointer-capture touch/mouse drag-and-drop engine (ghost, drop-zone highlight, tap-to-place fallback, `pointercancel` safety, scroll-lock).
9. `GrownUpsView` — single unified cross-world readiness dashboard (Phonics, Counting, Space, Shapes, Memory) with local reset + JSON export, gated for grown-ups.
