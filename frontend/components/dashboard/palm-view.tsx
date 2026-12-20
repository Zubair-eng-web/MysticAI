"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Hand, ImagePlus, RotateCw, ScanLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { analyzePalm, deletePalmReading, listPalmReadings, type PalmReading, type PalmResultData } from "@/lib/api";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 8;

const STATUS_STYLE: Record<string, string> = {
  clear: "bg-emerald-50 text-emerald-700",
  faint: "bg-amber-50 text-amber-700",
  uncertain: "bg-lavender text-muted",
};

async function prepareImage(file: File, rotation: number): Promise<Blob> {
  if (rotation === 0) return file;
  const bmp = await createImageBitmap(file);
  const swap = rotation === 90 || rotation === 270;
  const canvas = document.createElement("canvas");
  canvas.width = swap ? bmp.height : bmp.width;
  canvas.height = swap ? bmp.width : bmp.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the image.");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  bmp.close();
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not prepare the image."))), "image/jpeg", 0.92);
  });
}

function ResultView({ r }: { r: PalmResultData }) {
  const lines = r.lines ?? [];
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-ink">{r.element.title}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.element.keywords.map((k) => (
            <span key={k} className="rounded-full bg-lavender px-2 py-0.5 text-xs text-primary">{k}</span>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{r.element.summary}</p>
      </div>
      <div className="space-y-2">
        {r.traits.map((t) => (
          <div key={t.title}>
            <p className="text-sm font-semibold text-ink">{t.title}</p>
            <p className="text-sm text-muted">{t.text}</p>
          </div>
        ))}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-ink">Palm lines</h3>
        {lines.length > 0 ? (
          <ul className="mt-2 space-y-3">
            {lines.map((l) => (
              <li key={l.key} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{l.title}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[l.status] ?? STATUS_STYLE.uncertain}`}>{l.status}</span>
                </div>
                <p className="mt-1 text-sm text-muted">{l.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-sm text-muted">Line analysis was not available for this photo.</p>
        )}
      </div>
      {r.reflection_questions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-ink">Questions to reflect on</h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
            {r.reflection_questions.map((q) => <li key={q}>{q}</li>)}
          </ul>
        </div>
      )}
      {!r.image_stored && <Notice>Your photo was processed in memory and was not stored. Only this result is saved.</Notice>}
      <p className="text-xs text-muted">{r.disclaimer}</p>
    </div>
  );
}

export function PalmView() {
  const [hand, setHand] = useState<"left" | "right">("right");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [error, setError] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PalmReading | null>(null);
  const [readings, setReadings] = useState<PalmReading[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    listPalmReadings().then(setReadings).catch(() => undefined);
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleFile(f: File | undefined) {
    setError("");
    if (!f) return;
    if (!ALLOWED.includes(f.type)) {
      setError("Unsupported file type. Please use a JPG, PNG or WebP image.");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`Image is too large. Maximum size is ${MAX_MB} MB.`);
      return;
    }
    setRotation(0);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function startCamera() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      });
    } catch {
      setError("Camera access was denied or no camera is available.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) handleFile(new File([blob], "palm.jpg", { type: "image/jpeg" }));
      stopCamera();
    }, "image/jpeg", 0.92);
  }

  function clear() {
    setFile(null);
    setPreview(null);
    setRotation(0);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function analyze() {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const image = await prepareImage(file, rotation);
      const reading = await analyzePalm(image, hand);
      setResult(reading);
      setReadings((prev) => [reading, ...prev]);
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: string) {
    try {
      await deletePalmReading(id);
      setReadings((prev) => prev.filter((r) => r.id !== id));
      setResult((cur) => (cur?.id === id ? null : cur));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the reading.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Palm AI</h1>
      <p className="mt-1 text-muted">Upload or capture a clear photo of your open palm. Results are for entertainment and reflection.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card variant="scan" interactive={false} className="lg:col-span-3 lg:self-start">
          <div className="flex gap-2" role="group" aria-label="Select hand">
            {(["left", "right"] as const).map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={hand === h}
                onClick={() => setHand(h)}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium capitalize transition-colors ${hand === h ? "border-primary bg-lavender text-primary" : "border-line text-muted hover:border-primary"}`}
              >
                {h} hand
              </button>
            ))}
          </div>

          <div className="mt-5">
            {cameraOn ? (
              <div className="space-y-3">
                <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-xl bg-ink/5" />
                <div className="flex gap-2">
                  <Button type="button" onClick={capture} className="flex-1"><Camera size={16} />Capture</Button>
                  <Button type="button" variant="outline" onClick={stopCamera}>Cancel</Button>
                </div>
              </div>
            ) : preview ? (
              <div className="space-y-3">
                <div className="flex justify-center overflow-hidden rounded-xl border border-line bg-surface p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Palm preview" style={{ transform: `rotate(${rotation}deg)` }} className="max-h-72 rounded-lg object-contain transition-transform" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)}><RotateCw size={15} />Rotate</Button>
                  <Button type="button" variant="outline" size="sm" onClick={clear}><Trash2 size={15} />Remove</Button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
                className="flex flex-col items-center rounded-xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-lavender text-primary"><ImagePlus size={24} /></span>
                <p className="mt-3 font-semibold text-ink">Drag and drop a palm image</p>
                <p className="mt-1 text-sm text-muted">JPG, PNG or WebP, up to {MAX_MB} MB</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>Choose file</Button>
                  <Button type="button" variant="outline" size="sm" onClick={startCamera}><Camera size={15} />Use camera</Button>
                </div>
              </div>
            )}
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Palm image file" onChange={(e) => handleFile(e.target.files?.[0])} />
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}

          <Button type="button" disabled={!file || loading} onClick={analyze} className="mt-5 w-full">
            <ScanLine size={16} />{loading ? "Analyzing your palm..." : "Analyze palm"}
          </Button>

          <div className="mt-5 rounded-xl bg-surface p-4 text-sm text-muted">
            <p className="font-semibold text-ink">For a good photo</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Open your hand flat, fingers slightly apart, palm facing the camera.</li>
              <li>Use bright, even light and avoid shadows.</li>
              <li>Keep the whole palm in frame and the image sharp.</li>
              <li>Show only one hand.</li>
            </ul>
          </div>
        </Card>

        <Card variant="aurora" interactive={false} className="lg:col-span-2 lg:self-start">
          <h2 className="flex items-center gap-2 font-bold text-ink"><Hand size={18} className="text-primary" />Analysis result</h2>
          <div className="mt-4">
            {result ? (
              <ResultView r={result.result} />
            ) : (
              <EmptyState icon={Hand} title="No analysis yet" text="Your hand shape and palm line summary will appear here. Lines that cannot be detected reliably are marked as uncertain." />
            )}
          </div>
          {!result && <p className="mt-4 text-xs text-muted">Palmistry is not scientifically validated. Do not use results for health or life decisions.</p>}
        </Card>

        <Card interactive={false} className="lg:col-span-5">
          <h2 className="font-bold text-ink">Your previous readings</h2>
          {readings.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No saved readings yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {readings.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <button type="button" onClick={() => setResult(r)} className="text-left text-sm text-ink hover:text-primary">
                    <span className="font-medium">{r.result.element.title}</span>
                    <span className="ml-2 capitalize text-muted">{r.hand_side} hand</span>
                    <span className="ml-2 text-muted">{new Date(r.created_at).toLocaleString()}</span>
                  </button>
                  <Button type="button" variant="outline" size="sm" onClick={() => remove(r.id)} aria-label="Delete reading"><Trash2 size={15} /></Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}