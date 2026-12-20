"use client";

import { useCallback, useEffect, useRef } from "react";
import { drawOverlay } from "@/lib/palm-overlay";
import type { PalmDetectResult } from "@/lib/palm-detect-types";

/** Transparent canvas that sits exactly on top of a video or image and draws the detection overlay. */
export function OverlayCanvas({ result, visible, className }: { result: PalmDetectResult | null; visible: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!visible) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    drawOverlay(ctx, w, h, result);
  }, [result, visible]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ""}`} />;
}