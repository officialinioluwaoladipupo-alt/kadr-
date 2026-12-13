# Kadr — architecture

## 1. Shape

```
Browser (PWA, Next.js App Router)
  |-- RSC pages + cached public pages
  |-- Client components: Composer, Feed, Critique thread
  |
  |-- Supabase Auth (Google OAuth)
  |-- Supabase Postgres (RLS on every table)
  |-- Edge/server actions: invite redemption, quota check, sign upload URLs
  |
  |-- Supabase Storage (kadr-thumbs), signed PUT for thumbnails
  |-- Tigris (media.getkadr.com later), signed PUT for standard and zoom files
  |-- Cloudflare Turnstile (bot gate)
  |-- Serwist (service worker, offline shell)
```

Deploy: Vercel for the app. Supabase region: the nearest available to West Africa. Check the live region list before you commit; do not rely on memory.

## 2. Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js `with-supabase` starter | Server components by default |
| UI | Tailwind plus shadcn/ui | Tokens from `design-system/` |
| Auth | Supabase Auth, Google only | No email or password in Phase 1 |
| DB | Supabase Postgres | RLS on, policies in `rls-matrix.md` |
| Media | Two stores: Supabase Storage for thumbnails, Tigris for standard and zoom | Public read on both |
| Upload | Signed single-part PUT from the browser | One file, one request |
| Compression | `browser-image-compression` | On device, sequential |
| PWA | Serwist | Offline shell, cached feed page |
| Feed data | TanStack Query `useInfiniteQuery` | Keyset pagination |
| Bot gate | Turnstile | Welcome and invite step |
| Cron | GitHub Actions or Supabase cron | Cleanup, warm-up, backup |

## 3. Request paths

### Read: public Profile
1. Guest requests `/u/[username]`.
2. Next.js serves a cached page with `revalidate` set.
3. Page reads public data with the anon key. RLS returns public rows only.
4. Contact block renders a sign-in prompt. No contact value is sent to the client.

### Read: Feed
1. Client calls a route that reads `updates` joined to `projects` and `profiles`.
2. Cursor is `(published_at, id)` of the last item.
3. Blocked-user filter runs in the query and in RLS.
4. Response cached for 30 seconds at the edge.

### Write: publish an Update
1. Composer compresses images one at a time, to 2400 px longest edge (1600 px on low-memory devices).
2. Client asks a server action for signed upload URLs. The action checks: session, quota, image count, invite state, kill switch.
3. Client uploads each file to its store: thumbnail to Supabase Storage, standard and zoom to Tigris. Retry per file.
4. Client posts the Update metadata with the object keys.
5. Server action checks object existence and size, then writes `updates`, `images`, and `usage`.
6. Orphan objects older than 24 hours are removed by the cleanup job.

### Write: Critique
1. Client posts body, optional lens, optional parent id.
2. Server checks: signed in, not blocked, Update visible to the viewer, body 1–2000 characters.
3. Insert into `critiques`. Trigger updates the counter on `updates`.

## 4. Caching

| Surface | Cache | Reason |
|---|---|---|
| Public Profile | ISR, 60 s, tag `profile:[id]` | Link previews must stay fast |
| Project timeline | ISR, 60 s, tag `project:[id]` | Mostly static |
| Feed page 1 | Edge, 30 s | Shares cost across users |
| Feed page 2+ | Client only | Personal |
| OG image | CDN, 1 day, tag `og:[project_id]` | WhatsApp previews |

Takedown purges the tag and the CDN object.

## 5. Domains

| Domain | Role |
|---|---|
| `getkadr.com` | App. All pages. |
| `kadr.co` | Redirect only. `/@username` serves the Profile; everything else 301s to `getkadr.com`. |
| `media.getkadr.com` | Public read domain for the Tigris bucket, when the domain exists |

`/@username` works on the app host. The proxy rewrites it to `/u/username` without a redirect, so the address bar keeps the short form. The Profile page sets its canonical URL to `/u/username`.

`profileShareUrl()` in `lib/site.ts` builds the share link. It uses `NEXT_PUBLIC_SHORT_URL` when that host differs from `NEXT_PUBLIC_SITE_URL`, else `/@username` on the site host.

The `kadr.co` domain is not connected yet. Point it at the app and set the short URL when the domain is bought.

## 6. Failure behaviour

| Failure | Behaviour |
|---|---|
| Supabase paused | Static pages still serve; banner says writes are paused |
| Tigris down | Standard and zoom images fail with placeholders; thumbnails and text still render |
| Supabase Storage down | Thumbnails fail; the page still shows text |
| Turnstile down | Sign-in blocked with a retry path; no bypass |
| Quota service error | Fail closed: block publish, show retry |
| Cron missed | Cleanup runs next day; orphan count alert after 2 misses |

## 7. What is not here

No message queue, no search engine, no push service, no third-party analytics, no CDN image resizer. Each one is a Phase 3 decision.
