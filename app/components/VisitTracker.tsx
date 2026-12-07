"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Reports one page view per page change to /api/track (shown on /admin).
// Uses a random id in sessionStorage (cleared when the tab closes): no cookies.
// Guards against reporting the same view twice (React runs effects twice in dev).
let lastSent = { path: "", at: 0 };

export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || /^\/(admin|login)(\/|$)/.test(pathname)) return;
    const now = Date.now();
    if (lastSent.path === pathname && now - lastSent.at < 1000) return;
    lastSent = { path: pathname, at: now };

    let sid = sessionStorage.getItem("hh_sid");
    let ref = "";
    if (!sid) {
      // First page of this visit: remember which site sent them here.
      sid = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("hh_sid", sid);
      try {
        const host = document.referrer ? new URL(document.referrer).hostname : "";
        if (host && host !== location.hostname) ref = host;
      } catch {}
    }

    const body = JSON.stringify({ path: pathname, sid, ref });
    if (!navigator.sendBeacon?.("/api/track", body)) {
      fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }, [pathname]);

  return null;
}
