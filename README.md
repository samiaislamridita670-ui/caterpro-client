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
| `/` | public | Landing page |
| `/packages` | public | Browse catering packages (live from the API) |
| `/about`, `/contact` | public | Static pages |
| `/login`, `/register` | public | BetterAuth email/password entry |
| `/customer` | customer | Bookings, packages, payments, profile |
| `/manager` | manager | Own packages, booking requests, event progress, revenue |
| `/admin` | admin | Users, packages, bookings, transactions, analytics |
| `/assistant` | public | AI catering assistant chat (Gemini via backend) |

Sessions are stored client-side (`localStorage`) and sent as
`Authorization: Bearer <token>`; the API enforces roles and ownership.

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
