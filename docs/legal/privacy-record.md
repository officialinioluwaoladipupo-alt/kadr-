# Kadr — internal record of processing

> Internal document. Not published. Supports duties under the Nigeria Data Protection Act 2023. Counsel should confirm the format.

## 1. Processing activities

| # | Activity | Data | People | Purpose | Basis | Retention |
|---|---|---|---|---|---|---|
| 1 | Account and sign-in | Email, Google id, handle, name | All users | Run accounts | Contract | Life of account |
| 2 | Public Profile | Name, handle, role, affiliation, city, avatar | All users | Discovery | Contract | Life of account |
| 3 | Contact | One phone number, email or link | Users who add it | Recruitment contact | Consent | Until removed |
| 4 | Content hosting | Images, captions, Medium tags | Creators | Core service | Contract | Until deleted, 30 days in backup |
| 5 | Social actions | Likes, Saves, Critiques, follows | All users | Core service | Contract | Life of account |
| 6 | Consent record | Version, time, hashed IP | All users | Proof of consent | Legal duty | 6 years |
| 7 | Bot protection | Turnstile token | Sign-in and invite | Abuse prevention | Legitimate interest | Not stored |
| 8 | Product events | Event name, ids, counts | All users | Measure targets | Legitimate interest | 12 months |
| 9 | Reports and takedowns | Reporter, target, reason | Reporters, firms | Safety and legal | Legal duty | 2 years |
| 10 | Logs | Request logs | All users | Uptime and faults | Legitimate interest | 30 days |

## 2. Data subjects
Students, interns, architects, visualisers, studio staff. All 18 or older at launch.

## 3. Transfers outside Nigeria
Hosting, database and storage providers may process data outside Nigeria. Record the provider, the region, and the transfer basis for each one before launch. Update the table below.

| Provider | Service | Region | Transfer basis |
|---|---|---|---|
| Supabase | DB and auth | **[verify]** | **[counsel to confirm]** |
| Cloudflare | Turnstile | Global | **[counsel to confirm]** |
| Tigris | Image storage, standard and zoom sizes | Global | **[counsel to confirm]** |
| Vercel | Hosting | Global edge | **[counsel to confirm]** |
| Google | OAuth | Global | **[counsel to confirm]** |

## 4. Risk notes

| Risk | Control |
|---|---|
| Contact link exposed to guests | Server-side view; RLS test case 8 |
| Profile-only Project leak | RLS test cases 2 and 3 |
| Under-18 user | 18+ gate, deletion flow, no minors flow |
| Copying of zoom images | Terms warn; Profile-only option |
| Breach | Kill switch, logs, notice path in `privacy.md` |
| Provider outage or pause | Static fallback, warm-up job, paid tier at Wave 2 |

## 5. Data-subject requests
One inbox. Log each request with date, type and response date. Answer within 30 days. Export uses a script that reads the user's rows and media keys; delete uses the account deletion flow.

## 6. Review
Review this record at each wave, and after any new provider or new data field.
