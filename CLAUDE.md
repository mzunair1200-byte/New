# CLAUDE.md

Working notes for anyone (a person or Claude) changing this repository. Read this
first, and **update the progress log and next goals at the end of every session**.

## What this is

The public website for a company with three divisions: **Tech** (websites, apps,
AI integration, automation), **Media** (photo, video, editing) and **Events**
(decor, planning, event management). Goal of the site: build trust and turn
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
  src/three/HeroScene.tsx    React Three Fiber scene (lazy-loaded, separate chunk)
  src/components/        Header, Footer, Stage (3D + fallback), ChatWidget, Blocks (cards, FAQ, CTA)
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

## Design system ("studio light")

- Grounds: white `#ffffff`, paper `#f3f2ee`, ink bands `#0b0c0f`.
- One colour per division, used for fields, dots and the 3D objects:
  Tech `#3157ff` (cobalt), Media `#ff5b3a` (coral), Events `#f5b400` (saffron).
  Text on saffron is ink, never white.
- Type: Inter Tight (headlines, tight tracking) + Inter (body), self-hosted via Fontsource.
- Shape language: square = Tech, circle/lens = Media, arch/ring = Events.
  Used in the logo, the 3D hero, card art and the fallback illustrations.
- Buttons are pills; cards have 22px radius; sections alternate white / paper / ink.
- All tokens live at the top of `frontend/src/styles/global.css`.

## Conventions

- **Content changes go in `content/company.json`**, never hard-coded in components.
- Unknown values use the marker `__PLACEHOLDER__` (or `nameIsPlaceholder: true`).
  The UI shows them with a dashed yellow outline (`.ph`) so they are easy to spot.
- 3D must stay optional: `Stage` shows an SVG fallback when WebGL is missing,
  motion is reduced, or the scene errors. Rendering pauses off screen.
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

## Next goals (website)

1. Fill in the placeholders above, starting with the name and contact details.
2. Check every page in a real browser (desktop and phone) and tune spacing, the
   3D scene's framing and performance on low-end Android phones.
3. Real portfolio: case-study pages for tech projects (problem, solution, result).
4. Admin dashboard page (React) on top of the existing admin API.
5. Email notifications for new enquiries (SMTP or a provider) in `notifier.py`.
6. Assistant: add embeddings-based retrieval, conversation logging with consent,
   and an evaluation set of real visitor questions. Optionally move the pipeline
   to LangGraph (understand -> retrieve -> respond is already split into steps).
7. Move to Postgres with Alembic migrations before going live.
8. SEO: pre-render pages (or move to a framework with SSR), sitemap, OG image.
9. Analytics and a cookie-free visitor counter.
10. Deploy (frontend static host + backend container), only after the owner approves.
