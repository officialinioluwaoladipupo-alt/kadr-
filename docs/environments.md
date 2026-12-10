# Kadr — environments and secrets

Variable names only. No values in this file, ever.

## 1. Where each value lives

| Place | Holds |
|---|---|
| Local `.env.local` | Development values, never committed |
| Vercel project settings | Production and preview values |
| Supabase project | Database URL, service role, JWT secret |
| Cloudflare dashboard | Turnstile keys, R2 token |

## 2. Names

### App
| Name | Public | Use |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase endpoint |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Anon key, RLS-protected |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://getkadr.com` |
| `NEXT_PUBLIC_SHORT_URL` | yes | `https://kadr.co` |
| `NEXT_PUBLIC_MEDIA_URL` | yes | `https://media.getkadr.com` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | yes | Turnstile widget |

### Server only
| Name | Use |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Admin writes, cleanup jobs. Server only. |
| `TURNSTILE_SECRET_KEY` | Verify token on the server |
| `R2_ACCOUNT_ID` | Cloudflare account |
| `R2_ACCESS_KEY_ID` | R2 token |
| `R2_SECRET_ACCESS_KEY` | R2 token |
| `R2_BUCKET` | Bucket name |
| `R2_PUBLIC_HOST` | `media.getkadr.com` |
| `CONSENT_IP_SALT` | Salt for the hashed IP in `consents` |
| `CRON_SECRET` | Shared secret for scheduled jobs |
| `BACKUP_TARGET_URL` | External storage for nightly dumps |
| `ALERT_WEBHOOK_URL` | Where usage and error alerts go |

## 3. Rules

1. The service role key never reaches the browser. Check the client bundle after each build.
2. Rotate the R2 token every 90 days.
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
| local | localhost | local or scratch | R2 dev bucket | Build and test |
| preview | Vercel preview | scratch | R2 dev bucket | Review a branch |
| production | getkadr.com | Supabase main | R2 main | Live |
