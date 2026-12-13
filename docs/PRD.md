# Kadr — Product Requirements Document

Version 4.0 (detailed). Base: PRD v3.1.

App: `getkadr.com`. Profile links: `kadr.co`.
Tagline: "Kadr: architecture process, shared."

---

## 1. Vision

Kadr is a mobile-first PWA for architectural process. A user turns sketches, models, drawings and site photos into a shareable Profile and gets structured critique.

The design lives over time, not in one polished post. Each Project is a container. Each Update is a milestone inside it. The Profile shows the work as a history.

**Market:** Nigeria and Africa first.

**Users:** architecture students, SIWES/NYSC interns, practising architects, 3D visualisers, boutique studios.

**Wedge:** solo value first. Post one Update and refresh the Profile in under two minutes. Network effects come later.

**Problem:**
- Process work is scattered across galleries, WhatsApp threads and heavy PDFs.
- Instagram rewards the final render, not the iteration.
- Studios have no light way to find talent from real work.

**Why now:** students already document process on their phones. They lack a place that keeps it in order and gives feedback.

---

## 2. Goals and non-goals

### Goals for Phase 1
1. A user can publish an Update in under two minutes on mobile data.
2. Every public Update can receive a tagged Critique.
3. A Profile is shareable as one short link that renders a good preview in WhatsApp.
4. A studio can filter the Directory and reach a person.

### Non-goals for Phase 1
- Ranking or recommendation.
- Push notifications.
- Direct messages.
- Paid tiers.
- Co-authorship.
- Federated publishing.
- Native apps.

---

## 3. Vocabulary

| Term | Meaning |
|---|---|
| Profile | Public page with Top-3 pinned Projects and full history |
| Project | Container tracking a design over time |
| Update | Milestone post of 1–8 images inside a Project |
| Feed | Main stream |
| Critique | Threaded feedback with an optional lens tag |
| Lens | Concept, Spatial Flow, Massing, Climate & Site, Tectonics, Praise |
| Like | Peer appreciation |
| Saved | Saved Updates (Collections in Phase 2) |
| Medium tag | Per-image: Hand-Drawn, Physical Model, CAD/BIM, 3D Render, Site Photo, AI-Assisted |
| Open to work | Availability badge: SIWES, NYSC, freelance, studio roles |
| Co-author | Shared Project authorship (Phase 2) |

"Critique" stays a product term because it is the differentiator.

---

## 4. Personas

| Persona | Need | Success moment |
|---|---|---|
| Student (200–400L) | Wants feedback that is not just likes | Gets a lens-tagged Critique and replies to it |
| SIWES/NYSC intern | Wants to be findable for work | A studio opens their contact link |
| Practising architect | Wants to show process to peers | Pins three Projects and shares the link |
| 3D visualiser | Wants a portfolio without a website | Shares `kadr.co/@handle` instead of a PDF |
| Boutique studio | Wants to scout talent from real work | Filters Directory by school, city, Open to work |

---

## 5. Scope by phase

### Phase 1 — launch, about 35 users
- Google sign-in, invite code, Cloudflare Turnstile.
- Onboarding: name, @handle, role, affiliation, city, Open to work, contact link, 18+ confirmation, terms and privacy acceptance.
- Composer: new or existing Project, up to 8 images, Medium tag and caption per image, reordering, drafts.
- Project timeline with swipe view, zoom on up to 2 drawing images per Update.
- Profile with Top-3 pinning, signed-in-only contact reveal, Share action, cached WhatsApp preview from the cover thumbnail.
- Feed: Explore (reverse-chronological) and Following. Twelve items per page.
- Critiques: threaded, lens tag optional.
- Like. Simple Saved list.
- Directory: @handle lookup, filters for school/firm, city, role, Open to work.
- Report, Block, takedown path, self-serve account deletion.
- Nightly backups, usage alerts at 70%, read-only kill switch.

### Phase 2 — about 500 users
- Category chips on Explore: Built & Site, Studio & Concepts.
- Saved Collections.
- In-app notification badge.
- Co-author, with the rules in section 9.3.

### Phase 3 — 2k+ users
- Pre-computed ranking: Likes, Saves, Critiques, creator replies, time decay, new-Update boost, creator pacing, anti-gaming on replies.
- Seen-state handling.
- Push notifications. Firebase FCM is an option here only.
- Richer search.
- Paid-tier evaluation.
- Optional ActivityPub, only if demand appears.

---

## 6. Screens

Routes and full detail: [screens.md](screens.md).

1. **Welcome** — `getkadr.com/welcome`. Cover gallery, tagline, invite check, sign-in, guest browsing.
2. **Onboarding** — `/onboarding`. One screen, 18+ confirmation, terms and privacy.
3. **Feed** — `/`. Explore and Following tabs.
4. **Project timeline** — `/p/[username]/[slug]`.
5. **Composer** — `/new`.
6. **Profile** — `/u/[username]`, alias `kadr.co/@username`.
7. **Directory** — `/directory`.
8. **Saved** — `/saved`.

