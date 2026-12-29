"use client";

import { useRef, useState } from "react";

/** Runs one job at a time, so a double click does not send it twice. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const run = async (job: () => Promise<unknown>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      await job();
    } finally {
      working.current = false;
      setBusy(false);
    }
  };
  return { busy, run };
}
