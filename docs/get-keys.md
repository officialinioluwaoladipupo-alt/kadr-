# Kadr — how to get each key

Short steps for a phone. Do them in this order. Never paste a secret in a chat, an issue or a commit.

Where each value goes:
- **Freebuff** → Settings → Project settings → Secrets. This lets the agent run checks.
- **Vercel** → your project → Settings → Environment Variables. This is what the live app uses.

Add each value to both places.

---

## 1. Supabase URL and publishable key

1. Open supabase.com and sign in.
2. Pick the project `Kadr` (ref `elsnplbmmymcrqfhlasm`).
3. Click **Connect** at the top. The dialog shows the Project URL and the publishable key.
4. If you cannot see it, open **Settings → API Keys** and use the **Publishable and secret API keys** tab.
5. Copy two values:
   - Project URL, like `https://xxxx.supabase.co` → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key, starts `sb_publishable_` → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

If the project only shows older keys, the `anon` key works in the same place. Supabase retires `anon` at the end of 2026. Move to the publishable key when you can.

**Optional, for backups:** on the same page, copy a secret key (`sb_secret_…`) or the legacy `service_role` key into `SUPABASE_SERVICE_ROLE_KEY`. Server only. Never let it reach the browser.

**Also needed, no key:** in the same dashboard, open **Authentication → URL Configuration**.
- Site URL: your app URL.
- Redirect URLs: add `https://your-app.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`.

---

## 2. Google sign-in

1. Open console.cloud.google.com.
2. Create a project, or pick one.
3. **APIs & Services → OAuth consent screen.** Choose External, fill the app name and your email, then save.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID.**
5. Type: **Web application**.
6. Authorised JavaScript origins: `https://your-app.vercel.app` and `http://localhost:3000`.
7. Authorised redirect URI: `https://elsnplbmmymcrqfhlasm.supabase.co/auth/v1/callback`. This is Supabase, not your app. Get the exact value from Supabase → Authentication → Providers → Google.
8. Copy the Client ID and Client secret.
9. In Supabase → Authentication → Providers → Google: turn it on, paste both values, save.

Google needs no value in Vercel. Supabase holds it.

---

## 3. Supabase Storage bucket (thumbnails)

No key to copy. It uses the Supabase project from step 1.

1. Open supabase.com and pick the project `Kadr`.
2. Click **Storage** in the left menu.
3. Click **New bucket**.
4. Name: `kadr-thumbs`.
5. Turn **Public bucket** on. Images are public, like the Feed.
6. Set **File size limit** to 2 MB. A thumbnail is about 30 KB; a zoom file can reach 1 MB.
7. Create it.
8. For local work, make a second bucket `kadr-thumbs-dev` with the same settings.

That is all. The app reads `<project URL>/storage/v1/object/public/kadr-thumbs/<key>`, so guests can see thumbnails without signing in.

---

## 4. Media bucket (standard and zoom files) — optional at first

**Skip this step to start free.** Without S3 values, all three files (thumb, standard, zoom) go to the public Supabase bucket from step 3. The free Supabase plan holds 1 GB in total, so this suits a first test, not 500 users.

B2 **Private** needs no card. The app now reads private files itself at `/api/media/<key>`, so a private bucket works and no public link is needed.

When you pass 1 GB, add Backblaze B2 Private. The free plan is 10 GB, and it works in Nigeria. The app reads any S3-compatible store, so you can change the provider later and only change values. B2 public buckets ask for a card or one $1 payment. Cloudflare R2 needs a card. Wasabi and IDrive e2 are paid.

1. Open backblaze.com and sign up with your email. Pick the free account.
2. Open **Buckets** → **Create a Bucket**.
3. Name: `kadr-media`. Type: **Private**. Private needs no card and no fee.
4. Open the bucket details. Copy the **S3 endpoint**, like `s3.us-west-004.backblazeb2.com` → `S3_ENDPOINT`.
5. Copy the region only, like `us-west-004` → `S3_REGION`. Do not add `s3.` in front and do not add `.backblazeb2.com`. The app cleans these two parts if you add them.
6. Leave `NEXT_PUBLIC_MEDIA_URL` empty. A private bucket has no public link. The app makes its own link.
7. Open **Application Keys** → **Add a New Application Key**. This form has no values to copy yet.
8. Fill the form: name `kadr-upload`, allow access to `kadr-media` only, type of access **Read and Write**.
9. Click **Create New Key**. The next screen shows the two values. The secret shows one time only, so copy it at once:
   - keyID → `S3_ACCESS_KEY_ID`
   - applicationKey → `S3_SECRET_ACCESS_KEY`
