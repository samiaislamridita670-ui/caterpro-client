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

## Production build

```powershell
$env:NEXT_TEST_WASM_DIR = (Resolve-Path "node_modules\@next\swc-wasm-nodejs").Path
npm run build -- --webpack
npx tsc --noEmit     # type check
```

> Note: this project pins the webpack builder with the WASM workaround required
> in this environment (Next.js 16).
