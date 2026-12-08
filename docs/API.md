# HabitatX REST API Documentation

Base URL: `http://localhost:5000/api/v1`

All protected routes require `Authorization: Bearer <jwt_token>`.
Response envelope:
```json
{
  "success": true,
  "message": "...",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 1 }
}
```

## Authentication (`/auth`)
- `POST /auth/register` — Register user (`name`, `email`, `password`, optional `organization`)
- `POST /auth/login` — Authenticate and receive JWT
- `GET /auth/me` — Get authenticated user profile
- `PUT /auth/profile` — Update user profile and editor preferences
- `POST /auth/logout` — Logout notification

## Dashboard (`/dashboard`)
- `GET /dashboard/overview` — Real MongoDB counts (`totalDesigns`, `activeMissions`, `averageScore`, `totalCrewCapacity`, `designsRequiringAttention`)
- `GET /dashboard/analytics` — Score distribution, space utilization, mission durations, zone allocation, recent activity, recent alerts
- `GET /dashboard/recent-projects?page=1&limit=10` — Paginated habitat layouts

## Missions (`/missions`)
- `POST /missions` — Create mission & auto-generate initial habitat layout
- `GET /missions` — List user's missions
- `GET /missions/:id` — Get mission by ID (owner only)
- `PUT /missions/:id` — Update mission & recalculate floor area / internal & usable volume
- `DELETE /missions/:id` — Delete mission and linked layouts

## Habitat Layouts (`/layouts`)
- `POST /layouts` — Create layout under a mission
- `GET /layouts` — List user's layouts
- `GET /layouts/:id` — Get layout populated with mission
- `PUT /layouts/:id` — Save zones, connections, settings, and recomputed areas/volumes
- `DELETE /layouts/:id` — Delete layout
- `POST /layouts/:id/duplicate` — Duplicate layout
- `POST /layouts/:id/versions` — Create version snapshot

## Validation & Scoring (`/validation`, `/scoring`)
- `POST /validation/:layoutId/run` — Execute deterministic 7-rule validation + Dijkstra evacuation + weighted score
- `GET /validation/:layoutId` — Latest validation record
- `GET /validation/:layoutId/history` — Historical validation runs
- `POST /scoring/:layoutId/calculate` — Recompute weighted score
- `GET /scoring/:layoutId` — Score breakdown and history

## Optimization & AI Assistant (`/optimization`, `/assistant`)
- `POST /optimization/:layoutId/analyze` — Analyze candidate optimizations
- `POST /optimization/:layoutId/suggestions` — Suggestion Mode (before/after score without mutating DB)
- `POST /optimization/:layoutId/apply` — Apply optimization (saves version snapshot first)
- `GET /assistant/status` — Configured LLM provider (`groq`, `openai`, or `deterministic-local`)
- `POST /assistant/chat` — Structured-context Q&A and NL command proposal (`en`, `hi`, `mr`)
- `POST /assistant/execute` — Validate and apply confirmed AI actions (`confirmed: true` required)

## 3D Visualization, Simulations, Evacuation, Resources, Comparisons, Reports
- `GET /visualization/:layoutId` — 3D hull, zone partitions, equipment metadata, and 3D egress routes
- `GET /visualization/:layoutId/structure` — Exterior walls, partitions, exits, and structural summary
- `GET /visualization/:layoutId/layers` — Validation warnings, crew movement, and environmental/resource network layers
- `GET /visualization/:layoutId/measurements` — Real-world metric dimensions and corridor clearance checks
- `GET /validation/:layoutId/latest` — Latest persisted validation result
- `POST /simulations/:layoutId/crew-movement` — Shortest-path crew movement routes and corridor load
- `POST /simulations/:layoutId/evacuation` — Graph evacuation simulation with optional `disabledExitIds`
- `POST /simulations/:layoutId/environment` — ECLSS airflow, resource dependency network, and failure propagation
- `POST /evacuation/:layoutId/simulate` — Graph evacuation analysis with optional `disabledExitIds`
- `POST /resources/calculate` — Gross vs. net resupply calculation with editable assumptions
- `GET /resources/mission/:missionId` — Mission-specific resource plan
- `POST /comparisons` / `GET /comparisons` / `GET /comparisons/:id` / `DELETE /comparisons/:id`
- `POST /reports/generate` — Generate and persist report snapshot
- `GET /reports` / `GET /reports/:id` / `GET /reports/:id/download?format=pdf|csv|json`
