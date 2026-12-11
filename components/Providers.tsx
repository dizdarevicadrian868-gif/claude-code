"use client";
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // The service worker makes the app installable and gives an offline page. Production only,
    // so development never serves stale code.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
