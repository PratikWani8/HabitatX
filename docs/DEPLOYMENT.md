# HabitatX Deployment Guide

This guide covers deploying **HabitatX** in production using either **Docker Compose with automatic HTTPS (Caddy)** on a Linux VPS/cloud VM, or **split PaaS hosting** (Render/Railway + Vercel/Netlify + MongoDB Atlas).

---

## 1. Pre-Deployment Checklist

- Set `NODE_ENV=production` on the backend.
- Generate a unique `JWT_SECRET` (`>= 32` characters, e.g. `openssl rand -hex 32`). The backend refuses to start in production with missing or placeholder secrets.
- Configure `CLIENT_URL` (and optionally comma-separated `CORS_ORIGINS`) to match your exact public HTTPS domain(s).
- Enable MongoDB authentication (`MONGO_INITDB_ROOT_USERNAME` / `MONGO_INITDB_ROOT_PASSWORD`, or a MongoDB Atlas connection string).
- Keep `TRUST_PROXY=1` (default in `NODE_ENV=production`) whenever running behind Nginx, Caddy, Cloudflare, or a cloud load balancer so Express rate limiting reads real client IPs.

---

## 2. Option 1 — Production VPS with Docker Compose & Automatic HTTPS (Recommended)

The production stack layers [`docker-compose.prod.yml`](../docker-compose.prod.yml) on top of [`docker-compose.yml`](../docker-compose.yml):
- **Caddy (`80`, `443`)**: Automatic Let's Encrypt TLS certificates, HTTP-to-HTTPS redirect, HSTS, and reverse proxy to `client:80`.
- **Client Nginx (`80` internal)**: Serves static Vite SPA assets with immutable asset caching and proxies `/api/` and `/socket.io/` to `server:5000`.
- **Express Server (`5000` internal)**: Runs as non-root `USER node`, exposes `/api/v1/health` and `/api/v1/ready`, enforces auth/API rate limits, and handles `SIGTERM` graceful shutdown.
- **MongoDB (`27017` internal)**: Authenticated `mongo:8.0` with persistent volume `habitatx_mongo_data` and no public host port bindings.

### Steps
1. Point your DNS `A` / `AAAA` record (e.g. `habitatx.example.com`) to your server's public IP and open TCP ports `80` and `443` in your firewall.
2. Create the root `.env` file:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with production values:
   ```env
   APP_DOMAIN=habitatx.example.com
   CLIENT_URL=https://habitatx.example.com
   JWT_SECRET=<output of: openssl rand -hex 32>
   MONGO_INITDB_ROOT_USERNAME=habitatx_admin
   MONGO_INITDB_ROOT_PASSWORD=<strong-random-password>
   GROQ_API_KEY=<optional-groq-api-key>
   ```
3. Build and start the production stack:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```
4. Verify all containers are healthy:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
   curl -fsS https://habitatx.example.com/api/v1/ready
   ```

> **Upgrading from an older local volume without Mongo auth:** `MONGO_INITDB_ROOT_*` only initializes on a fresh `habitatx_mongo_data` volume. If migrating from an unauthenticated local volume, export/reset the volume before enabling root credentials.

---

## 3. Option 2 — Local / Staging Docker Compose (HTTP Only)

For local or private-network testing without TLS:
```bash
cp .env.example .env
# Set a 32+ char JWT_SECRET in .env
docker compose up -d --build
```
- UI: `http://localhost:5173`
- API (bound to `127.0.0.1` only): `http://127.0.0.1:5000/api/v1/ready`

---

## 4. Option 3 — Split Cloud Deployment (PaaS + MongoDB Atlas)

### Backend (`server/`) — Render / Railway / Fly.io
- **Root Directory:** `server` (or deploy `server/Dockerfile`)
- **Build Command:** `npm ci --omit=dev`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/v1/ready`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `TRUST_PROXY=1`
  - `MONGODB_URI=mongodb+srv://...`
  - `JWT_SECRET=<32+ char random secret>`
  - `CLIENT_URL=https://your-frontend.vercel.app`
  - `GROQ_API_KEY=<optional>`

### Frontend (`client/`) — Vercel / Netlify / Cloudflare Pages
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL=https://your-api.onrender.com/api/v1`
- **SPA Routing:** Configure a rewrite rule so all non-file paths fall back to `/index.html`.
