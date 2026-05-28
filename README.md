# Collab Code

Real-time collaborative code editor built with React, Monaco, Yjs, and Socket.IO. Run locally with separate dev servers or a single Docker container.

## What It Does

- Creates shareable collaboration rooms with invite links.
- Synchronizes code edits in real time across multiple participants.
- Shows live online participants with stable per-user colors.
- Renders remote cursor/selection presence in Monaco editor.
- Supports syntax highlighting for JavaScript, TypeScript, Python, Java, C++, and SQL.
- **Run + Output panel:** execute JavaScript in the browser and broadcast stdout/errors to everyone in the room via a shared Yjs run log.

## Architecture

### Frontend
- React + Vite + Tailwind UI.
- Monaco editor (`@monaco-editor/react`) for coding experience.
- `y-monaco` binds Monaco model to a shared Yjs text document.
- `y-socket.io` client provider handles document and awareness sync.

### Backend
- Express serves built frontend assets (`public/`).
- Socket.IO server is attached to the same HTTP server.
- `YSocketIO` handles room-level CRDT sync and awareness propagation.
- Health route: `GET /health`.

### Realtime Sync Model
- Each room maps to a Yjs collaboration channel.
- Document content sync uses CRDT updates (conflict-free merges).
- Presence sync uses awareness state (`user`, `selection`) for online list and cursors.
- Run output sync uses a shared Yjs array (`runs`) per room.
- Stale/orphaned awareness entries are pruned for fast UI cleanup.

## Local Development

### 1) Start backend

```bash
cd Backend
npm install
npm run dev
```

Backend runs on `http://localhost:3000`.

### 2) Start frontend

```bash
cd Frontend
npm install
npm run dev
```

Frontend runs on Vite dev URL (usually `http://localhost:5173`). The dev server proxies `/socket.io` to the backend.

Open the Vite URL in your browser, create or join a room, and test with two tabs.

## Docker (production-like local run)

From project root:

```bash
docker build -f dockerfile -t docker-aws/server .
docker run --rm -p 3000:3000 docker-aws/server
```

Open `http://localhost:3000` in the browser.

Health check:

```bash
curl http://localhost:3000/health
```

Expected:

```json
{"message":"ok","success":true}
```

## Smoke checklist

- Docker image builds successfully.
- Container serves the app and `/health`.
- Same-room multi-tab typing sync works.
- Online list updates on join/leave.
- Remote cursor/selection appears and clears correctly.
- Copy invite link works.
- Run button shows shared output in the room (JavaScript).
