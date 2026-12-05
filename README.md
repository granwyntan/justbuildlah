# Singapore Hawker Network

The Singapore Hawker Network is a real-time full-stack web application built with React, Three.js, Express, and WebSockets (`ws`). It simulates and tracks live hawker centre operations—including stall menus, crowd presets, queue tickets, order preparation statuses, walking distances from nearby MRT/origin waypoints, and table availability—while synchronizing state across connected clients via `/ws`.

## AI Food Selection

AI is integrated into food selection through the `/api/ai/recommend` endpoint in `server.ts`, powered by the Google Gemini API (`@google/genai`). When a user submits a natural-language query alongside filters such as maximum wait time, minimum rating, dietary preferences, dining choice, and starting location, the server compiles live stall context (active queue counts, estimated wait times, walking distances, and ratings) and sends it to Gemini to generate context-aware stall and dish recommendations.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Three.js, Google Maps (`@vis.gl/react-google-maps`), Motion, Lucide React
- **Backend:** Node.js, Express, WebSockets (`ws`), `tsx`
- **AI:** Google Gemini API (`@google/genai`)

## Getting Started

### Prerequisites

- Node.js (v20+ recommended)
- A Google Gemini API key

### Environment Variables

Copy `.env.example` to `.env` and configure the required variables:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

### Local Development

```bash
npm install
npm run dev
```

The server listens on `http://localhost:3000` (or `PORT` if set) and runs Vite in middleware mode.

### Production Build & Deployment

Because the application relies on WebSockets (`/ws`) and in-memory server state, it requires a persistent Node.js host (such as Render, Railway, Fly.io, or Google Cloud Run) rather than static-only hosting.

```bash
npm install
npm run build
```

Set `NODE_ENV=production` along with `GEMINI_API_KEY` and `APP_URL`, then start the server:

```bash
npm start
```
