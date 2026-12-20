import type { PalmResultData } from "@/lib/api";

export type Pt = { x: number; y: number };
export type Box = { x: number; y: number; w: number; h: number };
export type LineStatus = "clear" | "faint" | "unclear" | "unavailable";

export type DetectedLine = {
  key: string;
  title: string;
  status: LineStatus;
  confidence: number | null;
  polyline: Pt[];
  color: string;
  note: string;
};

export type DetectedHand = {
  box: Box;
  palm_box: Box;
  palm_polygon: Pt[];
  landmarks: Pt[];
  orientation: { direction: string; angle_deg: number };
  confidence: number | null;
};

export type PalmDetectResult = {
  mode: "fast" | "full";
  hand_detected: boolean;
  hands_found: number;
  analysis_ready: boolean;
  guidance: string;
  image: { width: number; height: number };
  hand: DetectedHand | null;
  quality: { brightness: number; sharpness: number; issues: string[] };
  features: { palm_ratio: number; finger_ratio: number; hand_size: number } | null;
  lines: DetectedLine[];
  observations: string[];
  interpretation: PalmResultData | null;
  annotated_image: string | null;
  saved_reading_id: string | null;
  legend: { key: string; label: string; color: string }[];
  disclaimer: string;
};

export const HAND_COLOR = "#6D4AFF";
export const PALM_COLOR = "#06B6D4";

export const DEFAULT_LEGEND = [
  { key: "hand", label: "Hand box", color: HAND_COLOR },
  { key: "palm", label: "Palm region", color: PALM_COLOR },
  { key: "landmarks", label: "Hand landmarks", color: "#FFFFFF" },
  { key: "heart", label: "Heart Line", color: "#EC4899" },
  { key: "head", label: "Head Line", color: "#0EA5E9" },
  { key: "life", label: "Life Line", color: "#10B981" },
  { key: "fate", label: "Fate Line", color: "#F59E0B" },
];