Bottom nav: Feed, Directory, + Update, Saved, Profile.

---

## 7. Feed rules

### Phase 1
- Both tabs are reverse-chronological.
- Page size 12, keyset pagination on `(published_at, id)`. No offset, so pages stay stable.
- Explore shows a "Needs first Critique" strip: Updates with zero Critiques, newest first, at most 5.
- Following shows Updates from followed Profiles and Projects the user follows.
- Blocked pairs are filtered on both tabs.

### Phase 3 ranking
Score inputs:
- Likes, Saves, Critiques.
- Creator replies to other people's Critiques on their own Update. Self-replies do not count.
- Time decay, half-life 36 hours.
- New-Update boost for the first 6 hours.
- Per-creator cap: at most 2 items from one creator per page.

Score is pre-computed into a table. Pagination reads that table, so pages stay stable.

---

## 8. Data and privacy rules

### 8.1 Age and consent
- 18+ only at launch. Many 100L students may be under 18, and NDPA 2023 requires parental consent for children's data.
- A minors flow needs legal sign-off before it is built.
- Record terms and privacy version with a timestamp, plus IP hash. Store in `consents`.

### 8.2 Data residency
- Host app and database in the nearest available region to West Africa. Verify the live region list before you commit.
- If data is processed outside Nigeria, state the cross-border transfer basis in the privacy policy.

### 8.3 Contact privacy
- Contact links show only to signed-in users. Guests see a prompt to sign in.
- One contact field. A phone number with a country code shows a WhatsApp button, an email shows Email, and any other link shows its domain.
- Report and Block work in-app on any Profile, Update or Critique.

### 8.4 Professional and IP safeguards
- Pre-publish reminder: "Only post work you have permission to share."
- Takedown path for firms with a 48-hour response target and cache purge.
- Zoom files cannot be fully protected from copying. Say so in the Terms and offer a Profile-only option.
- The AI-Assisted tag is self-declared. The UI says so.

---

## 9. Collaboration rules

### 9.1 Project privacy
Two values only: **Public** and **Profile only**. The setting applies to the Project and to every child Update, image, Like and Critique. There is no per-Update override in Phase 1.

### 9.2 Ownership and deletion
- Owner may delete a Project or an Update at any time. Storage frees at once.
- Deleting a Project deletes its Updates, images, Likes and Critiques after a 24-hour undo window.

### 9.3 Co-authors (Phase 2)
- Maximum 2 co-authors per Project.
- The Project appears on a co-author's Profile only after that person accepts.
- Storage counts against the uploader's quota only.
- If the owner deletes the Project, accepted co-authors get a choice: ownership transfer, or a retained copy of their credited Project. Nothing is silently erased.

---

## 10. Media and quota

- **150 MB per user** in beta. Adjust per wave.
- Deleting an Update or image frees quota immediately.
- Usage meter in the Composer.

| File | Target size |
|---|---|
| Thumbnail | about 30 KB |
| Standard | about 120 KB |
| Zoom | 400–600 KB |

A 6-image Update with one zoom file is about 1.4 MB. 150 MB holds about 100 Updates, roughly a year of weekly logging.

Uploads on poor networks:
- Sequential on-device compression.
- Resumable multipart upload.
- Per-image retry.
- Draft persistence.

Full detail: [media-pipeline.md](media-pipeline.md).

---

## 11. Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js `with-supabase` starter, Tailwind, shadcn/ui |
| Auth and DB | Supabase: Google auth, Postgres, row-level security |
| Storage | Two stores: Supabase Storage bucket `kadr-thumbs` for thumbnails, Tigris bucket `kadr-media` for standard and zoom files |
| Uploads | Signed single-part uploads straight from the browser to each store |
| Compression | `browser-image-compression`, with HEIC fallback |
| PWA | Serwist |
| Bot gate | Cloudflare Turnstile (`@marsidev/react-turnstile`) |
| Feed data | TanStack Query infinite pagination |
| Backups | GitHub Actions nightly dump to external storage |
| Domains | Cloudflare Registrar |

**Not used:** Mastodon, Pixelfed or other federated platforms. Firebase is not the primary backend: Directory filters, threaded Critiques and privacy rules fit Postgres and RLS better, and per-read billing is a cost risk.

**Fallback:** T3 (Next.js, Prisma, Auth.js) with Neon Postgres, if Supabase fails.

**Risks to check before committing:**
- Supabase free projects pause after about a week of inactivity. Keep the project warm, or budget for a paid tier.
- Verify available regions and each library's last commit and open issues. The list above is from memory, not a live check.

---

## 12. Infrastructure and cost

### Capacity
- Thumbnails are about 13% of all bytes and go to Supabase Storage: 1 GB free, then part of the $25/month project.
- The rest goes to Tigris: 5 GB free, no card, then $0.02/GB-month with no egress fee.
- 35 users × 150 MB = 5.25 GB worst case, inside both free tiers.
- 500 users at about 30% average fill ≈ 22 GB. Tigris holds about 19.5 GB of it for about $0.29/month; Supabase Storage would need the paid project for its 2.5 GB.
- Recompute at each wave. Load test before Wave 3.

