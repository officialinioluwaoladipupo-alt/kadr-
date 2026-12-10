# Kadr — access rules matrix

Row-level security in Postgres is the main safety layer. Supabase exposes the database directly to the browser, so every table needs a policy. If a policy is wrong, private data can leak.

Roles used below: **guest** (anon key, no session), **user** (signed in), **owner** (row owner), **blocked** (a person in a block pair).

## 1. Rules in words

1. A guest can read public rows only.
2. A Profile-only Project is readable by signed-in users only. Its Updates, images, Likes and Critiques follow the Project.
3. A block hides both people from each other on every surface.
4. A soft-deleted row is never returned.
5. Writes are limited to the owner of the row.
6. Contact links are readable only by signed-in users.
7. The kill switch blocks writes before RLS runs. It is an app-level guard, not a policy.

## 2. Table matrix

Legend: R = read, W = write, — = denied.

| Table | guest | user | owner | blocked pair |
|---|---|---|---|---|
| profiles | R (onboarded, not deleted, public fields) | R all public fields plus contact | R/W own | — |
| consents | — | R own | R own | — |
| invites | — | — | — | — |
| projects (public) | R | R | R/W | — |
| projects (profile_only) | — | R | R/W | — |
| updates | R if parent public | R if parent public or profile_only | R/W own | — |
| images | R if parent readable | same | R/W own | — |
| critiques | R if parent readable | same | R/W own | see rule 4 |
| likes | R counts only | R if parent readable | R/W own like | — |
| saves | — | R own | R/W own | — |
| follows | — | R own | R/W own | — |
| blocks | — | R own rows | R/W own | — |
| reports | — | W | R own | — |
| takedowns | — | — | — | — |
| usage | — | R own | R own | — |
| settings | — | R public keys | — | — |
| events | — | — | server only | — |

## 3. Policy sketches

Read these as intent. Write the SQL in a migration and test each case.

**profiles**
```sql
create policy "public_read" on profiles for select
using (deleted_at is null and onboarded_at is not null
  and not exists (select 1 from blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = profiles.id)
       or (b.blocked_id = auth.uid() and b.blocker_id = profiles.id)));

create policy "own_write" on profiles for update
using (id = auth.uid()) with check (id = auth.uid());
```

Contact column: do not expose it in the policy. Serve it from a view `profiles_contact` that requires `auth.uid() is not null`, or a server route. A guest must never receive the value.

**projects**
```sql
create policy "read_public" on projects for select
using (deleted_at is null and privacy = 'public'
  and not exists (select 1 from blocks b where ...));

create policy "read_signed_in_profile_only" on projects for select
using (auth.uid() is not null and deleted_at is null and privacy = 'profile_only'
  and not exists (select 1 from blocks b where ...));

create policy "owner_write" on projects for all
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
```

**updates** and **images** inherit from the Project, with the same block check.

**critiques** — read follows the parent Update. Write requires `author_id = auth.uid()` and a visible parent Update. A blocked author's rows are hidden.

**likes / saves / follows / blocks** — the user sees only their own rows. Counts come from denormalised columns so a guest never reads a join table.

**events** — no client policy. Insert with the service role.

## 4. Test cases

Each case must run against a seeded database before launch.

| # | Case | Expected |
|---|---|---|
| 1 | Guest reads a public Profile | Profile fields returned, contact is null |
| 2 | Guest reads a Profile-only Project | Zero rows |
| 3 | Signed-in user reads a Profile-only Project | Project and children returned |
| 4 | Owner updates own Project | Allowed |
| 5 | Non-owner updates another Project | Denied |
| 6 | Blocked user opens the blocker's Profile | Zero rows |
| 7 | Blocked user opens the blocker's Project by direct URL | 404 in app, zero rows in query |
| 8 | Guest calls the contact view | Zero rows or error |
| 9 | Signed-in user calls the contact view | Contact returned |
| 10 | Guest reads `updates` directly by anon key | Blocked for non-public rows |
| 11 | User inserts a Critique on a hidden Update | Denied |
| 12 | Owner inserts a 9th image | Denied |
| 13 | Owner pins a 4th Project | Denied |
| 14 | User deletes their account | Profile hidden at once; rows gone after 24 h |
| 15 | Kill switch on | All writes denied at the app layer |
| 16 | Guest reads counts on a public Update | Counts returned, no join table read |

## 5. Leak checks

- Search the client bundle for the contact column name and for `service_role`.
- Confirm the service role key is used only in server code.
- Confirm no page sends a profile row with `contact_url` to a guest.
- Run `supabase db lint` and review every table with RLS disabled.
