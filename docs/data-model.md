# Kadr — data model

Postgres on Supabase. `uuid` primary keys unless stated. All tables have `created_at timestamptz not null default now()`.

## 1. Tables

### profiles
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK, equals `auth.users.id` |
| handle | citext | unique, 3–20 chars, `^[a-z0-9_]+$`, reserved list blocked |
| display_name | text | 1–60 chars |
| role | text | enum: student, intern, architect, visualiser, studio, other |
| affiliation | text | school or firm, nullable |
| city | text | nullable |
| open_to_work | boolean | default false |
| work_tags | text[] | siwes, nysc, freelance, studio |
| contact_url | text | one phone number, email or link, nullable |
| avatar_key | text | Thumb key in Supabase Storage, nullable |
| bio | text | optional, 280 chars |
| onboarded_at | timestamptz | null until Onboarding is done |
| deleted_at | timestamptz | soft delete |

### consents
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK profiles |
| kind | text | terms, privacy, age_18 |
| version | text | for example `2026-12-01` |
| accepted_at | timestamptz | |
| ip_hash | text | salted hash, not the address |

### invites
| Column | Type | Notes |
|---|---|---|
| code | text | PK |
| created_by | uuid | nullable for seed codes |
| used_by | uuid | nullable |
| used_at | timestamptz | nullable |
| wave | int | 1, 2, 3 |

### projects
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| owner_id | uuid | FK profiles |
| slug | text | unique per owner |
| title | text | 1–80 chars |
| summary | text | optional |
| privacy | text | `public` or `profile_only` |
| pinned_rank | smallint | 1–3 or null; unique per owner where not null |
| cover_image_id | uuid | FK images, nullable |
| updated_at | timestamptz | touched on new Update |
| deleted_at | timestamptz | |

### updates
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| project_id | uuid | FK projects |
| author_id | uuid | FK profiles |
| caption | text | 0–600 chars |
| image_count | smallint | 1–8 |
| byte_size | bigint | sum of image bytes |
| published_at | timestamptz | index for feed |
| critique_count | int | denormalised, trigger-maintained |
| like_count | int | denormalised |
| save_count | int | denormalised |
| deleted_at | timestamptz | |

### images
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| update_id | uuid | FK updates |
| position | smallint | 0–7 |
| key_thumb | text | Supabase Storage key, `kadr-thumbs` bucket, about 30 KB |
| key_standard | text | Tigris key, `kadr-media` bucket, about 120 KB |
| key_zoom | text | Tigris key, null unless zoomable |
| bytes | bigint | all renditions for this image |
| medium | text | hand_drawn, physical_model, cad_bim, render_3d, site_photo, ai_assisted |
| caption | text | optional, 140 chars |
| width | int | |
| height | int | |

### critiques
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| update_id | uuid | FK updates |
| author_id | uuid | FK profiles |
| parent_id | uuid | null for top-level; one level only |
| body | text | 1–2000 chars |
| lens | text | nullable: concept, spatial_flow, massing, climate_site, tectonics, praise |
| deleted_at | timestamptz | |

### likes, saves, follows
`likes(user_id, update_id)` PK composite. `saves(user_id, update_id)` PK composite. `follows(follower_id, followee_id)` PK composite. Self-follow blocked by check constraint.

### blocks
`blocks(blocker_id, blocked_id)` PK composite. A trigger also inserts the reverse row, so a block hides both ways.

### reports
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| reporter_id | uuid | |
| target_type | text | profile, update, critique |
| target_id | uuid | |
| reason | text | spam, harassment, copyright, private_info, other |
| note | text | optional |
| status | text | open, actioned, rejected |
| resolved_at | timestamptz | |

### takedowns
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| requester_email | text | firm contact |
| target_type | text | |
| target_id | uuid | |
| received_at | timestamptz | starts the 48-hour clock |
| due_at | timestamptz | received_at + 48 h |
| status | text | open, removed, rejected |
| purged_at | timestamptz | media cache purge time |

Each rendition has one fixed home: thumbnails in Supabase Storage, standard and zoom files in Tigris. The column name tells you the store, so there is no `store` column.

### usage
| Column | Type | Notes |
|---|---|---|
| user_id | uuid | PK |
| bytes_used | bigint | recomputed from `images` on delete |
| updated_at | timestamptz | |

### settings
Small key/value table for the kill switch and wave number. `kill_switch` = `off`, `read_only`, `on`.

### events
Analytics. See `metrics.md`. Written server-side only.

### feed_scores (Phase 3)
Pre-computed ranking rows: `update_id`, `score`, `computed_at`. Read by pagination, so pages stay stable.

## 2. Relationships

```
profiles 1---n projects 1---n updates 1---n images
updates 1---n critiques (self-referencing parent_id)
profiles 1---n likes / saves / critiques
profiles 1---n follows (follower / followee)
projects 1---1 cover_image
profiles 1---1 usage
```

## 3. Indexes

- `updates (published_at desc, id desc)` — feed keyset.
- `updates (project_id, published_at desc)` — timeline.
- `updates (author_id, published_at desc)` — profile history.
- `critiques (update_id, created_at)`.
- `images (update_id, position)`.
- `profiles (handle)` unique; `profiles (city)`, `profiles (role)`, `profiles (affiliation)` for Directory. Lowercase text match is enough at this size.
- `projects (owner_id, pinned_rank)`.
- `events (name, created_at)`.

## 4. Rules held by triggers or checks

1. `image_count` matches the rows in `images`.
2. At most 2 zoomable images per Update.
3. At most 3 pinned Projects per owner.
4. `critique_count`, `like_count`, `save_count` stay correct.
5. `usage.bytes_used` changes on image insert and delete.
6. Handle cannot be in the reserved list: `admin`, `support`, `kadr`, `api`, `new`, `u`, `p`, `directory`, `saved`, `welcome`, `onboarding`.
7. Soft delete sets `deleted_at`; a nightly job hard-deletes after 24 hours.

## 5. Migration order

1. `profiles`, `consents`
2. `invites`
3. `projects`, `updates`, `images`
4. `critiques`, `likes`, `saves`, `follows`
5. `blocks`, `reports`, `takedowns`
6. `usage`, `settings`, `events`
7. Policies from `rls-matrix.md`
8. Triggers and counters
