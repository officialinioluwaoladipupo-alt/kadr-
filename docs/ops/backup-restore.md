# Kadr — backup and restore

## 1. What is backed up

| Item | Method | Frequency | Kept |
|---|---|---|---|
| Postgres data | `pg_dump` custom format, gzip | Nightly 03:30 WAT | 14 days |
| Postgres schema and policies | In git, as migrations | Each merge | Forever |
| Media: Supabase Storage and Tigris | Not copied in Phase 1. Each store has its own durability. | — | — |
| Env and secrets | Not in backups. Store in the password manager. | — | — |

Media is not copied because it is the largest cost and the least likely loss. Note the risk: a bad bulk delete removes media with no restore path. Add a weekly file-list snapshot of both buckets so keys can be rebuilt.

## 2. Job

The job is `.github/workflows/backup.yml`. It runs on GitHub, not on Vercel, because a dump needs the `pg_dump` tool.

1. The job starts at 02:30 UTC (03:30 WAT) each day. You can also start it by hand: **Actions → Nightly backup → Run workflow**.
2. It installs PostgreSQL 17 tools, the same version as the database.
3. It runs `pg_dump --format=custom --no-owner`, then `gzip`, then `gpg` with AES256.
4. It uploads one file, `kadr-YYYYMMDD-HHMM.dump.gz.gpg`, to `BACKUP_TARGET_URL`.
5. It fails if the dump is under 1 KB, and posts a note to `ALERT_WEBHOOK_URL` when it fails.

Secrets in GitHub → Settings → Secrets and variables → Actions:

| Secret | What it is |
|---|---|
| `DATABASE_URL` | Supabase → Settings → Database → Connection string (URI). Use the session pooler string. |
| `BACKUP_TARGET_URL` | A place that takes a PUT. Example: a Backblaze B2 or Cloudflare R2 bucket URL with a key in the path. |
| `BACKUP_PASSPHRASE` | A long random text you make and keep in your password manager. |
| `ALERT_WEBHOOK_URL` | Optional. Slack or Discord webhook. |

Keep 14 days of files. Each dump is small at this size.

## 2b. Restore one dump

1. Download the newest `kadr-*.dump.gz.gpg`.
2. Decrypt: `gpg --batch --passphrase "$BACKUP_PASSPHRASE" --decrypt -o dump.gz file.gpg`.
3. Unpack: `gunzip -k dump.gz`.
4. Load into a scratch project: `pg_restore --no-owner --no-privileges -d "$SCRATCH_URL" dump`.
5. Run the checks in section 3.

## 3. Restore drill

Do this once before launch, then once per wave.

1. Make a scratch Supabase project.
2. Restore the latest dump.
3. Run migrations from git, to confirm they match.
4. Run the smoke list in `runbook.md` section 8.
5. Check row counts against production for: `profiles`, `projects`, `updates`, `images`, `critiques`.
6. Record the result below.

| Drill | Date | Dump date | Time to restore | Result |
|---|---|---|---|---|
| 1 | | | | |

## 4. Loss scenarios

| Loss | Response |
|---|---|
| Bad migration | Forward fix, or restore to a scratch project and repoint |
| Accidental row delete | Restore into scratch, copy the rows back |
| Deleted account by mistake | The rows are gone at once. Restore from the last nightly dump, and media keys from the snapshot. |
| Provider loss | Restore the latest dump to a new project, update env, redeploy |
