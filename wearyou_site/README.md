# WearYou - Projeto completo (backend + frontend)

Estrutura:
- backend/  -> Node.js + Express + SQLite
- frontend/ -> HTML + JS + CSS (portátil)

**Como rodar localmente**
1. Vá para `backend`:
   - `cd backend`
   - `npm install`
   - `npm run init-db`
   - `npm start`
2. Servir o frontend (uma forma simples):
   - `cd frontend`
   - `npx http-server -p 3000`  (ou abra `index.html` diretamente)

O frontend espera a API em `http://localhost:4000`. Para ajustar, defina `API_URL` no localStorage ou modifique `app.js`.

**Deploy**
- Você pode deployar o backend em Railway, Render ou Heroku (defina `NODE_ENV=production` e `JWT_SECRET` env vars).
- Servir o frontend em Vercel/Netlify ou em bucket estático.

Boa sorte! Há instruções detalhadas nos arquivos dentro de backend/.
