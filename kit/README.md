# Unlockd creator kit

The real, working creator site behind the Velvet demo: a fan site and the creator's studio in one
Next.js app. It is built once, deployed into the **creator's own accounts**, and handed over. After
handover it needs no one from Unlockd: there are no scheduled jobs and nothing to renew on our side.

## What it does

**Fan site** (`/`)
- Age gate, then the creator's profile, membership box and feed.
- Locked posts show only a heavily blurred preview made on the server. The full photo is served
  only after checking the visitor's membership, so it can't be opened by guessing its address.
- Join page: Fan and VIP tiers; 1, 3, 6 and 12-month plans with discounts; an optional trial; promo
  codes. Before paying, the fan must tick a box agreeing to the renewal price.
- Fan account page: membership status, payment history, password change, account deletion.
- Terms, privacy and 2257 pages. Anyone can report a post; reports about age or consent hide the
  post immediately.

**Studio** (`/studio`, creator only)
- **Overview:** members, monthly recurring revenue, 30-day revenue, sign-ups and a launch checklist.
- **Posts:** upload up to 20 photos per post, choose who sees each post, pin, edit and delete. Photos
  are converted to WebP and their camera data (GPS, phone model) is removed.
- **Fans:** status filters, search, the source each fan came from (`/?ref=reddit` links) and CSV export.
- **Memberships:** prices, plan discounts, trial and promo codes.
- **Payments:** pick CCBill, Verotel or Test mode, enter the merchant details, copy the webhook URL.
  Shows the payments received and every message the processor sent.
- **Compliance:** the reports queue (remove or keep), the 2257 custodian, terms, privacy and the support email.
- **Settings:** profile, accent colour, avatar and cover, password, signing out other devices, and
  exporting all data as JSON.

## How payments work

The creator opens their own merchant account with an adult-friendly processor, and the money goes
straight to them. The site only records who has access:

1. The fan picks a plan. The site creates a *checkout* and sends the fan to the processor's page
   (a CCBill FlexForm or Verotel FlexPay) with the exact price.
2. The processor reports each event to `/api/payments/<processor>`:
   - **Sale:** the subscription is created.
   - **Renewal:** access is extended.
   - **Cancellation:** access is kept until the paid period ends.
   - **Expiry, refund or chargeback:** access ends.
3. A fan has access while `access_expires_at` is in the future. Every renewal pushes that date
   forward, so nothing has to run on a schedule.

Each message is checked before it is applied:
- **CCBill** messages must carry a secret key in the webhook URL.
- **Verotel** messages must carry a valid SHA-256 signature.

Every message is logged. A message that arrives twice changes nothing, because each processor
transaction ID is stored only once.

> **Before going live:** the CCBill and Verotel adapters follow their published integration formats.
> They were tested here with simulated messages, not with real accounts. Field names can vary with
> an account's setup, so make one real purchase and one cancellation with the creator's account,
> then check Studio → Payments → *Processor messages*.

## Stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 standalone in Docker (`Dockerfile`) | One container; runs anywhere |
| Database | PostgreSQL 16 | The schema migrates itself on start (`lib/migrations.ts`) |
| Photos | Bunny.net Storage and CDN, with token-signed links | Its terms allow adult content; locked links expire after 10 minutes |
| Payments | CCBill or Verotel (Test mode for trying it out) | Adult merchant accounts; Stripe and PayPal don't allow adult content |
| Auth | Built in: scrypt passwords, database sessions | No outside service to pay or lose |

Hosting suggestion: DigitalOcean App Platform with a managed Postgres database, about $25–35 a month
plus Bunny at roughly $1–10 a month. Before deploying, get written confirmation from each provider
that the creator's content is allowed under their terms.

## Deploying for a creator (agency checklist)

Create every account in the **creator's** name, with the creator's payment card.

1. **Bunny.net**
   - Create a Storage Zone and a Pull Zone linked to it.
   - In the Pull Zone, turn on *Token Authentication*.
   - Note the zone name, the storage password, the storage region host, the CDN URL and the token key.
2. **Database:** create a managed PostgreSQL 16 database and copy its connection string
   (it ends with `?sslmode=require`).
3. **App:** deploy the `kit/` folder as a Docker app (App Platform: *Create App → GitHub → source
   directory `kit`*) and set these environment variables:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | the database connection string |
   | `SETUP_CODE` | a random code you send to the creator |
   | `BUNNY_STORAGE_ZONE`, `BUNNY_STORAGE_KEY`, `BUNNY_STORAGE_HOST`, `BUNNY_CDN_URL`, `BUNNY_TOKEN_KEY` | from step 1 |
   | `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | output of `openssl rand -base64 32` |

4. Point the creator's domain at the app and turn on HTTPS.
5. Send the creator the address `https://their-domain/setup` and the setup code. They choose the
   site name, their login email and their password. From then on, `/setup` is closed.
6. Walk them through the launch checklist on the Overview page. Payments start in Test mode;
   they switch to CCBill or Verotel in Studio → Payments once their merchant account is approved.
7. Give them owner access to the hosting, database and Bunny accounts, then remove your own access.

Full list of settings: `.env.example`.

## Local development

```bash
cd kit
cp .env.example .env.local     # point DATABASE_URL at a local Postgres
npm install
npm run dev                    # http://localhost:3400 → /setup (any code works outside production)
```

Without Bunny settings, photos are saved in `./data/media`. That is fine on your own machine, but
not on an app server, where the disk is wiped on every deploy.

To try the whole thing in Docker: `docker compose up --build`, then open http://localhost:3000/setup
and enter the code `local-setup`.

Checks: `npm run lint`, `npm run typecheck`, `npm run build`.

## Not in this version yet

- Video (planned: Bunny Stream).
- Emails: password-reset links and new-post notices. For now, fans write to the support email to
  reset a password.
- Strict age verification in regions that require it (UK, some US states). Planned through
  Go.cam or Didit.
- Segpay, pay-per-view posts, tips and messages.
- Languages other than English.
