# Aegis – Compliance Copilot (frontend)

React 19 + Vite + Tailwind CSS v4 interface for the AI Regulatory Change & Compliance Copilot.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

Sign in as **Compliance Officer** (`officer@aegis.ai`) or **System Administrator** (`admin@aegis.ai`).
The app currently runs on mock data held in browser state; the FastAPI backend in `../backend` is not wired in yet.

## Structure

```
src/
  main.jsx, App.jsx      entry point, app state and routing between pages
  index.css              Tailwind import and all component styles
  context/AppContext.js  shared state (findings, actions, audit, toasts, ...)
  pages/                 Login, Dashboard, Circulars, ReviewQueue, Actions, Audit,
                         AdminSources, AdminPage (ingestion, users, settings)
  components/            Shell, Topbar, Icon, Badge, Metric, Setting, Toast,
                         UploadModal, Chat
  data/                  seed data and the mock policy knowledge base
  utils/                 CSV export, date helpers, hooks
```
