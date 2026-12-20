"use client";

import { useEffect, useState } from "react";

type LoadState<T> = { data: T | null; error: string; loading: boolean };

// Loads data once per key and again when reload() is called.
export function useLoad<T>(loader: () => Promise<T>, key: string) {
  const [state, setState] = useState<LoadState<T>>({ data: null, error: "", loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    loader()
      .then((data) => { if (alive) setState({ data, error: "", loading: false }); })
      .catch((e: unknown) => {
        if (alive) setState({ data: null, error: e instanceof Error ? e.message : "Something went wrong.", loading: false });
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}