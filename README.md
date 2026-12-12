# PulseWorks AI

PulseWorks is a React + Vite task workspace backed by an Express API and MongoDB. User registration and login use bcrypt-hashed passwords and a JWT stored only in an HttpOnly cookie. API authorization distinguishes `admin` and `member` roles.

## Requirements
- Node.js 22.3+
- npm
- MongoDB

## Run locally
1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`. Set `MONGO_URI` and `JWT_SECRET` (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Keep `.env` private.
3. Start the API with `npm run server:dev`.
4. In a second terminal, start the frontend with `npm run dev`, then open the URL printed by Vite.

The frontend API base URL is configurable with `VITE_API_URL` and defaults to `http://localhost:8000/api`. The API allows the frontend origin configured by `CLIENT_URL`.

## Deploy (Vercel + Render + MongoDB Atlas)

The app is configured for a Vercel static frontend and a free Render Node web service (which may spin down when idle). Both providers serve HTTPS; Vercel also sends HSTS, and the API's Helmet middleware sends HSTS in production.

1. **MongoDB Atlas:** create a database user with a strong password, create a cluster, and allow connections from Render. For initial setup you can allow `0.0.0.0/0` only if you use a strong database password; restrict the network access list to Render's outbound IP ranges when available. Copy the Atlas `mongodb+srv://` URI and replace its username, password, and database name.
2. **Render:** create a Blueprint from this repository using `render.yaml`. Set `MONGO_URI` to the Atlas URI and `CLIENT_URL` to the exact Vercel production origin (for example `https://your-app.vercel.app`, without a trailing slash). Render generates `JWT_SECRET`. Add `CLOUDINARY_*` and any AI provider variables in the Render dashboard if those features are needed. Deploy and verify `https://<your-service>.onrender.com/` returns the backend health JSON.
3. **Vercel:** import the repository, keep the project root at the repository root, and set `VITE_API_URL` to `https://<your-service>.onrender.com/api` in the project environment variables. Set `VITE_ENVIRONMENT=production`. Deploy and verify the site and API are both served over HTTPS.
4. If you have additional production or preview origins, set `CLIENT_URLS` on Render to a comma-separated list of exact HTTPS origins. Each origin must be listed explicitly; wildcards and paths are not accepted. Update it when the Vercel production domain changes.
5. To create the first administrator, run `npm run server:create-admin` with `MONGO_URI`, `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` set in a secure local environment. Do not put these secrets in Vercel or commit them.

Vercel's domain and TLS settings enforce HTTPS for the frontend; Render terminates TLS and redirects HTTP to HTTPS for the API. Production authentication cookies are `Secure`, `HttpOnly`, and `SameSite=None` so credentialed requests can work across the Vercel and Render domains. The API only grants CORS access to configured origins and rejects cross-origin state-changing requests from origins outside that list.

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

Task data is stored in MongoDB. Workspace preferences remain local to the browser. Task attachment uploads require valid Cloudinary credentials in `.env`.

## Ask questions about attachment documents

Task attachments support JPG, PNG, WEBP, PDF, DOCX, and TXT files up to 5 MB. PDF, DOCX, and TXT uploads are text-extracted, split into overlapping chunks, embedded with the configured OpenAI-compatible provider, and stored in MongoDB Atlas. Open a task card and select **Ask questions** beside a document to query it; answers are restricted to retrieved excerpts and include section references.

Configure `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, and `OPENAI_EMBEDDING_MODEL` on the API service. The embedding model must return 1536-dimensional vectors. Document excerpts and questions are sent to this configured AI provider.

Create a MongoDB Atlas Vector Search index on the `document_chunks` collection. Use the index name in `MONGODB_VECTOR_INDEX` (default `document_chunks_vector_index`) and this definition:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 1536,
      "similarity": "cosine"
    },
    { "type": "filter", "path": "taskId" },
    { "type": "filter", "path": "attachmentId" }
  ]
}
```

Documents without extractable text (such as scanned PDFs) cannot be indexed. Questions are limited to 10 per minute per client.
