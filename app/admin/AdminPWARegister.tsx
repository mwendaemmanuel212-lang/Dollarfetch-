"use client";

import { useEffect } from "react";

export default function AdminPWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const registerAdminWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          "/admin/sw.js",
          {
            scope: "/admin/",
            updateViaCache: "none",
          }
        );

        await registration.update();
        console.log("GigNest Admin PWA registered:", registration.scope);
      } catch (error) {
        console.error("GigNest Admin PWA registration failed:", error);
      }
    };

    void registerAdminWorker();
  }, []);

  return null;
}
