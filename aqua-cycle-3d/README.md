# Aqua Cycle 3D

**Smart greywater treatment simulation and irrigation management system.**

An interactive, full-stack environmental engineering platform. You register a real
greywater sample with your own measured pH, TDS, turbidity and volume, then follow
that sample through a modelled eight-stage treatment plant in 3D and a rule-based
irrigation decision engine.

> **Simulation only.** Aqua Cycle 3D does not treat physical water, does not read
> sensors and does not perform laboratory validation. Initial values are entered by
> the user; every post-treatment number is a deterministic model output and is
> labelled as simulated throughout the interface, the API and the PDF reports.

---

## Why this project

Household greywater — from bathrooms, wash basins, laundry and kitchens — is a
large, recurring water stream that usually goes straight to the drain. Reusing it
for irrigation needs more than optimism: the water has to be characterised,
treated to a defined standard, evaluated against criteria, and only then applied.
Aqua Cycle 3D makes that chain explicit and inspectable.

## Core workflow (sample-first)

```
COLLECT SAMPLE -> MEASURE WATER QUALITY -> REGISTER SAMPLE -> SELECT SAMPLE
-> START 3D SIMULATION -> ANALYSE RESULTS -> IRRIGATION DECISION -> GENERATE REPORT
```

The default path **requires** a measured sample. A separate **demo mode** can
generate representative samples for evaluation; demo records are flagged in the
database (`is_demo`) and in the interface. The application never silently replaces
measured values with generated ones.

Measured and simulated datasets are stored separately and never overwrite each
other:

| Dataset | Stored in | Meaning |
| --- | --- | --- |
| Initial measured | `greywater_collections`, `water_quality_readings` (`kind = initial_measured`) | Values you entered from your own instruments |
| Simulated final | `treatment_sessions`, `water_quality_readings` (`kind = simulated_final`) | Model output after the eight stages |
| Simulated per stage | `treatment_stages` | Intermediate model output and the applied removal percentages |

## Features

- **3D experience** — particle water environment with pointer parallax and click
  ripples on empty background, rotating Earth, interactive eight-vessel treatment
  plant, animated drip-irrigation garden.
- **Sample management** — register, edit, delete, compare and select samples; input
  validation; source-specific typical ranges shown for illustration only.
- **Treatment simulator** — start/pause/resume/reset playback connected to the
  backend session, clickable stages with before/after readings, stage-by-stage
  quality trace and a completion summary.
- **Quality analysis** — measured vs simulated gauges, stage charts, configurable
  irrigation suitability criteria.
- **Decision engine** — `permitted`, `further_treatment`, `diversion` and
  `postponed` states with passed/failed parameters, reasons and next action.
- **Irrigation simulator** — root-zone deficit calculation, adjustable soil
  moisture, area, root depth and efficiency; applies only what is available and
  records the event.
- **Analytics** — collected, processed, reused, diverted and freshwater-saved
  totals; daily/monthly trends; treatment performance; PDF session reports.
- **History** — every session with quality, decision and volume; detail view and
  confirmed deletion.
- **Auth** — registration, login, JWT bearer tokens, PBKDF2-HMAC-SHA256 password
  hashing, per-user data isolation on every query.
- **Responsive and accessible** — mobile layouts, reduced-motion support, WebGL
  fallbacks and an error boundary around every 3D scene.

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React 18, Vite 5, Tailwind CSS 3, Three.js, React Three Fiber, Drei, Framer Motion, Recharts, Lucide |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic v2, PyJWT, ReportLab |
| Database | SQLite by default; any SQLAlchemy URL (PostgreSQL on Render) |
| Tests | pytest + httpx (backend) |

## Project structure

```
.
├── backend
│   ├── app
│   │   ├── main.py                 # FastAPI app, CORS, logging, error handlers
│   │   ├── config.py               # settings from environment
│   │   ├── database.py             # engine, session factory, schema bootstrap
│   │   ├── models.py               # users, collections, readings, sessions, stages, irrigation, analytics
│   │   ├── schemas.py              # Pydantic request/response models
│   │   ├── serializers.py          # ORM -> API payloads
│   │   ├── security.py             # PBKDF2 hashing + JWT
│   │   ├── deps.py                 # current-user dependency
│   │   ├── routers/                # auth, samples, simulations, irrigation, analytics, config
│   │   ├── services/               # analytics rebuild, PDF report builder, demo generator
│   │   └── simulation/
│   │       ├── treatment.py        # deterministic stage engine
│   │       ├── decision.py         # rule-based decision engine
│   │       ├── irrigation.py       # root-zone deficit model
│   │       └── treatment_assumptions.json   # editable assumptions and thresholds
│   └── tests/                      # pytest suite
├── frontend
│   ├── src
│   │   ├── pages/                  # landing, auth, dashboard, samples, treatment, quality, decision, irrigation, analytics, history, about
│   │   ├── components/             # layout, gauges, charts, modals, nav, footer
│   │   ├── three/                  # background, globe, plant, garden, orb, lazy loader, error boundary
│   │   └── lib/                    # API client, formatting, hooks
│   └── vercel.json
├── docs
│   ├── API.md
│   └── DEPLOYMENT.md
├── render.yaml
└── README.md
```

