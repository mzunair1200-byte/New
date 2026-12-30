# CLAUDE.md

Working notes for anyone (a person or Claude) changing this repository. Read this
first, and **update the progress log and next goals at the end of every session**.

## What this is

The public website for a digital agency with two sides: **Tech** (websites, apps,
AI integration, automation) and **Media** (photo, video, editing). An Events
division was dropped on 2026-12-19 ("for now"); its content is in git history. Goal of the site: build trust and turn
visitors into enquiries. One primary call to action everywhere:
**Book a free consultation** (goes to `/contact`).

Scope rule: this repo holds the **website only**. Business and sales plans are
kept elsewhere and must not be added here.

## Stack and layout

```
content/company.json     ALL site copy and data. The frontend renders it; the backend assistant answers from it.
frontend/                React 19 + TypeScript + Vite
  src/lib/content.ts     Typed access to company.json, placeholder helpers
  src/lib/router.tsx     Tiny router: "path" mode (/tech) or "hash" mode (#tech, previews)
  src/lib/api.ts         Backend calls (enquiries, chat stream); falls back when no API
  src/lib/assistantLocal.ts  In-browser assistant fallback (same logic as the backend fallback)
  src/lib/scroll.ts      Lenis smooth scrolling + scrollToTop
  src/three/             All 3D code (lazy-loaded, separate "three" chunk)
    models/              Hand-built glass objects: GlassCube (Tech), Lens (Media)
    models/Replaceable.tsx  Drop-in swap for a real .glb model (see public/models/README.md)
    MonolithScene.tsx    Default 3D hero: K-shaped architecture opens as the camera moves through
    PortalScene.tsx      Original sunset/portal, still available via /?scene=portal
    FocusScene.tsx       One object on a division page (drag to rotate on desktop)
    Glass.tsx            Glass material (transmission) + Lightformer "photo studio" lighting
    Backdrop.tsx         Giant 3D serif words, soft glows, dust
    Effects.tsx, quality.ts  Bloom/vignette, high/low quality tiers
  src/components/        Header (section nav), Hero (pinned Monolith hero), SectionLink, Stage (division 3D + fallback), ChatWidget, Blocks
  src/pages/             Home, Division (tech/media), Work, Packages, About, Contact, NotFound
  src/styles/global.css  Design tokens and all styles
  src/test/              Vitest smoke tests
backend/                 FastAPI
  app/core/              config (env settings), rate limiting, admin auth, middleware, logging
  app/db/, app/models/   SQLAlchemy engine/session and the Enquiry model
  app/schemas/           Pydantic request/response models
  app/services/          enquiry logic, notifier (webhook), knowledge base, LLM client, assistant pipeline
  app/api/routes/        health, enquiries, chat (SSE), admin
  tests/                 pytest
```

## Commands

```bash
# frontend
cd frontend && npm install && npm run dev      # dev server on :5173
npm test                                       # vitest
npm run build                                  # type-check + static build (dist/)
npm run build:artifact                         # self-contained preview build (hash routing, relative paths)

# backend
cd backend && pip install -r requirements-dev.txt
uvicorn app.main:app --reload                  # API on :8000, docs at /docs
pytest
```

## Design system (KODE — Cinematic Ember)

- Brand: KODE, working monochrome geometric K mark; final vector and name clearance pending.
- Manrope Variable for text, headings and UI; upright headings, no gradient type.
- Obsidian #0C0C0C, Graphite #191919, Off-white #F5F4F0, Silver #969696, Ember #FF7849.
- Keep legacy class names and five font-size tokens while migrating section by section.
- Ember is a selective accent; retain scene-specific shading for readability.
- Keep authentic photography and custom 3D; no generic AI-style imagery.
- Hybrid 3D art direction: authored architecture, selective real-time animation,
  and pre-rendered assets with static fallbacks. Full technical audit last.

## Page structure (UX)

- Home is a one-pager in this order: hero, About (`#about`), Services
  (`#services`), Better together, Work (`#work`), Process (`#process`),
  Packages (`#packages`), FAQ (`#faq`), closing CTA.
- Header links are `SectionLink`s: they glide to the section on home, and from
  other pages go home and land there (`/#work`). The section being read is
  marked with `aria-current="location"` (`useActiveSection`).
- Detail pages (/tech, /media, /work, /packages, /about, /contact) are reached
  from the sections and the footer. Phones keep a short "Book a call" in the header.
- The pinned hero has a "Skip intro" link on desktop and mobile; the static fallback needs no skip.

## 3D (how it works)

- **Landing hero** (`MonolithScene.tsx` + `Hero.tsx`): Blender-authored
  K-shaped stone sculpture with three movable slabs, an ember-lit architectural
  opening, and a linked camera path. The static fallback is
  `public/renders/kode-monolith.webp`. The previous sunset/portal scene remains
  available through `/?scene=portal`, with its own still (`portal.webp`).
