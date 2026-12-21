# Bofur's Learniverse — Google Flow Overhaul Prompts

> Copy-paste prompts for the **15 visual asset upgrades + 1 crisp 1080p Intro Video** requested in Quality Overhaul Wave 1.
> All in-app assets follow `DESIGN.md` (deep space navy `#141B3D`, candy colours, chunky smooth `#141B3D` outer outlines, plump squeezable toy proportions, smiling faces where natural, ZERO unwanted text).

---

## Quick Drop-In Workflow
1. Generate each asset in **Google Flow** using the prompt and reference image(s) listed below.
2. Save the downloaded files into `flow-inbox/` using the **exact filename** shown for each item (`.png`, `.jpg`, `.webp`, or `.mp4`).
3. **Important transparency rule:**
   - Items marked **Chroma-Key Cutout (`#00FF00` or `#FF00FF`)** must have **NO white die-cut border**, **ZERO outer glow**, and chunky `#141B3D` outlines touching the flat solid background directly.
   - Items marked **Opaque** fill edge-to-edge with no rounded corners.
4. Once dropped in `flow-inbox/`, run the ingest pipeline (`npm run ingest-assets -- --flip-ready`) so every asset is resized, chroma-cut, converted to WebP, and verified cleanly.

**Global Reference Images to Attach in Flow:**
- **Character Lock:** `public/assets/bofur/astronaut.webp`
- **Master Style:** `references/home-screen-target.webp`

---

## 1. Six Varied Home Celestial Bodies (Replace `public/assets/planets/*.webp`)

> Designed to eliminate the "6 identical round planets" look — each destination is now a **distinct celestial body/object** with unique silhouette, scale feel, and subject theming!
> **All 6:** Aspect `1:1` or `6:5` · Chroma-Key Cutout on **pure flat `#00FF00` green** (use **`#FF00FF` hot magenta** for Counting or Colours if they include green!) · NO white die-cut border · ZERO outer glow · Chunky `#141B3D` outline touching background directly.

### 1.1 `planet-phonics` → `flow-inbox/planet-phonics.png` → `public/assets/planets/phonics.webp` (`720×720`)
- **Chroma background:** `#00FF00` (green)
- **Attach:** `references/home-screen-target.webp`
- **Fixes:** Removes weird mini sub-planets and speech bubble; enforces **single-storey lowercase `a`**!
- **Prompt:**
  > Children's picture-book space-toy sticker isolated on a pure flat solid chroma-key green (#00FF00) background, NO white die-cut border, ZERO outer glow, chunky smooth dark space-navy (#141B3D) outline touching the green background directly. A single plump joyful sunny-yellow (#FFC93C) ringed storybook planet with a sweet friendly smiling face and rosy cheeks, tilted diagonally with a smooth cream-and-coral ring. On the front surface are clean rounded toy letters "A" and single-storey lowercase "a" (round ball with straight vertical stem on the right, NO double-storey hook on top). NO extra floating mini-planets, NO speech bubbles, NO stray icons, NO floor shadow, centered with generous margin.

### 1.2 `planet-counting` → `flow-inbox/planet-counting.png` → `public/assets/planets/counting.webp` (`780×640`)
- **Chroma background:** `#FF00FF` (hot magenta — protects mint-green body!)
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Children's picture-book space-toy sticker isolated on a pure flat solid hot magenta (#FF00FF) background, NO white die-cut border, ZERO outer glow, chunky smooth dark space-navy (#141B3D) outline touching the magenta background directly. A whimsical glowing mint-teal (#4ECDC4) crescent-shaped space station abacus-moon cradling three chunky smiling candy counting beads (sunny #FFC93C, coral #FF6B6B, sky #4EA8FF) arranged cleanly inside its curve, embossed boldly with crisp rounded toy numbers "1 2 3". Unique non-spherical crescent silhouette, soft squeezable toy shading, NO extra tiny floating moons, NO floor shadow, centered with generous margin.

### 1.3 `planet-space` → `flow-inbox/planet-space.png` → `public/assets/planets/space.webp` (`780×640`)
- **Chroma background:** `#00FF00` (green)
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Children's picture-book space-toy sticker isolated on a pure flat solid chroma-key green (#00FF00) background, NO white die-cut border, ZERO outer glow, chunky smooth dark space-navy (#141B3D) outline touching the green background directly. A grand majestic sky-blue (#4EA8FF) and indigo ringed gas-giant planet with sweeping tilted pearly-cream and sunny-gold concentric Saturn-style rings, a friendly warm smiling face, and a tiny cute coral toy satellite orbiting right on the outer ring track. Plump glossy storybook shading, chunky clean silhouette, NO background stars, NO text, centered with generous margin.

