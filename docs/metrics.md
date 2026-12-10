# Kadr — metrics and analytics events

Every target in the PRD maps to one event. If an event is missing, the target cannot be measured.

## 1. Definitions

| Term | Definition |
|---|---|
| Onboarded user | A user who finished Onboarding and has a stored consent row |
| Activated | An onboarded user who published at least one Update within 48 hours of sign-up |
| Public Update | An Update in a Project whose privacy is Public |
| Active creator | A user who published at least one Update in the last 7 days |
| Active user | A signed-in user with at least one read session in the last 7 days |
| Critique | A `critiques` row whose author is not the Update author |
| Creator reply | A Critique by the Update author, with a parent Critique by someone else |
| Contact made | A contact link opened from a Directory result by a signed-in user |
| Share | A copy or system share of a `kadr.co` link |

## 2. Events

| Event | When it fires | Properties |
|---|---|---|
| `signup_started` | Google button pressed | `source` |
| `signup_completed` | Session created | `provider` |
| `turnstile_result` | Widget returns | `ok` |
| `invite_entered` | Code submitted | `ok` (no code value) |
| `consent_recorded` | Terms accepted | `terms_version`, `privacy_version` |
| `onboarding_completed` | Profile saved | `role`, `has_affiliation`, `open_to_work` |
| `update_publish_started` | Publish pressed | `image_count`, `project_new` |
| `update_published` | Row committed | `update_id`, `image_count`, `bytes`, `seconds_since_signup`, `network_type` |
| `update_publish_failed` | Any image fails finally | `stage`, `reason` |
| `image_upload_retry` | Retry pressed | `attempt` |
| `draft_restored` | Composer reopens a draft | `image_count` |
| `quota_blocked` | Publish blocked by quota | `used_bytes` |
| `feed_page_loaded` | Page appended | `tab`, `page`, `latency_ms` |
| `project_viewed` | Timeline opened | `project_id`, `source` |
| `update_viewed` | Update view opened | `update_id`, `source` |
| `zoom_opened` | Zoom viewer opened | `image_id` |
| `like_toggled` | Like or unlike | `on` |
| `save_toggled` | Save or unsave | `on` |
| `critique_posted` | Critique committed | `has_lens`, `lens`, `is_reply` |
| `creator_replied` | Creator replies to a Critique | `update_id` |
| `profile_viewed` | Profile opened | `source`: feed, link, directory, search |
| `profile_shared` | Share pressed | `method`: copy, system, whatsapp |
| `handle_lookup` | Directory search | `found` |
| `directory_filtered` | Filter applied | `filter`, `value_count` |
| `contact_revealed` | Contact link shown | `profile_id` |
| `contact_clicked` | Contact link opened | `type` |
| `latency_warning` | Diagnostic | `duration_ms`, `kind` |
| `report_submitted` | Report sent | `target_type`, `reason` |
| `block_toggled` | Block or unblock | `on` |
| `account_deleted` | Hard delete done | none |
| `kill_switch_seen` | Read-only banner shown | none |

Rules:
- No free-text content in properties. No captions, no critique text, no names.
- `update_id` is a random id, not a handle.
- Store in a Supabase table `events` in Phase 1. No third-party tracker, so there is no new processor to name in the privacy policy.

## 3. Targets and queries

### Activation: 45%+ within 48 hours
```sql
select count(distinct u.id) filter (where e.created_at <= u.created_at + interval '48 hours')::float
       / count(distinct u.id) as activation
from profiles u
left join events e on e.user_id = u.id and e.name = 'update_published';
```

### Critique rate: 1.5+ per public Update
```sql
select count(c.id)::float / nullif(count(distinct u.id), 0)
from updates u
left join critiques c on c.update_id = u.id and c.author_id <> u.author_id
join projects p on p.id = u.project_id and p.privacy = 'public';
```

### Creator reply: 50%+
Share of public Updates with at least one `creator_replied` event.

### Sharing: 30%+ within 7 days
Share of active creators with a `profile_shared` event within 7 days of joining.

### Studio value
- `directory_filtered` distinct users with role Studio: target 5+.
- `contact_clicked` distinct pairs: target 3+.

### Reliability
- `update_published` / (`update_published` + `update_publish_failed`) on `network_type = mobile` above 95%.
- `quota_blocked` count must not correlate with an outage.

## 4. Checks

- Run the target queries weekly during the seed wave.
- Store one row per week in `ops/wave-gates.md`.
- Any target that cannot be computed means an event is missing. Fix the event first.
