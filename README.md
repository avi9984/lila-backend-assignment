# Tic-Tac-Toe Online — Multiplayer with Nakama

A production-ready, server-authoritative multiplayer Tic-Tac-Toe game built with **Nakama** backend and **React + Vite** frontend.

[![Game Demo](https://img.shields.io/badge/Live%20Demo-Play%20Now-00d4aa?style=for-the-badge)](http://your-server-ip:3000)
[![Nakama Console](https://img.shields.io/badge/Nakama%20Console-Admin-6366f1?style=for-the-badge)](http://your-server-ip:7351)

---

## Features

| Feature | Status |
|---------|--------|
| Server-authoritative game logic | ✅ |
| Real-time WebSocket gameplay | ✅ |
| Automatic matchmaking | ✅ |
| Classic mode | ✅ |
| Timed mode (30s/turn) | ✅ |
| Disconnect → forfeit | ✅ |
| Timeout → forfeit | ✅ |
| Global leaderboard (W/L/score) | ✅ |
| Concurrent game sessions | ✅ |
| Mobile-responsive UI | ✅ |

---

## Architecture

```
React + Vite (Frontend)
    │
    │  WebSocket (real-time match data)
    │  HTTP REST (RPC calls)
    ▼
Nakama Server (TypeScript Runtime Module)
    │
    │  SQL
    ▼
CockroachDB (Postgres-compatible)
```

### Game Flow
1. Player enters nickname → **device-based auth** (no registration needed)
2. Player selects mode (Classic / Timed) → routed to matchmaking
3. `find_match` RPC is called → reuses open match or creates new one
4. Server sends `GAME_START` when 2 players join
5. Players send `MOVE` messages over WebSocket
6. Server validates moves, detects win/draw, broadcasts `GAME_STATE`
7. On win/draw/forfeit/timeout, server sends `GAME_OVER` with scores
8. Leaderboard is updated on the server; result screen fetches top 10

### Message Protocol

| OpCode | Direction | Description |
|--------|-----------|-------------|
| 1 | Server→Client | `GAME_START` — initial board + players |
| 2 | Client→Server | `MOVE` — `{position: 0-8}` |
| 3 | Server→Client | `GAME_STATE` — updated board + turn |
| 4 | Server→Client | `GAME_OVER` — winner + scores |
| 5 | Server→Client | `TIMER_TICK` — countdown value |

---

## Project Structure

```
lila-backend-assignment/
├── docker-compose.yml          # Full stack local dev
├── nakama/
│   ├── Dockerfile              # Multi-stage: build TS → Nakama image
│   ├── local.yml               # Nakama config (runtime, socket, console)
│   ├── package.json            # esbuild bundler
│   ├── tsconfig.json
│   └── src/
│       ├── main.ts             # InitModule — registers all handlers
│       ├── types.ts            # Shared types & constants
│       ├── game_logic.ts       # Win/draw/move validation (pure)
│       ├── tictactoe_match.ts  # Match handler (loop, timer, forfeit)
│       └── tictactoe_rpc.ts    # find_match, get_leaderboard RPCs
└── frontend/
    ├── Dockerfile              # Multi-stage: Vite build → Nginx
    ├── nginx.conf
    ├── src/
    │   ├── nakama/
    │   │   ├── client.ts       # Nakama JS SDK singleton
    │   │   └── socketHandlers.ts # Match data event router
    │   ├── store/
    │   │   └── gameStore.ts    # Zustand global state
    │   ├── screens/
    │   │   ├── NicknameScreen.tsx
    │   │   ├── MatchmakingScreen.tsx
    │   │   ├── GameScreen.tsx
    │   │   └── ResultScreen.tsx
    │   ├── components/
    │   │   ├── Board.tsx
    │   │   └── Timer.tsx
    │   ├── App.tsx
    │   └── main.tsx
    └── index.css               # Full design system
```

---

## Local Development Setup

### Prerequisites
- [Docker Desktop](https://docs.docker.com/get-docker/) (v24+)
- [Node.js](https://nodejs.org/) v18+ (for building the Nakama module locally)

### 1. Clone & enter the repository
```bash
git clone <your-repo-url>
cd lila-backend-assignment
```

### 2. Start everything with Docker Compose
```bash
docker-compose up --build
```

This will:
1. Start **CockroachDB** (Postgres-compatible DB)
2. Run **Nakama migrations** to set up the schema
3. Build the TypeScript module and start **Nakama server**
4. Build the React app and serve it via **Nginx**

| Service | URL |
|---------|-----|
| Game UI | http://localhost:3000 |
| Nakama HTTP API | http://localhost:7350 |
| Nakama Console | http://localhost:7351 (admin / admin) |
| CockroachDB UI | http://localhost:8080 |

### 3. Run frontend in development mode (hot-reload)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open http://localhost:3000 (Nakama must be running via Docker).

---

## Building the Nakama Module Manually

```bash
cd nakama
npm install
npm run build     # Outputs dist/index.js
```

---

## Testing Multiplayer

### Quick test with two browser tabs
1. Open http://localhost:3000 in **Tab 1**
2. Enter nickname `Alice` → Continue → select mode → matchmaking starts
3. Open http://localhost:3000 in **Tab 2** (or an incognito window)
   - Different browser needed for separate account (uses device ID from localStorage)
4. Enter nickname `Bob` → Continue → same mode → matchmaking starts
5. Both players should be matched within 1-2 seconds
6. Play moves — both tabs update in real-time
7. Complete the game → winner screen + leaderboard appears in both

### Testing disconnect/forfeit
- Close one browser tab mid-game
- The remaining player wins by forfeit immediately

### Testing timeout (timed mode)
- Select Timed mode → start a match
- Let the timer run out (30 seconds)
- The active player forfeits; the waiting player wins

---

## Deployment

### Option A: DigitalOcean Droplet (Recommended)

1. **Create a Droplet**: Ubuntu 22.04, min 2GB RAM (Basic $12/mo plan works)

2. **Install Docker**
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker
```

3. **Clone & configure**
```bash
git clone <your-repo-url> /app
cd /app
```

4. **Set environment variables**  
Edit `frontend/.env.example` → copy as `frontend/.env`:
```bash
VITE_NAKAMA_HOST=<your-droplet-ip>
VITE_NAKAMA_PORT=7350
VITE_NAKAMA_SSL=false
VITE_NAKAMA_SERVER_KEY=defaultkey
```

5. **Start the stack**
```bash
docker-compose up -d --build
```

6. **Open firewall ports** (in DigitalOcean console or ufw):
```
TCP: 3000 (frontend), 7350 (Nakama API), 7351 (console)
```

7. **Access**
- Game: `http://<droplet-ip>:3000`
- Nakama Console: `http://<droplet-ip>:7351`

### Option B: AWS EC2

Same steps as DigitalOcean above but on an EC2 `t2.small` or larger. Open the above ports in the **Security Group**.

### Option C: Railway / Render (PaaS)

Nakama requires a persistent database, so use Railway with a Postgres plugin:
- Deploy the Nakama service with DATABASE_URL from Railway Postgres
- Deploy the frontend as a static site (Vercel/Netlify work well)

---

## API Reference

### RPCs (HTTP POST to `/v2/rpc/<id>`)
All RPCs require Nakama session token in `Authorization: Bearer <token>`.

#### `find_match`
```json
// Request body
{"mode": "classic"}   // or "timed"

// Response
{"matchId": "...", "mode": "classic"}
```

#### `get_leaderboard`
```json
// No request body

// Response
{
  "entries": [
    {"rank": 1, "userId": "...", "username": "Alice", "wins": 10, "losses": 2, "score": 2100}
  ]
}
```

### Leaderboard
- ID: `tictactoe_wins`
- Operator: `incr` (cumulative score)
- Win = +200 pts, Draw = +50 pts, Loss = +0 pts

---

## Design Decisions

1. **Server-authoritative game loop**: All move validation happens in `matchLoop` on the server. The client sends only position intent (`{position: 0-8}`). Invalid moves are silently dropped server-side.

2. **Device authentication**: Players authenticate with a UUID stored in `localStorage`. This avoids registration friction while still giving persistent accounts across sessions.

3. **Match reuse**: `find_match` RPC calls `matchList` before creating a new match, so the second player always joins the first player's open match — no separate lobby needed.

4. **Tick rate = 1 Hz**: The match loop runs at 1 tick/second, which is sufficient for turn-based gameplay and allows the timer to count down precisely.

5. **Zustand for state**: Simple, selector-based state management with no boilerplate. The socket handlers write directly to the store so React components re-render automatically.

---

## Contributing

Pull requests welcome. Tests can be added using Vitest for the frontend and the Nakama runtime test framework for the server module.
