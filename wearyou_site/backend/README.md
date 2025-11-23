# Disforia Site - Backend
Node.js + Express backend with SQLite.

## Setup (local)
1. Install Node.js (v16+).
2. `cd backend`
3. `npm install`
4. `npm run init-db`
5. `npm start`

The API will run on port 4000 by default. You can set `PORT`, `JWT_SECRET`, and `DB_FILE` env vars.

## Endpoints (overview)
- POST /api/register
- POST /api/login
- GET /api/profile (auth)
- PUT /api/profile (auth, multipart for avatar)
- GET /api/catalog?styles=casual,street&size=M
- GET /api/brands
- GET /api/help
- POST /api/messages
- POST /api/chat (auth)
- GET /api/chat (auth)
