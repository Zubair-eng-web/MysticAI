"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Hand, ImagePlus, Info, RotateCw, ScanLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 8;

export function PalmView() {
  const [hand, setHand] = useState<"left" | "right">("right");
  const [preview, setPreview] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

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

  function handleFile(file: File | undefined) {
    setError("");
    setNotice("");
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setError("Unsupported file type. Please use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`Image is too large. Maximum size is ${MAX_MB} MB.`);
      return;
    }
    setRotation(0);
    setPreview(URL.createObjectURL(file));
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
    setPreview(null);
    setRotation(0);
    setNotice("");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Palm AI</h1>
      <p className="mt-1 text-muted">Upload or capture a clear photo of your open palm. Results are for entertainment and reflection.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card interactive={false} className="lg:col-span-3">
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
          {notice && (
            <p role="status" className="mt-4 flex items-start gap-2 rounded-lg bg-lavender px-3 py-2 text-sm text-primary">
              <Info size={16} className="mt-0.5 shrink-0" />{notice}
            </p>
          )}

          <Button type="button" disabled={!preview} onClick={() => setNotice("The computer-vision engine is not connected yet. It will be added in Phase 8.")} className="mt-5 w-full">
            <ScanLine size={16} />Analyze palm
          </Button>

          <div className="mt-5 rounded-xl bg-surface p-4 text-sm text-muted">
            <p className="font-semibold text-ink">For a good photo</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Open your hand flat, fingers slightly apart, palm facing the camera.</li>
              <li>Use bright, even light and avoid shadows.</li>
              <li>Keep the whole palm in frame and the image sharp.</li>
            </ul>
          </div>
        </Card>

        <Card interactive={false} className="lg:col-span-2">
          <h2 className="flex items-center gap-2 font-bold text-ink"><Hand size={18} className="text-primary" />Analysis result</h2>
          <div className="mt-4">
            <EmptyState icon={Hand} title="No analysis yet" text="Heart, head, life and fate lines, palm shape and a confidence summary will appear here. Features that cannot be detected reliably will be marked as uncertain." />
          </div>
          <p className="mt-4 text-xs text-muted">Palmistry is not scientifically validated. Do not use results for health or life decisions.</p>
        </Card>
      </div>
    </div>
  );
}
