# Kadr — testing plan

## 1. Device list

| Device | Why |
|---|---|
| Android, 3 GB RAM, 720p | The lowest device you promise to support |
| Android, 4 GB RAM, mid-range | The common Nigerian phone |
| iPhone SE or similar, small screen | Layout floor |
| Desktop, 1440 px | Directory, studio use |

Browsers: Chrome Android, Samsung Internet, Safari iOS.

## 2. Network profiles

| Profile | Use |
|---|---|
| 4G | Publish time target, under 120 s for 6 images |
| Slow 4G, 1.5 Mbps, 200 ms latency | Upload success target, above 95% |
| 3G, 400 kbps | Worst case: does the draft survive? |
| Offline, then back | Resume behaviour |

## 3. Manual tests before launch

### Sign-in and gate
1. New Google account completes Onboarding.
2. Bad Turnstile token is refused.
3. Used invite code is refused.
4. Consent rows exist with a version.

### Composer
5. 8 images publish. 9th is blocked.
6. HEIC upload from an iPhone.
7. Two zoomable images allowed; third is blocked.
8. Reorder survives a reload.
9. Quota at 149 MB and at 150 MB.
10. Kill the tab at 60% and reopen.

### Feed and Profile
11. Page 2 has no duplicates.
12. Scroll position holds after back.
13. Pin 3 Projects; the 4th is refused.
14. Share copies the `kadr.co` link.
15. WhatsApp preview shows cover, name, role, city.

### Privacy
16. Guest cannot see the contact link, in the page or in the network response.
17. Profile-only Project is invisible to a guest, including by direct URL.
18. Block hides both ways on Feed, Profile, Critique and Directory.
19. Delete account removes media and returns 404.

### Critique
20. Threaded reply, one level only.
21. Lens tag optional.
22. Creator reply counts; self-reply does not.
23. A blocked author cannot reply.

### Ops
24. Kill switch blocks all writes.
25. Restore a backup into a scratch project.
26. Takedown purges the CDN and the bucket.
27. 70% alert fires in the alert channel.

## 4. Automated tests

Keep them few and stable:
- Unit: compression sizing, quota maths, cursor encode/decode.
- Database: policy tests for cases 1–16 in `rls-matrix.md`.
- One end-to-end path: sign in, publish, critique, reply.

Do not test the UI with snapshots. They break without telling you anything.

## 5. Wave gates

Copy the checks from `ops/wave-gates.md` and fill them in. A wave does not open on opinion; it opens on numbers.

## 6. Sign-off

| Area | Signed by | Date |
|---|---|---|
| Mobile upload | | |
| Privacy and RLS | | |
| Legal review | | |
| Takedown drill | | |
| Restore drill | | |
