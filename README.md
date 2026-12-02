# Doctor Tracker — Frontend

A responsive Next.js 16 (App Router) client for **Doctor Tracker**, a full-stack
doctor–patient administration app. Authenticated staff log in (JWT), then manage
doctors, assign and track patients, and view workload metrics on a dashboard.

This app is the client only — it talks to the separate Express backend REST API
(`doctor-tracker-backend`) over `NEXT_PUBLIC_API_URL`.

## Prerequisites

- Node.js 18+ and npm
- A running instance of the backend API (see the backend repo / root README)

## Local Setup

```bash
npm install
cp .env.example .env.local   # then edit NEXT_PUBLIC_API_URL if needed
npm run dev
```

Open http://localhost:3000. Default API URL is `http://localhost:5000/api`.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run lint` — lint
- `npm start` — serve the production build

## Architecture

See the root `../README.md` for the full system architecture, data flow, and
technical decisions.