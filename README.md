# PulseWorks AI — React Workspace

A responsive React + Vite workspace that runs entirely in the browser:
- Dynamic environment/system banner
- Dashboard shell with responsive navbar and sidebar
- URL navigation for Overview, Tasks, Analytics, and Settings
- Task listing, creation, editing, deletion, search, and status/priority filters
- Task analytics and local workspace preferences
- Read-only sample-user data from JSONPlaceholder
- Task form validation using Zod
- Task persistence in browser local storage

## Requirements
- Node.js 18+ (Node.js 20 LTS recommended)
- npm

## Run locally
1. Open the `pulseworks-ai` folder in VS Code.
2. Open a terminal in that folder.
3. Install packages:
   ```bash
   npm install
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```
5. Open the URL printed by Vite, usually http://localhost:5173.

Task data and workspace preferences are saved in this browser's local storage. Tasks are seeded with sample data on first run. Analytics fetches up to five public demo users from JSONPlaceholder over HTTPS; the request uses no API key and sends no workspace data. No backend or environment file is required. Local data is not shared across devices.

## Build for production
```bash
npm run build
npm start
```
`npm start` previews the built frontend. Run `npm run build` first.

## Project structure
```text
pulseworks-ai/
├── public/
├── server/
│   └── index.js (not used by the frontend run commands)
├── src/
│   ├── components/
│   │   ├── AnalyticsPage.jsx
│   │   ├── Navbar.jsx
│   │   ├── SettingsPage.jsx
│   │   ├── Sidebar.jsx
│   │   ├── SystemBanner.jsx
│   │   ├── TaskCard.jsx
│   │   └── TaskForm.jsx
│   ├── data/tasks.js
│   ├── lib/
│   │   ├── externalApi.js
│   │   ├── taskStorage.js
│   │   ├── workspaceSettings.js
│   │   └── taskSchema.js
│   ├── App.jsx
│   ├── main.jsx
│   ├── styles.css
│   └── workspace-pages.css
├── index.html
└── package.json
```

## Notes
The `server/` folder is retained in the project, but the development and preview commands do not start or connect to it. Authentication, cloud storage, real-time collaboration, and AI document search are not connected.
