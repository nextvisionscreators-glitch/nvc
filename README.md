# Next Vision Creators

React/Vite agency site with a Node API, role-protected admin entry, API-backed content/contact persistence, uploads, light/dark theme support, and development data storage.

## Run locally

1. Open a terminal in this folder:

   ```powershell
   cd 'D:\Website\Website - Copy'
   ```

2. Create your local environment file and update its values:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Start the API in the first terminal:

   ```powershell
   npm run api
   ```

4. Start the website in a second terminal:

   ```powershell
   npm run dev
   ```

5. Open the local address printed by Vite (normally `http://localhost:5173`).

## Check the new functionality

- Switch between light and dark themes with the sun/moon button in the navigation. The preference persists in the browser.
- Submit the Contact form. The API stores accepted submissions in SQLite.
- Visit `/admin/login` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` file. The default development values are in `.env.example`; replace them before public deployment.
- Edit content in the existing dashboard. When signed in, dashboard saves are also sent to the API; a local browser backup remains available during a temporary API outage.
- For a production build run `npm run build`, then run `npm run api`; the API serves the built website from `dist/`.

## Security and deployment

- Set a long, random `JWT_SECRET` and use `ADMIN_PASSWORD_HASH` (bcrypt) instead of a plain-text `ADMIN_PASSWORD` in production.
- Configure `CLIENT_ORIGIN` only if client and API are deployed to different origins.
- Local uploads are stored in `server/uploads/`. Use object storage before deploying to a platform with ephemeral disk.
- Keep the SQLite database (`DB_FILE`, default `server/nvc.db`) and uploads on persistent storage. The JSON file is a seed for new databases.

## Tracking setup

Set the production IDs in **Admin → Integrations**. A saved blank disables that ID. The corresponding Vite environment variable is used when the server has no saved value.

- If GTM is configured, it owns Google delivery. Publish an analytics-only container with consent checks and triggers for `virtual_page_view`, `contact_submitted`, and `booking_submitted`. Map `virtual_page_view` to GA4 `page_view`. Use the supplied `page_location` and `page_path` fields.
- Turn off automatic initial pageviews in the Google tag and Enhanced Measurement in the GA4 stream, including history pageviews, form interactions, and outbound link capture. Keep automatic form capture and marketing tags out of the GTM container.
- Meta Pixel receives `PageView` and the two custom submission events under marketing consent. Verify the events in vendor preview/test tools with the real IDs before activating production tracking.

## Checks

```powershell
npm run lint
npm run build
```

`AUDIT.md` records the original condition and `PLAN.md` records the migration plan and completed foundation work.
