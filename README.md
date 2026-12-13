# Kadr — architecture process, shared

Kadr is a mobile-first PWA for architectural process. Post the process, not just the render.
Share `kadr.co/@username` and get critique with a lens.

App: `getkadr.com`. Profile links: `kadr.co/@username`.

## What is in this folder

| Part | What it holds |
|---|---|
| `app/` | The running Next.js app |
| `components/` | UI parts: feed card, composer, critique form, sheets, buttons |
| `lib/data/` | Types, queries, actions and Supabase row mapping |
| `lib/supabase/` | Browser client, server client and the session proxy |
| `supabase/migrations/` | Eight SQL files: schema, grants, triggers, row level security and follower counts |
| `supabase/run-once/` | SQL to paste into the live project by hand, one time |
| `docs/` | PRD, screens, copy, data model, runbook and legal drafts |
| `design-system/` | Colour, type, tokens and the Tailwind theme |

## Run it

```bash
npm ci
cp .env.example .env.local   # fill the two Supabase values
npm run dev
```

Open `http://localhost:3000`.

The app reads the live Supabase project and needs its two public keys in `.env.local`.
The names are in `.env.example` and `docs/environments.md`.
Google sign-in, Turnstile and uploads wait for the dashboard settings for each service.

## Sign-in and data

- Google sign-in runs through Supabase OAuth. `/auth/callback` trades the code for a cookie session.
- A new user lands on `/onboarding`. One screen asks for name, @handle, the invite code when Welcome did not pass one, 18+ and terms. It writes the Profile row and the consent rows.
- The next screen is `/onboarding/follow`. It suggests people to follow, then sends the user to the Feed. Role, school or firm, city, contact link and bio stay in Settings.
- Guests read the Feed, Profiles, Projects and Directory. Contact links go only to signed-in readers.
- `supabase/seed.sql` adds four demo Profiles, three Projects and sample Updates. The accounts use the password `kadr-demo-2026` with the email provider. Skip the file for an empty database.
- Photos are resized in the browser to three WebP files. Thumbnails go to the Supabase `kadr-thumbs` bucket. Standard and zoom files go to Tigris `kadr-media`. The `images` table holds keys, not data.

## Routes

| Route | What it shows |
|---|---|
| `/` | Feed. Tabs: Explore and Following |
| `/welcome` | Sign-in entry |
| `/onboarding` | One screen: name, handle, invite code, 18+, terms |
| `/onboarding/follow` | Follow suggestions. Last step before the Feed |
| `/directory` | Find people. Filter by school or firm, city, role, Open to work |
| `/new` | Composer. Text, photo, project fields, draft save |
| `/saved` | Your saved Updates |
| `/settings` | Profile fields, blocked list, sign out, delete account |
| `/u/[username]` | Profile |
| `/@handle` | Short Profile link. Rewrites to `/u/handle` |
| `/p/[username]/[slug]` | Project, Updates and critiques |
| `/terms`, `/privacy`, `/takedown` | Legal pages |

## Checks

```bash
npx tsc --noEmit
npm run build
npm run lint
```

## Database

`supabase/migrations/` holds eight files, in order:

1. `profiles` and `consents`
2. `projects` and `updates`
3. social: saves, likes, follows, blocks, reports
4. system: critiques, consents, jobs
5. row level security policies
6. triggers, including the two zoom images rule
7. `profile_stats`, the follower counts
8. functions, including `redeem_invite`

The live project `Kadr` already holds this schema. The files parse clean and stay in step with it. To build a second environment, apply them with:

```bash
supabase link --project-ref <ref>
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
```

Then run the 16 cases in `docs/rls-matrix.md`.

Note: the live project has no migration history table, so run new SQL by hand or start a fresh project for `db push`.

Run the SQL in `supabase/run-once/` by hand before you test account deletion. The live project has no migration history, so these files are kept apart from `migrations/`. The steps are in `supabase/run-once/README.md`.

## Open items

