"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Lock, Trash2, X } from "lucide-react";
import { publishUpdate } from "@/lib/data/actions";
import { MEDIUMS } from "@/lib/lenses";
import type { Medium, Privacy } from "@/lib/data/types";

type DraftImage = {
  id: string;
  src: string;
  medium: Medium;
  caption: string;
  zoomable: boolean;
};

type ProjectOption = {
  id: string;
  title: string;
  slug: string;
  privacy: Privacy;
};

const DRAFT_KEY = "kadr.draft.v1";

async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1400;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function Composer({
  handle,
  projects,
}: {
  handle: string;
  projects: ProjectOption[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"existing" | "new">(
    projects.length ? "existing" : "new",
  );
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [privacy, setPrivacy] = useState<Privacy>("public");
  const [caption, setCaption] = useState("");
  const [images, setImages] = useState<DraftImage[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as {
          mode?: "existing" | "new";
          projectId?: string;
          title?: string;
          privacy?: Privacy;
          caption?: string;
          images?: DraftImage[];
        };
        if (draft.mode) setMode(draft.mode);
        if (draft.projectId) setProjectId(draft.projectId);
        if (draft.title) setTitle(draft.title);
        if (draft.privacy) setPrivacy(draft.privacy);
        if (draft.caption) setCaption(draft.caption);
        if (draft.images?.length) setImages(draft.images);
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
        JSON.stringify({ mode, projectId, title, privacy, caption, images }),
      );
    } catch {
      /* the draft is too large for this browser */
    }
  }, [ready, mode, projectId, title, privacy, caption, images]);

  const bytes = images.reduce((sum, image) => sum + image.src.length, 0);
  const megabytes = (bytes / 1_000_000).toFixed(1);
  const zoomCount = images.filter((image) => image.zoomable).length;

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const next: DraftImage[] = [];
    for (const file of Array.from(files).slice(0, 8 - images.length)) {
      if (!file.type.startsWith("image/")) {
        setError("Only JPG, PNG, WebP and HEIC work.");
        continue;
      }
      try {
        const src = await shrink(file);
        next.push({
          id: Math.random().toString(36).slice(2, 9),
          src,
          medium: "Hand-drawn",
          caption: "",
          zoomable: false,
        });
      } catch {
        setError("This image did not load. Try another file.");
      }
    }
    setImages((current) => [...current, ...next].slice(0, 8));
    if (fileRef.current) fileRef.current.value = "";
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
    setBusy(true);
    const result = await publishUpdate({
      projectId: mode === "existing" ? projectId : undefined,
      newProject:
        mode === "new" ? { title: title.trim(), privacy } : undefined,
      caption: caption.trim(),
      images: images.map((image) => ({
        src: image.src,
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
          <h2 className="text-[12px] text-kadr-muted">Images</h2>
          <span className="text-[11px] text-kadr-faint">{images.length}/8</span>
        </div>

        <div className="mt-2 space-y-3">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="rounded-sheet border border-white/10 bg-white/[0.03] p-3"
            >
              <div className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.src}
                  alt=""
                  className="h-24 w-20 rounded-chip object-cover"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <select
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
                      onClick={() =>
                        setImages((current) => current.filter((item) => item.id !== image.id))
                      }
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
            </div>
          ))}
        </div>

        {images.length < 8 && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-3 flex h-24 w-full flex-col items-center justify-center gap-1 rounded-sheet border border-dashed border-white/15 text-[12.5px] text-kadr-muted hover:border-white/30"
          >
            <ImagePlus size={20} strokeWidth={1.5} />
            Add from camera or gallery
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
          Zoom files can be saved by anyone who views them. Use Profile only if that matters.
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
            {megabytes} MB · 150 MB storage
          </span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-pill bg-white/10">
          <div
            className="h-full rounded-pill bg-kadr-lime"
            style={{ width: `${Math.min(100, (bytes / 150_000_000) * 100 + 2)}%` }}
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
          onClick={publish}
          disabled={busy}
          className="k-btn k-btn--primary h-11 flex-1 text-[14px] disabled:opacity-50"
        >
          {busy ? "Publishing…" : "Publish Update"}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/u/${handle}`)}
          className="k-btn h-11 !px-4 text-[13px]"
        >
          <X size={14} /> Close
        </button>
      </div>
    </div>
  );
}
