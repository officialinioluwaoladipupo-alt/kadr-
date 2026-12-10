# Kadr — media pipeline

## 1. Goals

- An image uploads on a slow network without a restart.
- One failure does not lose the whole Update.
- Storage never grows without a limit per user.
- A takedown removes the file everywhere within one working day.

## 2. Targets

| Rendition | Longest edge | Format | Target bytes |
|---|---|---|---|
| Thumb | 400 px | WebP, q 72 | 30 KB |
| Standard | 1200 px | WebP, q 78 | 120 KB |
| Zoom | 2400 px | WebP, q 82 | 400–600 KB |

Original files are not kept. This keeps the quota honest and the bucket small.

Device rule: if `navigator.deviceMemory <= 3` or the browser is older, use 1600 px for the zoom rendition and show a note: "Zoom quality is reduced on this device."

## 3. Client compression

1. Read the file. If it is HEIC/HEIF and the browser cannot decode it, use the HEIC fallback converter. If conversion fails, ask the user for a JPG.
2. Draw to a canvas at the target size, with EXIF orientation applied.
3. Remove EXIF. Keep no location data.
4. Encode WebP. If WebP is unsupported, use JPEG q 80.
5. Compress one image at a time. Show per-image progress. Do not run them in parallel on low-memory devices.

## 4. Upload

Presigned multipart through Uppy.

```
POST /api/uploads/begin
  body: { updateDraftId, files: [{ name, bytes }] }
  checks: session, consent, invite used, quota, kill switch, max 8 images
  returns: [{ imageId, key, uploadUrl(s), partSize }]

PUT <presigned url>            (browser -> R2, 3 parts at 5 MB or fewer)
POST /api/uploads/complete
  body: { imageId, parts }
  checks: object exists, size matches, magic bytes are an image
```

Rules:
- Part size 5 MB. Most images are one part.
- Presigned URL lifetime 15 minutes. Refresh on 403.
- Retry with backoff: 1 s, 2 s, 4 s, then manual retry.
- Uploads continue while the tab is open. If the tab closes, the draft keeps the local blob and the object keys already uploaded.
- Cap total draft bytes at 150 MB minus current usage.

## 5. Quota

- `usage.bytes_used` counts every rendition of every image.
- Checked at `begin` and again at `complete`, so two tabs cannot overshoot.
- Delete an Update: subtract its bytes at once, then delete objects asynchronously.
- Delete an image: same.
- Nightly job recomputes `bytes_used` from `images` and writes a warning if a row drifts by more than 1 MB.
- 70% used: in-app banner, event `latency_warning` not fired, meter turns amber.
- 100%: publish blocked with the message in `copy.md`.

## 6. Keys

```
u/{user_id}/p/{project_id}/up/{update_id}/{image_id}/thumb.webp
u/{user_id}/p/{project_id}/up/{update_id}/{image_id}/std.webp
u/{user_id}/p/{project_id}/up/{update_id}/{image_id}/zoom.webp
```

No user content in keys. No guessing from a key.

## 7. Cleanup

| Job | Schedule | Action |
|---|---|---|
| Orphan sweep | Daily 02:00 WAT | Delete objects with no `images` row older than 24 h |
| Soft-delete purge | Daily 02:30 | Hard delete rows and objects where `deleted_at < now() - 24 h` |
| Quota recompute | Daily 03:00 | Recompute `usage` |
| Backup | Daily 03:30 | See `backup-restore.md` |
| Warm-up | Every 6 h | One read query, so a free Supabase project does not pause |

## 8. Takedown purge

1. Mark the row `deleted_at`.
2. Purge the CDN cache for the Project and OG tags.
3. Delete the objects from R2 within 24 hours, at the next sweep or at once for firm requests.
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