- Add the app origin to Supabase → Authentication → URL Configuration. Local sign-in uses `http://localhost:3000/auth/callback`.
- The Turnstile widget stays off until its two Cloudflare keys are set. Uploads wait for the `kadr-thumbs` bucket and the four Tigris values.
- Invite codes are required at Onboarding. Codes are in the `invites` table; five test codes start `KADR-BETA-`.
- Account deletion is immediate. The function removes the auth user; foreign keys remove the Profile and all child rows.
- Share links use `/@handle` on the site host, or `/@handle` on the short domain when `NEXT_PUBLIC_SHORT_URL` has a different host.
- Built: zoom viewer, Top-3 pinning, 12-per-page Feed, analytics events in `events`, the `kill_switch` read-only gate, the 70% usage check at `/api/cron/usage`, and link preview data for each Profile and Project.
- Built: two-store uploads with signed links, the Turnstile widget on Welcome and Onboarding, the orphan sweep at `/api/cron/sweep`, and the nightly backup in `.github/workflows/backup.yml`. The two daily jobs are scheduled in `vercel.json`.
- Not tested yet: a real upload and the two jobs. They need the buckets, the Tigris values and the backup secrets first.
- Twelve of the sixteen RLS cases in `docs/rls-matrix.md` have passed by hand. Run the rest.
- `NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN=true` shows a test sign-in form on `/welcome`. Keep it `false` for launch.
- Three PRD decisions stay open: paid tier timing, minors flow, ActivityPub. Closed: storage (thumbnails on Supabase Storage, standard and zoom on Tigris). Closed: contact format (one field: phone with country code shows WhatsApp, email shows Email, else a link), zoom cap (two), and account deletion (immediate).
- All legal files are drafts. Nigerian counsel must review them before launch.
- Nothing is deployed.

## Docs

### Product

| Doc | What it holds |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Full product requirements, phases, rules, risks |
| [docs/screens.md](docs/screens.md) | One block per screen: route, states, actions, acceptance |
| [docs/copy.md](docs/copy.md) | Fixed UI strings |
| [docs/metrics.md](docs/metrics.md) | Metric definitions and analytics events |

### Technical

| Doc | What it holds |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Stack, data flow, upload and share paths |
| [docs/data-model.md](docs/data-model.md) | Tables, columns, keys, relationships |
| [docs/rls-matrix.md](docs/rls-matrix.md) | Who can read and write each table, with test cases |
| [docs/media-pipeline.md](docs/media-pipeline.md) | Compression, upload, quota, cleanup, purge |
| [docs/environments.md](docs/environments.md) | Environment variable names and where they live |
| [docs/get-keys.md](docs/get-keys.md) | Steps to get each key from Supabase, Google, Cloudflare and Vercel |
| [docs/launch-vercel.md](docs/launch-vercel.md) | Steps to launch on a vercel.app name |
| [docs/testing-plan.md](docs/testing-plan.md) | Device, network and gate checks |
| [docs/runbook.md](docs/runbook.md) | Deploy, roll back, restore, kill switch, takedown |

### Legal

| Doc | What it holds |
|---|---|
| [docs/legal/terms.md](docs/legal/terms.md) | Terms of Service draft |
| [docs/legal/privacy.md](docs/legal/privacy.md) | Privacy policy draft |
| [docs/legal/takedown.md](docs/legal/takedown.md) | Takedown policy |
| [docs/legal/privacy-record.md](docs/legal/privacy-record.md) | Internal record of processing (NDPA 2023) |

All legal files are **drafts**. Nigerian counsel must review them before launch.

### Operations

| Doc | What it holds |
|---|---|
| [docs/ops/incident-log.md](docs/ops/incident-log.md) | Running record of faults and fixes |
| [docs/ops/backup-restore.md](docs/ops/backup-restore.md) | Backup schedule and tested restore |
| [docs/ops/wave-gates.md](docs/ops/wave-gates.md) | Numbers to check before the next wave |
| [docs/ops/cost-sheet.md](docs/ops/cost-sheet.md) | Cost model, recomputed at each wave |

### Design system

| File | What it holds |
|---|---|
| [design-system/design-system.md](design-system/design-system.md) | Colour, type, shape, component rules |
| [design-system/tokens.json](design-system/tokens.json) | Tokens in JSON |
| [design-system/tokens.css](design-system/tokens.css) | CSS variables and utility classes |
| [design-system/tailwind.theme.ts](design-system/tailwind.theme.ts) | Tailwind theme block |

## Source note

The product decisions come from Kadr PRD v3.1. The visual tokens come from five reference images supplied by the owner. Colours taken from the images are marked with a confidence level. Background and glow values are estimates until a pixel sampler confirms them.
