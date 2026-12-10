# Kadr — backup and restore

## 1. What is backed up

| Item | Method | Frequency | Kept |
|---|---|---|---|
| Postgres data | `pg_dump` custom format, gzip | Nightly 03:30 WAT | 14 days |
| Postgres schema and policies | In git, as migrations | Each merge | Forever |
| R2 media | Not copied in Phase 1. R2 has its own durability. | — | — |
| Env and secrets | Not in backups. Store in the password manager. | — | — |

Media is not copied because it is the largest cost and the least likely loss. Note the risk: a bad bulk delete removes media with no restore path. Add a weekly R2 file-list snapshot so keys can be rebuilt.

## 2. Job

GitHub Actions, scheduled. Steps:
1. Read the database URL from a secret.
2. Run `pg_dump --format=custom --no-owner`.
3. Encrypt with `age` or `gpg`.
4. Upload to external storage.
5. Write a line to the job log with size and duration.
6. Alert if the job fails or the dump is under 90% of the last size.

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
| Deleted account by mistake | Rows exist for 24 hours. Restore media keys from the snapshot. |
| Provider loss | Restore the latest dump to a new project, update env, redeploy |
