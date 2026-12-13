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
| Supabase Storage (thumbnails) | 1 GB | Part of the $25/month project | Free plan, no card |
| Tigris (standard and zoom files) | 5 GB | $0.02/GB-month | No card to start. No egress fee |
| Supabase | Free project, pauses when idle | Paid tier needed for commercial use | **Check terms** |
| Vercel | Hobby, non-commercial | Pro tier for commercial use | **Check terms** |
| Turnstile | Free | Free | |
| GitHub Actions | 2000 min/month | — | Backup job is small |

## 3. Per wave

### Wave 1 — 35 users
| Item | Amount | Cost |
|---|---|---|
| Domains | — | $3 |
| Supabase Storage | about 0.6 GB worst case | $0 |
| Tigris | about 4.6 GB worst case, inside the free 5 GB | $0 |
| Supabase | free | $0 |
| Vercel | hobby | $0 |
| **Total** | | **about $3/month** |

### Wave 2 — 500 users
| Item | Amount | Cost |
|---|---|---|
| Domains | — | $3 |
| Supabase Storage | about 2.5 GB, over the free 1 GB | needs the $25/month project |
| Tigris | about 19.5 GB, 14.5 GB over free | about $0.29 |
| Supabase | paid tier | **verify price** |
| Vercel | Pro | about $20 |
| **Total** | | **about $43/month if both paid tiers are needed** |

The $5 target holds only on free tiers. Free tiers restrict commercial use, so the target and the licence terms pull against each other. Decide this at Wave 2, not later. Record the decision in the PRD open decisions table.

### Wave 3 — 2k users
| Item | Amount | Cost |
|---|---|---|
| Supabase Storage | about 10 GB | paid project |
| Tigris | about 78 GB | about $1.46 |
| Supabase | paid, larger | **verify** |
| Vercel | Pro plus usage | **verify** |
| **Total** | | **recompute** |

## 4. Levers if cost rises

1. Tighten the quota from 150 MB to 100 MB for new users.
2. Drop the zoom rendition for older Updates.
3. Serve smaller standards on the Feed (800 px) and the full size on the Project page.
4. Remove orphan objects faster, so you do not pay to store files with no row.
5. Charge for a studio tier before raising the free quota.

## 5. Triggers

| Trigger | Action |
|---|---|
| Tigris above 70% of its free 5 GB | Alert, prune orphans, or accept about $0.02 per GB |
| Supabase Storage above 70% of its free 1 GB | Alert. The 1 GB is the wall that comes first at Wave 2 |
| Supabase free pause risk | Warm-up job every 6 h |
| Any paid feature | Move to paid tiers first |
| Monthly cost above $10 | Recompute this sheet and record why |
