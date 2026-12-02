"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface AutoRefreshProps {
  intervalMs: number;
  maxAttempts: number;
}

/** Re-renders the server page while a payment is still pending; stops after `maxAttempts`. */
export function AutoRefresh({ intervalMs, maxAttempts }: AutoRefreshProps) {
  const router = useRouter();
  useEffect(() => {
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (attempts > maxAttempts) {
        window.clearInterval(timer);
        return;
      }
      router.refresh();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [router, intervalMs, maxAttempts]);
  return null;
}
