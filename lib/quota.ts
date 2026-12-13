/** Quota rules shared by the server and the browser. */

/** Each Profile holds 150 MB of media. */
export const QUOTA_BYTES = 150 * 1024 * 1024;

/** The meter turns amber here. */
export const ALERT_AT = 0.7;

/** "1.4 MB", "820 KB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