10. Set `S3_BUCKET` = `kadr-media`.
11. For local work, make a second bucket `kadr-media-dev` and use its values in `.env.local`.

Other stores that also work, with the same names:
- **Cloudflare R2**: 10 GB free, free download. It needs a card before you can turn it on.
- **Wasabi** and **IDrive e2**: paid, small monthly price.
- **Supabase Storage only**: no new account. The free plan holds 1 GB. Use it for a small first test, not for 500 users.

If the store needs a full host name per bucket, set `S3_FORCE_PATH_STYLE=false`. B2 and R2 work with the default.

---

## 5. Turnstile keys

1. In the Cloudflare dashboard, open **Turnstile**.
2. **Add widget**.
3. Name: `Kadr`.
4. Hostnames: `your-app.vercel.app`, `localhost`. Add `getkadr.com` and `kadr.co` later.
5. Widget mode: **Managed**.
6. Create it. Copy two values:
   - Site Key → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - Secret Key → `TURNSTILE_SECRET_KEY`

Turnstile is free.

---

## 6. Vercel token, only if the agent deploys

1. Open vercel.com and sign in.
2. Click your avatar → **Account Settings** → **Tokens**.
3. **Create Token**. Name it `kadr-deploy`. Scope: your personal account. Expiry: 30 days.
4. Copy it once → `VERCEL_TOKEN`.

If you connect the GitHub repo in the Vercel dashboard instead, skip this. Pushes deploy on their own.

---

## 7. Random values you make yourself

- `CRON_SECRET`: any long random text. Example: open a password generator and take 32 characters. The two daily jobs do not run without it. They answer 503 until you set it.
- `CONSENT_IP_SALT`: same, 32 random characters.
- `BACKUP_PASSPHRASE`: same, 32 random characters. Keep it in your password manager. A backup you cannot decrypt is no backup.

## 7b. Backup values

These three go in GitHub, not in Vercel: repo → **Settings → Secrets and variables → Actions → New repository secret**.

1. `DATABASE_URL`: Supabase → **Settings → Database → Connection string → URI**. Copy it and put your database password in place of `[YOUR-PASSWORD]`. Use the session pooler address, port 5432.
2. `BACKUP_TARGET_URL`: a place that takes a file with `PUT`. Example: an R2 or B2 bucket address with an access key in the path. No card at signup for B2.
3. `BACKUP_PASSPHRASE`: the value from step 7.

`ALERT_WEBHOOK_URL` is optional. It takes a Slack or Discord webhook.

## 8. Check the list

Before you hand anything over, these should exist:

| Name | From |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase |
| `NEXT_PUBLIC_SITE_URL` | You, the app URL |
| `NEXT_PUBLIC_SHORT_URL` | You, same as site URL at first |
| `NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN` | `false` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile |
| `S3_ENDPOINT` | Backblaze B2 bucket details |
| `S3_REGION` | Backblaze B2 endpoint region |
| `S3_ACCESS_KEY_ID` | Backblaze B2 application key |
| `S3_SECRET_ACCESS_KEY` | Backblaze B2 application key |
| `S3_BUCKET` | `kadr-media` |
| `NEXT_PUBLIC_MEDIA_URL` | Public friendly URL of the bucket |
| `CRON_SECRET` | You |
| `ALERT_WEBHOOK_URL` | Optional |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase, server only |
| `DATABASE_URL` | Supabase, GitHub secret only |
| `BACKUP_TARGET_URL` | Your storage, GitHub secret only |
| `BACKUP_PASSPHRASE` | You, GitHub secret only |
| `VERCEL_TOKEN` | Vercel, only for agent deploys |

The two Supabase values and the two URL values are enough to boot the app. Turnstile stays off until its keys are in. Uploads need only the Supabase `kadr-thumbs` bucket. The S3 values are optional, and you add them when you pass 1 GB.