- **Division pages**: glass block with 27 glowing data cubes (Tech) and a
  camera lens (Media), `FocusScene.tsx`. Stills in `public/renders/{tech,media,both}.webp`
  (lavender/peach). The still always sits under the canvas and the canvas
  cross-fades in once it has drawn (`ReadySignal.tsx`), so swaps never flash.
- **Quality tiers** (`quality.ts`): "high" adds bloom/vignette, reflections and
  shadows; "low" (phones, weak GPUs) skips them. No WebGL or reduced motion shows stills.
- **Real models**: export from Blender as .glb, compress with gltf-transform
  (meshopt + WebP), put in `public/models/`, register in `Replaceable.tsx`.
  Record the source and licence in `CREDITS.md`.

## Conventions

- **Content changes go in `content/company.json`**, never hard-coded in components.
- Unknown values use the marker `__PLACEHOLDER__` (or `nameIsPlaceholder: true`).
  The UI shows them with a dashed yellow outline (`.ph`) so they are easy to spot.
- 3D must stay optional: `Hero` and `Stage` show still renders when WebGL is missing,
  motion is reduced, or the scene errors. Rendering pauses off screen.
- Keep all three.js/drei imports inside `src/three/` (lazy-loaded). Importing drei
  from a normal component pulls the whole 3D bundle into the first page load.
- Elements that scroll on their own need `data-lenis-prevent`.
- The assistant answers **only** from the knowledge base built from
  `company.json`. Never let it invent prices, dates or clients.
- No secrets in the repo. Groq key and admin token come from environment variables.
- Keep the API layered: routes (HTTP) -> services (logic) -> models (DB).
- Python: type hints everywhere, Pydantic for validation, pytest for every endpoint.
- Commit messages: short imperative subject ("Add admin stats endpoint").

## Open placeholders

- [x] Working company name: KODE (final clearance pending)
- [ ] Business email, WhatsApp number (digits, international format), phone display, city
- [ ] Social links (empty ones stay hidden)
- [ ] Package starting prices (shown as "Price on request" until set)
- [ ] Portfolio: replace the 9 slots in `work` with real projects and images (`frontend/public/work/`)
- [ ] Testimonials (section stays hidden until real quotes with permission are added)
- [ ] About: founding story, team names and photos
- [ ] Domain (then make `og:image`/`twitter:image` in `frontend/index.html` absolute URLs). Share image `frontend/public/og.jpg` exists; re-make it once the name is set.

## Progress log

- **2026-12-19**: First Astro version replaced. Rebuilt as React + Vite with a
  React Three Fiber hero (one glossy object per division, clickable, pointer
  parallax, lazy-loaded with SVG fallback). New "studio light" design across 8
  pages. Shared `content/company.json`. FastAPI backend: enquiries with
  validation, honeypot and rate limits; admin API with bearer token, filters,
  status updates and stats; webhook notifier; security headers and request ids.
  AI assistant: TF-IDF retrieval over the content, Groq streaming over SSE,
  guardrailed prompt, offline fallback, quote hand-off into the contact form,
  understands common Roman Urdu words. Tests: 16 frontend, 21 backend. CI on
  GitHub Actions. Dockerfile and docker-compose for the API.
  Not yet checked in a real browser at desktop and phone widths.
- **2026-12-19 (round 2)**: Landing page rebuilt as a scroll-driven 3D story in a
  dark studio, after studying AWSMD, Halo Lab, Flying Bisons and Shape. Basic
  shapes replaced by detailed hand-built models (aluminium laptop with live
  screen and backlit keys, mirrorless camera with lathe-turned lens and coated
  glass, mirror ball with ~1,400 tiles and volumetric spotlights), studio HDRI,
  bloom, reflective floor, Lenis smooth scroll, Instrument Serif accents, dark
  header over the studio. Division pages show the same models (drag to rotate).
  Drop-in .glb support for Blender models. 3D model tests via the R3F test
  renderer (19 frontend tests). Still not checked in a real browser (none
  available in that session); framing was checked numerically.

- **2026-12-19 (round 3)**: Events dropped; repositioned as a digital agency
  (Tech + Media) in content, nav, pages, assistant prompt and tests. New hero:
  glass block and lens in a dark studio refracting giant serif words, studio
  softbox lighting, words-rise headline. Landing page redesigned: two-row
  marquee, scroll-lit statement, big division cards with still renders,
  "Better together" with combos, wide featured work, big-numeral steps,
  closing CTA "Let's make something people stop for". Checked in headless
  Chromium (SwiftShader) at 1440x900 and 390x844. Tests: 17 frontend, 21 backend.

