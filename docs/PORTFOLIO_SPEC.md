# Multiverse Portfolio — Spec & Build Pipeline

Owner: Khush Sonani · Theme: Doctor Strange + Scarlet Witch (Kamar-Taj / Mirror Dimension)
Reference studied: `YashKambaria/portfolio` (particle figures, hotspots, glass break, ink-reveal theme switch).
Status: **DRAFT v1 — for review.** Nothing is built until you approve a phase.

How to use this doc: review top to bottom, edit anything you dislike (especially the **Decisions** and **Open questions** blocks), then we build one phase at a time. Each phase ends with a **review gate**: you test it, request changes, and only then do we move on.

---

## 0. Vision

A dark, cinematic, one-page portfolio. Two characters tell the story:

- **Strange** = control, time, sigils. Orange/gold magic, green Time Stone.
- **Wanda** = chaos, power. Crimson smoke and hex energy.

Story arc: *Sanctum (red + orange)* → user clicks the **Time Stone** → *the world turns green (Doom-style magic)* → reality shatters into the *Mirror Dimension* (a background scene) → return home, still green.

Page order: Loader → Hero (Strange) → Timeline → Vitals (live cards) → Wanda → Arsenal (skills) → Projects (RideSync, YouTube-RAG-Assistant) → Duo stage (shatter → Mirror Dimension) → Contact.

Goals: premium feel, memorable interactions, live stats, only two projects (each treated as a main event). Not a template look.

Non-goals: light theme, blog, CMS, more than two projects, full-site 3D.

---

## 1. Decisions locked so far

| Area | Decision |
|---|---|
| Smoke | Sprite-based smoke for figures; lightweight noise/fluid layer for cursor trail; shader mist for backgrounds. |
| Time Stone | **The conversion trigger.** Click → eye opens, green light ring sweeps the page and the whole theme turns green. Click again → time rewinds back to Sanctum. |
| Theme conversion | Red + orange → **green**, radial wave from the Time Stone, all colours driven by CSS variables. **Green persists** through the Mirror Dimension and back; the Time Stone toggles it. A first visit always starts in Sanctum. |
| Ten Rings | An **event animation** (not a section): burst / orbit / launch / merge. Reused by several triggers. Look: flat bronze band, engraved glowing glyphs. Colour: Strange orange, Wanda crimson, green after conversion (Section 5b). |
| Glass break | Reality shatter: Wanda's hex bolts hit screen → cracks → shatter → **Mirror Dimension** (a background scene on the same page, no extra content) with a **Back** button. |
| Figures | **Art + smoke** (decided): solid image with smoke, sigils and energy wrapped around it. Not fully smoke. |
| Audio | **On by default**, behind a "Tap to enter" gate (browsers block sound until the first tap); mute toggle always visible, choice remembered. |
| Images | Use the provided images directly where they fit perfectly; regenerate the rest. No logos or watermarks, backgrounds matched to the theme. All provided images are used (Section 6). |
| Profile cards | Live stats from APIs, via serverless proxy + scheduled snapshot fallback. |
| Projects | Exactly two: RideSync and YouTube-RAG-Assistant. |
| Palette base | Dark warm background; crimson, orange/gold, emerald. |
| Responsive | Laptop and mobile are equal priorities; every phase is reviewed on both (Section 10b). |

## 2. Decisions resolved

All earlier open questions are settled:

1. Green conversion **persists** after the Mirror Dimension. The Time Stone toggles it back.
2. Mirror Dimension is a **background scene with a Back button** (not a separate page).
3. Conversion trigger is the **Time Stone**.
4. Figures are **art + smoke**.
5. Sound is **on by default** (behind a tap-to-enter gate, with a mute toggle).
6. Images: use directly where perfect, **regenerate** the rest, remove marks, theme-matched backgrounds (Section 6).
7. Ten Rings colour: Strange orange, Wanda crimson, green after conversion (Section 5b).

New open item: none blocking. Review Section 6 (image plan) and Section 16 (prompts).

---

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Build | Vite + React 18 + TypeScript | Same base as the reference; fast |
| Routing | react-router-dom (`/`, `/lab`) | One main page; `/lab` is the FX sandbox. Mirror Dimension is a scene state, not a route |
| 3D / FX | three.js + @react-three/fiber | Smoke sprites, rings (torus), shaders |
| Overlay FX | Canvas 2D | Cracks and shards for the shatter |
| State | zustand | Theme state, FX triggers, audio |
| Styling | CSS Modules + CSS variables (tokens) | Theme switching by variable swap |
| Scroll | Native scroll + optional Lenis | Smooth, controllable |
| Audio | Web Audio API | Spatial, low-latency SFX |
| Theme transition | View Transitions API + clip-path (fallback: overlay div) | Radial colour wave |
| Backend | Vercel serverless functions | API proxy and caching |
| Cron | GitHub Actions | Stats snapshot fallback |
| Hosting | Vercel | Matches the reference setup |

## 4. Repository layout (target)

