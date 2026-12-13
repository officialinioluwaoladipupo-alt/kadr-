# Kadr — launch on a vercel.app name

Short steps for a phone. No secret values go in this file.

## 1. Make the project

1. Open vercel.com and sign in with GitHub.
2. **Add New → Project**.
3. Pick the Kadr repo. If it is not listed, install the Vercel app for that repo first.
4. Keep the defaults: framework **Next.js**, build `npm run build`, install `npm ci`.
5. Open **Settings → General** and set the project name, for example `kadr-app`. The URL becomes `kadr-app.vercel.app`.
6. Deploy once. It can fail now; the env vars come next.

## 2. Add the env vars

Settings → Environment Variables. Add each one to **Production and Preview**.

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `NEXT_PUBLIC_SITE_URL` | `https://kadr-app.vercel.app` |
| `NEXT_PUBLIC_SHORT_URL` | `https://kadr-app.vercel.app` until a short domain works |
| `NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN` | `false` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Turnstile secret, server only |
| `S3_ACCESS_KEY_ID` | Backblaze B2 application key ID |
| `S3_SECRET_ACCESS_KEY` | Backblaze B2 application key |
| `S3_BUCKET` | `kadr-media` |
| `S3_ENDPOINT` | Backblaze B2 S3 endpoint |
| `S3_REGION` | Backblaze B2 endpoint region |
| `NEXT_PUBLIC_MEDIA_URL` | Public friendly URL of the bucket |
| `CRON_SECRET` | Any long random string. The daily jobs stay off until you set it |
| `ALERT_WEBHOOK_URL` | Slack or Discord webhook. Optional |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Backups and cleanup |

Then **Redeploy** so the build reads the new values.

## 3. Supabase settings

Authentication → URL Configuration:

- Site URL: `https://kadr-app.vercel.app`
- Redirect URLs: add `https://kadr-app.vercel.app/auth/callback`
- Keep `http://localhost:3000/auth/callback` for local work.

Google sign-in fails until this is done.

## 4. Run the one-time SQL

Open the SQL editor and run `supabase/run-once/delete_account.sql`. Steps are in `supabase/run-once/README.md`.

## 5. Check the launch

1. Open `https://kadr-app.vercel.app/welcome` on a phone.
2. Sign in with Google. It must return to the app.
3. Finish onboarding, then the follow step.
4. Share a Profile and paste the link. It must start with `https://kadr-app.vercel.app/@`.
5. Open that link in WhatsApp. The card must show the name and role.

## Notes

- The free Hobby plan is for non-commercial use. Move to Pro before you charge money.
- `kadr-app.vercel.app/@handle` works now. Buy `kadr.co`, point it at the app, and set `NEXT_PUBLIC_SHORT_URL` to get `kadr.co/@handle`.
