# Bofur's Learniverse — Flow Asset & Reference Manifest

> Single source of truth for every placeholder asset to generate in **Google Flow** (in-app artwork, optional intro/voice packs, and Google Play Store launch visuals).
> All visual rules match `docs/DESIGN_SYSTEM.md` and the golden Home Page (`references/home-screen-target.webp`).

---

## Global Style Lock & Reference Images (Read First!)

To keep **every** illustration feeling like one cohesive, hand-crafted space-adventure toy matching the Home Page, attach these repo files in Google Flow as **Reference Images / Ingredients**:

| Reference Purpose | Repo File Path | When to Attach in Flow |
|---|---|---|
| **Master Home Style** | `references/home-screen-target.webp` | Attach to **every** prompt for palette, chunky navy outlines, soft glowing shading, and cute smiling toy style |
| **Bofur Character Lock** | `public/assets/bofur/astronaut.webp` (plus `assets/reference-sheet.png` if Flow accepts 2 refs) | Attach to all **6 Bofur poses**, **Intro Video**, **Play Store Icon**, **Feature Graphic**, and **Splash Screen** |
| **Planet / Sticker Style** | `public/assets/planets/phonics.webp` or `public/assets/space/saturn.webp` | Optional extra reference for hub icons and moon phases |

### Shared Art Direction (Built Into Every Prompt Below)
- **Illustration Feel:** Modern children's picture-book space-adventure illustration, plump squeezable toy proportions, gentle candy-glow highlights, friendly smiling faces on objects.
- **Linework:** Chunky smooth dark space-navy (`#141B3D`) outer outlines — never thin realistic sketches or dark black grunge.
- **Palette Tokens:** Deep space navy (`#141B3D`, `#1F2A5C`), warm starlight cream (`#FFF6E5`), sunny yellow (`#FFC93C`), mint teal (`#4ECDC4`), sky blue (`#4EA8FF`), coral red (`#FF6B6B`), magic grape purple (`#9B5DE5`).
- **No Unwanted Text:** Do **not** include English words inside icons (the app renders crisp Baloo 2 pill banners underneath). Only intentional learning symbols (like `Aa` or `1 2 3`) appear where specified.
- **Cutout Tip:** For `Transparent: Yes` items, prompts request a clean plain flat background with generous padding and **zero floor shadow**, making 1-click background removal crisp.

---

## Fastest Workflow to Export, Cut Out & Place Assets

