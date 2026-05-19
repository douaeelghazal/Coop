# SawtCoop — صوت كوب

A multimodal AI platform that helps Moroccan artisans and cooperative members create professional, multilingual product listings from a photo and a voice description in Darija.

## What it does

1. The seller takes a **photo** of their product and records a **voice note in Darija** (Moroccan Arabic dialect).
2. The app sends both to Gemini 2.5, which returns a structured product listing in French, Arabic, and English.
3. Optionally, Stability AI enhances the product photo through a 5-step pipeline (background removal → SD3.5 enhancement → shadow/background → color grading → 4K upscale).
4. The listing is ready to publish to digital marketplaces and social media.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite, CSS custom properties, RTL i18n (FR / AR / EN) |
| Backend | Express.js (Node 20+) |
| AI — Product analysis | Gemini 2.5 Flash Lite (multimodal: image + audio) |
| AI — Darija STT fallback | HuggingFace Whisper large-v3 |
| AI — Image enhancement | Stability AI SD3.5 + local Sharp pipeline |
| Auth | JWT (30-day tokens), bcryptjs password hashing |

## Project structure

```
sawtcoop/
├── backend/
│   ├── routes/auth.js     # Register / login / admin endpoints
│   ├── db.js              # JSON-file database (users + profiles)
│   ├── server.js          # Express app + AI API proxy endpoints
│   └── data.json          # Runtime data store (git-ignored in prod)
├── src/
│   ├── contexts/          # AuthContext, CartContext, LangContext
│   ├── screens/           # App screens (Capture, Marketplace, Cart, …)
│   ├── services/
│   │   ├── gemini.js      # Backend API calls (analyze, transcribe)
│   │   ├── whisper.js     # HuggingFace Whisper STT
│   │   ├── imageEnhancer.js  # Stability AI image pipeline
│   │   └── mediaUtils.js  # Shared base64 utility
│   └── i18n.js            # Translation strings (FR / AR / EN)
└── .env.example           # Required environment variables
```

## Setup

### Prerequisites

- Node.js 20+
- npm 10+

### 1. Clone and install

```bash
git clone <repo-url>
cd sawtcoop

# Frontend dependencies
npm install

# Backend dependencies
cd backend && npm install && cd ..
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Description |
|---|---|
| `JWT_SECRET` | Random 64-byte hex string — **required** |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password |
| `VITE_GEMINI_API_KEY` | Google AI Studio API key |
| `VITE_HF_TOKEN` | HuggingFace token (optional, enables Whisper fallback) |
| `VITE_STABILITY_API_KEY` | Stability AI key (optional, enables image enhancement) |

Generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Run in development

```bash
# Terminal 1 — backend (port 3001)
npm run dev:backend

# Terminal 2 — frontend (port 5173)
npm run dev
```

The app runs at `http://localhost:5173`. The backend proxies all `/api/*` calls.

## API endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/status` | — | Which AI APIs are configured |
| POST | `/api/analyze` | — | Gemini multimodal product analysis |
| POST | `/api/transcribe-darija` | — | Gemini Darija → Arabic script |
| POST | `/api/whisper` | — | HuggingFace Whisper STT |
| POST | `/api/enhance-image` | — | Stability AI 5-step enhancement |
| POST | `/api/auth/register/coop` | — | Register cooperative account |
| POST | `/api/auth/register/client` | — | Register client account |
| POST | `/api/auth/login` | — | Login (returns JWT) |
| GET | `/api/auth/me` | Bearer JWT | Get current user profile |
| GET | `/api/auth/admin/users` | Admin JWT | List all users |
| GET | `/api/auth/admin/stats` | Admin JWT | Dashboard statistics |

## Demo mode

If no Gemini API key is set, the `/api/analyze` endpoint returns a mock product listing (Rif mountain honey) so the UI remains fully functional for demo purposes.

## Supported regions

`Haut Atlas` · `Souss` · `Rif` · `Moyen Atlas` · `Marrakech` · `Draa`
