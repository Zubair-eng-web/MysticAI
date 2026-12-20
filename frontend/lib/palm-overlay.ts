import { HAND_COLOR, PALM_COLOR, type Pt, type PalmDetectResult } from "@/lib/palm-detect-types";

const CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

function chip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, font: number, w: number, h: number) {
  ctx.font = `600 ${font}px system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  const bw = tw + font * 0.8;
  const bh = font * 1.5;
  const bx = Math.min(Math.max(0, x), Math.max(0, w - bw));
  const by = Math.min(Math.max(bh, y), h);
  ctx.fillStyle = color;
  ctx.fillRect(bx, by - bh, bw, bh);
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + font * 0.4, by - bh / 2);
}

/** Draw the detection on a canvas of w x h pixels. All coordinates in the result are normalized (0 to 1). */
export function drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, r: PalmDetectResult | null) {
  ctx.clearRect(0, 0, w, h);
  const hand = r?.hand;
  if (!r || !hand) return;
  const t = Math.max(2, Math.min(w, h) / 220);
  const font = Math.max(11, Math.min(w, h) / 42);
  const at = (p: Pt): [number, number] => [p.x * w, p.y * h];
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Palm region
  ctx.beginPath();
  hand.palm_polygon.forEach((p, i) => {
    const [x, y] = at(p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(6,182,212,0.18)";
  ctx.fill();
  ctx.strokeStyle = PALM_COLOR;
  ctx.lineWidth = t;
  ctx.stroke();

  // Landmarks
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = Math.max(1, t / 2);
  ctx.beginPath();
  for (const [a, b] of CONNECTIONS) {
    const [x1, y1] = at(hand.landmarks[a]);
    const [x2, y2] = at(hand.landmarks[b]);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  for (const p of hand.landmarks) {
    const [x, y] = at(p);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(3, t * 1.1), 0, Math.PI * 2);
    ctx.fillStyle = HAND_COLOR;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Palm lines: only lines that were really detected get a drawing and a label.
  for (const ln of r.lines) {
    if ((ln.status !== "clear" && ln.status !== "faint") || ln.polyline.length < 2) continue;
    ctx.beginPath();
    ln.polyline.forEach((p, i) => {
      const [x, y] = at(p);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = ln.color;
    ctx.lineWidth = t * (ln.status === "clear" ? 1.8 : 1.3);
    ctx.setLineDash(ln.status === "faint" ? [t * 3, t * 2] : []);
    ctx.stroke();
    ctx.setLineDash([]);
    const [mx, my] = at(ln.polyline[Math.floor(ln.polyline.length / 2)]);
    const pct = ln.confidence === null ? "" : ` ${Math.round(ln.confidence * 100)}%`;
    chip(ctx, ln.title + pct, mx, my - font * 0.6, ln.color, font * 0.9, w, h);
  }

  // Hand bounding box
  const bx = hand.box.x * w;
  const by = hand.box.y * h;
  ctx.strokeStyle = HAND_COLOR;
  ctx.lineWidth = t * 1.2;
  ctx.strokeRect(bx, by, hand.box.w * w, hand.box.h * h);
  chip(ctx, "Hand", bx, by, HAND_COLOR, font * 0.9, w, h);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}