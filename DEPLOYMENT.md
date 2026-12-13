# Deployment

## Current Vercel site

Vercel serves the built React site. `vercel.json` makes direct page URLs work.
The Vercel deployment has no API or persistent storage, so staff, client, and
student portals are not advertised in public navigation. Public content comes
from `src/data/cmsData.js` until the API is deployed. Edit that file and deploy
the new build to update portfolio, projects, pricing, and packages for now.

## Activate the full site when hosting is available

`render.yaml` defines one Render Node web service for the frontend and the
existing Express API. Its 5 GB persistent disk holds the SQLite database,
uploaded media, and local backups. The service uses the smallest paid compute
plan that supports a persistent disk. Creating the Blueprint is a paid action;
the file alone does not create a service or charge anything.

1. Connect the GitHub repository to Render and create a Blueprint from
   `render.yaml`.
2. In Render, provide `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` as secrets. Create
   the bcrypt hash locally with `node -e "console.log(require('bcryptjs').hashSync(process.argv[1],12))" "YOUR_PASSWORD"`.
   Do not place the plaintext password in the repository or in chat.
3. Wait for deployment, then check that `/api/health` returns JSON with
   `status: ok` on the temporary Render URL. Test staff sign-in, a CMS edit,
   a fresh public browser session, and client/student access before moving DNS.
4. Add `nextvisioncreator.com` as a custom domain in Render and follow the DNS
   records shown there. Render manages HTTPS for the domain.
5. Confirm `/api/health` on the custom domain, repeat the sign-in and edit
   checks, and then retire the Vercel deployment.

The API stores data on the mounted disk through `DB_FILE`, `UPLOAD_DIR`, and
`BACKUP_DIR`. Render currently takes daily disk snapshots retained for seven
days; arrange an independent offsite backup before relying on the site for
important client records.
