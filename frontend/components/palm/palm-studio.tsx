"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Camera, CameraOff, Download, Eye, EyeOff, Hand, ImagePlus, RefreshCw, RotateCw, Save, ScanLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { DetectionLegend } from "@/components/palm/detection-legend";
import { DetectionReport } from "@/components/palm/detection-report";
import { OverlayCanvas } from "@/components/palm/overlay-canvas";
import { ApiError, detectPalm } from "@/lib/api";
import { cameraErrorMessage, grabFrame, MAX_UPLOAD_MB, rotateImage, validateImageFile } from "@/lib/palm-frames";
import { downloadDataUrl } from "@/lib/palm-overlay";
import type { PalmDetectResult } from "@/lib/palm-detect-types";

type Mode = "live" | "upload";
type Still = { url: string; blob: Blob; ratio: number; result: PalmDetectResult | null };

const SPEEDS = [
  { value: 300, label: "Fast (about 3 per second)" },
  { value: 600, label: "Balanced (about 1 to 2 per second)" },
  { value: 1200, label: "Battery saver (about 1 per second)" },
];
const LINE_MODE_MIN_INTERVAL = 1800;
const SCAN_CSS =
  "@keyframes palmscan{0%{top:0}100%{top:100%}}.palm-scanline{animation:palmscan 2.2s linear infinite}@media (prefers-reduced-motion:reduce){.palm-scanline{animation:none;top:50%}}";
const selectClass = "h-9 rounded-xl border border-line bg-white px-2 text-sm text-ink outline-none focus:border-primary";

