# Kadr — environments and secrets

Variable names only. No values in this file, ever.

## 1. Where each value lives

| Place | Holds |
|---|---|
| Local `.env.local` | Development values, never committed |
| Vercel project settings | Production and preview values |
| Supabase project | Database URL, service role, JWT secret |
| Cloudflare dashboard | Turnstile keys |
| Backblaze B2 | Storage access key, bucket |
| Supabase dashboard | Buckets `kadr-thumbs` and the publishable key |

## 2. Names

### App
| Name | Public | Use |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase endpoint |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable (anon) key, RLS-protected |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://getkadr.com` |
| `NEXT_PUBLIC_SHORT_URL` | yes | `https://kadr.co` |
| `NEXT_PUBLIC_MEDIA_URL` | yes | Public base of the media bucket: `https://media.getkadr.com` later, the B2 friendly URL at first |
| `NEXT_PUBLIC_THUMB_BUCKET` | yes | Optional. `kadr-thumbs` by default |
| `NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN` | yes | `true` shows the email form in development only. `false` in production |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | yes | Turnstile widget |

### Server only
| Name | Use |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Admin writes, cleanup jobs. Server only. |
| `TURNSTILE_SECRET_KEY` | Verify token on the server |
| `S3_ACCESS_KEY_ID` | Backblaze B2 application key ID |
| `S3_SECRET_ACCESS_KEY` | Backblaze B2 application key |
| `S3_BUCKET` | `kadr-media` |
| `S3_ENDPOINT` | Backblaze B2 S3 endpoint |
| `S3_REGION` | Backblaze B2 endpoint region, like `us-west-004` |
| `S3_FORCE_PATH_STYLE` | Optional. `false` only if the store needs it |
| `CONSENT_IP_SALT` | Salt for the hashed IP in `consents` |
| `CRON_SECRET` | Shared secret for scheduled jobs |
| `BACKUP_TARGET_URL` | External storage for nightly dumps |
| `ALERT_WEBHOOK_URL` | Where usage and error alerts go |

## 3. Rules

1. The service role key never reaches the browser. Check the client bundle after each build.
2. Rotate the storage key every 90 days. The Supabase bucket needs no key of its own; it uses the publishable key plus a storage policy.
3. One Cloudflare Turnstile key pair per environment.
4. GitHub Actions secrets hold only what the backup job needs.
5. No secret in a markdown file, a commit, a screenshot or a chat.

## 4. Local setup

1. Copy the template env file to `.env.local` and fill it from the dashboards.
2. Start Supabase locally, or point at a scratch project.
3. Run migrations.
4. Seed test users with different roles: owner, visitor, blocked pair.
5. Start the dev server and open `/welcome`.

## 5. Environment list

| Environment | App | Database | Media | Purpose |
|---|---|---|---|---|
| local | localhost | local or scratch | Supabase `kadr-thumbs-dev`, B2 `kadr-media-dev` | Build and test |
| preview | Vercel preview | scratch | Supabase `kadr-thumbs-dev`, B2 `kadr-media-dev` | Review a branch |
| production | getkadr.com | Supabase main | Supabase `kadr-thumbs`, B2 `kadr-media` | Live |