- **2026-12-19 (round 4)**: UX pass: home is a section-based one-pager with
  section nav, active-section highlight, `/#section` deep links, skip intro,
  short booking button on phones, focus moves to new content on page change.
  Visual direction switched to "dusk glass" (glassmorphism, lavender/peach)
  with a 3D portal hero, after a reference reel the owner liked. Tests: 18
  frontend, 21 backend.

- **2026-12-19**: Pull request #1 (rounds 3 and 4) merged into main. Docs
  tidied to match: Tech and Media only, dusk glass look, portal hero.

- **2026-12-19 (round 5)**: Polish pass against a 17-point checklist: share
  image + Open Graph/Twitter tags, no text under 13px, eased (scrim) gradients
  on all overlays, shadows tinted indigo (`--shadow`), slashed zeros, hanging
  quote helper (`.hang`), "Free and no obligation" line under the hero button,
  hero button and link on one line on phones, darker phone hero shade, 3D drops
  quality then resolution to stay above 30 fps. Audit script found no sideways
  scroll on any page at 360px.

- **2026-12-19 (round 6)**: 20-rule polish pass, measured in the browser:
  exactly five font sizes per screen, grays all cool, palette status colours,
  eased stops on every gradient (radial glows and canvas glows too), still
  image under the 3D with a cross-fade (no flash), stills re-rendered in the
  new colours, focus ring kept on inputs, row highlights that extend past the
  text, page heroes and label dots on one left edge, nothing wider than the
  screen at 320px.

- **2026-12-30 (KODE redesign foundation)**: working KODE name, monochrome mark, Manrope, Cinematic Ember tokens and solid base surfaces. Existing 3D and navigation retained. Build and visual checks pending local dependency install.

- **2026-12-30 (KODE phase 2A)**: redesigned home hero and navigation with an editorial headline, minimal navigation, direct CTAs, and no placeholder proof or repeated process card. Portal scene and camera unchanged. Static layout remains readable. No new dependencies; local build and browser checks pending.

- **2026-12-30 (KODE phase 2B.1)**: branded, non-modal hero readiness loader using the actual scene frame signal. No fake progress or minimum delay. Eight-second fallback, manual opt-out, scene-error fallback, and no WebGL/reduced-motion bypass. First frames run before any offscreen pause; scroll progress matches the actual sticky height. Existing sunset and camera rig retained. Local runtime check pending.

- **2026-12-30 (KODE entrance revision)**: replaced the small readiness card with an opaque, hero-sized brand curtain. Three-piece logo assembly, centered wordmark, restrained ember highlight and upward reveal. Minimum entrance 600ms, only at top-level home; skip/scroll bypass and eight-second fallback retained. Header remains reachable. Local visual check pending.

- **2026-12-30 (KODE kinetic mark)**: CSS-only logo tilt, pointer parallax and separated mark pieces on hover/press. No additional dependency, no new wait on production. Local-only `?intro-preview=1` holds the brand entrance for five seconds for art-direction testing.

- **2026-12-30 (mechanical K loop)**: the three pieces open, rotate independently during a slight perspective orbit and reform into the original mark. The first complete loop takes 1 second to settle; a 1100ms entrance minimum permits a complete reveal on fast loads. Remaining cycles pause on exit, pointer feedback remains independent. No new packages. Dev-only preview and the eight-second fallback retained.

- **2026-12-30 (Monolith prototype)**: original Blender-authored, three-piece K architecture, embedded texture and matching still; separately lazy-loaded R3F scene with linked slab opening and camera fly-through. Opt in via `/?scene=monolith`; the sunset remains default. No additional runtime dependencies. Compare framing, lighting, first-load reliability and FPS before switching.

- **2026-12-30 (Monolith approved)**: owner confirmed the Monolith works well on their website. Switched it to the default home hero; the original sunset stays at `/?scene=portal`. No scene, camera, asset or dependency changes.

- **2026-12-30 (Monolith responsiveness)**: real readiness no longer dismisses on an early scroll, short 650ms minimum entrance, GLB preloaded with the lazy scene, demand rendering driven by Hero's progress update, direct camera/slab synchronization (no duplicate damping), fixed lower DPR and shadow size, smaller environment capture and shadow refresh only on slab movement. Original portal remains unchanged. Cold load and visual comparison pending on owner's PC.

## Next goals (website)

1. Redesign the homepage content that follows the hero: services, dedicated industries, verified proof and selected work.
2. Check every page in a real browser (desktop and phone): the Monolith hero's
   camera walk, text readability over the 3D, and frame rate on low-end Android.
3. Model signature props in Blender (for example the glass block and lens, or
   new ones), export as .glb and swap them in via `Replaceable.tsx`.
