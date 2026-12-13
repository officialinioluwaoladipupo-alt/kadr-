"use client";

import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";

/** Full-screen viewer. Pinch, wheel or the buttons change the scale. */
export function ZoomViewer({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const [pinch, setPinch] = useState<number | null>(null);

  const clamp = (value: number) => Math.min(5, Math.max(1, value));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zoom"
      className="fixed inset-0 z-50 flex flex-col bg-black/95"
      onClick={onClose}
    >
      <div className="flex items-center justify-between p-3">
        <span className="text-[12px] text-kadr-muted">{Math.round(scale * 100)}%</span>
        <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setScale((value) => clamp(value - 0.5))}
            className="k-btn k-btn--ghost h-9 w-9 !px-0"
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setScale((value) => clamp(value + 0.5))}
            className="k-btn k-btn--ghost h-9 w-9 !px-0"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="k-btn k-btn--ghost h-9 w-9 !px-0"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 items-center justify-center overflow-auto p-2"
        onClick={(event) => event.stopPropagation()}
        onWheel={(event) => {
          event.preventDefault();
          setScale((value) => clamp(value - event.deltaY / 500));
        }}
        onTouchStart={(event) => {
          if (event.touches.length === 2) {
            const [a, b] = [event.touches[0], event.touches[1]];
            setPinch(Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
          }
        }}
        onTouchMove={(event) => {
          if (event.touches.length === 2 && pinch) {
            const [a, b] = [event.touches[0], event.touches[1]];
            const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            setScale(clamp(scale * (distance / pinch)));
            setPinch(distance);
          }
        }}
        onTouchEnd={() => setPinch(null)}
        onDoubleClick={() => setScale((value) => (value > 1 ? 1 : 2))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          style={{ transform: `scale(${scale})` }}
          className="max-h-full max-w-full origin-center object-contain transition-transform duration-150"
        />
      </div>

      <p className="p-3 text-center text-[11.5px] text-kadr-faint">
        Pinch, scroll or double tap to zoom. The file can be saved by anyone who sees it.
      </p>
    </div>
  );
}
