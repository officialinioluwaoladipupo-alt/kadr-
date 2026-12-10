# Kadr — wave gates

A wave opens only when every gate passes. Fill in the numbers; do not write "looks fine".

## Gates

| # | Gate | Target | How to read it |
|---|---|---|---|
| 1 | Upload success, mobile data | above 95% | `update_published` / attempts |
| 2 | Median publish time, 6 images, 4G | under 120 s | Publish events |
| 3 | Storage use vs free tier | under 70% | Bucket size / tier |
| 4 | Database use vs free tier | under 70% | Supabase dashboard |
| 5 | Error rate, 5xx | under 1% | Hosting logs |
| 6 | WhatsApp preview | renders on 3 test phones | Manual |
| 7 | `kadr.co` redirect | all paths correct | Manual |
| 8 | Quota-triggered outages | zero | Incident log |
| 9 | Backup restore | tested this wave | `backup-restore.md` |
| 10 | Takedown drill | inside 48 h | Takedown log |
| 11 | Critique rate | 1.5+ per public Update | `metrics.md` |
| 12 | Open incidents | none | Incident log |

## Record

### Wave 1 → 2 (35 → 500)

| Gate | Value | Pass |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
| 8 | | |
| 9 | | |
| 10 | | |
| 11 | | |
| 12 | | |

Decision: open / hold. Date: ____. By: ____.

Also required before Wave 2: Phase 2 features shipped, paid hosting decision made, privacy record reviewed.

### Wave 2 → 3 (500 → 2k)

Same table. Also required: load test done, ranking design agreed, cost recomputed.

### Wave 3 → 4 (2k → 5k)

Same table. Also required: push notification decision, legal review of any new data field.