function stageStyle(ratio: number): CSSProperties {
  return { aspectRatio: String(ratio), width: `min(100%, calc(68vh * ${ratio}))` };
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: boolean }[]; label: string }) {
  return (
    <div className="flex gap-2" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${value === o.value ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ScanLine_() {
  return <div className="palm-scanline pointer-events-none absolute inset-x-0 h-0.5 bg-primary/60 shadow-[0_0_12px_rgba(109,74,255,0.8)]" />;
}

export function PalmStudio() {
  const [mode, setMode] = useState<Mode>("live");
  const [hand, setHand] = useState<"left" | "right">("right");
  const [error, setError] = useState("");
  const [liveError, setLiveError] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [starting, setStarting] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [speed, setSpeed] = useState(600);
  const [lineMode, setLineMode] = useState(false);
  const [overlayOn, setOverlayOn] = useState(true);
  const [live, setLive] = useState<PalmDetectResult | null>(null);
  const [videoRatio, setVideoRatio] = useState(4 / 3);
  const [still, setStill] = useState<Still | null>(null);
  const [stillView, setStillView] = useState<"overlay" | "original">("overlay");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stillUrlRef = useRef<string | null>(null);
  const missesRef = useRef(0);
  const mountedRef = useRef(true);

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function stopCamera() {
    stopStream();
    setCameraOn(false);
    setLive(null);
    setLiveError("");
    missesRef.current = 0;
  }

  function clearStillUrl() {
    if (stillUrlRef.current) URL.revokeObjectURL(stillUrlRef.current);
    stillUrlRef.current = null;
  }

  function openStill(blob: Blob, ratio: number) {
    clearStillUrl();
    const url = URL.createObjectURL(blob);
    stillUrlRef.current = url;
    setStill({ url, blob, ratio, result: null });
    setSavedId(null);
    setStillView("overlay");
  }

  function clearStill() {
    clearStillUrl();
    setStill(null);
    setSavedId(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  // Release the camera and the preview URL when leaving the page.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (stillUrlRef.current) URL.revokeObjectURL(stillUrlRef.current);
    };
  }, []);

  // Attach the camera stream to the video element once it exists.
  useEffect(() => {
    const v = videoRef.current;
    if (cameraOn && v && streamRef.current) {
      v.srcObject = streamRef.current;
      v.play().catch(() => undefined);
    }
  }, [cameraOn]);

  // Live detection loop. One request at a time, paused while the tab is hidden.
  useEffect(() => {
    if (!cameraOn) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ctrl = new AbortController();
    const interval = lineMode ? Math.max(speed, LINE_MODE_MIN_INTERVAL) : speed;
    let fails = 0;

    const tick = async () => {
      const started = performance.now();
      let delay = interval;
      const video = videoRef.current;
      if (!document.hidden && video) {
        try {
          const frame = await grabFrame(video, 640, 0.8);
          if (frame && !cancelled) {
            const res = await detectPalm(frame, { mode: lineMode ? "full" : "fast", includeImage: false, signal: ctrl.signal });
            if (cancelled) return;
            fails = 0;
            setLiveError("");
            if (res.hand_detected) {
              missesRef.current = 0;
              setLive(res);
            } else {
              missesRef.current += 1;
              if (missesRef.current >= 2) setLive(res);
            }
          }
        } catch (e) {
          if (cancelled || (e instanceof DOMException && e.name === "AbortError")) return;
          fails += 1;
          if (fails >= 3) setLiveError(errorText(e));
          delay = e instanceof ApiError && e.status === 429 ? 3000 : Math.max(interval, 1500);
        }
      }
      if (cancelled) return;
      timer = setTimeout(tick, Math.max(0, delay - (performance.now() - started)));
    };
    void tick();
    return () => {
      cancelled = true;
      ctrl.abort();
      if (timer) clearTimeout(timer);
    };
  }, [cameraOn, speed, lineMode]);

  async function startCamera(face: "user" | "environment" = facing) {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(cameraErrorMessage(null));
      return;
    }
    stopStream();
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: face }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      clearStill();
      setLive(null);
      setFacing(face);
      setCameraOn(true);
    } catch (e) {
      setCameraOn(false);
      setError(cameraErrorMessage(e));
    } finally {
      setStarting(false);
    }
  }

  function switchMode(m: Mode) {
    if (m === mode) return;
    if (m === "upload") stopCamera();
    setError("");
    setMode(m);
  }

  async function detectStill(blob: Blob) {
    setBusy(true);
    setError("");
    try {
      const res = await detectPalm(blob, { mode: "full", includeImage: true, handSide: hand });
      setStill((s) => (s && s.blob === blob ? { ...s, result: res } : s));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function capture() {
    const v = videoRef.current;
    if (!v) return;
    const blob = await grabFrame(v, 1280, 0.92);
    if (!blob) {
      setError("The camera is not ready yet. Try again in a moment.");
      return;
    }
    const ratio = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : videoRatio;
    stopCamera();
    openStill(blob, ratio);
    await detectStill(blob);
  }

  function handleFile(f: File | undefined) {
    setError("");
    if (!f) return;
    const problem = validateImageFile(f);
    if (problem) {
      setError(problem);
      return;
    }
    openStill(f, 4 / 3);
  }

  async function rotate() {
    if (!still || busy || still.result) return;
    try {
      const f = await rotateImage(still.blob);
      openStill(f, 1 / still.ratio);
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function saveReading() {
    if (!still?.result?.analysis_ready) return;
    setSaving(true);
    setError("");
    try {
      const res = await detectPalm(still.blob, { mode: "full", includeImage: false, handSide: hand, save: true });
      setSavedId(res.saved_reading_id);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  const result = still?.result ?? null;
  const liveLines = (live?.lines ?? []).filter((l) => l.status === "clear" || l.status === "faint");
  let status = { text: "Camera is off", tone: "idle" as "idle" | "ok" | "warn" };
  if (starting) status = { text: "Starting camera...", tone: "idle" };
  else if (cameraOn && !live) status = { text: "Scanning for a hand...", tone: "idle" };
  else if (cameraOn && live && !live.hand_detected) status = { text: live.guidance || "No hand found", tone: "warn" };
  else if (cameraOn && live && !live.analysis_ready) status = { text: live.guidance || "Hand found. Adjust your hand.", tone: "warn" };
  else if (cameraOn && live) status = { text: "Hand found. Hold still and capture.", tone: "ok" };
  const dot = status.tone === "ok" ? "bg-emerald-500" : status.tone === "warn" ? "bg-amber-500" : "bg-primary";

  return (
    <div className="mx-auto max-w-6xl">
      <style>{SCAN_CSS}</style>
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Palm AI</h1>
      <p className="mt-1 text-muted">Live palm detection or photo upload. Only what is really visible is outlined. Results are for entertainment and reflection.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card variant="scan" interactive={false} className="lg:col-span-3 lg:self-start">
          <Segmented
            label="Detection mode"
            value={mode}
            onChange={switchMode}
            options={[{ value: "live", label: "Live Camera" }, { value: "upload", label: "Upload Image" }]}
          />
          <div className="mt-3">
            <Segmented
              label="Select hand"
              value={hand}
              onChange={setHand}
              options={[{ value: "left", label: "Left hand" }, { value: "right", label: "Right hand" }]}
            />
          </div>

          <div className="mt-5">
            {still ? (
              <div className="space-y-3">
                <div className="relative mx-auto overflow-hidden rounded-xl border border-line bg-surface" style={stageStyle(still.ratio)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={still.url}
                    alt="Palm photo"
                    className="h-full w-full object-contain"
                    onLoad={(e) => {
                      const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                      if (w && h) setStill((s) => (s ? { ...s, ratio: w / h } : s));
                    }}
                  />
                  <OverlayCanvas result={result} visible={stillView === "overlay"} />
                  {busy && <ScanLine_ />}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Segmented
                    label="Image view"
                    value={stillView}
                    onChange={setStillView}
                    options={[{ value: "original", label: "Original" }, { value: "overlay", label: "Detection overlay", disabled: !result }]}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {!result && (
                    <Button type="button" onClick={() => detectStill(still.blob)} disabled={busy} className="flex-1">
                      <ScanLine size={16} />{busy ? "Detecting..." : "Detect palm"}
                    </Button>
                  )}
                  {!result && (
                    <Button type="button" variant="outline" size="sm" onClick={rotate} disabled={busy}><RotateCw size={15} />Rotate</Button>
                  )}
                  {result?.annotated_image && (
                    <Button type="button" variant="outline" size="sm" onClick={() => downloadDataUrl(result.annotated_image as string, "mysticai-palm-detection.jpg")}>
                      <Download size={15} />Download annotated image
                    </Button>
                  )}
                  {result?.analysis_ready && (
                    <Button type="button" variant="outline" size="sm" onClick={saveReading} disabled={saving || savedId !== null}>
                      <Save size={15} />{savedId ? "Saved" : saving ? "Saving..." : "Save reading"}
                    </Button>
                  )}
                  {mode === "live" && (
                    <Button type="button" variant="outline" size="sm" onClick={() => startCamera()} disabled={starting}><RefreshCw size={15} />Retake</Button>
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={clearStill}><Trash2 size={15} />Remove</Button>
                </div>
                {savedId && (
                  <p role="status" className="text-sm text-emerald-700">
                    Reading saved. You can find it under Classic reading, and make a PDF from the <Link href="/dashboard/reports" className="underline">Reports</Link> page.
                  </p>
                )}
              </div>
            ) : mode === "live" ? (
              cameraOn ? (
                <div className="space-y-3">
                  <div className="relative mx-auto overflow-hidden rounded-xl bg-ink/5" style={stageStyle(videoRatio)}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-contain"
                      onLoadedMetadata={(e) => {
                        const { videoWidth: w, videoHeight: h } = e.currentTarget;
                        if (w && h) setVideoRatio(w / h);
                      }}
                    />
                    <OverlayCanvas result={live} visible={overlayOn} />
                    {!(live?.analysis_ready) && <ScanLine_ />}
                    <div role="status" aria-live="polite" className="absolute left-2 top-2 flex max-w-[85%] items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ink shadow">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                      <span className="truncate">{status.text}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" onClick={capture} className="flex-1"><Camera size={16} />Capture and analyze</Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setOverlayOn((v) => !v)} aria-pressed={overlayOn}>
                      {overlayOn ? <EyeOff size={15} /> : <Eye size={15} />}{overlayOn ? "Hide overlay" : "Show overlay"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => startCamera(facing === "user" ? "environment" : "user")} disabled={starting}>
                      <RefreshCw size={15} />Switch camera
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={stopCamera}><CameraOff size={15} />Stop</Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                    <label className="flex items-center gap-2">
                      Detection speed
                      <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={selectClass} aria-label="Detection speed">
                        {SPEEDS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={lineMode} onChange={(e) => setLineMode(e.target.checked)} />
                      Show palm lines live (slower, experimental)
                    </label>
                  </div>
                  {liveLines.length > 0 && (
                    <p className="text-xs text-muted">
                      Lines: {liveLines.map((l) => `${l.title} ${l.confidence === null ? "" : Math.round(l.confidence * 100) + "%"}`.trim()).join(" · ")}
                    </p>
                  )}
                  {liveError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{liveError}</p>}
                  <p className="text-xs text-muted">The overlay follows your hand with a small delay. Hold still for the best result. The hand model gives no confidence score, so percentages appear only for detected lines.</p>
                </div>
              ) : (
                <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-lavender text-primary"><Camera size={24} /></span>
                  <p className="mt-3 font-semibold text-ink">Live palm scanning</p>
                  <p className="mt-1 text-sm text-muted">Open your hand flat, palm facing the camera, in even light.</p>
                  <Button type="button" onClick={() => startCamera()} disabled={starting} className="mt-4">
                    <Camera size={16} />{starting ? "Starting camera..." : "Start camera"}
                  </Button>
                </div>
              )
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
                className="flex flex-col items-center rounded-xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-lavender text-primary"><ImagePlus size={24} /></span>
                <p className="mt-3 font-semibold text-ink">Drag and drop a palm image</p>
                <p className="mt-1 text-sm text-muted">JPG, PNG or WebP, up to {MAX_UPLOAD_MB} MB</p>
                <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => fileRef.current?.click()}>Choose file</Button>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Palm image file" onChange={(e) => handleFile(e.target.files?.[0])} />
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}

          <div className="mt-5 space-y-3">
            <Notice>Camera frames and photos are sent to the server only to find the hand and lines. They are not stored. A saved reading keeps the result, not the photo.</Notice>
            <div className="rounded-xl bg-surface p-4 text-sm text-muted">
              <p className="font-semibold text-ink">For a good scan</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Open your hand flat, fingers slightly apart, palm facing the camera.</li>
                <li>Use bright, even light and avoid shadows.</li>
                <li>Keep the whole palm in frame, close enough, and hold still.</li>
                <li>Show only one hand.</li>
              </ul>
            </div>
          </div>
        </Card>

        <Card variant="aqua" interactive={false} className="lg:col-span-2 lg:self-start">
          <h2 className="flex items-center gap-2 font-bold text-ink"><Hand size={18} className="text-primary" />Detection results</h2>
          <div className="mt-4 space-y-4">
            {result ? (
              <DetectionReport r={result} />
            ) : mode === "live" && cameraOn ? (
              <div className="space-y-2 text-sm text-muted">
                <p className="font-medium text-ink">{status.text}</p>
                {live?.hand && <p>Orientation: {live.hand.orientation.direction.replace(/_/g, " ")}. Landmarks: {live.hand.landmarks.length}.</p>}
                <p>Press Capture and analyze to get the full palm report from a sharp frame.</p>
              </div>
            ) : (
              <EmptyState icon={Hand} title="No detection yet" text="Start the camera or upload a palm photo. Lines that cannot be detected reliably are reported as unclear and never drawn." />
            )}
            <DetectionLegend result={result ?? live} />
          </div>
          <p className="mt-4 text-xs text-muted">Palmistry is not scientifically validated. Do not use results for health or life decisions.</p>
        </Card>
      </div>
    </div>
  );
}