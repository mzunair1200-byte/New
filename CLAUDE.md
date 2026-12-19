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
    StoryScene.tsx       Scroll-driven landing scene (camera stops, object animations, giant refracted words)
    FocusScene.tsx       One object on a division page (drag to rotate on desktop)
    Glass.tsx            Glass material (transmission) + Lightformer "photo studio" lighting
    Backdrop.tsx         Giant 3D serif words, soft glows, dust
    Effects.tsx, quality.ts  Bloom/vignette, high/low quality tiers
  src/components/        Header, Footer, Story (pinned scroll story), Stage (division 3D + fallback), ChatWidget, Blocks
  src/pages/             Home, Division (tech/media/events), Work, Packages, About, Contact, NotFound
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

## Design system ("midnight studio" + light pages)

- The home page opens in a dark 3D studio (`#07080b`) and then hands over to
  light sections: white `#ffffff`, paper `#f3f2ee`, ink bands `#0b0c0f`.
  Inspired by the dark, cinematic heroes of agency sites (realistic objects,
  studio light, bloom) and the clean editorial type of others.
- One colour per side, used for dots, accents, lights and the 3D glows:
  Tech `#3157ff` (cobalt), Media `#ff5b3a` (coral).
- Type: Inter Tight (headlines, tight tracking) + Inter (body) + Instrument
  Serif italic for one or two accent words per headline (`<span className="serif">`).
- Shape language: square = Tech, circle/lens = Media; the logo overlaps them.
- Headlines: two-tone (grey lead-in + ink point, `.two-tone`), buttons are
  pills with a round arrow chip, hero headline words rise in on load.
- All tokens live at the top of `frontend/src/styles/global.css`.

## 3D (how it works)

- **Objects**: a glass block with 27 glowing data cubes (Tech) and a camera
  lens with a warm light behind it (Media), built in code. Realism comes from
  refraction (drei `MeshTransmissionMaterial` on "high", physical transmission
  on "low") and Lightformer softboxes, not from downloaded files.
- **Giant words** "Tech" and "Media" are real 3D text (Instrument Serif italic,
  `public/fonts/`), so the glass bends them.
- **Scroll story** (`Story.tsx` + `StoryScene.tsx`): a 440vh section with a sticky
  canvas, four chapters (intro, Tech, Media, together). Data cubes snap into a
  grid, the focus ring turns, then the two objects drift together like the logo.
- **Still renders** of the objects (`public/renders/*.webp`) are used on the
  division cards, the "Better together" section, the CTA band, and as the
  no-WebGL fallback. Re-render them if the objects change.
- **Quality tiers** (`quality.ts`): "high" adds bloom/vignette, dust and the
  heavier glass; "low" (phones, weak GPUs) skips them. `PerformanceMonitor` drops to "low".
- **Fallbacks**: no WebGL or reduced motion shows the still renders.
- **Real models**: export from Blender as .glb, compress with gltf-transform
  (meshopt + WebP), put in `public/models/`, register in `Replaceable.tsx`.
  Record the source and licence in `CREDITS.md`.

## Conventions

- **Content changes go in `content/company.json`**, never hard-coded in components.
- Unknown values use the marker `__PLACEHOLDER__` (or `nameIsPlaceholder: true`).
  The UI shows them with a dashed yellow outline (`.ph`) so they are easy to spot.
- 3D must stay optional: `Story` and `Stage` show SVG fallbacks when WebGL is missing,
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

- [ ] Company name (`company.name`, then set `nameIsPlaceholder: false`; also `<title>` in `frontend/index.html`)
- [ ] Business email, WhatsApp number (digits, international format), phone display, city
- [ ] Social links (empty ones stay hidden)
- [ ] Package starting prices (shown as "Price on request" until set)
- [ ] Portfolio: replace the 9 slots in `work` with real projects and images (`frontend/public/work/`)
- [ ] Testimonials (section stays hidden until real quotes with permission are added)
- [ ] About: founding story, team names and photos
- [ ] Domain, social share image (`frontend/public/og.jpg`, 1200x630)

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

## Next goals (website)

1. Fill in the placeholders above, starting with the name and contact details.
2. Check every page in a real browser (desktop and phone): the scroll story's
   camera framing, text readability over the 3D, and frame rate on low-end Android.
3. Model the three hero objects in Blender (laptop, camera, mirror ball or other
   signature props), export as .glb and swap them in via `Replaceable.tsx`.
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
