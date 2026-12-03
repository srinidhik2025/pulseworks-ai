# PulseWorks AI

PulseWorks is a React + Vite task workspace backed by an Express API and MongoDB. User registration and login use bcrypt-hashed passwords and a JWT stored only in an HttpOnly cookie. API authorization distinguishes `admin` and `member` roles.

## Requirements
- Node.js 18+ (Node.js 20 LTS recommended)
- npm
- MongoDB

## Run locally
1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`. Set `MONGO_URI` and `JWT_SECRET` (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Keep `.env` private.
3. Start the API with `npm run server:dev`.
4. In a second terminal, start the frontend with `npm run dev`, then open the URL printed by Vite.

The frontend API base URL is configurable with `VITE_API_URL` and defaults to `http://localhost:8000/api`. The API allows the frontend origin configured by `CLIENT_URL`.

## Bootstrap the first admin
Public registration always creates a member. To create the first admin, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the environment. The password must be 8 to 72 bytes. Then run:

```bash
npm run server:create-admin
```

The command refuses to run if an admin already exists. It can promote an existing account only when its password matches `ADMIN_PASSWORD`. After bootstrap, admins can manage users through `/api/users`, including assigning the `admin` or `member` role. User-management endpoints and task deletion are admin-only; authenticated admins and members can use the task read/create/update endpoints.

## Authentication API
- `POST /api/auth/register` — create a member account.
- `POST /api/auth/login` — authenticate and set the HttpOnly `pw_token` cookie.
- `GET /api/auth/me` — return the current authenticated user.
- `POST /api/auth/logout` — clear the authentication cookie.

## Build and preview
```bash
npm run build
npm start
```

Task data is stored in MongoDB. Workspace preferences remain local to the browser. Task image uploads require valid Cloudinary credentials in `.env`.