## Local development

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # optional; defaults work locally
uvicorn app.main:app --reload --port 8000
```

- API: <http://127.0.0.1:8000/api>
- Swagger UI: <http://127.0.0.1:8000/api/docs>
- Health: <http://127.0.0.1:8000/api/health>

SQLite is created automatically at `backend/data/aqua_cycle.db`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

- App: <http://127.0.0.1:5173>

`VITE_API_URL` must point at the backend origin **without** `/api`
(for example `http://127.0.0.1:8000`). The API client appends `/api`.

### 3. Production build

```bash
cd frontend
npm run build
npm run preview       # http://127.0.0.1:4173
```

## Treatment model

The engine lives in `backend/app/simulation/treatment.py` and reads
`treatment_assumptions.json` (version `1.0.0`). Each stage applies a documented
removal fraction or additive adjustment to the previous stage's output; there is no
randomness, so the same sample always produces the same result.

Stages: collection and equalisation, screening and grease trap, sedimentation,
sand filtration, activated carbon, UV disinfection, quality monitoring, final
storage.

Key assumptions (editable in the JSON file):

- Turbidity removal per stage: screening 8 %, sedimentation 45 %, sand 65 %,
  carbon 35 %, UV 5 %; a small volume loss is applied at each stage.
- TDS removal: screening 3 %, sedimentation 2 %, sand 4 %, carbon 20 %, UV 0 %.
- pH is pulled toward a neutral model value with a small per-stage weight.
- UV dose is 40 mJ/cm² with a D90 of 10 mJ/cm² and a maximum of 4 log reduction,
  attenuated by the incoming turbidity. This is a *calculated* log-reduction, not
  a pathogen measurement.
- Final turbidity is floored at 0.5 NTU to avoid claiming physically implausible
  clarity.

Decision thresholds are also configurable per user (`PUT /api/config/criteria`)
and default to pH 6.5–8.4, TDS preferred ≤ 500 ppm (hard limit 1200 ppm),
turbidity preferred ≤ 30 NTU, postponement when soil moisture is above 65 %, and a
minimum reuse volume of 5 L. The engine returns `permitted`,
`further_treatment`, `diversion` or `postponed`, plus the reasons, passed and
failed parameters.

Irrigation uses a root-zone deficit:

```
net_requirement_l = (target_moisture - soil_moisture) * root_depth_mm * area_m2 / efficiency
applied_l = min(net_requirement_l, available_treated_volume_l)
```

## API

Full endpoint reference: [docs/API.md](docs/API.md). Interactive documentation is
served at `/api/docs`.

The response shapes separate measured and simulated values explicitly, for example:

```json
{
  "initial": { "is_measured": true, "ph": 6.4, "tds_ppm": 780, "turbidity_ntu": 240 },
  "final": { "is_measured": false, "label": "Simulated post-treatment result", "ph": 6.56, "tds_ppm": 581, "turbidity_ntu": 24.4 }
}
```

Errors use `{"detail": "message"}`, with a flattened validation message for 422
responses.

## Database

Seven tables with foreign keys and cascading deletes:

`users`, `greywater_collections`, `water_quality_readings`, `treatment_sessions`,
`treatment_stages`, `irrigation_records`, `environmental_analytics`.

Every user-owned row carries `user_id`; routers filter by the authenticated user
before reading or mutating. Tables are created on startup via SQLAlchemy metadata
(`init_db`), which keeps deployment simple for this project. For long-lived
production use, introduce Alembic migrations before changing the schema.

## Tests

```bash
cd backend
.venv/Scripts/python.exe -m pytest        # Windows
# or: .venv/bin/python -m pytest
```

The suite covers deterministic treatment, stage-to-stage continuity, every
decision branch, irrigation arithmetic, authentication and ownership isolation,
the full sample-to-report workflow, PDF generation (`%PDF` magic bytes), analytics
idempotency, criteria persistence and the demo generator.

## Configuration and security

- `SECRET_KEY` must be replaced in production; the app logs a warning if the
  insecure development default is used with `ENVIRONMENT=production`.
- Passwords are hashed with PBKDF2-HMAC-SHA256 (600 000 iterations, per-user salt)
  and never stored or returned in plaintext.
- JWTs are bearer tokens with a seven-day lifetime; `POST /api/auth/logout` is a
  client-side token discard endpoint.
- `.env`, `.env.local`, the SQLite database and virtual environments are ignored by
  git. Never commit real credentials.
- CORS origins are an explicit comma-separated allow-list (`CORS_ORIGINS`).

## Deployment

`render.yaml` provisions the FastAPI service and a PostgreSQL database; `frontend/vercel.json`
configures the Vite SPA on Vercel. Step-by-step instructions, including the exact
environment variables and post-deploy checks, are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Deployment and pushing to GitHub require account authorization, so they are not
performed by the repository itself. No live URL is claimed here.

## Known limitations

- The model is a screening tool: pH, TDS and turbidity do not establish
  microbiological safety, and the UV log-reduction is calculated, not measured.
- Treatment efficiencies are literature-informed assumptions, not values derived
  from experiments performed for this project.
- The irrigation model is a simple root-zone deficit; it does not model soil type,
  infiltration, evapotranspiration or crop-specific tolerance.
- SQLite is used by default for local development; Render deployment uses the
  PostgreSQL database declared in `render.yaml`.
- Charts and 3D scenes are visualisations of model data, not instrumentation.

## License

Created as an Environmental Science + Computer Science project. Add a license of
your choice before publishing publicly.
