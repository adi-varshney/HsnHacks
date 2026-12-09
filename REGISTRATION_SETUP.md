# Registration setup

The form lives at `/register`. The server validates submissions and sends them to a private Google Sheet through an authenticated Apps Script endpoint. No Google credentials or shared secrets reach the browser. Until configured, valid submissions return a clear unavailable message and are never reported as saved.

## Connect the receiving spreadsheet

1. Create a Google Sheet owned by an organizer account. Keep it restricted; share only with organizers who need registration access.
2. Open **Extensions → Apps Script** and paste `scripts/registration-apps-script.gs` into the editor.
3. Under **Project Settings → Script Properties**, add:
   - `SPREADSHEET_ID`: the ID between `/d/` and `/edit` in the spreadsheet URL.
   - `REGISTRATION_SECRET`: a long random secret (generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
4. Run `setupRegistrations` and authorize access. It prepares the Registrations tab and upgrades the original email headers without moving or overwriting existing entries. For a live upgrade, publish the updated Apps Script deployment before switching the website to the two-field form. Keep the same deployment URL and script properties.
5. Select **Deploy → New deployment → Web app**. Execute as **Me**, access **Anyone**. This endpoint accepts writes only with the shared secret; it exposes no spreadsheet read endpoint. If a school account blocks this deployment option, use an organizer account allowed to deploy web apps.
6. Copy the `/exec` URL into `REGISTRATION_SCRIPT_URL` in `.env.local` and the deployment provider's environment settings. Set `REGISTRATION_SECRET` to the same secret used in Script Properties. See `.env.example`. Restart/redeploy the Next.js app.
7. Submit one clearly labeled test registration. Confirm the row appears, then retry the same email and confirm there is only one row. Remove the test row manually after checking. Do not use real student details for testing.
8. When changing the script, publish a new deployment version through Manage deployments.

## Data and behavior

Each participant registers individually. Required: first/last name, WW-P school email ending in `@wwprsd.org`, school, grade (6-12), experience, team status, and data consent. Personal email is recommended and optional, as are teammate names and a general note. Participants from other schools or clubs should contact the organizers for a separate signup process.

Column D holds the school email, or the original email for past signups. Column L holds the optional personal email. Other columns stay in their original positions. Emails are normalized, and repeated submissions with the same school email return success without adding or replacing a row. Use personal email only for HSN Hacks communication. Corrections go through the organizers. There is no automated confirmation email. The website displays confirmation after storage acknowledges the write.

Validation runs on the server and again in Apps Script. User cells are written as literal text to prevent formula injection. Submissions are serialized using a script lock, with a shared burst limit of 30 new registrations per minute and a honeypot. These measures reduce casual spam; for a larger public launch, add a managed challenge/rate limiter. Nothing is stored in browser storage or local server files. Avoid logging registration request bodies. Organizers should delete registration data when no longer needed for the event.

## Verification

`node --test tests/registration.test.mjs` checks validation and the Apps Script receiver with in-memory service mocks (no real student records). `npm run lint` and `npm run build` check the application. A real end-to-end write requires the configuration above.
