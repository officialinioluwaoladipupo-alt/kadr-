# Kadr — screen specifications

One block per screen. Each block gives the route, the job, the layout blocks, the states, the actions, and the acceptance test.

Global rules:
- Mobile first. Design at 390 px, then widen.
- Bottom nav on every signed-in screen except Composer and Onboarding.
- Page gutter 20 px on mobile, 24 px on desktop.
- Every list has four states: loading, empty, error, filled.
- Every destructive action asks for confirmation.

---

## 1. Welcome

Route: `/welcome`. Public.

**Job:** explain the product in one screen and start sign-in.

**Blocks**
1. Cover gallery: muted loop of 3–5 seed Updates, one image at a time, 4:5, dark overlay.
2. Tagline: "Kadr: architecture process, shared."
3. One line of copy: process in order, critique with a lens, one link to share.
4. Invite code field (optional here; required after sign-in in beta).
5. "Continue with Google" button.
6. "Browse public Profiles" link.

**States**
- Default.
- Invite code wrong: inline message, field marked.
- Turnstile failed: retry button, no dead end.
- Signed in already: redirect to `/`.

**Actions**
- Sign in with Google.
- Enter invite code.
- Browse as guest.

**Acceptance**
- A guest reaches a public Profile in two taps from Welcome.
- A bad invite code does not erase the entered code.

---

## 2. Onboarding

Route: `/onboarding`. Signed-in only, first run.

**Blocks**
1. Name.
2. @handle. Live check: lowercase letters, numbers, underscore. Shows the share link under the field, from `profileShareLabel()`.
3. Invite code. Show the field only when Welcome did not pass a code.
4. 18+ checkbox.
5. Terms and privacy checkbox, with links.
6. "Create Profile" button.

Role, school or firm, city, contact link, bio and Open to work wait for Settings. This keeps first run to one short screen.

After the Profile is made, `/onboarding/follow` asks the user to follow people. It has no step counter. It offers "Go to the feed" only.

**States**
- Handle taken: inline message, suggest two variants.
- Handle reserved (for example `admin`, `kadr`, `support`): blocked.
- Network fail: keep all entered values, show retry.

**Acceptance**
- One screen, one scroll on a 390 px phone.
- The follow step is the last screen and has no step counter.
- Consent rows are written with a version and timestamp.
- A user cannot reach `/` before consent is recorded.

---

## 3. Feed

Route: `/`. Guest may read Explore.

**Tabs:** Explore, Following. Twelve items per page, infinite scroll.

**Explore blocks**
1. Header: "Explore", small search icon.
2. "Needs first Critique" strip: up to 5 Updates with no Critique. Each card shows cover, title, handle, lens prompt.
3. Update list, newest first.

**Following blocks**
1. Header: "Following".
2. Update list from followed Profiles.
3. Empty state: "Follow people to fill this." with 3 suggested Profiles.

**Update card**
- Author row: avatar, name, handle, time, Project name.
- Media: swipeable, 1 of 4:5 images visible, page dots.
- Caption, two lines with expand.
- Action row: Like, Critique, Save, Share.
- Counts.

**States**
- Loading: skeleton cards.
- Empty Explore: seed message.
- Error: retry.
- Offline: cached page plus a banner.
- Blocked author: card is hidden, not shown as a gap.

**Acceptance**
- Scroll position holds after opening an Update and going back.
- Page 2 loads in under 1.5 s on a 3G profile.
- No duplicate items across pages.

---

## 4. Project timeline

Route: `/p/[username]/[slug]`. Public when the Project is Public.

**Blocks**
1. Cover, Project title, author, dates, Medium summary.
2. Follow Project button.
3. Vertical timeline of Updates, newest first. Each node shows date, caption, image strip.
4. Update view: swipe between images, page dots, Medium tag per image, caption per image.
5. Zoom: up to 2 drawing images per Update open a full-screen viewer with pinch zoom.
6. Action row: Like, Save, Share.
7. Critique thread: newest first, threaded one level. Lens tag as a small pill.

**States**
- Project is Profile only: visible to signed-in users only, marked "Profile only".
- Viewer is blocked by the author: 404, not a message.
- Image fails: placeholder with retry.

**Acceptance**
- Swipe does not trigger browser back on iOS.
- Pinch zoom works on a 3 GB Android without page reload.
- A Critique needs a body of at least 1 character.