1. **Generate in Google Flow** using the copy-paste prompts below.
2. **Remove backgrounds** ONLY on items marked **Transparent: Yes**:
   - **Recommended fastest tool:** **[Adobe Express Free Background Remover](https://www.adobe.com/express/feature/image/remove-background)** (free in browser, drag-and-drop, handles Bofur's cream/white space suit cleanly without eating edges). Alternative: **[remove.bg](https://www.remove.bg/)**.
   - Download the transparent cutout as `.png`.
3. **Drop files into one folder — no manual resizing or WebP converting needed!**
   - Save each finished file into `flow-inbox/` using its exact **Asset ID** as the filename (e.g., `flow-inbox/bofur-pose-happy.png`, `flow-inbox/hub-phonics-sounds.png`, `flow-inbox/play-store-icon.png`).
   - `.png`, `.webp`, `.jpg`, and `.mp4` are all accepted in `flow-inbox/`.
4. **Tell Antigravity you're done!**
   - We will run `npm run ingest-assets -- --flip-ready` (powered by `sharp`), which automatically resizes every asset to its exact mobile dimensions, converts in-app art to lightweight WebP (`quality: 86`), places Play Store files as crisp PNGs in `store-assets/`, flips `ready: true` in `src/data/assets.ts`, verifies every screen loads with zero broken images, and removes legacy raw art folders.

---

# PART A — In-App Artwork (38 Images + 1 Optional Video)

> **Priority tip:** If you want to work in batches, do **Batch 1 (Bofur 6 Poses)** first, then **Batch 2 (25 World Hub Icons)**, then **Batch 3 (7 Activity Sprites & Memory Card Back)**. Every item is already wired to its exact final path in `src/data/assets.ts`.

---

## Batch 1: Bofur Mascot — 6 Expressive Poses (High Priority)

- **Where they appear:** `BofurBuddy` speech companion across **every world hub and every learning activity** (switches pose automatically when greeting, listening, thinking, cheering, or gently encouraging retry).
- **Specs (all 6):** `640×768` px · Aspect `5:6` (portrait) · Final format: **WebP** · **Transparent: Yes**
- **Flow References:** Attach `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Consistency Notes:** Keep the EXACT same tricolour fluffy Pembroke Corgi (golden-tan & white fur, dark ear tips, rosy cheeks, big sparkling eyes, clear round space helmet, cream/white spacesuit with coral `#FF6B6B`, mint `#4ECDC4`, and sunny `#FFC93C` patches and cute stubby astronaut boots). Keep full body centered with generous empty space around all sides.

### 1. `bofur-pose-idle`
- **Final Path:** `public/assets/bofur/pose-idle.webp` (`flow-inbox/bofur-pose-idle.png`)
- **Where it appears:** Default resting Bofur buddy pose across all activities.
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character and picture-book illustration style from the reference images, illustrate Bofur floating gently in a relaxed, happy standing-in-space pose, paws resting cheerfully near his tummy, warm friendly smile, sparkling eyes inside his clear round bubble helmet, wearing his cream spacesuit with coral, mint, and sunny yellow patches. Chunky smooth dark navy (#141B3D) outer outline, soft candy-lit shading, full body centered with generous margin, isolated on a plain flat solid sky-blue background, no floor shadow, no stars behind him, no text.

### 2. `bofur-pose-waving`
- **Final Path:** `public/assets/bofur/pose-waving.webp` (`flow-inbox/bofur-pose-waving.png`)
- **Where it appears:** Welcome greetings when entering any world hub or tapping Bofur.
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character and picture-book illustration style from the reference images, illustrate Bofur waving one front astronaut paw enthusiastically at the viewer with a big joyful open-mouth smile and perked fluffy ears inside his clear bubble helmet, slight playful tilt, cream spacesuit with coral, mint, and sunny yellow patches. Chunky smooth dark navy (#141B3D) outer outline, soft candy-lit shading, full body centered with generous margin, isolated on a plain flat solid sky-blue background, no floor shadow, no background stars, no text.

### 3. `bofur-pose-happy`
- **Final Path:** `public/assets/bofur/pose-happy.webp` (`flow-inbox/bofur-pose-happy.png`)
- **Where it appears:** Celebrations whenever the child solves a puzzle, traces a letter, counts accurately, or finds a match.
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character and picture-book illustration style from the reference images, illustrate Bofur jumping with excitement in zero gravity, both front paws raised high in celebration, joyful laughing eyes curved into happy arcs, wagging nubby tail, tiny golden sparkle gleams right beside his paws, cream spacesuit with coral, mint, and sunny yellow patches. Chunky smooth dark navy (#141B3D) outer outline, vibrant glowing highlights, full body centered with generous margin, isolated on a plain flat solid sky-blue background, no floor shadow, no text.

### 4. `bofur-pose-listening`
- **Final Path:** `public/assets/bofur/pose-listening.webp` (`flow-inbox/bofur-pose-listening.png`)
- **Where it appears:** Sound prompts (Phonics Letter Sounds, Blend It, Space Planet Detective, Shapes Find the Shape, Memory card prompts).
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character and picture-book illustration style from the reference images, illustrate Bofur leaning gently forward with one paw cupped playfully near his helmet ear as if listening closely, curious bright wide eyes, sweet gentle smile, head tilted slightly, cream spacesuit with coral, mint, and sunny yellow patches. Chunky smooth dark navy (#141B3D) outer outline, soft glowing shading, full body centered with generous margin, isolated on a plain flat solid sky-blue background, no floor shadow, no text.

### 5. `bofur-pose-thinking`
- **Final Path:** `public/assets/bofur/pose-thinking.webp` (`flow-inbox/bofur-pose-thinking.png`)
- **Where it appears:** While waiting on a second Memory card, Number Bonds guessing, or Space Day/Night & Size puzzles.
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character and picture-book illustration style from the reference images, illustrate Bofur in a cute curious thinking pose, one paw resting thoughtfully against his chin beneath his clear bubble helmet, eyes glancing playfully upward with a gentle wondering grin, cream spacesuit with coral, mint, and sunny yellow patches. Chunky smooth dark navy (#141B3D) outer outline, soft candy-lit shading, full body centered with generous margin, isolated on a plain flat solid sky-blue background, no floor shadow, no text.

### 6. `bofur-pose-try-again`
- **Final Path:** `public/assets/bofur/pose-try-again.webp` (`flow-inbox/bofur-pose-try-again.png`)
- **Where it appears:** Gentle non-punitive retry hints across all worlds (must feel warm, reassuring, and upbeat — NEVER sad, angry, or stern!).
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character and picture-book illustration style from the reference images, illustrate Bofur giving a warm encouraging thumbs-up / cheering paw gesture with a soft reassuring smile and rosy cheeks (friendly and supportive, never sad or scolding), leaning in warmly inside his clear bubble helmet, cream spacesuit with coral, mint, and sunny yellow patches. Chunky smooth dark navy (#141B3D) outer outline, warm glowing shading, full body centered with generous margin, isolated on a plain flat solid sky-blue background, no floor shadow, no text.

---

## Batch 2: World Hub Destination Icons (25 Icons)

- **Specs (all 25):** `512×420` px · Aspect `6:5` (slightly wide landscape sticker) · Final format: **WebP** · **Transparent: Yes**
- **Flow References:** Attach `references/home-screen-target.webp` (and optionally `public/assets/planets/phonics.webp`)
- **Consistency Notes:** Each icon floats right above a chunky candy pill banner in its World Hub — picture-book toy style, chunky `#141B3D` outlines, glowing highlights, cute smiling faces where natural, centered with generous padding on a plain solid white `#FFFFFF` background, zero floor shadow, zero square frame/card border.

### Phonics World Hub (5 Icons — `#phonics`)

#### 7. `hub-phonics-sounds`
- **Final Path:** `public/assets/hubs/phonics-sounds.webp` (`flow-inbox/hub-phonics-sounds.png`)
- **Appears:** Phonics Hub → `LETTER SOUNDS` tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a joyful glossy sunny-yellow (#FFC93C) floating bubble letter "A" with a cute smiling face next to a smaller mint-teal (#4ECDC4) bubble letter "a" and tiny glowing coral and golden musical notes floating out like friendly sound waves. Chunky smooth dark navy (#141B3D) outlines, plump 3D toy shading, isolated centered on a plain solid pure white background, no shadow on background, no border, no other words.

#### 8. `hub-phonics-blend`
- **Final Path:** `public/assets/hubs/phonics-blend.webp` (`flow-inbox/hub-phonics-blend.png`)
- **Appears:** Phonics Hub → `BLEND IT` tile (dominant accent: Mint `#4ECDC4`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate three plump chunky toy space train cars linked together in a gentle arc, glowing mint (#4ECDC4), sunny yellow (#FFC93C), and sky blue (#4EA8FF), with a cute smiling golden shooting star zipping over them leaving a sparkly magic rainbow-gold trail. Chunky smooth dark navy (#141B3D) outlines, plump toy volumes, isolated centered on a plain solid pure white background, no floor shadow, no border, no words.

#### 9. `hub-phonics-spell`
- **Final Path:** `public/assets/hubs/phonics-spell.webp` (`flow-inbox/hub-phonics-spell.png`)
- **Appears:** Phonics Hub → `SPELL IT` tile (dominant accent: Sky `#4EA8FF`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate three chunky rounded wooden-and-enamel toy letter blocks floating playfully in a cheerful curved row in sky blue (#4EA8FF), sunny yellow (#FFC93C), and coral (#FF6B6B) showing bold friendly lowercase letters "s", "u", "n" with a tiny smiling sun peeking joyfully over the middle block. Chunky smooth dark navy (#141B3D) outlines, glossy highlights, isolated centered on a plain solid pure white background, no floor shadow, no border.

#### 10. `hub-phonics-trace`
- **Final Path:** `public/assets/hubs/phonics-trace.webp` (`flow-inbox/hub-phonics-trace.png`)
- **Appears:** Phonics Hub → `TRACING` tile (dominant accent: Coral `#FF6B6B`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a chunky plump coral-red (#FF6B6B) toy rocket-crayon with a cute happy smiling face drawing a glowing sparkling golden curved dotted trail in the shape of a swoopy letter "S" across a tiny floating starlight-cream slate. Chunky smooth dark navy (#141B3D) outlines, soft glowing highlights, isolated centered on a plain solid pure white background, no floor shadow, no border, no extra text.

#### 11. `hub-phonics-games`
- **Final Path:** `public/assets/hubs/phonics-games.webp` (`flow-inbox/hub-phonics-games.png`)
- **Appears:** Phonics Hub → `GAMES` tile (dominant accent: Grape `#9B5DE5`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a whimsical glowing grape-purple (#9B5DE5) floating toy trophy star wearing cute mini space goggles with a big cheerful grin, surrounded by two tiny bouncing coral and mint mini-planets and golden confetti sparkles. Chunky smooth dark navy (#141B3D) outlines, plump toy shading, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

---

### Counting World Hub (6 Icons — `#counting`)

#### 12. `hub-counting-count`
- **Final Path:** `public/assets/hubs/counting-count.webp` (`flow-inbox/hub-counting-count.png`)
- **Appears:** Counting Hub → `COUNT!` tile (dominant accent: Mint `#4ECDC4`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate three plump glossy toy numbers "1", "2", "3" in mint teal (#4ECDC4), sunny yellow (#FFC93C), and coral (#FF6B6B) stacked playfully like stepping blocks, each with a tiny cheerful smiling face and golden star sparkles around them. Chunky smooth dark navy (#141B3D) outlines, soft squeezable shading, isolated centered on a plain solid pure white background, no floor shadow, no border, no words.

#### 13. `hub-counting-peek`
- **Final Path:** `public/assets/hubs/counting-peek.webp` (`flow-inbox/hub-counting-peek.png`)
- **Appears:** Counting Hub → `HOW MANY DOTS?` tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a plump rounded sunny-yellow (#FFC93C) giant toy die / dot-cube tilted playfully with 5 bright coral (#FF6B6B) glossy star-dots on its front face and a cute peeking smiling crescent moon popping out joyfully from behind the corner. Chunky smooth dark navy (#141B3D) outlines, glowing highlights, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 14. `hub-counting-bonds`
- **Final Path:** `public/assets/hubs/counting-bonds.webp` (`flow-inbox/hub-counting-bonds.png`)
- **Appears:** Counting Hub → `MAKE 5!` tile (dominant accent: Grape `#9B5DE5`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cute glowing grape-purple (#9B5DE5) miniature space crystal cave arch with three sunny-yellow smiling star buddies clustered happily on the left and two coral-pink smiling star buddies clustered happily on the right, making a cosy group of five. Chunky smooth dark navy (#141B3D) outlines, soft toy volumes, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 15. `hub-counting-hop`
- **Final Path:** `public/assets/hubs/counting-hop.webp` (`flow-inbox/hub-counting-hop.png`)
- **Appears:** Counting Hub → `NUMBER HOP!` tile (dominant accent: Sky `#4EA8FF`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate four cute floating candy-coloured stepping-stone mini planets in a curving hopscotch arc (sky blue #4EA8FF, mint #4ECDC4, sunny #FFC93C, coral #FF6B6B) with sparkly dotted bounce arcs leaping from stone to stone and a tiny smiling golden star hopping above. Chunky smooth dark navy (#141B3D) outlines, plump toy style, isolated centered on a plain solid pure white background, no floor shadow, no border, no words.

#### 16. `hub-counting-silly`
- **Final Path:** `public/assets/hubs/counting-silly.webp` (`flow-inbox/hub-counting-silly.png`)
- **Appears:** Counting Hub → `CATCH BOFUR!` tile (dominant accent: Coral `#FF6B6B`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a playful coral-red (#FF6B6B) toy magnifying glass with a cute cheeky winking face looking at a silly jumbled pair of bouncy toy numbers ("2" upside-down and "4" giggling) with twinkling sunny-yellow question sparkles floating around. Chunky smooth dark navy (#141B3D) outlines, glossy highlights, isolated centered on a plain solid pure white background, no floor shadow, no border, no words.

#### 17. `hub-counting-up`
- **Final Path:** `public/assets/hubs/counting-up.webp` (`flow-inbox/hub-counting-up.png`)
- **Appears:** Counting Hub → `COUNT UP!` tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cheerful ascending staircase tower of plump glowing toy space blocks: one tall grape-purple (#9B5DE5) bundle, a mint-teal (#4ECDC4) stack of ten cubes, and glowing sunny-yellow (#FFC93C) single cubes with a happy little rocket launching upward beside them. Chunky smooth dark navy (#141B3D) outlines, soft toy shading, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

---

### Colours World Hub (4 Icons — `#colours`)

#### 18. `hub-colours-mix`
- **Final Path:** `public/assets/hubs/colours-mix.webp` (`flow-inbox/hub-colours-mix.png`)
- **Appears:** Colours Hub → `MIX!` tile (dominant accent: Coral `#FF6B6B`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cute plump smiling mixing bowl / paint pot swirling with glossy coral-red (#FF6B6B), sunny-yellow (#FFC93C), and sky-blue (#4EA8FF) liquid paint splashes blending into vibrant orange, green, and purple droplets popping playfully out the top. Chunky smooth dark navy (#141B3D) outlines, juicy glossy shading, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 19. `hub-colours-rainbow`
- **Final Path:** `public/assets/hubs/colours-rainbow.webp` (`flow-inbox/hub-colours-rainbow.png`)
- **Appears:** Colours Hub → `RAINBOW` tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a lush plump glowing seven-colour rainbow arch resting on two puffy warm starlight-cream (#FFF6E5) smiling space clouds with tiny golden twinkling stars dancing above the rainbow. Chunky smooth dark navy (#141B3D) outlines, soft squeezable volumes, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 20. `hub-colours-draw`
- **Final Path:** `public/assets/hubs/colours-draw.webp` (`flow-inbox/hub-colours-draw.png`)
- **Appears:** Colours Hub → `DRAW & COLOUR` tile (dominant accent: Mint `#4ECDC4`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a friendly smiling mint-teal (#4ECDC4) artist's paint palette dotted with bright candy paint blobs (coral, sunny, sky, grape) crossed playfully with a chunky smiling wooden paintbrush dripping glowing rainbow sparkle paint. Chunky smooth dark navy (#141B3D) outlines, plump toy style, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 21. `hub-colours-rgb`
- **Final Path:** `public/assets/hubs/colours-rgb.webp` (`flow-inbox/hub-colours-rgb.png`)
- **Appears:** Colours Hub → `RED GREEN BLUE` tile (dominant accent: Sky `#4EA8FF`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate three cute plump smiling space flashlights in red (#FF6B6B), bright mint-green (#4ECDC4), and sky-blue (#4EA8FF) shining glowing overlapping beams of colourful light that meet in a bright warm starlight-white sparkling star in the centre. Chunky smooth dark navy (#141B3D) outlines, luminous candy shading, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

---

### Shapes World Hub (6 Icons — `#shapes`)

#### 22. `hub-shapes-detective`
- **Final Path:** `public/assets/hubs/shapes-detective.webp` (`flow-inbox/hub-shapes-detective.png`)
- **Appears:** Shapes Hub → `SIDES & CORNERS!` tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cheerful trio of plump smiling toy shapes cuddling together — a sunny-yellow (#FFC93C) triangle, a sky-blue (#4EA8FF) square, and a coral-red (#FF6B6B) circle — with glowing golden sparkles highlighting the pointy corners of the triangle and square. Chunky smooth dark navy (#141B3D) outlines, squeezable toy volumes, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 23. `hub-shapes-sticks`
- **Final Path:** `public/assets/hubs/shapes-sticks.webp` (`flow-inbox/hub-shapes-sticks.png`)
- **Appears:** Shapes Hub → `BUILD A SHAPE!` tile (dominant accent: Mint `#4ECDC4`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a colourful toy geometric hexagon / pentagon built out of plump glossy mint-teal (#4ECDC4) and sky-blue (#4EA8FF) craft sticks joined at each corner by round smiling sunny-yellow (#FFC93C) star-bolt pegs. Chunky smooth dark navy (#141B3D) outlines, glossy highlights, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 24. `hub-shapes-puzzle`
- **Final Path:** `public/assets/hubs/shapes-puzzle.webp` (`flow-inbox/hub-shapes-puzzle.png`)
- **Appears:** Shapes Hub → `SHAPE PUZZLES!` tile (dominant accent: Grape `#9B5DE5`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cute playful tangram toy rocket assembled from chunky glossy coloured shape blocks (coral triangle nose, sky-blue square body, grape-purple triangle fins, sunny yellow flame) with one puzzle block floating slightly out ready to click into place with golden sparkles. Chunky smooth dark navy (#141B3D) outlines, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 25. `hub-shapes-lab`
- **Final Path:** `public/assets/hubs/shapes-lab.webp` (`flow-inbox/hub-shapes-lab.png`)
- **Appears:** Shapes Hub → `ROLL OR STACK?` tile (dominant accent: Sky `#4EA8FF`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a playful group of cute smiling 3D toy blocks: a glossy sky-blue (#4EA8FF) rolling sphere ball beside a stacked mint-teal (#4ECDC4) cube topped with a coral-red (#FF6B6B) party-hat cone and a sunny-yellow (#FFC93C) cylinder. Chunky smooth dark navy (#141B3D) outlines, soft 3D candy lighting, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 26. `hub-shapes-spotter`
- **Final Path:** `public/assets/hubs/shapes-spotter.webp` (`flow-inbox/hub-shapes-spotter.png`)
- **Appears:** Shapes Hub → `FIND THE SHAPE!` tile (dominant accent: Coral `#FF6B6B`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cute chunky coral-red (#FF6B6B) toy telescope / magnifying lens with a friendly smiling face zooming in on a tiny cheerful shape-house (coral triangle roof, sky-blue square wall, grape-purple door) with sparkling stars around it. Chunky smooth dark navy (#141B3D) outlines, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 27. `hub-shapes-city`
- **Final Path:** `public/assets/hubs/shapes-city.webp` (`flow-inbox/hub-shapes-city.png`)
- **Appears:** Shapes Hub → `MY SHAPE CITY` tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a charming miniature floating toy shape skyline cluster: a sky-blue tower with glowing sunny windows, a cosy mint house with a coral triangle roof, a lollipop green circle tree, and a tiny cheerful car made of a rectangle and circle wheels. Chunky smooth dark navy (#141B3D) outlines, plump toy style, isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

---

### Memory World Hub (4 Icons — `#memory`)

#### 28. `hub-memory-space`
- **Final Path:** `public/assets/hubs/memory-space.webp` (`flow-inbox/hub-memory-space.png`)
- **Appears:** Memory Hub → `SPACE FRIENDS` deck tile (dominant accent: Sky `#4EA8FF`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a fanned pair of matching glossy rounded starlight-cream (#FFF6E5) memory cards with chunky dark navy (#141B3D) borders and glowing sky-blue (#4EA8FF) aura, both cards showing an identical cute smiling ringed planet with golden match sparkles popping between them. Isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

#### 29. `hub-memory-letters`
- **Final Path:** `public/assets/hubs/memory-letters.webp` (`flow-inbox/hub-memory-letters.png`)
- **Appears:** Memory Hub → `LETTER PAIRS` deck tile (dominant accent: Sunny `#FFC93C`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a fanned pair of glossy rounded starlight-cream (#FFF6E5) memory cards with chunky dark navy (#141B3D) borders and sunny-yellow (#FFC93C) glow — the left card shows a bold playful uppercase "A" and the right card shows a matching lowercase "a" with golden twinkling stars linking them. Isolated centered on a plain solid pure white background, no floor shadow, no border, no other text.

#### 30. `hub-memory-numbers`
- **Final Path:** `public/assets/hubs/memory-numbers.webp` (`flow-inbox/hub-memory-numbers.png`)
- **Appears:** Memory Hub → `NUMBERS & DOTS` deck tile (dominant accent: Mint `#4ECDC4`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a fanned pair of glossy rounded starlight-cream (#FFF6E5) memory cards with chunky dark navy (#141B3D) borders and mint-teal (#4ECDC4) glow — the left card shows a plump colourful number "3" and the right card shows three matching coral-red glossy dots with golden match sparkles between them. Isolated centered on a plain solid pure white background, no floor shadow, no border, no words.

#### 31. `hub-memory-shapes`
- **Final Path:** `public/assets/hubs/memory-shapes.webp` (`flow-inbox/hub-memory-shapes.png`)
- **Appears:** Memory Hub → `SHAPES & COLOURS` deck tile (dominant accent: Coral `#FF6B6B`)
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a fanned pair of glossy rounded starlight-cream (#FFF6E5) memory cards with chunky dark navy (#141B3D) borders and coral-red (#FF6B6B) glow — both cards show a matching smiling colourful geometric star-hexagon with sparkly magic confetti popping between them. Isolated centered on a plain solid pure white background, no floor shadow, no border, no text.

---

## Batch 3: Activity Sprites & Memory Card Back (7 Images)

### 32. `counting-star-buddy`
- **Final Path:** `public/assets/counting/star-buddy.webp` (`flow-inbox/counting-star-buddy.png`)
- **Where it appears:** Counting World (countable objects in Count Them, Give Bofur, Ten-Frames, Shake & Spill, Count Up).
- **Specs:** `320×320` px · Aspect `1:1` · Format: **WebP** · **Transparent: Yes**
- **Flow References:** `references/home-screen-target.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a single plump squeezable sunny-yellow (#FFC93C) five-pointed star buddy with rosy cheeks, big sparkling eyes, and a sweet joyful grin. Chunky smooth dark navy (#141B3D) outer outline, glossy highlights, centered with generous padding on a plain solid pure white background, no floor shadow, no extra stars, no text.

### 33. `counting-ufo-buddy`
- **Final Path:** `public/assets/counting/ufo-buddy.webp` (`flow-inbox/counting-ufo-buddy.png`)
- **Where it appears:** Counting World (countable objects across counting games).
- **Specs:** `320×320` px · Aspect `1:1` · Format: **WebP** · **Transparent: Yes**
- **Flow References:** `references/home-screen-target.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a cute plump friendly toy flying saucer UFO with a glossy mint-teal (#4ECDC4) saucer rim dotted with sunny-yellow (#FFC93C) lights, a clear glass top dome, and a tiny cheerful smiling purple alien buddy waving inside. Chunky smooth dark navy (#141B3D) outer outline, centered with generous padding on a plain solid pure white background, no floor shadow, no beam below, no text.

### 34. `space-house-marker`
- **Final Path:** `public/assets/space/house-marker.webp` (`flow-inbox/space-house-marker.png`)
- **Where it appears:** Space World → Day & Night spinning Earth globe (shows whether the cosy house faces the Sun for daytime or faces away for starry nighttime!).
- **Specs:** `256×256` px · Aspect `1:1` · Format: **WebP** · **Transparent: Yes**
- **Flow References:** `references/home-screen-target.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a charming tiny cosy storybook cottage house with a plump coral-red (#FF6B6B) pitched roof, warm starlight-cream (#FFF6E5) walls, a cute rounded sky-blue door, and a warmly glowing sunny-yellow (#FFC93C) round window. Chunky smooth dark navy (#141B3D) outer outline, centered with generous padding on a plain solid pure white background, no ground patch, no floor shadow, no text.

### 35. `space-moon-full`
- **Final Path:** `public/assets/space/moon-phase-full.webp` (`flow-inbox/space-moon-full.png`)
- **Where it appears:** Space World → Moon Shapes quiz (`FULL MOON`).
- **Specs:** `420×420` px · Aspect `1:1` · Format: **WebP** · **Transparent: Yes**
- **Flow References:** `references/home-screen-target.webp` + `public/assets/space/moon.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a bright glowing round Full Moon completely lit in luminous warm starlight-cream and butter-yellow (#FFF6E5 & #FFC93C), with soft playful circular craters and a peaceful happy smiling face. Chunky smooth dark navy (#141B3D) outer outline, centered with generous padding on a plain solid sky-blue background (so the cream moon edge stays crisp), no floor shadow, no text.

### 36. `space-moon-half`
- **Final Path:** `public/assets/space/moon-phase-half.webp` (`flow-inbox/space-moon-half.png`)
- **Where it appears:** Space World → Moon Shapes quiz (`HALF MOON`).
- **Specs:** `420×420` px · Aspect `1:1` · Format: **WebP** · **Transparent: Yes**
- **Flow References:** `references/home-screen-target.webp` + `public/assets/space/moon.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a charming Half Moon circle cleanly split vertically down the exact center: the right half glowing bright warm butter-yellow & starlight-cream (#FFC93C & #FFF6E5) with soft craters, and the left half shaded cosy twilight navy-indigo (#1F2A5C), with a sweet gentle smiling face. Chunky smooth dark navy (#141B3D) outer outline, centered with generous padding on a plain solid pure white background, no floor shadow, no text.

### 37. `space-moon-crescent`
- **Final Path:** `public/assets/space/moon-phase-crescent.webp` (`flow-inbox/space-moon-crescent.png`)
- **Where it appears:** Space World → Moon Shapes quiz (`BANANA MOON`).
- **Specs:** `420×420` px · Aspect `1:1` · Format: **WebP** · **Transparent: Yes**
- **Flow References:** `references/home-screen-target.webp` + `public/assets/home/moon-smiling.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, illustrate a glowing curved Banana Crescent Moon shaped like a cheerful plump golden-yellow (#FFC93C) crescent slice with a cute sleepy-happy smiling face and soft rosy cheeks (clear unmistakable crescent silhouette). Chunky smooth dark navy (#141B3D) outer outline, centered with generous padding on a plain solid pure white background, no floor shadow, no text.

### 38. `memory-card-back`
- **Final Path:** `public/assets/memory/card-back.webp` (`flow-inbox/memory-card-back.png`)
- **Where it appears:** Memory World — decorative back face of every face-down matching card.
- **Specs:** `400×480` px · Aspect `5:6` (portrait, full bleed) · Format: **WebP** · **Transparent: No**
- **Flow References:** `references/home-screen-target.webp`
- **Flow Prompt:**
  > In the exact children's picture-book space-toy style of the reference image, design a full-bleed magical playing card back illustration: rich glowing grape-purple (#9B5DE5) blending into deep space navy (#1F2A5C) at the edges, featuring a big plump glowing golden-yellow (#FFC93C) smiling five-pointed star centered in the middle surrounded by tiny twinkling cream starlight sparkles, tiny swirling mint and sky-blue constellations, and a neat subtle dotted golden inner frame. Vertical 5:6 composition, edge-to-edge full bleed, zero text.

---

## Optional In-App Video (Skip If You Want Instant Launch!)

### 39. `intro-video` *(Optional — currently disabled so the app opens straight into Home without legacy "Anya's Learning Portal" branding)*
- **Final Path:** `public/assets/video/intro-bofur-rocket.mp4` (`flow-inbox/intro-video.mp4`)
- **Where it appears:** Plays once on very first app open (with big `SKIP` pill) before fading into Home.
- **Specs:** `1280×720` px · Aspect `16:9` · Format: **MP4 (H.264, <= 2.5 MB, 4–5 seconds)** · **Transparent: No**
- **Flow References:** `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Flow (Veo) Prompt:**
  > Animated children's picture-book 2D/3D toy style matching the reference image. Bofur the joyful tricolour corgi astronaut rides a chunky coral-red smiling rocket zooming smoothly in a playful loop across a deep space navy (#141B3D) twinkling starfield, leaving a sparkly golden-yellow and mint stardust trail, waving happily at the camera as glowing candy planets drift gently in the background. 4 seconds, joyful, smooth, zero text on screen.

---

# PART B — Google Play Store & Android Launch Graphics (5 Files — Clearly Separated)

> These are **not** shown inside gameplay — they are required for your **Android launcher icon**, **Android splash screen**, and **Google Play Console store listing**. Place them in `flow-inbox/` with these exact IDs and `npm run ingest-assets` will format and save them as crisp PNGs in `store-assets/`.

### P1. `play-store-icon` (Google Play Console Hi-Res App Icon)
- **Final Path:** `store-assets/play-store-icon.png` (`flow-inbox/play-store-icon.png`)
- **Where it appears:** Google Play Store listing page & search results.
- **Specs:** `512×512` px · Aspect `1:1` · Format: **PNG (32-bit, opaque, full square — do NOT round corners; Play Store applies its own rounded mask)** · **Transparent: No**
- **Flow References:** `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Flow Prompt:**
  > Mobile app icon illustration in the exact children's picture-book space-toy style of the reference images. Close-up joyful bust portrait of Bofur the smiling tricolour corgi astronaut inside his clear bubble helmet waving cheerfully, centered boldly against a rich deep space navy (#141B3D) background glowing with a warm sunny-yellow (#FFC93C) & sky-blue (#4EA8FF) halo and tiny twinkling cream stars. Bold chunky dark navy outlines, vibrant candy colours, crisp readable silhouette even at tiny phone sizes, full square edge-to-edge background, ZERO text, ZERO frame border.

### P2. `android-icon-foreground` (Android Adaptive Icon — Foreground Layer)
- **Final Path:** `store-assets/android-icon-foreground.png` (`flow-inbox/android-icon-foreground.png`)
- **Where it appears:** Android home screen launcher icon (moves slightly with parallax over `android-icon-background`).
- **Specs:** `1024×1024` px · Aspect `1:1` · Format: **PNG** · **Transparent: Yes** · **CRITICAL SAFE ZONE:** Keep Bofur strictly inside the inner **66% center circle** (`~660×660` center area) with plenty of transparent breathing room around all 4 edges so Android circular/squircle masks never clip his ears or helmet!
- **Flow References:** `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Flow Prompt:**
  > Using the exact tricolour corgi astronaut character from the reference images, illustrate a crisp cheerful bust portrait of Bofur inside his clear bubble helmet waving one paw with a huge happy smile. Keep the character compact and strictly centered inside the middle 60% of the square frame with wide empty padding around all four edges (adaptive icon safe zone). Chunky smooth dark navy (#141B3D) outer outline, glowing candy highlights, isolated on a plain flat solid sky-blue background for clean cutout, no background stars, no shadow, no text.

### P3. `android-icon-background` (Android Adaptive Icon — Background Layer)
- **Final Path:** `store-assets/android-icon-background.png` (`flow-inbox/android-icon-background.png`)
- **Where it appears:** Behind `android-icon-foreground` on Android home screens.
- **Specs:** `1024×1024` px · Aspect `1:1` · Format: **PNG (opaque, full bleed)** · **Transparent: No**
- **Flow References:** `references/home-screen-target.webp`
- **Flow Prompt:**
  > Simple magical children's picture-book space sky backdrop matching the reference image: rich deep space navy (#141B3D) with a soft radiant midnight-blue (#1F2A5C) and faint warm golden-sky glow in the center, sprinkled gently with soft twinkling starlight-cream (#FFF6E5) and sunny-yellow (#FFC93C) pinprick stars and subtle pastel nebula wisps. Full square edge-to-edge, clean and uncluttered so a character icon stands out clearly on top, zero characters, zero text.

### P4. `play-store-feature` (Google Play Store Feature Graphic)
- **Final Path:** `store-assets/play-store-feature-graphic.png` (`flow-inbox/play-store-feature-graphic.png`)
- **Where it appears:** Top promotional hero banner on the Google Play Store app listing.
- **Specs:** `1024×500` px · Aspect `~2:1` (wide landscape) · Format: **PNG (opaque, full bleed)** · **Transparent: No**
- **Flow References:** `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Flow Prompt:**
  > Wide children's picture-book promotional banner matching the exact style and palette of the reference Home Screen. Deep space navy (#141B3D) sparkling cosmos background; on the left, Bofur the happy tricolour corgi astronaut waves joyfully beside his chunky coral-red smiling rocket; floating playfully across the right side are cheerful glowing miniature candy planets (sunny yellow, mint teal, sky blue, coral, grape purple) with cute smiling faces and twinkling golden stars. Leave clean balanced center-top sky space, chunky dark navy outlines, joyous warm glow, ZERO text (we can keep it clean or composite the crisp balloon title separately without AI spelling glitches).

### P5. `android-splash` (Android App Launch Splash Screen)
- **Final Path:** `store-assets/android-splash.png` (`flow-inbox/android-splash.png`)
- **Where it appears:** Shown briefly (`< 1s`) while Android boots the app before the Home Screen fades in.
- **Specs:** `2732×2732` px · Aspect `1:1` · Format: **PNG (opaque, full bleed)** · **Transparent: No** · **CRITICAL SAFE ZONE:** Keep Bofur centered inside the inner **45% center square** so portrait phones and landscape tablets crop only starry space!
- **Flow References:** `public/assets/bofur/astronaut.webp` + `references/home-screen-target.webp`
- **Flow Prompt:**
  > Seamless square deep space navy (#141B3D) twinkling starfield matching the reference Home Screen, with Bofur the joyful tricolour corgi astronaut floating happily with his chunky coral-red smiling rocket strictly centered inside the middle 40% of the square canvas, surrounded by a soft warm sunny-yellow (#FFC93C) glow and wide uncluttered starry space extending smoothly to all four edges. Picture-book style, chunky dark navy outlines, ZERO text.

---

# PART C — Bofur Offline Voice E Pack (**100% Complete — 1,089 / 1,089 Clips Live!**)

Every single line Bofur speaks across **Home**, **Phonics**, **Counting**, **Space**, **Colours**, **Shapes**, **Memory**, and **Grown-Ups** — plus the intro video — now uses one single consistent voice: **Voice E (`Bofur Peppy Explorer — Lively Male Pup`, `voice_eeazq2ac1vy4`)** synthesized exclusively on **`gemini-3.8-flash-tts`** with `"Bo-fur"` (`/boʊfər/`) pronunciation normalization (**zero model mixing**, **zero runtime API calls**, **zero API keys shipped**, **100% offline-ready for Google Play Store**):

- **Catalog & Composer:** [`src/data/puckCatalog.ts`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/src/data/puckCatalog.ts) (`1,089` clips = `1,083` unique + `6` exact duplicates covering all static [`BOFUR_LINES`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/src/data/bofurVoice.ts), all 26 letter names & isolated phonemes, **single whole-sentence clips** for all 26 letter lessons/tracing, 48 CVC Blend It/Spell It words, 4 default trace words, and all 65 Make 5 / Make 10 prompts — zero stitched seams! — plus numbers, planets, 71 OKLab colour names, 2D/3D shapes, dynamic templates, and Voice E letter-spelling fallback for custom child names up to 14 letters).
- **Gapless Playback Engine:** [`src/core/audio.ts`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/src/core/audio.ts) plays single clips via `HTMLAudioElement` (`preservesPitch = true` for Slow-Friendly `0.94×` vs Normal `1.0×`) and stitches multi-clip dynamic templates gaplessly at `1.0×` natural pitch via decoded WebAudio `AudioBufferSourceNode` scheduling (`+45 ms` word breathing room in Slow-Friendly mode and `+95 ms` sentence breaks).
- **Intro Video Dub:** `public/assets/video/intro-bofur-rocket.mp4` (`1920×1080`, `5.8s`, `2.8 MB`) dubbed with Voice E (`"Welcome to my Learniverse!"` + `"Woof!"` over continuous sparkle chimes with zero old-voice bleed) via [`scripts/dub-intro-video.mjs`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/scripts/dub-intro-video.mjs).
- **Format & Footprint:** `public/assets/audio/bofur/*.mp3` — **1,089 MP3 clips** (`24 kHz` mono, `40 kbps`, deadlock-free `adelay`/`apad` gentle `-42 dB` trim with `45 ms` lead / `70 ms` tail, `-16 LUFS` loudnorm mastered, `~43.6 min` total speech, **`~13.0 MB`** payload / `16 MB` on disk; `0` missing, `0` orphans, `0` corrupt, `0` long outliers).
- **Regeneration Script:** `npm run generate-voice` ([`scripts/generate-puck-voice.mjs`](file:///home/antigravity/VoMAA/Bofurs-Learniverse/scripts/generate-puck-voice.mjs)) — paced 10-RPM single-model `<long pause>` batcher with cached WAVs and `gemini-3.5-flash-lite` transcript-DP alignment (`maxLen = 12` + boundary word verification).

---

# PART D — Bonus Polish Wave: Space Hub Icons (6) & Colours Storybook Props (6)

> Added after live review so **Space Hub** has its own dedicated 6 storybook illustrations (matching Phonics, Counting, Colours, Shapes, and Memory 1-to-1) and **Colours** gets custom smiling storybook props inside Mix Paints, Rainbow, and Draw & Colour.
> - **Quota Maximization Rule (Mandatory):** During every art wave, never stop at a guessed batch cap (e.g. 10). Keep generating queued assets until `generate_image` actually returns `Quota exceeded`, then immediately cut out, ingest, inspect, sync Android, commit, push, and deploy everything produced in that window!
> - **Final Wave 5 Complete (`100%` — `84 / 84` visual assets + `716 / 716` Puck voice clips live, `0` remaining):**
>   - All 79 in-app visual assets live under `public/assets/` (`ready: true` in `src/data/assets.ts`, verified on disk by `tests/core.test.ts`).
>   - All 5 Google Play Store & Android launch PNGs live under `store-assets/` and wired into `android/app/src/main/res/` via `npm run android:icons`.
>   - All 716 offline Google Flow `"Puck"` voice MP3 clips live under `public/assets/audio/bofur/` and verified on disk by `tests/core.test.ts`.
>   - Unused legacy raw folders (`counting/`, `phonics/`, `shapes/`, `space/`, `generated_images/`, legacy root `assets/`) removed (~101 MB bloat eliminated).

| Asset ID | Final Path | Size | Appears In | Description |
|---|---|---|---|---|
| `hub-space-build` | `public/assets/hubs/space-build.webp` | `512×420` | Space Hub | Smiling golden Sun with glowing orbit rings & tiny cute Saturn/Earth |
| `hub-space-spin` | `public/assets/hubs/space-spin.webp` | `512×420` | Space Hub | Happy Earth spinning between a glowing golden sun and sleepy crescent moon |
| `hub-space-detective` | `public/assets/hubs/space-detective.webp` | `512×420` | Space Hub | Cute candy telescope peeking at smiling Saturn & Mars |
| `hub-space-sort` | `public/assets/hubs/space-sort.webp` | `512×420` | Space Hub | Adorable smiling Mercury, Mars, Earth & big Jupiter lined up small-to-big |
| `hub-space-watch` | `public/assets/hubs/space-watch.webp` | `512×420` | Space Hub | Smiling crescent moon beside a sparkling shooting comet |
| `hub-space-station` | `public/assets/hubs/space-station.webp` | `512×420` | Space Hub | Friendly candy toy space station satellite with mini rocket & stars |
| `colours-mix-cauldron` | `public/assets/colours/mix-cauldron.webp` | `512×420` | Colours · Mix | Smiling magic purple-and-gold storybook paint cauldron cradling the colour bowl |
| `colours-rainbow-cloud` | `public/assets/colours/rainbow-cloud.webp` | `512×360` | Colours · Rainbow | Fluffy smiling cream storybook cloud flanking both ends of the rainbow |
| `colours-tool-fill` | `public/assets/colours/tool-fill.webp` | `256×256` | Colours · Draw | Cute glossy tipping coral paint bucket (replaces `🪣`) |
| `colours-tool-brush` | `public/assets/colours/tool-brush.webp` | `256×256` | Colours · Draw | Cute storybook wooden paintbrush dipped in sky/aqua paint (replaces `🖌️`) |
| `colours-tool-crayon` | `public/assets/colours/tool-crayon.webp` | `256×256` | Colours · Draw | Chunky smiling sunny-yellow & coral wax crayon (replaces `🖍️`) |
| `colours-tool-eraser` | `public/assets/colours/tool-eraser.webp` | `256×256` | Colours · Draw | Adorable smiling pink-and-sky chunky toy eraser (replaces `⌫`) |

---

# PART E — Quality Overhaul Wave 1 Updates

## Removed Assets (6 Deleted — Modes Retired)
| Asset ID | Previous Path | Reason |
|---|---|---|
| `hub-counting-silly` | `public/assets/hubs/counting-silly.webp` | *Catch Bofur* removed per user feedback |
| `hub-space-watch` | `public/assets/hubs/space-watch.webp` | *Moon & Comets* removed per user feedback |
| `space-moon-full` | `public/assets/space/moon-phase-full.webp` | Moon phases removed per user feedback |
| `space-moon-half` | `public/assets/space/moon-phase-half.webp` | Moon phases removed per user feedback |
| `space-moon-crescent` | `public/assets/space/moon-phase-crescent.webp` | Moon phases removed per user feedback |
| `hub-shapes-spotter` | `public/assets/hubs/shapes-spotter.webp` | *Find the Shape* removed per user feedback |

## Bundled Draw & Colour Lineart Pages (8 Storybook Illustrations)
- **Processing:** Generated bespoke children's storybook ink lineart converted via `scripts/process-colouring-pages.mjs` to crisp `1000×750` transparent-background solid `#141B3D` ink alpha PNGs (zero grey haze, crisp flood-fill barriers, 2×4 picker grid). Retired 4 older Pastelki slots (`puppy`, `dolphin`, `elephant`, `lion`).

| Page ID | Display Title | Local Asset Path |
|---|---|---|
| `astronaut-dog` | Space Dog | `public/assets/colouring/astronaut-dog.png` |
| `space-cat` | Space Cat | `public/assets/colouring/space-cat.png` |
| `rocket` | Rocket | `public/assets/colouring/rocket.png` |
| `dinosaur` | Dinosaur | `public/assets/colouring/dinosaur.png` |
| `unicorn` | Unicorn | `public/assets/colouring/unicorn.png` |
| `butterfly` | Butterfly | `public/assets/colouring/butterfly.png` |
| `turtle` | Turtle | `public/assets/colouring/turtle.png` |
| `train` | Train | `public/assets/colouring/train.png` |

## Overhaul Art & Completed Voice Pack
- **Voice Design (`gemini-3.8-flash-tts`):** **Voice E (`Bofur Peppy Explorer — Lively Male Pup`, `voice_eeazq2ac1vy4`)** — **897 / 897 single-take studio clips live (`100%` complete, `0` pending, `0` multi-clip stitching, `13 MB` bundle)** with unified character-locked `STYLE_BOFUR` puppy register, rounded Canadian short-`o` (`STYLE_BOFUR_ROUND_O`) across all short-`o` words, 52 single-take 4-token coarticulated `ph-blend-<word>.mp3` `Blend It` packs (`PHONICS_BLEND_TIMINGS`), 26 zero-schwa pure phonemes, session-gated tutorial prompts (`shouldSpeakIntro`), silenced creative/sandbox/per-tap vocal chatter, and dubbed 1080p intro video (zero model mixing).
- **Flow Replacements:** Copy-paste prompts documented in [`docs/FLOW_OVERHAUL_PROMPTS.md`](./FLOW_OVERHAUL_PROMPTS.md).

---

## Asset Status Tracker

| Group | Count | Target Folder | Ready Now | Remaining |
|---|---:|---|---:|---:|
| Home, Planets, Space World & Core UI | 25 | `public/assets/` | 25 | 0 *(6 celestial bodies upgraded Dec 22; 3 moon-phase assets retired)* |
| Batch 1 — Bofur 6 Expressive Poses | 6 | `public/assets/bofur/` | 6 | 0 |
| Batch 2 — World Hub Icons (Phonics, Counting, Colours, Shapes, Memory) | 23 | `public/assets/hubs/` | 23 | 0 *(2 hub icons retired)* |
| Batch 3 — Activity Sprites & Card Back | 7 | `public/assets/{counting,space,memory}/` | 7 | 0 *(unbroken `card-back.webp` upgraded Dec 22)* |
| Optional Intro Video | 1 | `public/assets/video/` | 1 | 0 *(`1920×1080`, `5.8s`, `2.8 MB`, Voice E dubbed)* |
| Part B — Play Store & Android Launch Art | 5 | `store-assets/` + `android/.../res/` | 5 | 0 |
| Part C — Bofur Offline Voice E Pack | 897 | `public/assets/audio/bofur/` | 897 | 0 *(`100%` single-take zero-stitch Voice E pack + 52 coarticulated `Blend It` packs + 26 pure phonemes, `13 MB`)* |
| Part D — Bonus Polish Wave (5 Space Hub + 6 Colours Props) | 11 | `public/assets/{hubs,colours}/` | 11 | 0 *(1 space hub icon retired)* |
| Part E — Storybook Colouring Book Pages | 8 | `public/assets/colouring/` | 8 | 0 *(replaced 12 Pastelki pages)* |
| Part F — Play Store Screenshots (7 Phone + 7 Tablet) | 14 | `store-assets/screenshots/` | 14 | 0 *(`1080×1920` phone + `1920×1200` tablet)* |