### 1.4 `planet-colours` → `flow-inbox/planet-colours.png` → `public/assets/planets/colours.webp` (`780×640`)
- **Chroma background:** `#FF00FF` (hot magenta — protects green nebula ribbon!)
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Children's picture-book space-toy sticker isolated on a pure flat solid hot magenta (#FF00FF) background, NO white die-cut border, ZERO outer glow, chunky smooth dark space-navy (#141B3D) outline touching the magenta background directly. NOT a round planet — instead a lush puffy swirling paint-nebula star cloud bursting with thick glossy ribbons of coral-red (#FF6B6B), sunny-yellow (#FFC93C), green (#2ECC40), sky-blue (#4EA8FF), and grape-purple (#9B5DE5), with a happy smiling golden core face tucked in the center and a single cute wooden paintbrush curving around its edge. Plump toy proportions, zero text, NO floor shadow, centered with generous margin.

### 1.5 `planet-shapes` → `flow-inbox/planet-shapes.png` → `public/assets/planets/shapes.webp` (`720×640`)
- **Chroma background:** `#FF00FF` (hot magenta — protects mint block!)
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Children's picture-book space-toy sticker isolated on a pure flat solid hot magenta (#FF00FF) background, NO white die-cut border, ZERO outer glow, chunky smooth dark space-navy (#141B3D) outline touching the magenta background directly. NOT a round planet — instead a charming floating chunky toy crystal castle island made of stacked basic candy building blocks: a sky-blue square base, a coral triangle roof, a sunny yellow star topper, and a tiny mint circle window. Friendly storybook warmth, crisp bold geometric silhouettes, zero blank weird faces inside individual blocks, NO text, NO floor shadow, centered with generous margin.

### 1.6 `planet-memory` → `flow-inbox/planet-memory.png` → `public/assets/planets/memory.webp` (`780×640`)
- **Chroma background:** `#00FF00` (green)
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Children's picture-book space-toy sticker isolated on a pure flat solid chroma-key green (#00FF00) background, NO white die-cut border, ZERO outer glow, chunky smooth dark space-navy (#141B3D) outline touching the green background directly. A dreamy grape-purple (#9B5DE5) sleepy crescent-and-star comet cluster holding two chunky golden sparkling matching star charms tied together with a soft cream dotted constellation arc. Distinct whimsical shape (different from a plain ball planet), sweet gentle smiling moon face, plump 3D toy shading, zero text, NO floor shadow, centered with generous margin.

---

## 2. Memory Card Back (`memory-card-back`)

### 2.1 `memory-card-back` → `flow-inbox/memory-card-back.png` → `public/assets/memory/card-back.webp` (`400×480`)
- **Type:** **OPAQUE** · Aspect **`5:6`** (portrait) · Full square edges (app rounds corners)
- **Attach:** `references/home-screen-target.webp`
- **Fixes:** Adds a wide **12% safe inner margin** around the gold ornate frame so nothing EVER clips top or bottom!
- **Prompt:**
  > Children's picture-book playing card back illustration, vertical 5:6 portrait ratio, opaque edge-to-edge deep space navy (#141B3D) outer border with wide 12% clean empty navy breathing margin on all four sides (top, bottom, left, right) BEFORE the rounded sunny-gold (#FFC93C) inner dotted frame begins. Inside the frame: rich magical grape-purple (#9B5DE5) to royal midnight gradient sky with tiny scattered cream star sparkles and a single big adorable glossy smiling golden five-point star floating cleanly in the exact center. Crisp chunky smooth dark navy (#141B3D) outlines, completely symmetrical, ZERO text, ZERO frame touching the outer image edge.

---

## 3. Two Rich Sandbox Backgrounds (Opaque, Zero Characters/Text)

### 3.1 `space-station-bg` → `flow-inbox/space-station-bg.png` → `public/assets/space/station-bg.webp` (`1600×900`)
- **Type:** **OPAQUE** · Aspect **`16:9`** · Zero characters, zero stickers, zero text
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Wide children's picture-book space-base backdrop for kids to place rover and satellite stickers onto. Top 65%: crisp deep space navy (#141B3D) starry cosmos with pinprick cream stars, faint pastel nebula wisps, and a large glowing friendly blue-and-green Earthrise rising gracefully on the far right horizon (no face, serene storybook lighting). Bottom 35%: gentle curved plump blue-grey & lavender lunar crater ground extending seamlessly left-to-right with a cozy flat glowing sunny-gold circular rocket launchpad zone on the left-center. Chunky soft painted storybook shading, zero characters, zero rockets, zero text.

### 3.2 `shapes-city-bg` → `flow-inbox/shapes-city-bg.png` → `public/assets/shapes/city-bg.webp` (`1200×800`)
- **Type:** **OPAQUE** · Aspect **`3:2`** · Zero characters, zero buildings blocking foreground, zero text
- **Attach:** `references/home-screen-target.webp`
- **Prompt:**
  > Joyful children's picture-book twilight-to-sky-blue park hillside backdrop for kids to build a colourful Shape City onto. Top 58%: rich twilight indigo fading to soft bright sky blue (#4EA8FF) dotted with twinkling cream stars and puffy warm cream storybook clouds. Bottom 42%: gentle rolling lush mint-green hills with a wide curving cream footpath, small sunny flower tufts along the bottom corners, and a clean flat grassy building strip across the middle horizon ready for houses and towers to stand on. Bold chunky clean storybook illustration style, zero existing houses/buildings, zero people, zero text.

