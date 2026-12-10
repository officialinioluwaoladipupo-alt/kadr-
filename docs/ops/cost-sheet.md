# Kadr — cost sheet

Prices are estimates in USD. Confirm each one at purchase. Recompute at every wave.

## 1. Fixed

| Item | Cost | Note |
|---|---|---|
| `getkadr.com` | $10–12/year | Cloudflare Registrar |
| `kadr.co` | $25–30/year | Cloudflare Registrar |
| **Domains total** | about **$3/month** | |

## 2. Variable

| Item | Free tier | Paid | Note |
|---|---|---|---|
| R2 storage | 10 GB | $0.015/GB-month | Free egress |
| Supabase | Free project, pauses when idle | Paid tier needed for commercial use | **Check terms** |
| Vercel | Hobby, non-commercial | Pro tier for commercial use | **Check terms** |
| Turnstile | Free | Free | |
| GitHub Actions | 2000 min/month | — | Backup job is small |

## 3. Per wave

### Wave 1 — 35 users
| Item | Amount | Cost |
|---|---|---|
| Domains | — | $3 |
| R2 | about 5.25 GB worst case | $0 |
| Supabase | free | $0 |
| Vercel | hobby | $0 |
| **Total** | | **about $3/month** |

### Wave 2 — 500 users
| Item | Amount | Cost |
|---|---|---|
| Domains | — | $3 |
| R2 | about 22 GB, 12 GB over free | about $0.20 |
| Supabase | paid tier | **verify price** |
| Vercel | Pro | about $20 |
| **Total** | | **about $43/month if both paid tiers are needed** |

The $5 target holds only on free tiers. Free tiers restrict commercial use, so the target and the licence terms pull against each other. Decide this at Wave 2, not later. Record the decision in the PRD open decisions table.

### Wave 3 — 2k users
| Item | Amount | Cost |
|---|---|---|
| R2 | about 90 GB | about $1.35 |
| Supabase | paid, larger | **verify** |
| Vercel | Pro plus usage | **verify** |
| **Total** | | **recompute** |

## 4. Levers if cost rises

1. Tighten the quota from 150 MB to 100 MB for new users.
2. Drop the zoom rendition for older Updates.
3. Serve smaller standards on the Feed (800 px) and the full size on the Project page.
4. Move media to R2 Class A/B savings by removing orphan objects faster.
5. Charge for a studio tier before raising the free quota.

## 5. Triggers

| Trigger | Action |
|---|---|
| R2 above 70% of free tier | Alert, prune orphans |
| Supabase free pause risk | Warm-up job every 6 h |
| Any paid feature | Move to paid tiers first |
| Monthly cost above $10 | Recompute this sheet and record why |