```
/api
  stats/github.ts
  stats/codeforces.ts
  stats/leetcode.ts
  stats/codechef.ts
  stats/gfg.ts
/public
  /art            figures (cutouts, layers)
  /textures       smoke, sigils, hex, ring, crack
  /audio          sfx
  stats.json      cron snapshot
/src
  /engine         scene, scroll stages, fx store, audio manager
  /fx             smoke, cursorTrail, sigils, tenRings, portal, shatter
  /theme          tokens.css, themes.css, convert.ts
  /sections       Hero, Vitals, Wanda, Projects, Contact
  /pages          Home, Lab
  /scenes         MirrorDimension (background scene + back button)
  /data           profile.ts, timeline.ts, projects.ts
  /lab            sandbox route for testing FX in isolation
```

## 5. Design tokens

Driven by CSS variables so one swap converts the whole site.

| Token | Sanctum (default) | Green |
|---|---|---|
| `--bg` | warm near-black `#0d0807` | forest near-black `#050d09` |
| `--accent-a` | crimson `#d4192f` | emerald `#19d46a` |
| `--accent-b` | orange `#ff8a1f` | lime `#b6ff3b` |
| `--glow` | orange-gold | emerald |
| `--smoke-wanda` | crimson | green |
| `--smoke-strange` | orange | green/orange mix |
| `--strange-energy` | orange-gold `#ff8a1f` | emerald `#19d46a` |
| `--wanda-energy` | crimson `#d4192f` | emerald `#19d46a` |
| `--green-energy` | emerald `#19d46a` (used by rings after conversion) | emerald `#19d46a` |
| `--text` | warm white `#f3ece4` | cool white `#e9f5ee` |

Type: one display serif for headings, one mono for numbers/labels, one sans for body. (Final fonts decided in Phase 1.)

All colour in code (smoke tint, ring glow, canvas strokes) must read from these tokens, never hardcode.

### 5b. Ten Rings visual spec (from your reference image)

Reference: a close-up of one ring floating in front of a cloudy sky with energy smoke curling around it. Use it for the **shape, metal and engraving**; the blue is not used (colour rule below).

| Property | Spec |
|---|---|
| **Shape** | A **flat, thick band** with a rectangular cross-section and slightly bevelled edges, not a round torus tube. Build it from a lathed/extruded rectangular profile. Roughly 1:8 thickness-to-diameter. |
| **Material** | Polished **bronze/copper**, metalness ~0.9, roughness ~0.3–0.4. Reflects the environment, with the current energy colour tinting the reflections and warm copper showing where it catches light. |
| **Engraving** | Dense maze/rune glyph pattern across the outer face and inner wall. Use a normal map (grooves) plus an emissive map so the glyph lines glow **green-gold** inside the grooves. |
| **Energy** | Smoke and arcs wrap around each ring in the summoner's colour (see colour rule below): soft additive smoke sprites plus thin lightning strands that flicker along the rim. Brighter when the ring is moving fast. |
| **Lighting** | Environment map for metal reflections, one warm rim light for the copper highlights, a coloured fill light matching the energy colour, bloom on the emissive glyphs and arcs. |
| **Depth** | Slight depth-of-field: rings near the camera are soft, rings in focus are crisp. Adds the cinematic look of the reference. |
| **Motion** | Rings tumble on individual spin axes so the engraved face and the thin edge both show. Speed trails leave smoke streaks in the summoner's colour. |
| **Variety** | Each of the 10 rings gets a slightly different size, spin axis and glyph offset so they don't look cloned. |

Implementation notes:
- One `InstancedMesh` for all 10 rings. Per-instance attributes: scale, spin axis and a tint/intensity value for the glow.
- Glyph texture: one seamless tiling rune strip (generated or hand-made), used for both the normal map and the emissive map.
- Smoke and arcs are separate sprite/line layers following each ring, not part of the mesh.

**Colour rule (decided):** the bronze body never changes. The glyph glow, smoke and lightning take the colour of **whoever summons them**, and switch to green after the conversion:

| Summoned by / state | Ring energy colour |
|---|---|
| Strange (hands, Time Stone area, hero, portals) | **Orange / gold** (`--strange-energy`) |
| Wanda (her section, bolts, shatter) | **Crimson** (`--wanda-energy`) |
| After the green conversion (everything) | **Emerald green** (`--green-energy`) |

Implementation: each ring instance has a per-instance tint, set when the rings are emitted, so Strange's rings and Wanda's rings can exist on screen at once. On conversion, every live ring cross-fades to green with the colour wave.

---

## 6. Assets and image plan

**Policy:** use your provided images directly where they are a perfect fit, regenerate the rest, remove every logo/watermark, and put figures on theme-matched backgrounds (dark warm Sanctum, green Mirror Dimension). **All provided images are used.** Where a figure's background is busy or off-theme, cut the figure out and place it on a generated background.

