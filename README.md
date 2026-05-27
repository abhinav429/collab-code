# Collab Code

Real-time collaborative code editor built with React, Monaco, Yjs, and Socket.IO, deployed as a single Dockerized service on AWS ECS.

## What It Does

- Creates shareable collaboration rooms with invite links.
- Synchronizes code edits in real time across multiple participants.
- Shows live online participants with stable per-user colors.
- Renders remote cursor/selection presence in Monaco editor.
- Supports syntax highlighting for JavaScript, TypeScript, Python, Java, C++, and SQL.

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

Frontend runs on Vite dev URL (usually `http://localhost:5173`).

## Docker (Production-like Local Run)

From project root:

```bash
docker build -f dockerfile -t docker-aws/server .
docker run --rm -p 3000:3000 docker-aws/server
```

Health check:

```bash
curl http://localhost:3000/health
```

Expected:

```json
{"message":"ok","success":true}
```

## AWS Deployment Workflow (ECR -> ECS)

Use your existing region/account/repo values:

```bash
aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker buildx build --platform linux/amd64 -t docker-aws/server .
docker tag docker-aws/server:latest <account-id>.dkr.ecr.<region>.amazonaws.com/docker-aws/server:latest
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/docker-aws/server:latest
```

Then in ECS:
- Update service or force new deployment.
- Wait for new tasks to pass ALB/ECS health checks.
- Smoke test room invite + live sync on deployed URL.

## Day 3 Smoke Checklist

- Docker image builds successfully.
- Container serves frontend and `/health`.
- Same-room multi-tab sync works.
- Online list updates on join/leave.
- Remote cursor/selection appears and clears correctly.
- Language switch updates Monaco syntax mode.

## Interview Talking Points

- **CRDT choice:** Yjs avoids merge conflicts and supports concurrent edits safely.
- **Realtime transport:** Socket.IO namespace-per-room model via `YSocketIO`.
- **Presence correctness:** separation of `user` and `selection` awareness data; stale/orphan cleanup.
- **Operational path:** single-container build, ECR image versioning, ECS rolling deployment.
- **Tradeoff discussion:** current system is in-memory and ephemeral; persistence can be added later with LevelDB/DB-backed state.
