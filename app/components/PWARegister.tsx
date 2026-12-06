
"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const registerUpdates = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        await registration.update();
      } catch (error) {
        console.error("GigNest update check failed:", error);
      }
    };

    void registerUpdates();

    const handleVisible = () => {
      if (document.visibilityState === "visible") {
        void registerUpdates();
      }
    };

    document.addEventListener("visibilitychange", handleVisible);

    return () => {
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, []);

  return null;
}
