# Company website

Website for a company with three divisions under one roof:

- **Tech**: websites, web and mobile apps, AI integration, workflow automation
- **Media**: photography, videography, editing and reels
- **Events**: decor, planning and event management

Every page leads to one action: **Book a free consultation**. Visitors can also
ask the company's **AI assistant**, which answers only from the company's own
content and turns interest into a quote request.

> The company name, contact details, prices, team and portfolio are still
> placeholders. See [CLAUDE.md](./CLAUDE.md#open-placeholders) for the list.

## Stack

| Part | Tech |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Three Fiber + drei + postprocessing (scroll-driven 3D story), Lenis smooth scroll |
| Backend | FastAPI, SQLAlchemy 2 (SQLite to start), Pydantic v2 |
| AI assistant | Groq (OpenAI-compatible API, streamed over SSE), TF-IDF retrieval over the site content, offline fallback |
| Tests | Vitest + Testing Library (frontend), pytest (backend), GitHub Actions CI |

## Repository layout

```
content/company.json   Single source of truth for all text, services, packages, FAQ, work
frontend/              React app (pages, components, 3D scene, chat widget)
backend/               FastAPI app (enquiries, admin, assistant), tests, Dockerfile
docker-compose.yml     Runs the API locally in Docker
CLAUDE.md              Project notes: decisions, conventions, progress log, next goals
CREDITS.md             Sources and licences of 3D assets, fonts and libraries
```

## Run it locally

**Backend** (Python 3.11+):

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env                                 # optional: add GROQ_API_KEY, ADMIN_TOKEN
uvicorn app.main:app --reload                        # http://localhost:8000/docs
pytest
```

**Frontend** (Node 20+):

```bash
cd frontend
npm install
cp .env.example .env.local                           # VITE_API_URL=http://localhost:8000
npm run dev                                          # http://localhost:5173
npm test
npm run build                                        # static site in frontend/dist
```

The frontend also runs **without** the backend: the contact form then hands off
to WhatsApp or email, and the assistant answers from the content in the browser.

**Docker** (API only): `docker compose up --build`

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Status, version, assistant mode (`ai` or `fallback`) |
| POST | `/api/enquiries` | Contact form and quote requests (validated, rate limited, honeypot spam filter) |
| POST | `/api/chat` | Assistant reply, streamed as Server-Sent Events |
| GET | `/api/admin/enquiries` | List enquiries, filter by `status` and `service` (bearer token) |
| GET/PATCH | `/api/admin/enquiries/{id}` | Read one, update `status` and `notes` |
| GET | `/api/admin/stats` | Counts by status, service and the last 7 days |

Interactive docs at `/docs` (switched off when `APP_ENV=production`).

## Configuration

All settings are environment variables; see `backend/.env.example` and
`frontend/.env.example`. No secrets are needed to run locally, and none are
committed. The assistant uses Groq only when `GROQ_API_KEY` is set.

## Deploying

Not deployed yet. The frontend builds to static files (Vercel, Netlify,
Cloudflare Pages or GitHub Pages); the backend runs anywhere that runs a Docker
container (Railway, Render, Fly.io, a VPS). Set `CORS_ORIGINS` on the backend
and `VITE_API_URL` on the frontend to point at each other.