| # | File | What it is | Used for | Action |
|---|---|---|---|---|
| 1 | `Dr_strange.jpg` | Strange levitating, fire mandala, ruined city | **Hero figure** | Cut out the figure, keep the orange mandala as the sigil-layer reference, drop the ruined-city background (replaced by Kamar-Taj). Regenerate if edges are poor. |
| 2 | `dr_wanda.jpg` | Strange + Wanda with energy spheres, space debris | **Duo stage** (shatter climax) | Use directly. Remove the small sparkle mark at bottom right (crop or inpaint). Reuse its debris/space look for the Mirror Dimension background. |
| 3 | `green_wanda.jpg` | Wanda in green with rune circles | **Wanda green state** | Use as the look reference. Regenerate a green Wanda in the **same pose** as the red one so the crossfade lines up. |
| 4 | `kamar_taj.jpg` | Kamar-Taj aerial with sling-ring portal | **Hero background** | Use directly (it fits). Grade darker/warmer, split into 2–3 depth layers for parallax. |
| 5 | `mutliversral_strange.jpg` | Multi-armed Strange with six stones | **Arsenal section** (skills) | Cut out the figure. Six stones = six skill groups (Section 7, Phase 7). Replace the street background with the theme background. |
| 6 | `portal.jpg` | Orange spark ring on dark | **Loader portal** and portal FX | Use directly as the loader backdrop and spark reference; the real effect is built with particles. |
| 7 | `ten_rings.jpg` | Glowing rings in a factory | **Ten Rings orbit / merge** reference | Reference only (formation and motion). Has a sparkle mark, so don't use it directly on the site. |
| 8 | `wanda_with_power.jpg` | Wanda, glowing red eyes, hands out | **Wanda main figure** (hover/chaos state) | Cut out, use directly. Background replaced by crimson smoke scene. |
| 9 | `Wanda.jpg` | Wanda floating in red mist, eyes closed | **Wanda calm/idle state** and mobile variant | Use directly as idle state; also the crimson smoke colour reference. |
| 10 | `with_time_stone.jpg` | Seated Strange, green Eye of Agamotto, big window | **Contact figure** and Time Stone reference | **Regenerate** (it carries a credited designer's watermark, so don't strip it). Make orange and green versions. Keep the window/mandala backdrop idea. |
| 11 | Close-up ring image | Bronze engraved ring | **Ten Rings 3D look** (Section 5b) | Reference only. |

**To generate:**
- Mirror Dimension background (green/teal kaleidoscopic mist and floating fragments, no figures).
- Kamar-Taj night variants if needed.
- Green Wanda in the red Wanda's pose.
- Seated Strange (orange and green), no watermark.
- Textures: smoke puff, hex shard, rune circles, crack, rune glyph strip for the rings, neutral cloudy environment map.
- Project atmosphere backdrops (RideSync, YouTube-RAG-Assistant). The project UI scenes themselves are built in code from the repo details (Phase 7).

**SFX** (royalty-free): portal open, ring whoosh, bolt, impact, glass shatter, time-stone hum, mirror ambience, ambient bed.

Image prep: remove background (rembg or manual), export PNG at 2000 px tall max, plus a 1000 px mobile variant, plus a silhouette mask per figure for hover hit-testing. Strip any leftover marks. Keep original reference files in `/refs` (not shipped).

---

## 7. Build phases

Each phase lists: **Goal → Build → Effects → Done when → Review gate**.

### Phase 0 — Foundation & assets
- **Goal:** project runs, assets are ready.
- **Build:** Vite/React/TS scaffold, routing (`/`, `/lab`), folder layout, ESLint, Vercel config. Process all figure cutouts and masks. Placeholder content in `/data`.
- **Done when:** blank themed page deploys to Vercel; `/art` holds cleaned cutouts; masks generated.
- **Review gate:** you confirm the cutouts look right and the cleaned images have no marks.

### Phase 1 — Engine & theme system
- **Goal:** the invisible machinery everything else plugs into.
- **Build:**
  - Fixed full-screen canvas layer + DOM content layer.
  - Scroll stage tracker (which section is active, progress 0–1).
  - zustand store: `theme` (`sanctum`/`green`), `fx` triggers, `reducedMotion`, `audioOn`.
  - Token files and `convert.ts` (radial wave via View Transitions, overlay fallback).
  - Audio manager (load, play, mute toggle, remembered choice). Audio starts on the loader's "Tap to enter" gesture.
  - Font choices and base typography.
- **Done when:** a test button converts the whole page orange/red→green with a radial wave from the click, and back. (In Phase 4 the Time Stone replaces the test button.)
- **Review gate:** you approve the palette, fonts and the conversion wave feel.

### Phase 2 — FX library (built in the `/lab` sandbox)
Build each effect in isolation so you can judge it before it is placed anywhere.

| FX | Behaviour |
|---|---|
| **Smoke emitter** | Soft sprite smoke, curl-noise drift, additive blend, tint from tokens, silhouette-masked spawning, cursor parts the smoke, swipe streaks it. |
| **Cursor trail** | Faint crimson/orange energy trail; turns green after conversion. |
| **Sigil layers** | 2–3 rotating rune circles at different speeds; can attach to a point. |
| **Ten Rings** | 10 instanced rings in the **reference look** (see Section 5b): flat bronze band, engraved glowing glyphs, energy wisps in the summoner's colour. Modes: `orbit`, `burst`, `launch(target)`, `return`, `merge`, `chain` (60–80 ms stagger). Easing: easeOutBack launch, easeInOutCubic return. |
| **Portal** | Sling-ring spark circle that opens, holds, and can reveal content inside via clip-path. |
| **Hex bolt** | Projectile with smoke trail; impact emits a puff. |

- **Done when:** `/lab` has a button for each FX and mode, running at 60 fps on your laptop.
- **Review gate:** you tune speed, size, glow, colours. This is the main place to change "feel".

