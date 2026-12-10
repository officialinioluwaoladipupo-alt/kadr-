# Kadr — runbook

Short procedures for the person on call. That person is the owner in Phase 1.

## 1. Deploy

1. Merge to `main`.
2. Vercel builds. Watch the build log.
3. Run migrations: `supabase db push` against the target project.
4. Check `/` and one Profile page.
5. Post one test Update as a second account, then delete it.

Rollback: promote the previous Vercel deployment. Migrations are forward-only, so write them to be additive.

## 2. Restore a backup

Full steps in [backup-restore.md](ops/backup-restore.md). Short form:
1. Download the latest dump.
2. Restore to a scratch project.
3. Run the smoke list in section 8.
4. Point the app at the scratch project only if production is lost.

## 3. Read-only kill switch

Set `settings.kill_switch = 'read_only'`.

Effect: all server actions refuse writes. The UI shows the banner from `copy.md`. Reads continue.

Turn on when: a bad migration, a data leak risk, a runaway cost, or a broken cleanup job that is deleting the wrong rows.

Turn off: after the fix is verified on a staging project.

## 4. Takedown, 48-hour target

1. Request arrives by email at the address in the Terms.
2. Open a `takedowns` row with `received_at`. Note `due_at`.
3. Check the claim: is the work the requester's?
4. If valid: soft delete, purge CDN, delete objects, set `removed`, tell the uploader.
5. If not valid: set `rejected`, reply with the reason.
6. Reply to the requester within 48 hours in every case.

## 5. Suspected data leak

1. Turn on the kill switch.
2. Read the Supabase logs for the affected table.
3. Fix the policy. Test the cases in `rls-matrix.md` section 4.
4. Turn off the switch.
5. Record it in `incident-log.md`. Notify affected users if personal data was exposed, as NDPA 2023 expects.

## 6. Turnstile or Google sign-in fails

1. Check the Cloudflare and Google status pages.
2. Confirm the keys in the hosting environment are present and not expired.
3. If the gate is down, do not bypass it. Show the error and a retry.

## 7. Storage or DB above 70%

1. Read the usage view.
2. Find the top 10 users by bytes.
3. Send the 70% nudge in the app first, before any manual action.
4. If the free tier is at risk, raise the paid tier. Do not delete user data.

## 8. Smoke list, 5 minutes

1. Sign in with Google on a phone.
2. Post a 2-image Update.
3. Like and Critique it from a second account.
4. Reply as the creator.
5. Open `kadr.co/@handle` as a guest: preview appears, contact hidden.
6. Filter Directory by city.
7. Save an Update, then unsave it.
8. Delete the test Update.

## 9. Contact

Put one name and one email per role here before launch: product owner, legal, hosting. Do not put secrets in this file.
