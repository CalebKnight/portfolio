# cnight-calendar

A small Cloudflare Worker with a D1 database behind the booking calendar at
`/calendar` on cknight.com.au. Friends see free and taken evening slots and claim
one with their name, a category and a short plan. Nobody but the admin sees who
booked or what for.

## One-time setup

Add these four repository secrets in GitHub (Settings > Secrets and variables >
Actions > New repository secret):

| Secret | What it is |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token, see below |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |
| `CALENDAR_FRIEND_CODE` | The code friends type to book, e.g. `perthsummer` |
| `CALENDAR_ADMIN_TOKEN` | A long random password for `/calendar/admin` |

### Cloudflare API token

1. Cloudflare dashboard > My Profile > API Tokens > Create Token.
2. Use the **Edit Cloudflare Workers** template.
3. Add a permission row: **Account > D1 > Edit**.
4. Account Resources: your account. Zone Resources: All zones (none are used).
5. Create, then copy the token into the `CLOUDFLARE_API_TOKEN` secret.

The account ID is on the dashboard's account home page (Account ID, with a copy
button) or in the right-hand column of Workers & Pages.

## Deploying

Merging to `main` with changes under `calendar-worker/` runs
`.github/workflows/deploy-calendar-worker.yml`. It finds or creates the
`cnight-calendar` D1 database, applies migrations, deploys the Worker and sets
the two secrets. You can also run it by hand from the Actions tab.

The deploy log prints the Worker's address, like
`https://cnight-calendar.<subdomain>.workers.dev`. Put that in
`DEPLOYED_CALENDAR_API` in `src/data/calendar.ts` so the site can reach it.

## Local development

```sh
cd calendar-worker
npm install
printf 'FRIEND_CODE=test\nADMIN_TOKEN=test\n' > .dev.vars
npm run migrate:local
npm run dev            # http://localhost:8787
```

Then run the site with `VITE_CALENDAR_API=http://localhost:8787 npm run dev`.

## API

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/slots` | anyone: times and taken/free only |
| POST | `/api/bookings` | friends with the code |
| GET | `/api/admin/slots` | admin: includes names and plans |
| POST | `/api/admin/slots` | admin: `{ slots: [{ startsAt, endsAt }] }` |
| DELETE | `/api/admin/slots/:id` | admin |
| DELETE | `/api/admin/bookings/:id` | admin |