4. Real portfolio: case-study pages for tech projects (problem, solution, result).
5. Admin dashboard page (React) on top of the existing admin API.
6. Email notifications for new enquiries (SMTP or a provider) in `notifier.py`.
7. Assistant: add embeddings-based retrieval, conversation logging with consent,
   and an evaluation set of real visitor questions. Optionally move the pipeline
   to LangGraph (understand -> retrieve -> respond is already split into steps).
8. Move to Postgres with Alembic migrations before going live.
9. SEO: pre-render pages (or move to a framework with SSR), sitemap, OG image.
10. Analytics and a cookie-free visitor counter.
11. Deploy (frontend static host + backend container), only after the owner approves.

### KODE phase 3A — Monolith story
- Three HTML chapters share the exact camera progress: Technology (26–50%), Media (50–74%), Work (74–100%). These consume existing division services and real non-placeholder portfolio items. No fabricated work or metrics.
- The pinned duration is 325 viewport heights in percent (320 on mobile) to allow the content to be read; skip navigation remains available, and static/reduced-motion/portal alternatives keep their previous layout.
- No new GLB, library, texture, or second render loop. The optional work cover is lazy-loaded only when that chapter appears. Test the timing, camera composition and readability on the owner's desktop and mobile before further art direction.

### KODE phase 3B — spatial prototype (opt-in)
- Compare `/?experience=spatial` to the current default `/`. The original portal preview is also retained.
- A longer reversible scroll timeline maps to the approved path, with stationary viewing ranges for Technology, Media and Work. Station navigation jumps to each viewing range without trapping the scroll.
- Three world-space planes are projected through the actual camera into ordinary interactive HTML. No extra canvas, GLB, textures, 3D text font assets or continuous frame loop; desktop uses the projective matrix, narrow and short viewports use a readable bottom exhibit.
- Service buttons reveal actual service summaries. Work uses real, non-placeholder projects; if none exist the existing KODE studio experiment is labeled as such, not presented as client work.
- This is a prototype: validate projected framing, legibility, chapter movement, scroll behavior and cold-load performance locally before making it default.

### KODE phase 3B approved — spatial experience default
- Owner approved the spatial prototype locally. The root homepage now defaults to the spatial experience; `/?experience=spatial` remains compatible, `/?experience=classic` shows Phase 3A, and `/?scene=portal` retains the old sunset.
- This change only switches the default. It does not alter camera timing, projection, assets, rendering, loader, or service interactions.

### KODE phase 3B refinement — continuous camera and chapter progress
- Camera moves throughout every forward scroll, gently drifting near the exhibit instead of holding. Monotone cubic interpolation preserves exact navigation target frames, continuous velocity, reverse scroll and the original camera route.
- The projected exhibit border and persistent chapter-navigation rails indicate actual scroll distance through the chapter. No timer or automatic movement when the visitor is idle.
- Real work is showcased only when verified non-placeholder items exist. Otherwise the final exhibit is a contact invitation, not the KODE website presented as a client project.

### KODE phase 4A — Healthcare industry
- First industry section immediately follows the Monolith. Warm paper surfaces contrast the dark opening; Industries navigation and the Monolith skip link target the new section.
- A working, explicitly labeled fictional outpatient workflow concept has three selectable stages: patient intake, appointment scheduling and care coordination. Demo actions change component-local state only; nothing is sent or persisted, no fabricated project metrics or real clinical data.
- Desktop has an editorial split and two-column explorer; phones stack the workflow and demo. Remaining industries are deferred until this treatment is approved.

### KODE phase 4B — industry landing-page architecture
- `frontend/src/lib/industries.ts` is the registry shared by the router, Vite static-route copying, homepage navigator, industry pages and footer. Routes: Healthcare, Fintech, AI & SaaS, Enterprise and E-commerce under `/industries/... `. Index-file and trailing-slash deep links work in path mode; the existing hash mode also works.
- The homepage no longer contains the full Healthcare demo. It has a compact, keyboard/mouse-accessible industry index with direct links; the original healthcare concept now lives on its own landing page.
- Additional fictional concepts are stateful: payment matching, predefined support triage, equipment handover and order fulfilment. They do not access a backend or claim real results. Each landing page has its own title, capabilities, related industries and an industry-prefilled contact link.
- Architecture first; sector art direction, real case studies, SEO pre-rendering and final visual audit remain pending.

### KODE phase 4C — industry motion and editorial landing-page content
- The hover navigator uses a persistent panel with mounted, inert/aria-hidden inactive layers. CSS crossfades the content, not the panel, and grid stacking keeps the dimensions stable. Reduced motion switches instantly.
- Every industry receives an original sector-specific visual product concept (HTML/CSS), a split editorial hero, three practical solution directions and proposed deliverables, plus a direct jump to the existing interactive demo. No client work, performance promises, live systems or fabricated case studies are implied.
- The remaining art direction can be refined using owner-provided screenshots, photographs and authentic case studies later.