### Cost target
- Domains: `getkadr.com` about $10–12/year, `kadr.co` about $25–30/year. About $3/month.
- Target: **under about $5/month all-in through 500 users.**
- No paid features until after migration to paid hosting and DB tiers, because free tiers restrict commercial use.

### Safeguards
- Cached pages for Feed and public Profiles, so only personal actions hit live database reads.
- Nightly backups, one restore tested before launch.
- 70% usage alerts.
- Read-only kill switch.

Detail: [cost-sheet.md](ops/cost-sheet.md).

---

## 13. Rollout — 12 weeks, part-time

| Weeks | Focus |
|---|---|
| 1–2 | Starter setup, domains, schema and RLS, Google auth, Turnstile and invite gate, 18+ consent, Terms and Privacy |
| 3–4 | Media pipeline: compression, resumable upload, quota, orphan cleanup, kill switch |
| 5–6 | Composer, Project timeline, zoom |
| 7–8 | Profile, `kadr.co` alias routing, Directory, link previews, Like, Saved |
| 9–10 | Feed, Critiques, Report/Block/deletion, backups, monitoring |
| 11 | Low-end device and slow-network testing, legal review, takedown drill |
| 12 | Seed launch, about 35 users |

**Seeding:** about 70% students and interns from major schools, 30% practitioners and studios in Lagos and Abuja. Recruit through the TTA audience first. Run 2–3 live crit sessions in the first month so Critiques have a reason to happen.

**Waves:** 35 → 500 → 2k → 5k. Open the next wave only when quotas, error rates and WhatsApp previews hold. Ship Phase 2 before Wave 2. Ship Phase 3 before Wave 3.

Gate detail: [wave-gates.md](ops/wave-gates.md).

---

## 14. Success targets, first 30 days

| Area | Target |
|---|---|
| Activation | 45%+ of onboarded users post an Update within 48 hours |
| Critique | 1.5+ Critiques per public Update in the seed wave; 2.5+ by Wave 2 |
| Critique depth | 50%+ of public Updates get a creator reply |
| Sharing | 30%+ of active creators share their `kadr.co` link within 7 days |
| Studio value | 5+ studios use Directory filters; 3+ Open to work contacts made |
| Reliability | Upload success above 95% on mobile data |
| Cost | Zero quota-triggered outages; under 70% free-tier use per wave |

Definitions and events: [metrics.md](metrics.md).

---

## 15. Risks

| Risk | Effect | Response |
|---|---|---|
| Supabase free project pauses | Site down in build phase | Weekly warm-up job; budget paid tier at Wave 2 |
| Free tier limits commercial use | Policy breach | Move to paid tiers before any paid feature |
| Storage growth above plan | Cost rise | Quota, 70% alerts, recompute at each wave |
| Low-end Android cannot compress 2400 px | Upload fails | Test before Composer sign-off; fall back to 1600 px |
| WhatsApp preview breaks | Sharing target missed | Cache preview per Project; check at each wave |
| Firm takedown request | Legal pressure | 48-hour path, cache purge, named contact |
| Copying of zoom files | IP loss | State in Terms; offer Profile-only |
| Under-18 sign-up | NDPA breach | 18+ gate, no minors flow without counsel |

---

## 16. Open decisions

| # | Decision | Owner | Needed by |
|---|---|---|---|
| 1 | Paid Supabase tier at Wave 2 or Wave 3 | Owner | Week 8 |
| 2 | Minors flow: build or not | Owner plus counsel | After launch |
| 3 | ActivityPub: build or not | Owner | Phase 3 |
| 7 | ~~Storage~~ Closed: two stores, thumbnails on Supabase Storage and standard plus zoom on Tigris | Owner | Week 3 |
| 4 | ~~Contact link format~~ Closed: one field; phone with country code shows WhatsApp, email shows Email, else a link | Owner | Week 2 |
| 5 | Zoom file cap per Update: fixed 2, or size-based | Owner | Week 5 |
| 6 | ~~Deletion window~~ Closed: immediate delete through `delete_my_account()` | Owner | Week 9 |

---

## 17. Acceptance for launch

Phase 1 is done when all of these are true:
1. A new user signs in with Google, passes Turnstile, enters an invite code, accepts terms, and posts an Update.
2. The Update appears on their Profile and on Explore.
3. Another user posts a threaded Critique with a lens tag, and the creator replies.
4. A guest opens `kadr.co/@handle`, sees pinned Projects, and cannot see contact details.
5. A studio filters Directory by school, city and Open to work, and opens a signed-in contact reveal.
6. A report leads to a takedown, and the media cache is purged.
7. A user deletes their account, and all rows and media are gone.
8. A restore from the nightly backup is tested once.
9. The read-only switch works.
