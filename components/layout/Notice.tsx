"use client";

import { useNotice } from "@/lib/store";

export function Notice() {
  const notice = useNotice();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
      {notice && <p className="max-w-md rounded-md bg-ink px-4 py-3 text-bg shadow-lg">{notice.text}</p>}
    </div>
  );
}