### Phase 3 — Loader + Hero (Strange)
- **Goal:** first impression.
- **Build:**
  - Loader: a dark screen with a closed orange sling-ring portal and a **"Tap to enter"** prompt. The tap unlocks audio (browsers require a gesture), the portal opens and expands to reveal the site (clip-path reveal), and Ten Rings (orange) spin up and fly outward as it opens. Backdrop and spark look from `portal.jpg`.
  - Hero layout: name, role, short line, two buttons (Work, GitHub), on the opposite side from the figure.
  - Strange (art + smoke + sigil layers, from `Dr_strange.jpg`) with the Kamar-Taj matte (`kamar_taj.jpg`) behind in depth layers, subtle parallax.
  - Hotspots using the silhouette mask: **hands** → sling-ring sparks; **chest** → handled in Phase 4.
- **Effects:** orange ember smoke around him; sigils slowly rotate; cursor trail active.
- **Done when:** loader → hero flows smoothly and the figure reacts to the cursor.
- **Review gate:** you check text, layout, figure readability.

### Phase 4 — Time Stone (conversion) + Timeline
- **Goal:** the Time Stone is the switch that turns the world green, and the career timeline gets its own section.
- **Time Stone build:**
  - Stone on Strange's chest with a faint green pulse and a small label so people know it is clickable.
  - **Click:** the eye opens, a green light ring sweeps the page from the stone, and the whole theme converts to green (radial wave, all tokens swap: smoke, rings, cards, cursor, glows, Wanda's art). Rewind flourish plays as it happens (text un-types and re-types).
  - **Click again:** time reverses and the page returns to Sanctum.
  - State persists through the Mirror Dimension and back (Section 1).
  - Keyboard accessible (Enter/Space), with a `prefers-reduced-motion` version (quick fade).
- **Timeline section build:**
  - A normal scroll section after the Hero. Entries appear along a glowing line with a time-rewind feel (green rings pulse as each entry is reached).
  - Seed from your resume (edit freely): 2023 start B.Tech CSE, Nirma University (CGPA 8.55) · LeetCode Weekly Contest 514 global rank 564 (top 1.22%) · Contest 462 rank 668 · CodeChef Beginner Contest rank 148 · Codeforces Round 1050 rank 828 · Led team Null Pointers to victory in CodeAdda Premier League · May–Jun 2026 Full Stack Developer Intern, Empiric Infotech LLP (Nexus portal: three-tier RBAC, JWT, role dashboards) · 2027 graduation.
  - Data lives in `timeline.ts`.
- **Effects:** green smoke at the stone, shockwave ring, hum SFX, colour wave.
- **Done when:** one click converts everything and a second click restores it, on desktop and mobile.
- **Review gate:** you check the transition feel, any element that fails to convert, and the timeline content.

### Phase 5 — Wanda section
- **Goal:** Wanda as the crimson counterpart to Strange.
- **Build:**
  - Wanda (art + crimson smoke + hex sparks) on the opposite lane from the About text. Figures from `wanda_with_power.jpg` (power state) and `Wanda.jpg` (calm idle state), on a crimson smoke scene.
  - Hover: smoke swirls, eyes glow, idle drifts to the calm state when untouched.
  - **Click/hold:** Ten Rings burst from her hands in **crimson** and orbit her, with hex bolts. No theme change here (that belongs to the Time Stone).
  - When the theme is green, her art cross-fades to the green Wanda (same pose) and her smoke and rings turn green.
- **Effects:** crimson ring burst, red smoke turbulence, SFX.
- **Done when:** Wanda reacts well on hover and touch, and correctly follows the theme when the Time Stone converts it.
- **Review gate:** you check pose alignment between red and green art and the ring burst feel.

### Phase 6 — Vitals (custom cards + a few live numbers)
- **Goal:** hand-designed profile cards that show a small set of live numbers.
- **Principle: custom cards, partial live data.** The cards are **designed and built by us** (layout, typography, rune borders, energy FX, badges, labels, achievement rows, graphs). **No widget, embed, image or whole card is pulled from any API.** The APIs only supply a short list of numbers per card (the "live fields" below). Everything else is authored content in `src/data/profile.ts`.
- **Data contract (what each card takes live vs what is static):**

| Card | Handle | Live fields (from API) | Static / authored content |
|---|---|---|---|
| GitHub | `KhushSonani` | public repos, followers, contributions this year, current streak, contribution heatmap (recent weeks), top languages, latest pushed repo (name + date) | title, handle, one-line bio, pinned highlights (RideSync, YouTube-RAG-Assistant), "View profile" CTA, card artwork |
| LeetCode | `KD39` | **current rating, max rating**, global rank, top %, contests attended, solved total + easy/medium/hard, rating history (for the graph) | "Guardian" badge art, highlight rows (Weekly Contest 514 rank 564, top 1.22%; Contest 462 rank 668), CTA |
| Codeforces | `K-D-2005` | **current rating, max rating**, rank title, max rank title, contests count, rating history | highlight row (Round 1050 rank 828), CTA |
| CodeChef | `kd_sonani` | **current rating, highest rating**, stars, global/country rank | highlight row (Beginner Contest rank 148), CTA |
| GeeksforGeeks | `khushson5cn7` | coding score, problems solved, institute rank, streak | title, CTA. GFG has no contest rating, so there is no max-rating row. |
| Codolio | `K-D-2005` | none | "All my profiles" link button |
| LinkedIn | `khush-sonani` | none | headline, highlights, link (no public API; automated access is blocked) |

- **API layer:** each serverless function fetches its source and returns **only the fields above** as a small normalised JSON (about 1 KB per profile). The card reads those fields and nothing else.
  - GitHub: official GraphQL (token). Codeforces: official API (`user.info`, `user.rating`). LeetCode, CodeChef, GFG: unofficial endpoints, so they can break.
- **Resilience rules:**
  1. A scheduled GitHub Action saves a `stats.json` snapshot every few hours.
  2. If a live field is missing or an API fails, the card uses the snapshot, then the last known value in `profile.ts`, and shows a small "as of <date>" tag.
  3. A card never shows an error state or blank number. Because layout and content are authored, a failed API only freezes a few numbers.
  4. Tokens and keys stay server-side.

**Rating display rule (LeetCode, Codeforces, CodeChef):** every rating card shows **Current** and **Max** side by side, with a small progress bar or ring showing how close current is to max. A tiny badge appears when current = max ("at peak"). The rating graph marks the max point with a glowing dot.
- Codeforces: `rating` and `maxRating` come directly from the API.
- LeetCode: max is computed as the highest rating in the contest history.
- CodeChef: highest rating is read from the profile data.

- **Card energy FX (all cards, theme-aware):**
  - **Idle:** a thin energy line travels around each card's border (like current running through a circuit), with a faint inner glow that breathes.
  - **Lightning arcs:** occasional small arcs jump between the card edge and nearby smoke or neighbouring cards; more frequent on hover.
  - **Hover:** the card tilts toward the cursor, the border brightens where the cursor is, and an energy ripple spreads from the pointer.
  - **Charge-up on view:** when a card scrolls in, its border charges from one corner, then numbers count up with a pulse at each milestone.
  - **Data refresh:** when new stats arrive, a bright pulse sweeps the card once so you can see it updated.
  - **Per-card energy colour (theme-related, no blue):** Sanctum mode alternates between Strange orange/gold and Wanda crimson (for example GitHub = gold, LeetCode = orange, Codeforces = crimson, CodeChef = orange-crimson mix, GeeksforGeeks = gold, LinkedIn = crimson). After the green conversion all cards shift to emerald/lime via tokens.
  - **Implementation:** CSS conic-gradient animated borders + an SVG/canvas lightning layer (small, per card, paused when offscreen). Reduced motion: static glow only.
- **Done when:** the cards are fully custom-built, the live numbers update within the cache window without a redeploy, and killing an API leaves every card intact (snapshot/fallback).
- **Review gate:** you check card designs, that the numbers match your real profiles, and the fallback behaviour.
- **Risk:** LeetCode/CodeChef/GFG endpoints are unofficial and can break. The fallback rules above are the mitigation.

### Phase 7 — Arsenal (skills) + Projects (two, confirmed)
- **Goal:** a skills stage using the multi-armed Strange, then two flagship project stages.
- **Arsenal (skills) build:** multi-armed Strange (`mutliversral_strange.jpg`, cut out onto a theme background) with six stones. Each stone is a skill group from your resume; hover/tap shows that group with its own small effect:

| Stone | Group |
|---|---|
| 1 | Languages: C++, Python, C, JavaScript |
| 2 | Frameworks & Libraries: React.js, React Native, Express.js, LangChain, Socket.IO, Tailwind CSS, FAISS |
| 3 | Databases: MongoDB, MySQL / RDBMS |
| 4 | Concepts: RESTful API design, JWT auth & RBAC, RAG / LLM integration |
| 5 | Tools & Platforms: Git, GitHub, Postman |
| 6 | Competitive programming: 3,000+ problems, contest ranks |

  The stones keep their own gem colours (the one exception to the theme palette) but their glow and energy follow the theme tokens. On mobile the six groups open as a tap list under the figure.
- **Projects:**

| # | Project | Repo | Stack (from the repos) | Story angle |
|---|---|---|---|---|
| 1 | **RideSync**: real-time ride-hailing app | github.com/KhushSonani/RideSync | React Native (Expo, Expo Router, NativeWind), Node.js, Express, MongoDB/Mongoose, Socket.IO, JWT, Google Maps/Places/Geocoding, Cloudinary, Expo Push | Rider and driver apps with live tracking, geo-dispatch (5 km radius), OTP-verified ride start, push notifications |
| 2 | **YouTube-RAG-Assistant**: AI video Q&A | github.com/KhushSonani/youtube-rag-assistant | Python, FastAPI, LangChain, FAISS, HuggingFace MiniLM embeddings, Groq (Llama-3.3-70B), Chrome extension | Ask a video questions, get answers grounded only in its transcript with clickable timestamp citations |

- **Highlight points (from the repos and resume, keep to 3–4 per stage):**
  - RideSync: full lifecycle over sockets (request → accepted → arriving → started via OTP → completed); race-condition protection when two drivers accept; re-dispatch if a driver cancels; JWT access + refresh token rotation; socket reconnection and background/foreground recovery.
  - YouTube-RAG-Assistant: transcript ingestion with translation fallback and two-tier caching with exponential backoff; overlapping 500-character chunks in per-video FAISS indexes; MMR + multi-query retrieval; answers streamed over SSE with `youtu.be/<id>?t=<seconds>` citations.

- **Links (for now):** the **Live Demo** button and the **GitHub** button both point to the project's GitHub repo. Each project has `repoUrl` and `demoUrl` in `projects.ts`; `demoUrl` defaults to `repoUrl` until a real deployment exists, then you swap one line.

- **Project visuals (generated from the repo details, no screenshots needed):**
  Visuals are built as designed scenes inside the portal frame so text stays sharp. AI image generation is used only for atmospheric art, because generated UI mockups usually garble their text.

  | Project | Visual scene | Built from |
  |---|---|---|
  | RideSync | Three phone mockups drawn in SVG/HTML: rider home with route line and fare estimate, driver incoming-request modal, live tracking with an OTP chip. Beside them an animated **ride lifecycle** strip (requested → accepted → arriving → started → completed) with a moving car icon along a map-style route, and an animated architecture diagram: Rider app ⇄ Socket.IO ⇄ Express API ⇄ MongoDB, with Google Maps and push notifications as side nodes. | README features, ride lifecycle, socket events |
  | YouTube-RAG-Assistant | A generic video-player frame (no third-party logos) with a Chrome-extension popup showing a question, a streaming answer and **timestamp citation chips**. Beside it an animated **pipeline**: extension → FastAPI → transcript ingestion + cache → chunking (500 chars, overlap) → FAISS (MiniLM) → MMR retriever → Groq Llama-3.3-70B → SSE stream → citations. | README core RAG workflow and architecture |

  Both scenes use the theme tokens (energy colours, glow) so they turn green with the rest of the site. A `screenshot` field in `projects.ts` lets you swap in real screenshots or a screen recording later without touching the code.

  Atmospheric backdrops to generate (attach the reference images from Section 16):
  - RideSync: "A night city map seen from above with glowing route lines and soft location pins, dark warm background with orange/crimson accents, no text, no logos."
  - YouTube-RAG-Assistant: "Abstract flowing transcript text turning into glowing vector nodes and connecting lines, dark background with orange/crimson energy, no readable text, no logos."

- **Content still needed from you:** nothing blocking. Optional later: real screenshots/recording and a deployed demo URL.
- **Done when:** both stages render on desktop and mobile, the buttons open the GitHub repos, and the visuals animate smoothly.
- **Review gate:** you approve copy and visuals.

### Phase 8 — Reality shatter + Mirror Dimension
- **Goal:** the signature moment. Uses `dr_wanda.jpg` as the duo stage.
- **Sequence:**
  1. Trigger: hover/click (tap on mobile) Wanda's hands in the duo stage; crimson hex bolts fly from the background toward the screen.
  2. Each hit (4–5, 3 on mobile): impact puff, screen shake, procedural crack that grows with the hit index (spokes + rings + forks), impact SFX.
  3. Final hit: the screen is cut into polygon shards that fall with 3D spin, mirror-tinted.
  4. The shards fall away to reveal the **Mirror Dimension**: a full-screen background scene (green/teal kaleidoscopic mist, drifting fragments, ambient audio, reflected from `dr_wanda.jpg`'s debris/space look). **No extra content** besides a prominent **Back** button.
  5. **Back:** shards reassemble in reverse (rewind) and the page returns to the duo stage. The theme stays as it was (green persists).
- **Done when:** the sequence runs without jank, is skippable (Esc/Skip button), and `prefers-reduced-motion` gets a simple fade.
- **Review gate:** you tune hit count, crack style, shard size, timing, and the Mirror Dimension background.

### Phase 9 — Contact, polish, ship
- **Contact:** seated Strange (regenerated from the `with_time_stone.jpg` reference, orange and green versions), portal footer that opens on arrival; click flies through to email/links.
- **Polish:** loading states, SEO/meta/OG image, favicon, 404, resume link.
- **Mobile:** see Section 10b. Final pass on real devices, tier detection and Lite mode.
- **Accessibility:** semantic landmarks, keyboard access for stone/Wanda/skip, visible focus, reduced-motion fallback (static art, no smoke), real text for all content, contrast checks.
- **Performance budget:** LCP < 3 s on mid-range mobile, 60 fps desktop, hero JS+assets < ~2.5 MB initial, lazy-load the Mirror Dimension scene assets and non-essential audio.
- **Fallbacks:** WebGL failure or context loss → static art with CSS glow.
- **Done when:** Lighthouse performance/accessibility ≥ 90 and it works on a real phone.

---

## 8. Interaction map (summary)

| Element | Hover | Click |
|---|---|---|
| Strange's hands | sling-ring sparks | orange ring burst |
| Time Stone | green pulse | eye opens, green wave converts the whole site; click again reverses |
| Wanda | smoke swirl, eyes glow | crimson Ten Rings burst + bolts |
| Wanda's hands (duo stage) | bolts charge | fire → shatter sequence |
| Profile card | tilt + glow | open source profile |
| Project stage | portal opens | open demo/repo |
| Contact portal | rings gather | fly through to contact |
| Cursor (global) | energy trail | small spark |

## 9. Audio

**On by default.** Browsers block sound until the user interacts, so the loader shows **"Tap to enter"**; that tap opens the portal and starts audio. A mute toggle is always visible (thumb-reachable on mobile) and the choice is remembered. Sound also pauses when the tab is hidden.

Cues: portal open, ring whoosh, stone hum, conversion sweep, bolt, impact, shatter, mirror ambience, ambient bed. Preload small cues, lazy-load the ambience. Keep the overall mix quiet and never louder than the ambient bed on load.

## 10. Performance & fallback rules

- One shared canvas; instanced meshes for rings and smoke.
- Smoke sprite count scales by device tier (desktop ~3–5k, mobile ~800).
- Pause rendering when the tab is hidden or section is offscreen.
- Reduced motion: no smoke, no shatter, simple fades and static art.
- Never rely on hover alone; every hover effect has a tap/keyboard equivalent.

## 10b. Responsive design: laptop and mobile (first-class, not an afterthought)

**Rule:** every phase is built and reviewed on **both** desktop and a real phone. A phase isn't done until both look right. Mobile is designed on purpose, not shrunk from desktop.

### Breakpoints and layout

| Range | Layout |
|---|---|
| **Mobile** (< 640 px) | Single column. Figure fills the top ~55% of the first screen, text below. Full-height sections with scroll snapping where it helps. |
| **Tablet** (640–1024 px) | Figure and text side by side where there is room, otherwise stacked. |
| **Laptop / desktop** (> 1024 px) | Two lanes: figure on one side, content on the other, alternating per section. Max content width ~1280 px, with a large-screen cap so figures don't get huge on 4K. |

- Use fluid type (`clamp()`), relative units, `svh/dvh` for full-screen sections (so mobile browser bars don't cut content), and safe-area insets for notched phones.
- Minimum tap target 44 px. No horizontal scroll at any width.

### Mobile versions of the key effects

| Effect | Desktop | Mobile |
|---|---|---|
| Figure | Art + smoke + sigils, cursor reacts | Same art, lower-res variant, fewer smoke sprites; the figure reacts to **touch and tilt** (optional gyro) and idles with a slow drift |
| Hover hotspots | Hover glow, click | **Tap** with a visible pulsing hint ring on hotspots (hands, Time Stone, Wanda) |
| Cursor trail | Energy trail | Short finger-trail on touch-drag only |
| Time Stone | Click | Tap; same conversion wave from the stone, with a small haptic pulse (`navigator.vibrate`) |
| Timeline | Glowing vertical line, entries reveal on scroll | Same, single column |
| Ten Rings | 10 rings | Same 10 rings, lower geometry and fewer trail particles; fewer lightning strands |
| Vitals cards | Grid, tilt on hover | Swipeable horizontal carousel or a stacked list; tilt replaced by a tap-triggered energy pulse; lightning layer simplified |
| Projects | Full-screen stage with portal | Same story, portal open on scroll-in, media sized for portrait |
| Reality shatter | 4–5 bolts, full shards | **Tap-to-fire**, 3 bolts, fewer and larger shards; skip button always visible |
| Mirror Dimension | Full kaleidoscope background + Back button | Reduced layers, same look, simpler mist, large Back button |
| Audio | On after "Tap to enter"; mute toggle | Same, toggle in a thumb-reachable spot (iOS requires the tap) |

### Device tiers (auto-detected, with a manual "Lite mode" switch)

| Tier | Detection | Settings |
|---|---|---|
| High | desktop GPU, good frame rate | full smoke (~4–5k sprites), bloom, depth-of-field |
| Medium | most laptops/phones | ~2k sprites, bloom, no depth-of-field |
| Low | weak phones, battery saver, low frame rate | ~600 sprites or static art with CSS glow, no lightning, simple shatter |

Measure the first ~60 frames after load and step the tier down if the frame rate is poor. Render at lower resolution (DPR cap of 1.5–2) on phones.

### Mobile-specific rules
- Orientation: portrait is the primary design; landscape must not break (figures reposition).
- Pause all rendering when the tab is hidden or a section is offscreen, to save battery.
- Pointer and touch share one input layer so no effect depends on hover alone.
- Images: serve the 1000 px variants on mobile, modern formats (WebP/AVIF) with PNG fallback, lazy-load below the fold.
- Test the notch/Dynamic Island and the browser-bar collapse on iOS Safari and Android Chrome.

### Responsive acceptance checklist (every phase)
- [ ] Looks right at 360, 390, 430 (phones), 768 (tablet), 1280, 1440, 1920 px
- [ ] No overlap between text and figure, no clipped content, no sideways scroll
- [ ] Every hover effect has a working tap/keyboard version
- [ ] 60 fps on a mid-range laptop, steady 30+ fps on a mid-range phone
- [ ] Checked on a real iPhone and a real Android device, not just browser emulation

## 11. Testing

- `/lab` visual checks per FX.
- Manual matrix: Chrome, Safari, Firefox on desktop; iOS Safari and Android Chrome on real phones; widths listed in 10b.
- Stats: simulate API failure and confirm snapshot fallback.
- Run Lighthouse and axe on each phase from Phase 3 onward.

## 12. Content and rights notes

- Images are used directly only where they fit; everything else is regenerated. All logos and watermarks are removed. The seated-Strange image carries a credited designer's watermark, so it is **regenerated**, not stripped.
- The characters are Marvel IP. Fine for a personal portfolio; don't monetise it. Regenerated art lowers risk further.
- Don't present unverified claims (metrics, ranks) in copy; the live cards cover coding stats.
- Keep the GitHub token and any keys out of the repo (env vars only).

## 13. Data status

**Received:**
- Resume (summary, experience, skills, projects, achievements, education)
- Handles: GitHub `KhushSonani`, LeetCode `KD39`, Codeforces `K-D-2005`, CodeChef `kd_sonani`, GeeksforGeeks `khushson5cn7`, Codolio `K-D-2005`, LinkedIn `khush-sonani`
- Projects confirmed: RideSync and YouTube-RAG-Assistant
- Ten Rings colour rule confirmed
- All 10 reference images plus the ring close-up (mapped in Section 6)
- Decisions: green persists, Mirror Dimension = background + Back, Time Stone triggers conversion, art + smoke, sound on by default
- Rating cards show current + max
- Cards are custom-built with only specific numbers pulled live (Phase 6 contract)
- Project links: live demo = GitHub repo for now (RideSync, youtube-rag-assistant)
- Project visuals generated from the repo READMEs (no screenshots needed)

**Still needed:**
- Hero line and short bio (can be derived from your resume summary)
- Resume PDF to host for download, and the contact email to show
- Optional later: real project screenshots and a deployed demo URL

**Notes:**
- The resume says LeetCode rating 2170 (top 1.01%). Live cards always show current values, so nothing is hardcoded.
- LinkedIn couldn't be read (it blocks automated access), so anything from there needs to come from you.
- LeetCode, CodeChef and GeeksforGeeks have no official public API. Their cards rely on the snapshot fallback described in Phase 6.

## 14. Backlog (not in v1)

- Hold-to-freeze mode on the Time Stone
- Multi-armed Strange stage with per-hand project previews
- Fluid-simulation cursor on the hero only
- Easter eggs (Konami code opens a portal)
- Hindi/English toggle

---

## 15. Phase checklist

- [ ] P0 Foundation & assets
- [ ] P1 Engine & theme system
- [ ] P2 FX library (`/lab`)
- [ ] P3 Loader + Hero
- [ ] P4 Time Stone (conversion) + Timeline
- [ ] P5 Wanda section
- [ ] P6 Vitals
- [ ] P7 Arsenal + Projects
- [ ] P8 Shatter + Mirror Dimension
- [ ] P9 Contact, polish, ship

---

## 16. How to prompt each phase

Every phase prompt must include the reference-image rule. You attach the images to the prompt, and the agent must use them as **visual references**.

### Template (paste, fill in N and the name)

```
Read docs/SPEC.md fully. Implement Phase N ("<phase name>") only.
Do not start any other phase.

Reference images: the images attached to this message are VISUAL
REFERENCES for this phase (look, pose, composition, colour, mood).
Use them as reference; match their look. Do not copy any logo or
watermark that appears in them. Where an attached image conflicts
with SPEC.md, SPEC.md decides behaviour and the image decides look.
If I attach no image for something SPEC.md says to generate,
generate it to match the style of the others.

Rules:
- Read every colour from the design tokens, never hardcode.
- Every hover effect needs a tap/keyboard version.
- Check desktop and mobile layouts (Section 10b).
- Do not commit secrets.

When finished: list files changed, tell me exactly how to test on
laptop and on a phone, list anything left undone, then stop for review.
```

### Which images to attach per phase

| Phase | Attach |
|---|---|
| 0 Foundation & assets | all 10 images (+ ring close-up) for cutouts and cleaning |
| 2 FX library | `ten_rings.jpg`, ring close-up, `portal.jpg`, `Wanda.jpg` (smoke colour) |
| 3 Loader + Hero | `portal.jpg`, `kamar_taj.jpg`, `Dr_strange.jpg` |
| 4 Time Stone + Timeline | `with_time_stone.jpg`, `Dr_strange.jpg` |
| 5 Wanda | `wanda_with_power.jpg`, `Wanda.jpg`, `green_wanda.jpg` |
| 6 Vitals | none required (optionally a ring/energy reference for card borders) |
| 7 Arsenal + Projects | `mutliversral_strange.jpg` (project visuals are built from the repo READMEs, no screenshots needed) |
| 8 Shatter + Mirror | `dr_wanda.jpg` |
| 9 Contact, polish | `with_time_stone.jpg`, `portal.jpg` |

### Image generation prompts (for the assets Section 6 says to regenerate)

Attach the matching reference images with each.

- **Green Wanda, same pose as the red one:** "Using the attached images as reference, create Scarlet Witch in the green-magic version of the red image's exact pose and framing: same costume shape and headpiece, emerald-green energy and glowing green eyes, rune circles around her hands, plain dark background, full body, no text, no logos, no watermark."
- **Seated Strange (orange and green versions):** "Using the attached image as reference, create Doctor Strange seated cross-legged in meditation with the Eye of Agamotto glowing on his chest, hands crossed in a mystic gesture, large circular Sanctum window behind him. Make one version with orange/gold magic and one with emerald-green magic. No text, no logos, no watermark."
- **Mirror Dimension background:** "Using the attached image as reference for the floating-debris space look, create a wide background: green and teal kaleidoscopic mirror-dimension mist, drifting stone and glass fragments, soft glowing sigils, no characters, no text, no logos."
- **Kamar-Taj night variant (if needed):** "Using the attached image as reference, the same Kamar-Taj courtyard at night, warm orange lantern light, deep dark sky, subtle mist, no characters, no text."
