# Kadr — media pipeline

## 1. Goals

- An image uploads on a slow network without a restart.
- One failure does not lose the whole Update.
- Storage never grows without a limit per user.
- A takedown removes the file everywhere within one working day.

## 2. Targets

| Rendition | Longest edge | Format | Target bytes | Store |
|---|---|---|---|---|
| Thumb | 400 px | WebP, q 72 | 30 KB | Supabase Storage, bucket `kadr-thumbs` (public) |
| Standard | 1200 px | WebP, q 78 | 120 KB | Tigris, bucket `kadr-media` |
| Zoom | 2400 px | WebP, q 82 | 400–600 KB | Tigris, bucket `kadr-media` |

Original files are not kept. This keeps the quota honest and the buckets small.

Two stores, on purpose:
- **Supabase Storage** holds the thumbnails only. They are small, public, and sit next to the database. The 1 GB free tier covers about 5,600 Updates of thumbnails.
- **Tigris** holds the standard and zoom files. They are about 87% of all bytes. Tigris gives 5 GB free with no card, then $0.02 per GB-month with no egress fee.
- A rendition always goes to the same store, so the column name in `images` tells you where the file is. No extra column is needed.

Device rule: if `navigator.deviceMemory <= 3` or the browser is older, use 1600 px for the zoom rendition and show a note: "Zoom quality is reduced on this device."

## 3. Client compression

1. Read the file. If it is HEIC/HEIF and the browser cannot decode it, use the HEIC fallback converter. If conversion fails, ask the user for a JPG.
2. Draw to a canvas at the target size, with EXIF orientation applied.
3. Remove EXIF. Keep no location data.
4. Encode WebP. If WebP is unsupported, use JPEG q 80.
5. Compress one image at a time. Show per-image progress. Do not run them in parallel on low-memory devices.

## 4. Upload

One server action, then direct uploads from the browser. No file passes through Vercel.

```
POST /api/uploads/begin
  body: { updateDraftId, files: [{ name, bytes }] }
  checks: session, consent, invite used, quota, kill switch, max 8 images
  returns: [{ imageId, targets: [
    { rendition: thumb,    store: supabase, key, uploadUrl },
    { rendition: standard, store: s3,       key, uploadUrl },
    { rendition: zoom,     store: s3,       key, uploadUrl }
  ] }]

PUT <signed url>   (browser -> Supabase Storage, one thumbnail)
PUT <signed url>   (browser -> Tigris, standard and zoom)

POST /api/uploads/complete
  body: { imageId, done: [{ rendition, etag }] }
  checks: object exists in the named store, size matches, magic bytes are an image
```

How each signed URL is made:
- **Supabase:** `createSignedUploadUrl` from `@supabase/supabase-js`, on the `kadr-thumbs` bucket. The browser sends the file with `uploadToSignedUrl`.
- **Tigris:** `PutObjectCommand` signed with `@aws-sdk/s3-request-presigner` and `@aws-sdk/client-s3`. The browser PUTs the file to that address.

The bucket and its policy come from `supabase/run-once/thumbs_bucket.sql`. Run it once.

Code:
- `app/api/uploads/begin/route.ts` checks the session, the kill switch, the image count and the quota. It returns one signed target for each file.
- `app/api/uploads/complete/route.ts` confirms that each file arrived and returns the real byte count.
- `lib/media/stores.ts` signs the addresses and measures the files.
- `components/composer.tsx` compresses, uploads and retries.
- `publishUpdate` measures every key again. A client cannot claim a smaller size.

Rules:
- One part per file. Our files are under 1 MB, so multipart adds nothing.
- Signed URL lifetime 15 minutes. Refresh on 403.
- The thumbnails go first, so the Feed has an image even if a zoom upload fails.
- Retry with backoff: 1 s, 2 s, 4 s, then manual retry.
- Uploads continue while the tab is open. If the tab closes, the draft keeps the local blob and the object keys already uploaded.
- Cap total draft bytes at 150 MB minus current usage.

## 5. Quota

- `usage.bytes_used` counts every rendition of every image.
- Checked at `begin`, at `complete` and again in `publishUpdate`, so two tabs cannot overshoot.
- The meter in the Composer reads `usage.bytes_used` from the server, plus the draft size on the phone.
- Delete an Update: subtract its bytes at once, then delete objects asynchronously.
- Delete an image: same.
- Nightly job recomputes `bytes_used` from `images` and writes a warning if a row drifts by more than 1 MB.
- 70% used: in-app banner, event `latency_warning` not fired, meter turns amber.
- 100%: publish blocked with the message in `copy.md`.

## 6. Keys

```
thumb    supabase:kadr-thumbs  u/{user_id}/d/{draft_id}/{image_id}/thumb.webp
standard s3:kadr-media         u/{user_id}/d/{draft_id}/{image_id}/std.webp
zoom     s3:kadr-media         u/{user_id}/d/{draft_id}/{image_id}/zoom.webp

The draft id keeps the key short, because the Upload happens before the Update row
exists. The nightly orphan sweep removes files with no `images` row.
```

No user content in keys. No guessing from a key.

Public address of a file:
- Thumb: `<NEXT_PUBLIC_SUPABASE_URL>/storage/v1/object/public/kadr-thumbs/<key>`
- Standard and zoom: `<NEXT_PUBLIC_MEDIA_URL>/<key>`

## 7. Cleanup

| Job | Schedule | Action |
|---|---|---|
| Orphan sweep | Daily 02:00 WAT | Delete objects with no `images` row older than 24 h |
| Soft-delete purge | Daily 02:30 | Hard delete rows and objects where `deleted_at < now() - 24 h` |
| Quota recompute | Daily 03:00 | Recompute `usage` |
| Backup | Daily 03:30 | See `backup-restore.md` |
| Warm-up | Every 6 h | One read query, so a free Supabase project does not pause |

`app/api/cron/sweep/route.ts` is the orphan sweep. It lists both buckets, reads every `images` key, and deletes a file only when no row points to it and the file is older than 24 hours. It deletes nothing when the `images` table is empty.

The daily jobs run from `vercel.json`. The backup runs from `.github/workflows/backup.yml`.

## 8. Takedown purge

1. Mark the row `deleted_at`.
2. Purge the CDN cache for the Project and OG tags.
3. Delete the objects from both stores within 24 hours, at the next sweep or at once for firm requests.
4. Record `purged_at` in `takedowns`.

## 9. Numbers to watch

| Metric | Alarm |
|---|---|
| Upload success on mobile data | below 95% |
| Median publish time, 6 images, 4G | above 120 s |
| Orphan objects older than 48 h | above 0 |
| Bucket size vs plan | above 70% of the wave budget |
| Images above 600 KB after compression | above 2% |

## 10. Test before sign-off

1. Six images on a 3 GB Android over throttled 3G, with one dropped connection.
2. HEIC from an iPhone.
3. A 12 MP image with EXIF rotation.
4. Publish at 149 MB used, then at 150 MB.
5. Kill the tab at 60% and reopen the draft.
6. Takedown, then check the CDN and the bucket.
