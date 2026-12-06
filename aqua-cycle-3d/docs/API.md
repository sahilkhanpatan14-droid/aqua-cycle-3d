# Aqua Cycle 3D API

Base URL (local): `http://127.0.0.1:8000/api`

Interactive docs: `/api/docs` · ReDoc: `/api/redoc` · OpenAPI: `/api/openapi.json`

All endpoints are simulation endpoints. There is no sensor ingestion and no
physical control surface. Post-treatment values are model outputs.

## Authentication

Registration and login return a JWT:

```json
{ "access_token": "...", "token_type": "bearer", "user": { "id": 1, "email": "...", "full_name": "..." } }
```

Send it on every protected request:

```
Authorization: Bearer <token>
```

Tokens expire after 7 days by default. `POST /auth/logout` acknowledges the
request; the client discards the token. Passwords are hashed with
PBKDF2-HMAC-SHA256 and are never returned.

Requests are scoped to the authenticated user. Accessing another user's sample or
session returns `404`.

## Errors

| Status | Meaning |
| --- | --- |
| 400 | Invalid state transition or business rule |
| 401 | Missing, invalid or expired token / bad credentials |
| 404 | Resource not found for this user |
| 409 | Duplicate account or conflicting record |
| 422 | Validation error, flattened to `{"detail": "field: message"}` |
| 500 | Unexpected server error (logged, generic message returned) |

## Platform

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | no | Status, version, mode and database health |
| GET | `/` (root, outside `/api`) | no | Service banner and docs links |

## Auth

| Method | Path | Auth | Body / notes |
| --- | --- | --- | --- |
| POST | `/auth/register` | no | `{ email, full_name, password }` (password ≥ 8 chars) |
| POST | `/auth/login` | no | `{ email, password }` |
| GET | `/auth/me` | yes | Current user |
| POST | `/auth/logout` | yes | Acknowledges logout |

## Samples (`greywater_collections`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/samples` | yes | List samples; filters: `source`, `is_demo`, `search` |
| POST | `/samples` | yes | Register a measured sample |
| POST | `/samples/demo` | yes | Generate a labelled demo sample (`?source=`) |
| GET | `/samples/{id}` | yes | Sample with measured readings and session count |
| PATCH | `/samples/{id}` | yes | Edit source, volume, pH, TDS, turbidity, date, notes |
| DELETE | `/samples/{id}` | yes | Delete sample, its sessions and dependent records |
| GET | `/samples/compare?ids=1,2,3` | yes | Side-by-side comparison (2–4 samples) |

Create payload:

```json
{
  "source": "Kitchen",
  "volume_l": 48.5,
  "ph": 6.4,
  "tds_ppm": 780,
  "turbidity_ntu": 240,
  "collected_at": "2026-12-05T18:30:00",
  "notes": "First draw after dinner"
}
```

Validation: pH 0–14, TDS 0–5000 ppm, turbidity 0–4000 NTU, volume 0.5–5000 L,
source in `Bathroom | Wash basin | Laundry | Kitchen`. A sample that already has
sessions cannot be edited or deleted (delete the sessions first).

## Simulations (`treatment_sessions`, `treatment_stages`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/simulations` | yes | List sessions; filters: `status`, `decision`, `sample_id` |
| POST | `/simulations` | yes | Start a session from a sample: `{ "sample_id": 1 }` |
| GET | `/simulations/{id}` | yes | Session, stages, initial and simulated readings, decision |
| PATCH | `/simulations/{id}/progress` | yes | `{ status, progress, current_stage }` — playback only, never changes quality |
| POST | `/simulations/{id}/decision` | yes | Re-evaluate rules with `{ "soil_moisture_pct": 45 }` |
| GET | `/simulations/{id}/report` | yes | PDF report (`application/pdf`, attachment) |
| DELETE | `/simulations/{id}` | yes | Delete session and dependent stages/readings/irrigation |

Session payload highlights:

```json
{
  "session_code": "TS-2026-0001",
  "status": "completed",
  "progress": 100,
  "initial": { "is_measured": true, "ph": 6.4, "tds_ppm": 780, "turbidity_ntu": 240, "volume_l": 48.5 },
  "final": { "is_measured": false, "label": "Simulated post-treatment result", "ph": 6.56, "tds_ppm": 581, "turbidity_ntu": 24.4, "volume_l": 45.7 },
  "decision": "further_treatment",
  "decision_detail": { "reasons": [], "passed": [], "failed": [], "warnings": [], "next_action": "..." },
  "stages": [{ "stage_key": "screening", "name": "Screening & Grease Trap", "order": 2, "before": {}, "after": {}, "detail": "..." }]
}
```

The simulation is computed deterministically when the session is created and is
stored immediately. `PATCH /progress` only records playback position so the 3D
interface can pause/resume; quality values are immutable model outputs.

## Irrigation (`irrigation_records`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/irrigation/defaults` | yes | Default soil, area, root depth, efficiency and thresholds |
| POST | `/irrigation/simulate` | yes | Calculate and record one irrigation event |
| GET | `/irrigation/records` | yes | Irrigation history for the user |
| DELETE | `/irrigation/session/{session_id}` | yes | Remove the session's irrigation record (reset) |

Simulate payload:

```json
{
  "session_id": 1,
  "soil_moisture_pct": 45,
  "target_moisture_pct": 75,
  "area_m2": 12,
  "root_depth_mm": 300,
  "efficiency": 0.9
}
```

Response: `requirement_l`, `available_l`, `applied_l`, `status`
(`permitted | partial | insufficient | postponed | blocked`), coverage percent and
modelled run time. Only one event is allowed per session.

## Analytics (`environmental_analytics`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/analytics/summary` | yes | Totals and rates (collected, processed, reused, diverted, saved) |
| GET | `/analytics/trends?days=30` | yes | Daily series (1–365 days) |
| GET | `/analytics/monthly?months=6` | yes | Monthly totals (1–24 months) |

Aggregates are rebuilt idempotently from source records, so deleting a session
corrects the totals. `freshwater_saved_l` counts **applied** irrigation water only,
never merely approved water.

## Criteria and configuration

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/config/public` | no | Model version, assumptions, default criteria, sources |
| GET | `/config` | yes | User's effective criteria and defaults |
| PUT | `/config/criteria` | yes | Persist custom thresholds for this user |
| DELETE | `/config/criteria` | yes | Reset to the model defaults |

Criteria payload:

```json
{
  "ph_min": 6.5,
  "ph_max": 8.4,
  "tds_preferred_max": 500,
  "tds_hard_max": 1200,
  "turbidity_preferred_max": 30,
  "turbidity_hard_max": 100,
  "postpone_above_moisture": 65,
  "min_reuse_volume_l": 5
}
```

Hard-limit failures produce `diversion`; preferred-limit failures produce
`further_treatment`; a passing result above the moisture threshold produces
`postponed`.

## Request examples

```bash
# Register
curl -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","full_name":"Your Name","password":"a-strong-password"}'

# Create a sample
curl -X POST http://127.0.0.1:8000/api/samples \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"source":"Bathroom","volume_l":140,"ph":7.1,"tds_ppm":210,"turbidity_ntu":12}'

# Start the simulation
curl -X POST http://127.0.0.1:8000/api/simulations \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"sample_id":1}'
```
