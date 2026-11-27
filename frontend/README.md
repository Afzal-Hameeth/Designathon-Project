# Aegis AI: frontend

React 19 + Vite + TanStack Query + Tailwind CSS 4 interface for the Aegis regulatory compliance copilot.
See the [project README](../README.md) for the problem, architecture, security model and backend setup.

## Run

```bash
npm install
copy .env.example .env   # VITE_API_BASE_URL=http://127.0.0.1:8000
npm run dev              # http://localhost:5173
npm run build            # production build (adds a Content-Security-Policy meta tag)
npm run lint
npm test                 # Vitest unit tests in tests/
```

Sign in as **Compliance Officer** (`ananya.rao@arthveda.in`) or **System Administrator** (`admin@aegis.ai`) with the
backend's `SEED_USER_PASSWORD`.

## Structure

```
src/
  main.jsx, App.jsx    entry point, session, routing between pages, completion toasts
  config.js            the only place the API base URL is read
  api/                 HTTP client (bearer token, errors), endpoints, WebSocket, server-to-UI mappers
  hooks/               one TanStack Query hook per backend operation
  context/             shared app context
  pages/               Login, Dashboard, Circulars, ReviewQueue, Actions, Audit, Admin pages
  components/          Shell, Topbar, Chat assistant, upload flow, modals, toasts
  utils/               dates, validation, CSV export, small hooks
tests/                 Vitest unit tests (client, WebSocket, mappers, validation)
```
