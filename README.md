# PulseWorks AI — Secure Enterprise Workspace

A responsive React + Vite starter for the first milestone of PulseWorks AI:
- Dynamic environment/system banner
- Dashboard shell with responsive navbar and sidebar
- Task cards and task creation
- Strict client-side task validation using Zod

## Requirements
- Node.js 18+ (Node.js 20 LTS recommended)
- npm

## Run locally
1. Extract the ZIP.
2. Open the extracted `pulseworks-ai` folder in VS Code.
3. Open a terminal in that folder.
4. Install packages:
   ```bash
   npm install
   ```
5. Create your local environment file:
   - Windows CMD: `copy .env.example .env`
   - macOS/Linux: `cp .env.example .env`
6. Start the development server:
   ```bash
   npm run dev
   ```
7. Open the URL printed by Vite, usually http://localhost:5173.

## Build for production
```bash
npm run build
npm run preview
```

## Project structure
```text
pulseworks-ai/
├── public/
├── src/
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Sidebar.jsx
│   │   ├── SystemBanner.jsx
│   │   ├── TaskCard.jsx
│   │   └── TaskForm.jsx
│   ├── data/tasks.js
│   ├── lib/taskSchema.js
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── .env.example
├── index.html
└── package.json
```

## Notes
This ZIP implements the frontend milestone only. Authentication, database persistence,
cloud attachments, real-time collaboration and RAG document AI are planned integrations,
not represented as production-ready services yet. Never commit `.env` or expose server
secrets in browser-side `VITE_` variables.
