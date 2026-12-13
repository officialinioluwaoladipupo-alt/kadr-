"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Lock, RotateCw, Trash2, X } from "lucide-react";
import { publishUpdate } from "@/lib/data/actions";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/media/compress";
import { THUMB_BUCKET, type Rendition, type UploadTarget } from "@/lib/media/keys";
import { QUOTA_BYTES, formatBytes } from "@/lib/quota";
import { MEDIUMS } from "@/lib/lenses";
import type { Medium, Privacy } from "@/lib/data/types";

type DraftImage = {
  id: string;
  preview: string;
  medium: Medium;
  caption: string;
  zoomable: boolean;
  width: number;
  height: number;
  thumb: Blob | null;
  standard: Blob | null;
  zoom: Blob | null;
  reloaded: boolean;
};

type ImageStatus = {
  state: "uploading" | "done" | "error";
  note: string;
};

type ProjectOption = {
  id: string;
  title: string;
  slug: string;
  privacy: Privacy;
};

type Uploaded = Record<string, Partial<Record<Rendition, string>>>;

const DRAFT_KEY = "kadr.draft.v2";
const LABELS: Record<Rendition, string> = {
  thumb: "Thumbnail",
  standard: "Standard",
  zoom: "Zoom",
};

function bytesOf(image: DraftImage): number {
  return (
    (image.thumb?.size ?? 0) + (image.standard?.size ?? 0) + (image.zoom?.size ?? 0)
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function Composer({
  handle,
  projects,
  usedBytes: initialUsed,
}: {
  handle: string;
  projects: ProjectOption[];
  usedBytes: number;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const targets = useRef<Record<string, UploadTarget[]>>({});
  const uploaded = useRef<Uploaded>({});

  const [draftId, setDraftId] = useState("");
  const [mode, setMode] = useState<"existing" | "new">(
    projects.length ? "existing" : "new",
  );
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [privacy, setPrivacy] = useState<Privacy>("public");
  const [caption, setCaption] = useState("");
  const [images, setImages] = useState<DraftImage[]>([]);
  const [status, setStatus] = useState<Record<string, ImageStatus>>({});
  const [usedBytes, setUsedBytes] = useState(initialUsed);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDraftId(Math.random().toString(36).slice(2, 12));
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as {
          draftId?: string;
          mode?: "existing" | "new";
          projectId?: string;
          title?: string;
          privacy?: Privacy;
          caption?: string;
          images?: Partial<DraftImage>[];
        };
        if (draft.draftId) setDraftId(draft.draftId);
        if (draft.mode) setMode(draft.mode);
        if (draft.projectId) setProjectId(draft.projectId);
        if (draft.title) setTitle(draft.title);
        if (draft.privacy) setPrivacy(draft.privacy);
        if (draft.caption) setCaption(draft.caption);
        if (draft.images?.length)
          setImages(
            draft.images.map((image) => ({
              id: image.id || Math.random().toString(36).slice(2, 10),
              preview: image.preview ?? "",
              medium: (image.medium as Medium) ?? "Hand-drawn",
              caption: image.caption ?? "",
              zoomable: Boolean(image.zoomable),
              width: Number(image.width) || 1200,
              height: Number(image.height) || 1200,
              thumb: null,
              standard: null,
              zoom: null,
              reloaded: true,
            })),
          );
      }
    } catch {
      /* a broken draft is not worth a message */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          draftId,
          mode,
          projectId,
          title,
          privacy,
          caption,
          images: images.map((image) => ({
            id: image.id,
            preview: image.preview,
            medium: image.medium,
            caption: image.caption,
            zoomable: image.zoomable,
            width: image.width,
            height: image.height,
          })),
        }),
      );
    } catch {
      /* the draft is too large for this browser */
    }
  }, [ready, draftId, mode, projectId, title, privacy, caption, images]);

  const draftBytes = images.reduce((sum, image) => sum + bytesOf(image), 0);
  const totalBytes = usedBytes + draftBytes;
  const percent = Math.min(100, (totalBytes / QUOTA_BYTES) * 100);
  const zoomCount = images.filter((image) => image.zoomable).length;
  const tight = totalBytes > QUOTA_BYTES * 0.7;

  function setImageStatus(id: string, next: ImageStatus | null) {
    setStatus((current) => {
      const copy = { ...current };
      if (next) copy[id] = next;
      else delete copy[id];
      return copy;
    });
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setPreparing(true);
    const room = 8 - images.length;
    const chosen = Array.from(files).slice(0, Math.max(0, room));
    const next: DraftImage[] = [];

    for (const file of chosen) {
      if (!file.type.startsWith("image/")) {
        setError("Only JPG, PNG, WebP and HEIC work.");
        continue;
      }
      try {
        // One image at a time. Low-memory phones get a smaller zoom file.
        const compressed = await compressImage(file);
        next.push({
          id: Math.random().toString(36).slice(2, 10),
          preview: compressed.preview,
          medium: "Hand-drawn",
          caption: "",
          zoomable: false,
          width: compressed.width,
          height: compressed.height,
          thumb: compressed.thumb,
          standard: compressed.standard,
          zoom: compressed.zoom,
          reloaded: false,
        });
        if (compressed.reduced) setError("Zoom quality is reduced on this device.");
      } catch {
        setError("This image did not load. Try another file.");
      }
    }

    setImages((current) => [...current, ...next].slice(0, 8));
    setPreparing(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(id: string) {
    setImages((current) => current.filter((item) => item.id !== id));
    delete targets.current[id];
    delete uploaded.current[id];
    setImageStatus(id, null);
  }

  function move(index: number, direction: -1 | 1) {
    setImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function patch(id: string, change: Partial<DraftImage>) {
    setImages((current) =>
      current.map((image) => (image.id === id ? { ...image, ...change } : image)),
    );
  }

  function toggleZoom(id: string) {
    const image = images.find((item) => item.id === id);
    if (!image) return;
    if (!image.zoomable && zoomCount >= 2) {
      setError("Two zoomable images per Update at most.");
      return;
    }
    setError("");
    patch(id, { zoomable: !image.zoomable });
    delete uploaded.current[id];
    setImageStatus(id, null);
  }

  /** Ask the server for signed addresses for these images. */
  async function begin(list: DraftImage[]): Promise<boolean> {
    const response = await fetch("/api/uploads/begin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        draftId,
        images: list.map((image) => ({
          imageId: image.id,
          zoom: image.zoomable,
          bytes: bytesOf(image),
        })),
      }),
    });
    const data = (await response.json().catch(() => null)) as
      | { error?: string; images?: { imageId: string; targets: UploadTarget[] }[] }
      | null;
    if (!response.ok || !data?.images) {
      setError(data?.error ?? "Could not start the upload. Try again.");
      return false;
    }
    for (const entry of data.images) targets.current[entry.imageId] = entry.targets;
    return true;
  }

  /** One PUT, with backoff: 1 s, 2 s, 4 s. */
  async function put(target: UploadTarget, blob: Blob): Promise<boolean> {
    for (const wait of [0, 1000, 2000, 4000]) {
      if (wait) await sleep(wait);
      try {
        if (target.store === "supabase") {
          if (!target.path || !target.token) return false;
          const supabase = createClient();
          const { error: uploadError } = await supabase.storage
            .from(THUMB_BUCKET)
            .uploadToSignedUrl(target.path, target.token, blob, {
              contentType: target.contentType,
            });
          if (uploadError) throw new Error(uploadError.message);
        } else {
          if (!target.url) return false;
          const response = await fetch(target.url, {
            method: "PUT",
            headers: { "Content-Type": target.contentType },
            body: blob,
          });
          if (!response.ok) throw new Error(`Upload failed (${response.status}).`);
        }
        return true;
      } catch {
        /* try again below */
      }
    }
    return false;
  }

  /** Upload the files of one image that are still missing. */
  async function uploadRenditions(
    image: DraftImage,
    renditions: Rendition[],
  ): Promise<boolean> {
    const list = targets.current[image.id];
    if (!list) {
      setError("The upload link expired. Tap Publish again.");
      return false;
    }
    for (const rendition of renditions) {
      if (uploaded.current[image.id]?.[rendition]) continue;
      const target = list.find((item) => item.rendition === rendition);
      const blob =
        rendition === "thumb"
          ? image.thumb
          : rendition === "standard"
            ? image.standard
            : image.zoom;
      if (!target || !blob) {
        setImageStatus(image.id, {
          state: "error",
          note: "This image is missing. Add it again.",
        });
        setError("One image is missing from the draft. Add it again.");
        return false;
      }
      setImageStatus(image.id, {
        state: "uploading",
        note: `Uploading ${LABELS[rendition].toLowerCase()}…`,
      });
      const ok = await put(target, blob);
      if (!ok) {
        setImageStatus(image.id, {
          state: "error",
          note: "Did not upload. Tap Retry.",
        });
        setError("One image did not upload. Tap Retry on that image.");
        return false;
      }
      uploaded.current[image.id] = {
        ...(uploaded.current[image.id] ?? {}),
        [rendition]: target.key,
      };
    }
    return true;
  }

  async function uploadImage(image: DraftImage): Promise<boolean> {
    // The thumbnail goes first, so the Feed has a picture even if a large
    // file fails.
    const thumb = await uploadRenditions(image, ["thumb"]);
    if (!thumb) return false;
    const rest: Rendition[] = image.zoomable ? ["standard", "zoom"] : ["standard"];
    const ok = await uploadRenditions(image, rest);
    if (ok) setImageStatus(image.id, { state: "done", note: "Uploaded." });
    return ok;
  }

  async function retry(id: string) {
    const image = images.find((item) => item.id === id);
    if (!image) return;
    setError("");
    setImageStatus(id, { state: "uploading", note: "Starting…" });
    if (!(await begin([image]))) {
      setImageStatus(id, { state: "error", note: "Could not start. Tap Retry." });
      return;
    }
    await uploadImage(image);
  }

  async function publish() {
    setError("");
    if (!images.length) {
      setError("Add one image.");
      return;
    }
    if (mode === "new" && title.trim().length < 2) {
      setError("Give the Project a title.");
      return;
    }
    if (
      images.some(
        (image) => !image.thumb || !image.standard || (image.zoomable && !image.zoom),
      )
    ) {
      setError("Add the images again. A reload clears the files from the draft.");
      return;
    }
    if (totalBytes > QUOTA_BYTES) {
      setError(
        "This Update passes your 150 MB. Remove an image or delete an old Update.",
      );
      return;
    }

    setBusy(true);

    const pending = images.filter((image) => !uploaded.current[image.id]?.standard);
    const ids = pending.map((image) => image.id);

    if (pending.length && !(await begin(pending))) {
      setBusy(false);
      return;
    }

    // Thumbnails for every image first, then the large files.
    for (const image of pending) {
      if (ids.includes(image.id) && !(await uploadRenditions(image, ["thumb"]))) {
        setBusy(false);
        return;
      }
    }
    for (const image of pending) {
      const rest: Rendition[] = image.zoomable ? ["standard", "zoom"] : ["standard"];
      if (!(await uploadRenditions(image, rest))) {
        setBusy(false);
        return;
      }
      setImageStatus(image.id, { state: "done", note: "Uploaded." });
    }

    const keys = uploaded.current;
    if (
      images.some(
        (image) =>
          !keys[image.id]?.thumb ||
          !keys[image.id]?.standard ||
          (image.zoomable && !keys[image.id]?.zoom),
      )
    ) {
      setError("Some files did not upload. Tap Retry on the image.");
      setBusy(false);
      return;
    }

    const check = await fetch("/api/uploads/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        images: images.map((image) => ({
          imageId: image.id,
          keyThumb: keys[image.id].thumb,
          keyStandard: keys[image.id].standard,
          keyZoom: image.zoomable ? keys[image.id].zoom : null,
        })),
      }),
    });
    const done = (await check.json().catch(() => null)) as
      | { error?: string; used?: number; total?: number }
      | null;
    if (!check.ok) {
      setError(done?.error ?? "Could not check the upload. Try again.");
      setBusy(false);
      return;
    }
    setUsedBytes((done?.used ?? usedBytes) + (done?.total ?? 0));

    const result = await publishUpdate({
      projectId: mode === "existing" ? projectId : undefined,
      newProject: mode === "new" ? { title: title.trim(), privacy } : undefined,
      caption: caption.trim(),
      images: images.map((image) => ({
        keyThumb: keys[image.id].thumb as string,
        keyStandard: keys[image.id].standard as string,
        keyZoom: image.zoomable ? (keys[image.id].zoom as string) : null,
        width: image.width,
        height: image.height,
        medium: image.medium,
        caption: image.caption.trim() || undefined,
        zoomable: image.zoomable,
      })),
    });
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* nothing to clean */
    }
    router.push(`/p/${result.handle}/${result.slug}`);
    router.refresh();
  }

  return (
    <div className="mt-5 space-y-5">
      <section>
        <h2 className="text-[12px] text-kadr-muted">Project</h2>
        <div className="mt-2 flex gap-1 rounded-pill border border-white/10 bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => setMode("existing")}
            disabled={!projects.length}
            className={`flex-1 rounded-pill py-2 text-[13px] disabled:opacity-40 ${
              mode === "existing" ? "bg-white/10" : "text-kadr-muted"
            }`}
          >
            Existing
          </button>
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`flex-1 rounded-pill py-2 text-[13px] ${
              mode === "new" ? "bg-white/10" : "text-kadr-muted"
            }`}
          >
            New Project
          </button>
        </div>

        {mode === "existing" ? (
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className="mt-2 h-11 w-full rounded-chip border border-white/10 bg-kadr-surface px-3 text-[14px] focus:outline-none"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
        ) : (
          <div className="mt-2 space-y-2">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              placeholder="Project title"
              className="h-11 w-full rounded-chip border border-white/10 bg-white/[0.04] px-3 text-[14px] placeholder:text-kadr-faint focus:border-white/30 focus:outline-none"
            />
            <p className="text-[11.5px] text-kadr-faint">
              A Project groups your Updates. You can rename it later.
            </p>
            <div className="flex gap-1.5">
              {(["public", "profile_only"] as Privacy[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPrivacy(option)}
                  className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-[12px] ${
                    privacy === option
                      ? "border-transparent bg-white text-kadr-bg"
                      : "border-white/10 text-kadr-muted"
                  }`}
                >
                  {option === "profile_only" && <Lock size={11} strokeWidth={1.8} />}
                  {option === "public" ? "Public" : "Profile only"}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-[12px] text-kadr-muted">Images and image type</h2>
          <span className="text-[11px] text-kadr-faint">{images.length}/8</span>
        </div>

        <div className="mt-2 space-y-3">
          {images.map((image, index) => {
            const state = status[image.id];
            return (
              <div
                key={image.id}
                className="rounded-sheet border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="flex gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.preview}
                    alt=""
                    className="h-24 w-20 rounded-chip bg-kadr-surface2 object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label="Image type"
                        value={image.medium}
                        onChange={(event) =>
                          patch(image.id, { medium: event.target.value as Medium })
                        }
                        className="h-8 min-w-0 flex-1 rounded-chip border border-white/10 bg-kadr-surface px-2 text-[12px] focus:outline-none"
                      >
                        {MEDIUMS.map((medium) => (
                          <option key={medium} value={medium}>
                            {medium}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        aria-label="Move image up"
                        className="k-btn k-btn--ghost h-8 w-8 !px-0"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        aria-label="Move image down"
                        className="k-btn k-btn--ghost h-8 w-8 !px-0"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(image.id)}
                        aria-label="Remove image"
                        className="k-btn k-btn--ghost h-8 w-8 !px-0 text-kadr-pink"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      value={image.caption}
                      onChange={(event) => patch(image.id, { caption: event.target.value })}
                      maxLength={140}
                      placeholder="Caption, optional"
                      className="h-8 w-full rounded-chip border border-white/10 bg-white/[0.04] px-2 text-[12px] placeholder:text-kadr-faint focus:outline-none"
                    />
                    <label className="flex items-center gap-2 text-[11.5px] text-kadr-muted">
                      <input
                        type="checkbox"
                        checked={image.zoomable}
                        onChange={() => toggleZoom(image.id)}
                        className="h-4 w-4 accent-white"
                      />
                      Zoomable drawing
                    </label>
                  </div>
                </div>

                {image.reloaded && !image.thumb && (
                  <p className="mt-2 text-[11.5px] text-kadr-pink">
                    A reload clears the file. Remove this image and add it again.
                  </p>
                )}
                {state && (
                  <div className="mt-2 flex items-center gap-2 text-[11.5px]">
                    <span
                      className={
                        state.state === "error"
                          ? "text-kadr-pink"
                          : state.state === "done"
                            ? "text-kadr-lime"
                            : "text-kadr-muted"
                      }
                    >
                      {state.note}
                    </span>
                    {state.state === "error" && (
                      <button
                        type="button"
                        onClick={() => void retry(image.id)}
                        className="inline-flex items-center gap-1 rounded-pill border border-white/15 px-2 py-0.5 text-[11px]"
                      >
                        <RotateCw size={11} /> Retry
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {images.length < 8 && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={preparing || busy}
            className="mt-3 flex h-24 w-full flex-col items-center justify-center gap-1 rounded-sheet border border-dashed border-white/15 text-[12.5px] text-kadr-muted hover:border-white/30 disabled:opacity-50"
          >
            <ImagePlus size={20} strokeWidth={1.5} />
            {preparing ? "Preparing images…" : "Add from camera or gallery"}
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => void addFiles(event.target.files)}
        />
        <p className="mt-2 text-[11px] text-kadr-faint">
          Photos are made smaller on this phone before they go up. Zoom files can be
          saved by anyone who views them. Use Profile only if that matters.
        </p>
      </section>

      <section>
        <label htmlFor="caption" className="text-[12px] text-kadr-muted">
          Caption
        </label>
        <textarea
          id="caption"
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          rows={4}
          maxLength={600}
          placeholder="What changed, what you tried, what you need."
          className="mt-2 w-full resize-none rounded-sheet border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[14px] placeholder:text-kadr-faint focus:border-white/30 focus:outline-none"
        />
        <div className="mt-1 flex justify-between text-[11px] text-kadr-faint">
          <span>{caption.length}/600</span>
          <span>
            {formatBytes(totalBytes)} of 150 MB used
            {draftBytes > 0 ? ` · ${formatBytes(draftBytes)} in this draft` : ""}
          </span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-pill bg-white/10">
          <div
            className={`h-full rounded-pill ${tight ? "bg-kadr-pink" : "bg-kadr-lime"}`}
            style={{ width: `${Math.max(percent, 1)}%` }}
          />
        </div>
      </section>

      <p className="rounded-sheet border border-white/10 bg-white/[0.03] px-4 py-3 text-[12.5px] text-kadr-muted">
        Only post work you have permission to share.
      </p>

      <p aria-live="polite" className="min-h-5 text-[12.5px] text-kadr-pink">
        {error}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void publish()}
          disabled={busy || preparing}
          className="k-btn k-btn--primary h-11 flex-1 text-[14px] disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Publish Update"}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/u/${handle}`)}
          disabled={busy}
          className="k-btn h-11 !px-4 text-[13px] disabled:opacity-50"
        >
          <X size={14} /> Close
        </button>
      </div>
    </div>
  );
}
