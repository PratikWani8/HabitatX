<div align="center">

<img src="client/public/habitatx.png" alt="HABITATX Logo" width="104" height="104" />

# HabitatX

### Intelligent Space Habitat Layout Creator & 3D Digital Twin Platform

*An aerospace-grade engineering workspace for designing, validating, optimizing, simulating, visualizing in 2D/3D, and comparing habitable space architectures for Lunar, Martian, Orbital, and Deep Space missions.*

[![React](https://img.shields.io/badge/React-18.3-00D9FF?style=flat-square&logo=react&logoColor=050505)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.1-151515?style=flat-square&logo=vite&logoColor=00D9FF)](https://vitejs.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F%20%2B%20Drei-151515?style=flat-square&logo=threedotjs&logoColor=F5F5F5)](https://threejs.org/)
[![Konva](https://img.shields.io/badge/2D%20CAD-React%20Konva-151515?style=flat-square&logoColor=00D9FF)](https://konvajs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express%20API%20v1-151515?style=flat-square&logo=nodedotjs&logoColor=20C997)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-151515?style=flat-square&logo=mongodb&logoColor=20C997)](https://www.mongodb.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose%20Ready-151515?style=flat-square&logo=docker&logoColor=4D9DFF)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-39%20Passing-20C997?style=flat-square&logo=vitest&logoColor=050505)](https://vitest.dev/)

</div>

---

## Table of Contents

1. [Overview & Core Workflow](#overview--core-workflow)
2. [System Architecture](#system-architecture)
3. [Detailed Module Breakdown](#detailed-module-breakdown)
   - [Mission & Hull Geometry Configuration](#1-mission--hull-geometry-configuration)
   - [Interactive 2D CAD Editor & 12-Zone Library](#2-interactive-2d-cad-editor--12-zone-library)
   - [Deterministic Validation & Weighted Scoring Engine](#3-deterministic-validation--weighted-scoring-engine)
   - [Synchronized 3D Digital Twin Viewer](#4-synchronized-3d-digital-twin-viewer)
   - [AI Design Assistant vs. Automatic Constraint Optimizer](#5-ai-design-assistant-vs-automatic-constraint-optimizer)
   - [Evacuation Simulator, Resource Planner, Comparisons & Reports](#6-evacuation-simulator-resource-planner-comparisons--reports)
4. [Application Pages & Keyboard Shortcuts](#application-pages--keyboard-shortcuts)
5. [Technology Stack](#technology-stack)
6. [Project Structure](#project-structure)
7. [Getting Started](#getting-started)
   - [Option A: One-Click Windows Launcher](#option-a--one-click-windows-launcher)
   - [Option B: Manual Local Development](#option-b--manual-local-development)
   - [Option C: Docker Compose Deployment](#option-c--docker-compose-deployment)
8. [Environment Variables](#environment-variables)
9. [Testing & Verification](#testing--verification)
10. [Engineering Assumptions & Scope Disclaimer](#engineering-assumptions--scope-disclaimer)
11. [Future Scope](#future-scope)
12. [Documentation Links](#documentation-links)

---

## Overview & Core Workflow

**HabitatX** is a full-stack space habitat engineering and mission-planning platform built around a dark aerospace CAD aesthetic. Unlike static floor-plan sketchers, HabitatX models every compartment in physical metres ($\text{m}$, $\text{m}^2$, $\text{m}^3$), evaluates designs deterministically against configurable engineering rules, verifies crew emergency egress using graph pathfinding, synchronizes live edits between a **2D React Konva CAD Editor** and a **3D Three.js Digital Twin**, and provides constraint-based optimization alongside a backend-validated AI engineering copilot.

Unlike generic floor-plan drawing tools, HabitatX:
- Stores every compartment in **real-world metric coordinates** ($\text{m}$, $\text{m}^2$, $\text{m}^3$) rather than screen pixels.
- Executes **deterministic spatial, acoustic, accessibility, and graph-evacuation checks** on the Express backend without relying on an LLM for safety decisions.
- Shares a **single source of truth** (`useEditorStore`) between the **2D Konva CAD Editor** and the **3D Three.js Digital Twin**, keeping edits synchronized across 2D, 3D, and MongoDB.
- Separates **AI-assisted natural language suggestions** (Groq `openai/gpt-oss-120b` with backend validation & explicit user confirmation) from the **deterministic constraint-based layout optimizer**.

### Core Workflow

```text
Mission Envelope ─▶ 2D Konva CAD Layout ─▶ 7-Rule Validation & Weighted Scoring
       ▲                                                │
       │                                                ▼
PDF / CSV / JSON Reports ◀─ Trade Comparisons ◀─ 3D Digital Twin & Simulations
                                                        ▲
                                                        │
                                       Constraint Optimizer & AI Copilot
```

<div align="center">
  <img src="assets/habitat.png" alt="HabitatX Workspace Preview" width="100%" />
</div>

---

## System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                         CLIENT (React 18 + Vite + Zustand)                   │
│                                                                              │
│  ┌─────────────────────┐    useEditorStore (SSOT)     ┌───────────────────┐  │
│  │  2D CAD Editor      │ ◀──────────────────────────▶│  3D Digital Twin  │  │
│  │  (React Konva)      │    mapLayoutTo3DScene()      │  (Three.js / R3F) │  │
│  └─────────┬───────────┘                              └─────────┬─────────┘  │
│            │ Axios + JWT Interceptor (/api/v1)                  │            │
└────────────┼────────────────────────────────────────────────────┼────────────┘
             ▼                                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                   SERVER (Node.js + Express + Socket.IO + Zod)               │
│                                                                              │
│  Auth & Ownership Middleware ─▶ Controllers ─▶ Engineering Services:        │
│    • Geometry & Metrics        • Validation (7 Engines)  • Weighted Scoring  │
│    • Dijkstra Evacuation       • Constraint Optimizer    • 3D Scene Builder  │
│    • Crew & Env Simulations    • Resource Calculator     • PDF/CSV/JSON      │
│    • AI Copilot (Groq API + Action Validator + Local Deterministic Fallback) │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │ Mongoose 8
                                        ▼
                       ┌─────────────────────────────────┐
                       │     MongoDB (habitatx DB)       │
                       │  users · missions · validations │
                       │  habitatlayouts · comparisons   │
                       │  reports                        │
                       └─────────────────────────────────┘
```

---

## Detailed Module Breakdown

### 1. Mission & Hull Geometry Configuration
Implemented in [`MissionConfigPage.jsx`](client/src/pages/MissionConfigPage.jsx), [`missionController.js`](server/src/controllers/missionController.js), and [`geometry.js`](server/src/utils/geometry.js):
- **Mission Envelopes**: Destinations include `Low Earth Orbit`, `Moon`, `Mars`, `Deep Space`, and `Custom`, with configurable crew size (`1–100`), max crew capacity (`1–120`), optional crew roles, and mission duration (`1–3650` days).
- **Supported Hull Shapes**:
  - `Rectangular`: $A = L \times W$, $V_{\text{internal}} = L \times W \times H$
  - `Cylindrical` / `Circular`: $A = \pi (D/2)^2$, $V_{\text{internal}} = \pi (D/2)^2 \times H$
  - `Modular` / `Custom`: Multi-segment union of rectangular modules $\sum (w_i \times d_i)$, $V_{\text{internal}} = A \times H$
  - Usable & available volume computed via configurable `usableVolumeFactor` (default `0.85`).
- **Configurable Engineering Thresholds**:
  - Minimum personal living area per crew (`4.5 m²`), required storage capacity (`12 m²`), required emergency exits (`2`), minimum exercise area (`8 m²`), minimum medical bay (`6 m²`), minimum food/galley (`6 m²`), minimum corridor width (`1.2 m`), and acoustic separation distance (`2.0 m`).

---

### 2. Interactive 2D CAD Editor & 12-Zone Library
Implemented in [`HabitatEditorPage.jsx`](client/src/pages/HabitatEditorPage.jsx), [`HabitatCanvas2D.jsx`](client/src/components/editor/HabitatCanvas2D.jsx), [`ZoneLibraryPanel.jsx`](client/src/components/editor/ZoneLibraryPanel.jsx), [`ZonePropertiesPanel.jsx`](client/src/components/editor/ZonePropertiesPanel.jsx), and [`editorStore.js`](client/src/store/editorStore.js):
- **Canvas Controls**: Metric scale (`1 m = 50 px`, configurable `20–120 px`), grid toggle, snap-to-grid (`0.5 m` default), measurement guides, zoom & pan, fit-to-screen, multi-selection (`Shift+Click`), copy/paste, 30-step undo/redo history, live overlap highlighting, animated/dashed evacuation overlay, functional zone connection lines, and 1.5s debounced autosave.
- **12 Functional Zone Types** ([`theme.js`](client/src/constants/theme.js)):

| Zone Type | Default Size | Noise | Capacity | Priority | Color |
|---|---|---|---|---|---|
| `sleeping` (Sleeping Zone) | `3.0m × 2.5m` | `25 dB` | `2` | `high` | `#3B82F6` |
| `exercise` (Exercise Zone) | `3.5m × 3.0m` | `75 dB` | `2` | `medium` | `#F97316` |
| `hygiene` (Hygiene Zone) | `2.2m × 2.0m` | `52 dB` | `1` | `high` | `#14B8A6` |
| `food` (Food & Galley) | `3.5m × 2.5m` | `50 dB` | `4` | `high` | `#22C55E` |
| `work` (Work & Lab Zone) | `4.0m × 3.0m` | `58 dB` | `4` | `high` | `#00D9FF` |
| `medical` (Medical Bay) | `3.0m × 2.5m` | `35 dB` | `2` | `critical` | `#FF4D4D` |
| `storage` (Storage Bay) | `3.0m × 2.0m` | `30 dB` | `0` | `medium` | `#94A3B8` |
| `emergency_exit` (Emergency Exit) | `1.5m × 1.5m` | `20 dB` | `0` | `critical` | `#F5B942` |
| `corridor` (Corridor) | `5.0m × 1.5m` | `40 dB` | `0` | `high` | `#64748B` |
| `airlock` (Airlock) | `2.5m × 2.5m` | `62 dB` | `2` | `critical` | `#38BDF8` |
| `utility` (Utility Room) | `2.5m × 2.0m` | `72 dB` | `0` | `medium` | `#A1A1AA` |
| `life_support` (Life Support / ECLSS) | `3.0m × 2.0m` | `68 dB` | `0` | `critical` | `#10B981` |

---

### 3. Deterministic Validation & Weighted Scoring Engine
Implemented in [`validationService.js`](server/src/services/validation/validationService.js), [`evacuationService.js`](server/src/services/evacuation/evacuationService.js), and [`scoringService.js`](server/src/services/scoring/scoringService.js):

#### Validation Rule Engines
- **Habitat Boundary (`ENG-BND-01`)**: Verifies all rotated zone corners fit inside Rectangular, Cylindrical/Circular, or Modular hull bounds (`critical`).
- **Space Utilization (`ENG-SPC-01..03`)**: Checks total occupied area against floor area, flags low utilization (`< 25%`), and warns on oversized single compartments (`> 45%` of floor).
- **Personal Living Space (`ENG-CREW-01`)**: Verifies total `sleeping` area meets `minPersonalAreaPerCrew × crewSize`.
- **Zone Overlap (`ENG-GEO-01`)**: Computes exact geometric intersection area (`> 0.02 m²`) and flags conflicting zones (`critical`).
- **Noise Separation (`ENG-ACU-01`)**: Evaluates edge-to-edge distance between high-noise zones (`exercise`, `utility`, `life_support`, or `>= 65 dB`) and quiet zones (`sleeping`, `medical`) factoring in `acousticIsolation`.
- **Emergency Exit & Graph Egress (`ENG-EVAC-01..04`)**: Builds an undirected passability graph across zones, corridors, connections, and exits (`<= 0.45m` adjacency, excluding non-passable storage/utility barriers), detects physically obstructed or isolated exits, and runs **Dijkstra shortest-path** from every occupied zone to accessible exits.
- **Corridor Accessibility (`ENG-ACC-01`)**: Checks corridor minimum dimension against `minCorridorWidth`.
- **Zone Adjacency (`ENG-ADJ-01..02`)**: Flags `hygiene` within `0.75m` of `food` and checks `food` proximity to `storage`.
- **Mission Requirements (`ENG-REQ-01..05`)**: Scales storage requirements with mission duration (`1.1x` for `>= 90` days, `1.25x` for `>= 180` days) and validates exercise, medical, food, and hygiene allocations.

#### Weighted Scoring Formula (`0–100`)
$$\text{Overall Score} = 0.20\,S_{\text{space}} + 0.25\,S_{\text{safety}} + 0.20\,S_{\text{separation}} + 0.15\,S_{\text{access}} + 0.10\,S_{\text{comfort}} + 0.10\,S_{\text{mission}}$$

- Critical safety violations (`criticalCount > 0`) trigger an explicit **Critical Safety Violation** banner in the UI so they are never hidden behind a numeric score.

---

### 4. Synchronized 3D Digital Twin Viewer
Implemented in [`Viewer3DPage.jsx`](client/src/pages/Viewer3DPage.jsx), [`HabitatScene3D.jsx`](client/src/components/visualization/HabitatScene3D.jsx), and `client/src/components/visualization/*`:
- **Structural Fidelity**: Renders Rectangular hulls (with structural ribs, viewport windows, ventilation trunk, and cable trays), Cylindrical/Circular curved shells, and Modular multi-hull segments with docking collars.
- **Proportional Interior Equipment**: Procedural 3D furnishings per zone type (sleep pods & lockers, treadmill & ARED rig, trauma/exam bed & diagnostic console, dual-monitor science console & payload rack, galley & dining table, O2/water recovery columns, suitport airlock, and illuminated egress hatches).
- **4 Camera Modes**:
  - **Isometric**: Engineering overview preset.
  - **Orbit**: Free 3D orbit, pan, zoom, reset, and **Focus on Zone**.
  - **Top-Down**: High-elevation flat view with rotation locked.
  - **First-Person**: Human-scale walkthrough (`WASD` / Arrow movement + mouse-look) with exterior hull & interior partition wall collision resolution ([`collision3D.js`](client/src/utils/collision3D.js)), open doorway passage, and configurable eye height (`1.65 m`) and door clearance alerts.
- **Inspection Tools**: Hide roof, toggle N/S/E/W walls, Y-axis section clipping plane, exploded-view slider (`0–100%`), module isolation, transparent hull, X-Ray wireframe, point-to-point 3D distance ruler, quality toggle (`HIGH` / `LOW`), and GPU resource disposal on unmount.
- **11 Engineering Layers & Timeline**: Toggleable overlays for Zone Boundaries, Labels, Furniture, Structure, Emergency Evacuation, Crew Movement, Air Circulation, Thermal Load Index, Radiation Shielding, Resource Networks (O2 / Water / Power), and clickable Warning Beacons, paired with animated timeline playback (`0.5x–4x` speed, scrubber, and event log).
- **3D Exports**: Download current viewport as **PNG** or export the full habitat / selected zone as a binary **`.glb`** file ([`export3D.js`](client/src/utils/export3D.js)).

---

### 5. AI Design Assistant vs. Automatic Constraint Optimizer

| Capability | Engineering Assistant (Chat) | Automatic Constraint Optimizer |
|---|---|---|
| **Implementation** | [`aiAssistantService.js`](server/src/services/ai/aiAssistantService.js) | [`optimizerService.js`](server/src/services/optimization/optimizerService.js) |
| **Engine Type** | **Groq LLM (`openai/gpt-oss-120b`)** + deterministic local fallback | **100% deterministic geometric search** (non-LLM) |
| **Inputs** | Natural-language prompt (`EN`, `HI`, `MR`) + structured mission/zone/validation/score context | Current zones, hull bounds, validation rules, and scoring weights |
| **How It Works** | Answers design questions or proposes ` ```actions ... ``` ` mutations (`MOVE_ZONE`, `RESIZE_ZONE`, `ROTATE_ZONE`, `ADD_ZONE`, `DELETE_ZONE`, `CHANGE_ZONE_PROPERTIES`, `SUGGEST_LAYOUT`) | **Pass 1** fixes out-of-bounds & overlaps; **Pass 2** tests up to 24 conflict-free candidate spots per priority zone across 2 passes, accepting only moves that lower critical issues or raise score |
| **Safety & Persistence** | Backend validates every action (`applyValidatedActions`) and requires explicit **Confirm & Apply** (`confirmed: true`); saves version snapshot before mutating MongoDB | Runs in **Suggestion Mode** first with before/after score comparison; **Apply Mode** saves a `"Pre-optimization backup"` in `versionHistory` |

---

### 6. Evacuation Simulator, Resource Planner, Comparisons & Reports
- **Evacuation Contingency Simulator** ([`ValidationCenterPage.jsx`](client/src/pages/ValidationCenterPage.jsx) & `/api/v1/evacuation/:layoutId/simulate`): Toggle individual exits as simulated-blocked to identify unreachable compartments, alternative exit counts, and single-point bottlenecks.
- **Mission Resource Planner** ([`resourceService.js`](server/src/services/resources/resourceService.js)): Calculates daily and total mission demands for Food, Water, Oxygen, Medical Supplies, Spare Parts, and Waste Containment-explicitly separating **gross consumption** from **net resupply** using configurable water (`85%`) and oxygen (`75%`) recycling efficiencies and reserve margins (`20%`).
- **Layout Trade-Study Comparisons** ([`ComparisonPage.jsx`](client/src/pages/ComparisonPage.jsx)): Compare up to **4 saved layouts** side-by-side with Radar charts, Bar charts, best-category highlights, and persistent trade-study records.
- **Mission Report Exports** ([`ReportsPage.jsx`](client/src/pages/ReportsPage.jsx) & [`reportService.js`](server/src/services/reports/reportService.js)): Generate snapshots containing real geometry, validation logs, evacuation paths, resource budgets, and a 2D floor schematic; download as **PDF** (`pdfkit`), **CSV**, or **JSON**.

---

## Application Pages & Keyboard Shortcuts

### Application Routes
| Route | Page | Purpose |
|---|---|---|
| `/` | `LandingPage` | Aerospace hero with interactive 3D modular station & platform overview |
| `/login`, `/register` | `LoginPage`, `RegisterPage` | JWT authentication & workspace enrollment |
| `/dashboard` | `DashboardPage` | Real MongoDB KPIs, score/utilization/duration/zone charts, alerts & project registry |
| `/missions`, `/missions/new` | `MissionsPage`, `MissionConfigPage` | Mission catalog & parametric hull/requirement wizard |
| `/editor`, `/editor/:layoutId` | `HabitatEditorPage` | Interactive 2D Konva CAD habitat editor |
| `/viewer-3d` | `Viewer3DPage` | Synchronized 3D Digital Twin, FPS walkthrough, layers & simulations |
| `/validation` | `ValidationCenterPage` | Validation checks, weighted scores, Evacuation Simulator & Resource Planner |
| `/assistant` | `AssistantPage` | Multilingual AI Engineering Assistant & Automatic Constraint Optimizer |
| `/comparisons` | `ComparisonPage` | Multi-layout (up to 4) trade-study workspace |
| `/reports` | `ReportsPage` | Mission report generator & PDF/CSV/JSON exporter |
| `/projects` | `ProjectsPage` | Searchable & filterable saved habitat repository |
| `/settings` | `SettingsPage` | Engineer profile, default canvas scale, autosave & AI language defaults |

### 2D Editor Keyboard Shortcuts
- `Ctrl + S` / `Cmd + S` - Save layout to MongoDB
- `Ctrl + Z` / `Cmd + Z` - Undo last layout change
- `Ctrl + Y` / `Ctrl + Shift + Z` - Redo layout change
- `Ctrl + C` / `Ctrl + V` - Copy and paste selected zone(s)
- `R` - Rotate selected zone(s) by `90°`
- `Delete` / `Backspace` - Delete selected zone(s)
- `Shift + Click` - Multi-select zones

### 3D First-Person Controls
- `W` / `A` / `S` / `D` or `Arrow Keys` - Walk inside habitat with wall collision
- `Click + Drag` (or Pointer Lock) - Look around at configured astronaut eye height

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18.3, Vite 6.1, Tailwind CSS v4, Zustand 5, React Router v7, Framer Motion 11, Lucide React |
| **2D / 3D / Charts** | Konva 9 & React Konva 18, Three.js 0.170, React Three Fiber 8, `@react-three/drei` 9, Recharts 2.15, jsPDF |
| **Backend** | Node.js, Express 4.21, Mongoose 8.9, MongoDB, Socket.IO 4.8, JWT, `bcryptjs`, Zod 3.24, Helmet, `express-rate-limit`, PDFKit |
| **AI Integration** | Groq Chat Completions API (`openai/gpt-oss-120b`), OpenAI-compatible fallback, Deterministic Local Copilot |
| **Containerization** | Docker, Docker Compose, Nginx 1.27 Alpine reverse proxy, Mongo 8.0 |
| **Testing** | Vitest 3, Supertest 7, MongoDB Memory Server 10, React Testing Library 16, jsdom 26 |

---

## Project Structure

```text
HabitatX/
├── assets/
│   └── habitat.png                 # Workspace preview banner
├── client/                         # React + Vite + Konva + Three.js frontend
│   ├── public/habitatx.png         # Official HabitatX emblem & favicon
│   ├── Dockerfile                  # Multi-stage Node builder -> Nginx runtime
│   ├── nginx.conf                  # SPA fallback + /api/ & /socket.io/ reverse proxy
│   └── src/
│       ├── components/
│       │   ├── common/             # BrandLogo, ProtectedRoute, StatusBadge
│       │   ├── editor/             # ZoneLibraryPanel, HabitatCanvas2D, ZonePropertiesPanel
│       │   └── visualization/      # HeroHabitat3D, HabitatScene3D, HabitatStructure, HabitatModules,
│       │                           # HabitatFurniture, HabitatEnvironment, HabitatLighting, HabitatCamera,
│       │                           # FirstPersonController, SectionController, ZoneInspector,
│       │                           # MeasurementTools, VisualizationLayers, SimulationRenderer, SimulationTimelineBar
│       ├── constants/theme.js      # 12 zone definitions, colors & mission options
│       ├── layouts/AppShell.jsx    # Sidebar navigation, top bar & alerts popover
│       ├── pages/                  # Landing, Login, Register, Dashboard, Missions, Editor, Viewer3D,
│       │                           # Validation, Assistant, Comparisons, Reports, Projects, Settings
│       ├── services/api.js         # Axios instance with JWT interceptor
│       ├── store/                  # useAuthStore, useEditorStore, useViewer3DStore
│       ├── test/                   # Frontend Vitest + Testing Library test files
│       └── utils/                  # habitatGeometry, scene3DMapper, collision3D, export3D
├── server/                         # Express + Mongoose + Engineering Engines
│   ├── Dockerfile                  # Production Node 24 Alpine container with healthcheck
│   └── src/
│       ├── config/                 # env.js, db.js
│       ├── controllers/            # Auth, Dashboard, Mission, Layout, Validation, Scoring, Optimization,
│       │                           # Assistant, Visualization, Simulation, ResourceAndEvac, Comparison, Report
│       ├── middleware/             # JWT protect, Zod validateBody, centralized errorHandler
│       ├── models/                 # User, Mission, HabitatLayout, ZoneSchema, Validation, Comparison, Report
│       ├── routes/                 # /api/v1/* Express routers
│       ├── services/               # validation, scoring, evacuation, optimization, ai, visualization,
│       │                           # simulation, resources, reports
│       ├── utils/                  # geometry.js, apiResponse.js, dbTransaction.js
│       └── validators/             # Zod schemas
│   └── tests/                      # Backend Vitest + Supertest integration suite 
├── docs/
│   ├── API.md                      # Complete /api/v1 REST endpoint reference
│   ├── DATABASE.md                 # Mongoose schema, references & index documentation
│   └── DEPLOYMENT.md               # Production Docker HTTPS & cloud PaaS deployment guide
├── Caddyfile                       # Automatic HTTPS reverse proxy configuration
├── docker-compose.yml              # Container orchestration (mongodb + server + client)
├── docker-compose.prod.yml         # Production overlay (Caddy TLS + closed DB/API ports)
├── start-all.ps1                   # Windows PowerShell full-stack launcher
├── start-all.bat                   # Windows Batch double-click wrapper
└── package.json                    # Root convenience scripts
```

---

## Getting Started

### Option A - One-Click Windows Launcher
Double-click [`start-all.bat`](start-all.bat) or run from PowerShell:
```powershell
.\start-all.ps1
```
Pass `-NoBrowser` to launch services without opening a browser tab. The script automatically creates missing `.env` files from `.env.example`, installs missing `node_modules`, starts local MongoDB on `127.0.0.1:27017` (via Windows service or `mongod.exe` with `.mongodb-data`), and starts both the Express backend (`:5000`) and Vite frontend (`:5173`).

### Option B - Manual Local Development
1. **Prerequisites**: Node.js `>= 20` (tested on `v24.9.0`), npm `>= 10`, MongoDB Server running on `127.0.0.1:27017` (tested on MongoDB `8.2`).
2. **Configure environment files**:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
3. **Install dependencies**:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
4. **Start backend and frontend in separate terminals**:
   ```bash
   npm run dev:server   # API on http://localhost:5000
   npm run dev:client   # UI on http://localhost:5173
   ```

### Option C - Docker Compose Deployment
1. Copy `.env.example` to `.env` in the repository root and set a strong `JWT_SECRET` (`>= 32` chars) and `MONGO_INITDB_ROOT_PASSWORD`:
   ```bash
   cp .env.example .env
   ```
2. Build and start the container stack (`mongodb`, `server`, `client`):
   ```bash
   docker compose up --build -d
   ```
   - **Frontend UI**: `http://localhost:5173` (Nginx serves static assets with security/cache headers and proxies `/api/` and `/socket.io/` to `server:5000`)
   - **Backend Readiness**: `http://127.0.0.1:5000/api/v1/ready`
   - **Production HTTPS Stack (with Caddy TLS & closed DB/API host ports)**:
     ```bash
     docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
     ```
     See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for VPS TLS and PaaS (Render/Vercel/Atlas) instructions.
3. Stop containers:
   ```bash
   docker compose down
   ```

---

## Environment Variables

### Backend (`server/.env`)
| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Express HTTP + Socket.IO port |
| `NODE_ENV` | `development` | Runtime environment (`development` / `production` / `test`) |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/habitatx` | MongoDB connection string |
| `JWT_SECRET` | *(required in prod, >= 32 chars)* | Secret key for signing JWT access tokens (startup fails fast in prod if missing/placeholder) |
| `JWT_EXPIRES_IN` | `7d` | JWT token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Primary allowed CORS origin for browser & Socket.IO |
| `CORS_ORIGINS` | *(optional)* | Comma-separated additional allowed CORS origins |
| `TRUST_PROXY` | `1` in prod / `false` in dev | Express `trust proxy` setting for reverse proxies (Nginx/Caddy/ALB) |
| `AI_PROVIDER` | `groq` | External LLM provider (`groq` or `openai`) |
| `GROQ_API_KEY` | *(optional)* | GroqCloud API key; falls back to `deterministic-local` if omitted |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Groq free-tier flagship reasoning model |
| `OPENAI_API_KEY` | *(optional)* | Optional OpenAI API key when `AI_PROVIDER=openai` |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model identifier |

### Frontend (`client/.env`)
| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | REST API base URL (`/api/v1` inside Docker Nginx build) |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Socket.IO server URL |

---

## Testing & Verification

### Backend Integration & Unit Tests
Uses **Vitest**, **Supertest**, and **MongoDB Memory Server**:
```powershell
# On Windows, point mongodb-memory-server to your installed mongod.exe if running offline:
$env:MONGOMS_SYSTEM_BINARY="C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe"
npm run test:server
```

### Frontend Unit Tests & Production Build
Uses **Vitest**, **React Testing Library**, **jsdom**, and **Vite**:
```bash
npm run test:client
npm run build
```
- **Observed Suite Result:** `6 test files passed, 10 tests passed`:
  - `auth.test.jsx` (`2` tests), `editor.test.jsx` (`2` tests), `validation.test.jsx` (`1` test), `comparison.test.jsx` (`1` test), `reports.test.jsx` (`1` test), `viewer3d.sync.test.jsx` (`3` tests covering 2D-to-3D mapping, First-Person wall/door collisions, clearance warnings, and `ZoneInspector` sync).
- **Observed Build Result:** `vite build` transformed `3,185` modules cleanly into `client/dist/`.

---

## Engineering Assumptions & Scope Disclaimer

- **Configurable Planning Thresholds**: Default personal area, corridor width, acoustic separation, and consumable consumption rates are user-editable engineering assumptions and are **not** presented as certified NASA, ESA, or flight-qualified standards.
- **Simulation Scope**:
  - Evacuation and crew-movement simulations compute deterministic shortest-path graph distances in metres; they do **not** claim real human evacuation times without an explicit human-flow movement model.
  - Environmental, thermal, and radiation overlays compute topological ECLSS/power connectivity and approximate relative equipment heat indices (`isApproximateModel: true`); certified CFD airflow, thermal, and radiation dose predictions require external physics solvers.
  - AI and Optimization outputs require user confirmation before persistence and do **not** certify flight safety.

---

## Future Scope

Planned engineering and platform extensions to evolve HabitatX from a conceptual layout & digital-twin workspace toward high-fidelity mission engineering:

- **Multi-Deck & Vertical Habitat Topology**: Extend 2D/3D layout schemas (`HabitatLayout` / `ZoneSchema`) from single-deck floor plans to stacked multi-level modules connected by vertical hatches, ladders, translation corridors, and inter-deck ECLSS risers.
- **High-Fidelity Physics & CFD/Thermal Coupling**: Integrate external aerodynamic/CFD airflow, transient thermal loads, and radiation shielding transport solvers (e.g., OpenFOAM / radiation dose models) to replace the current topological and approximate heat/radiation indices (`isApproximateModel: true`).
- **Agent-Based Crew Flow & Microgravity Egress Modeling**: Upgrade emergency evacuation from metric shortest-path Dijkstra distances to time-based agent-flow simulations incorporating crew speed, doorway bottlenecks, suitport/airlock pressurization cycles, and microgravity vs. Lunar/Martian partial-gravity traversal.
- **Mass, Power & Structural Center-of-Gravity Budgets**: Add per-zone hardware mass properties, electrical power buses (kW), and Center-of-Mass / Moment-of-Inertia checks for launch fairing and orbital attitude-control feasibility.
- **CAD/BIM & Custom GLTF/GLB Asset Pipeline**: Support importing custom aerospace rack/equipment `.glb` models, exporting industry-standard `STEP` / `IFC` structural assemblies, and authoring custom parametric hull profiles.
- **Real-Time Collaborative Engineering**: Expand existing Socket.IO layout rooms (`layout-sync`) into multi-user live editing with role-based access control (RBAC), cursor presence in 2D/3D, and design-review annotations.
- **Hardware-in-the-Loop (HIL) & Analog Habitat Telemetry**: Stream live sensor feeds (CO2 ppm, O2 partial pressure, cabin kPa, temperature) from analog testbeds or physical mockups into the 3D Digital Twin warning-beacon and timeline engine.
- **Enterprise SSO, Audit Trails & Kubernetes Scaling**: Add OIDC/SAML enterprise authentication, immutable engineering change-audit logs, and multi-replica Kubernetes/Helm deployment manifests.

---

## Documentation Links

- [Production Deployment Guide](docs/DEPLOYMENT.md)
- [REST API v1 Endpoint Reference](docs/API.md)
- [MongoDB Database Schema & Index Documentation](docs/DATABASE.md)
