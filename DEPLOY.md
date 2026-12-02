# Deployment Guide — Doctor Tracker Frontend

Next.js 16 (App Router) application. It talks to the Express backend via
`NEXT_PUBLIC_API_URL`.

## Required Environment Variables

| Variable             | Description                          | Example                                            |
| -------------------- | ------------------------------------ | -------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`| Live backend API base (ends in `/api`) | `https://doctor-tracker-backend.onrender.com/api` |

Set this in your host's environment settings. Locally it comes from
`.env.local` (copied from `.env.example`).

## Vercel (recommended)

No `vercel.json` is required — Next.js on Vercel needs none.

1. Import the frontend repo into Vercel.
2. Build command: `next build` (default). Output: Next.js default.
3. Add env var `NEXT_PUBLIC_API_URL` pointing at the live backend.
4. Deploy. Vercel assigns a URL like `https://doctor-tracker-frontend.vercel.app`.
5. Set that URL as `CLIENT_URL` on the backend so CORS allows it.

## Netlify

Netlify needs the Next.js runtime plugin (documented, not installed here):

- Add `@netlify/plugin-nextjs` (or use OpenNext) so Netlify can build and serve
  the App Router output.
- Build command: `next build`
- Env var: `NEXT_PUBLIC_API_URL` = live backend API base.
- After first deploy, copy the Netlify URL into the backend `CLIENT_URL`.

## Notes

- `NEXT_PUBLIC_*` vars are inlined at build time — set them before building.
- The backend must allow this frontend's origin via `CLIENT_URL` (CORS).