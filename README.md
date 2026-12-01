# EcoSort AI — Intelligent Waste Segregation Platform

EcoSort AI is a full-stack waste classification and sustainable waste management platform built with React, TypeScript, Tailwind CSS, Express, SQLite, Recharts, and server-side Gemini Vision inference (plus reference TensorFlow MobileNetV2 scripts in `ml/`).

## Features
- **AI Waste Classifier**: Drag-and-drop JPG/JPEG/PNG upload with magic-byte validation, six-class probability chart, confidence scoring, and disposal recommendations.
- **Authentication & RBAC**: Bcrypt password hashing, JWT Bearer sessions, user-scoped history, and one-time Admin bootstrap / `ADMIN_PASSCODE` elevation.
- **Analytics & History**: Personal KPI dashboard, daily activity timelines, category breakdown charts, search/filter history, and record deletion.
- **Admin Governance**: User roster, platform-wide statistics, live classification feed, and editable waste category disposal guidelines.
- **OpenAPI / Swagger Explorer**: Interactive REST API explorer available at `/api/docs` and `/api/openapi.json`.

## Environment Variables
See `.env.example`:
- `GEMINI_API_KEY`: Server-side Gemini API key for multimodal waste classification.
- `APP_URL`: Public application URL for CORS allowlisting.
- `ADMIN_PASSCODE` *(optional)*: Server-side passcode for Administrator claim/elevation.

## Commands
```bash
npm install
npm run dev     # Starts Express + Vite on port 3000
npm run lint    # TypeScript check
npm run build   # Production frontend bundle
npm start       # Serves production build via node server.ts
```