---

## 5. Composer

Route: `/new`. Signed-in only.

**Flow**
1. Choose Project: list of your Projects, or "New Project" with title and privacy.
2. Add images: camera or gallery, up to 8. HEIC converted.
3. Per image: Medium tag, caption.
4. Reorder by drag.
5. Mark up to 2 drawing images as zoomable.
6. Caption for the Update.
7. Quota meter, always visible.
8. Pre-publish reminder: "Only post work you have permission to share."
9. Publish.

**States**
- Quota full: publish blocked, message names the action that frees space.
- Upload fails on one image: that image shows retry, others keep going.
- App closed mid-upload: draft restores on return.
- Offline: draft saved, publish waits.

**Acceptance**
- A 6-image Update publishes in under two minutes on 4G.
- Draft survives a page reload and an app kill.
- Reorder persists after reload.

---

## 6. Profile

Route: `/u/[username]` on `getkadr.com`. Alias `kadr.co/@username`.

**Blocks**
1. Avatar, name, @handle, role, affiliation, city.
2. Open to work badge, when on.
3. Contact: visible to signed-in users only. One field. A phone number with a country code shows a WhatsApp button, an email shows Email, and any other link shows its domain.
4. Share button: copies the Profile link (`/@username` on the site host, or `kadr.co/@username` when the short domain is set), offers WhatsApp.
5. Top-3 pinned Projects, large cards.
6. Full Project history, newest first.
7. Owner actions: Edit Profile, Pin, Delete, Sign out, Delete account.
8. Visitor actions: Follow, Report, Block.

**States**
- Empty Profile: "No Updates yet." Owner sees "Post your first Update".
- Guest: contact area shows a sign-in prompt.
- Blocked: 404 for the blocked visitor.

**Acceptance**
- Link preview shows name, role, city and the cover thumbnail.
- Share copies the `kadr.co` link, not the `getkadr.com` link.
- Top-3 order matches the owner's order.

---

## 7. Directory

Route: `/directory`. Signed-in only for filters; guests see a prompt.

**Blocks**
1. Search field: @handle or name.
2. Filters: school/firm, city, role, Open to work.
3. Result cards: avatar, name, handle, role, affiliation, city, Open to work badge.
4. Clear filters button. Result count.

**States**
- No results: show the active filters as removable chips.
- Filters active: chips stay visible on scroll.

**Acceptance**
- A filter change returns results in under 1 s.
- Filters stack. Clearing all restores the default list.

---

## 8. Saved

Route: `/saved`. Signed-in only.

**Blocks**
1. List of saved Updates, newest save first.
2. Unsave action on each card.
3. Collections are Phase 2, so a single list only.

**States**
- Empty: "Save Updates to keep them here."

**Acceptance**
- Unsave removes the card without a page reload.

---

## 9. Auth, invite and bot gate

- Google OAuth through Supabase.
- Turnstile widget on Welcome and on the invite step.
- Invite code: one use per code in beta. Stored in `invites`. Redemption is a server action, not a client check.

**Failure cases**
- Turnstile timeout: allow retry after 30 s.
- OAuth cancel: back to Welcome, message shown.
- Invite already used: message, code field cleared.

---

## 10. Report, Block, Delete

**Report** — sheet with reason list: Spam, Harassment, Copyright, Private information, Other. Optional note. Writes to `reports`.

**Block** — confirm sheet. Hides the person both ways. Undo from Settings.

**Delete account** — two steps. Step 1 lists what goes: Profile, Projects, Updates, images, Likes, Critiques. Step 2 asks the user to type their handle. On confirm: the account is deleted at once. The auth user goes, and foreign keys remove the Profile and every child row. Media objects go with the next cleanup run once uploads exist.

**Acceptance**
- After deletion, `kadr.co/@handle` returns 404.
- Blocked pairs cannot see each other on any surface: Feed, Profile, Critique, Directory.

---

## 11. Global states

| State | Rule |
|---|---|
| Offline | Banner at top, cached content stays readable, write actions queue or disable |
| Kill switch on | Banner "Kadr is read-only right now", all writes disabled |
| Session expired | Re-auth sheet, work in progress kept |
| 404 | Plain page with a link to the Feed |
| 500 | Plain page with retry |
