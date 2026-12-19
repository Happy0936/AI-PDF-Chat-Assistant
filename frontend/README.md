# Frontend — AI PDF Chat Assistant

React + Vite chat interface for uploading a PDF and asking questions about it.

See the [main README](../README.md) for the full project overview.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:5173. During development, requests to `/api` are forwarded to the backend at `http://localhost:3000` (see `vite.config.js`), so start the backend first.

## Deploying

Build with `npm run build`. If the backend is hosted on a different domain, set its URL before building:

```env
# frontend/.env
VITE_API_URL=https://your-backend.example.com
```

and add the frontend's address to the backend's `CORS_ORIGIN`.
