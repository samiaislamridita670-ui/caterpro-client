# CaterPro — Client (Next.js)

Frontend for the CaterPro catering management platform. The full project
documentation (setup, API reference, features, testing, deployment) lives in the
[root README](../README.md).

## Run

```powershell
npm install
Copy-Item .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev                          # http://localhost:3000
```

The backend must be running (see `../server/README.md`).

## Routes

| Route | Who | Purpose |
|-------|-----|---------|
| `/` | public | Landing page (featured packages live from the API) |
| `/packages` | public | Browse catering packages (server-side search/filter/sort/pagination) |
| `/packages/[id]` | public | Package details |
| `/booking/[id]` | owner | Booking/quotation details (`GET /api/bookings/:id`, ownership enforced) |
| `/about`, `/contact` | public | Static pages |
| `/login`, `/register` | public | BetterAuth email/password + Google entry |
| `/auth/callback` | public | Google OAuth return path |
| `/customer` | customer | Bookings (cancel included), packages, payments, profile |
| `/manager` | manager | Own packages, booking requests, event progress, scoped payments |
| `/admin` | admin | Users, packages, bookings, transactions, analytics |
| `/assistant` | public | AI catering assistant chat (Gemini via backend) |

Sessions are stored client-side (`localStorage`) and sent as
`Authorization: Bearer <token>`; the API enforces roles and ownership, and the
`/manager` page additionally gates on the role returned by `/api/auth/me`.
`/api/auth/*` is proxied to the backend by `vercel.json` (production) and
`next.config.mjs` (local dev).

## API URL handling

Every page reads `process.env.NEXT_PUBLIC_API_URL` (fallback
`http://localhost:5000`). It is inlined **at build time**, so:

- local: `client/.env.local` (copy of `.env.example`)
- Vercel: Project → Settings → Environment Variables →
  `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com`
  (Production **and** Preview), then redeploy.

Only `NEXT_PUBLIC_*` values reach the browser — never put a secret there.

## Production build

```powershell
$env:NEXT_TEST_WASM_DIR = (Resolve-Path "node_modules\@next\swc-wasm-nodejs").Path
npm run build        # = next build --webpack
npx tsc --noEmit     # type check
```

> Note: the build pins the webpack builder with the WASM workaround required in
> this environment (Next.js 16). On Vercel the command comes from `vercel.json`
> (`npm run build`) and needs no WASM override — native SWC is available there.

## Deploy (Vercel)

See [`../DEPLOYMENT.md`](../DEPLOYMENT.md): import this folder as a project, set
`NEXT_PUBLIC_API_URL`, deploy, then allow the Vercel origin in the API's
`CLIENT_URL`. `vercel.json` pins the framework, install and build commands.

<!-- CATERPRO ASSIGNMENT DETAILS -->

## Project Purpose

CaterPro is a catering service management platform that helps customers explore catering packages, make bookings, track event progress and manage their catering services online.

**Live Website:** https://caterpro-client-bay.vercel.app

## Key Features

- Responsive home page and professional interface.
- Browse catering packages and view package details, with server-side search,
  category filter, price sorting and pagination.
- User registration and login (email/password + Google sign-in).
- Customer dashboard and booking management, including booking details page
  and self-cancellation of pending bookings.
- Catering manager dashboard with a role gate and package-ownership scoping.
- Admin dashboard and platform management.
- Booking status and event progress tracking.
- Payment interface (SSLCommerz pay-after-completion flow).
- AI-powered catering assistant.
- Role-based access to protected dashboards.
- Loading, empty and error states with a custom 404 page.

## NPM Packages Used

- `@next/swc-wasm-nodejs` — ^16.5.3
- `better-auth` — ^1.7.30
- `next` — 16.5.3
- `react` — 19.3.1
- `react-dom` — 19.3.1

## Environment Configuration

Set NEXT_PUBLIC_API_URL in .env.local for local development and in Vercel Environment Variables for production. Never place private API secrets in frontend environment variables.