---

## 4. Six Optional Upgraded Flow Colouring Pages (Drop-In Replacements)

> The app already ships **12 crisp MIT-licensed Pastelki colouring book illustrations** under `public/assets/colouring/<id>.png`.
> Replace any of these **6 hero slots** whenever you want richer Flow storybook lineart — just save pure dark navy (`#141B3D`) closed thick outlines on pure flat `#FFFFFF` white (ZERO grey shading, ZERO colours, ZERO textures!).

| Asset Slot | Target Path | Aspect | Prompt |
|---|---|---|---|
| `astronaut-dog` | `public/assets/colouring/astronaut-dog.png` | `4:3` | Classic children's colouring book page, pure solid flat white (#FFFFFF) background, crisp bold uniform dark navy (#141B3D) closed outlines only, ZERO grey shading, ZERO gradients, ZERO colours, ZERO hatching. Adorable smiling fluffy corgi puppy astronaut floating cheerfully beside a simple ringed planet and three big puffy stars, thick easy-to-colour closed shapes for age 4–5, generous white margin, zero text. |
| `space-cat` | `public/assets/colouring/space-cat.png` | `4:3` | Classic children's colouring book page, pure solid flat white (#FFFFFF) background, crisp bold uniform dark navy (#141B3D) closed outlines only, ZERO grey shading, ZERO colours. Cute happy smiling kitten wearing a big round glass space helmet waving from a plump little crescent moon with large puffy clouds and stars, thick closed shapes for age 4–5, zero text. |
| `rocket` | `public/assets/colouring/rocket.png` | `4:3` | Classic children's colouring book page, pure solid flat white (#FFFFFF) background, crisp bold uniform dark navy (#141B3D) closed outlines only, ZERO grey shading, ZERO colours. Chunky joyful retro storybook rocket ship blasting gently upward with big puffy rounded flame clouds, round porthole window, two fins, and large bold stars around it, thick closed shapes for age 4–5, zero text. |
| `dinosaur` | `public/assets/colouring/dinosaur.png` | `4:3` | Classic children's colouring book page, pure solid flat white (#FFFFFF) background, crisp bold uniform dark navy (#141B3D) closed outlines only, ZERO grey shading, ZERO colours. Sweet smiling baby long-neck brontosaurus standing beside a chunky palm tree, big daisy flowers, and fluffy cloud in a sunny meadow, thick closed shapes for age 4–5, zero text. |
| `unicorn` | `public/assets/colouring/unicorn.png` | `4:3` | Classic children's colouring book page, pure solid flat white (#FFFFFF) background, crisp bold uniform dark navy (#141B3D) closed outlines only, ZERO grey shading, ZERO colours. Cute chunky smiling baby unicorn prancing happily beside a big simple arched rainbow resting on two fluffy clouds and giant hearts, thick closed shapes for age 4–5, zero text. |
| `train` | `public/assets/colouring/train.png` | `4:3` | Classic children's colouring book page, pure solid flat white (#FFFFFF) background, crisp bold uniform dark navy (#141B3D) closed outlines only, ZERO grey shading, ZERO colours. Cheerful chunky storybook steam locomotive engine puffing big round clouds of smoke along a simple curved track with rolling hills and trees, thick closed shapes for age 4–5, zero text. |

*(Drop any replacement PNG in `flow-inbox/` with the same `<id>.png` name — we'll run alpha extraction so the background becomes transparent over our dual-layer flood-fill canvas!)*

---

## 5. Crisp 1080p Intro Video (`intro-bofur-rocket.mp4`)

### 5.1 `intro-video` → `flow-inbox/intro-bofur-rocket.mp4` → `public/assets/video/intro-bofur-rocket.mp4` (`1920×1080` or `1280×720`, 4–6 s, H.264)
- **Attach:** `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Fixes:** Replaces the blurry background with a **razor-sharp crisp deep space starfield**, and we will **strip Flow's mismatched audio** and **dub it with your chosen Gemini 3.8 Voice Design voice (A, B, or C)** as soon as you pick one!
- **Flow Video Prompt (Veo / Flow Video):**
  > Crisp sharp 2D children's storybook animation, 16:9 widescreen 1080p, NO depth-of-field blur, NO bokeh, NO hazy out-of-focus background — keep every star and distant glowing candy planet razor-sharp and cleanly inked in chunky dark space navy (#141B3D) matching the reference Home Screen. Bofur the happy tricolour corgi astronaut in his cream spacesuit flies joyfully across the deep space navy (#141B3D) starfield riding his chunky coral-red rocket, leaving a bright sparkling golden stardust trail. He swoops smoothly toward the camera, smiles warmly, and waves one paw with cheerful energy. Vibrant candy palette, smooth 24–30fps picture-book animation, zero text, zero watermarks.
