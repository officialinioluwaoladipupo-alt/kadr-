"use client";

import { useEffect, useRef } from "react";

/** A short spark at each pointer press. Adapted from ReactBits "Click Spark". */
export function ClickSpark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth * devicePixelRatio;
      canvas.height = window.innerHeight * devicePixelRatio;
    };
    resize();
    window.addEventListener("resize", resize);

    type Spark = { x: number; y: number; born: number };
    const sparks: Spark[] = [];
    let frame = 0;

    const draw = (now: number) => {
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i];
        const t = (now - spark.born) / 420;
        if (t >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const radius = 6 + t * 22;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,125,189,${(1 - t) * 0.7})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const onPress = (event: PointerEvent) => {
      sparks.push({ x: event.clientX, y: event.clientY, born: performance.now() });
      if (sparks.length > 12) sparks.shift();
    };
    window.addEventListener("pointerdown", onPress);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPress);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );
}
