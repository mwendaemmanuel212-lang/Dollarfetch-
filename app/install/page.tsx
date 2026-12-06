
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function InstallPage() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState("Checking installation options…");

  useEffect(() => {
    const standalone = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    setInstalled(standalone());

    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
      setMessage("Ready to install GigNest.");
    };

    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setMessage("GigNest has been installed successfully.");
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        setMessage("Refresh this page and try again.");
      });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const installApp = async () => {
    if (installed) return;

    if (!installPrompt) {
      setMessage("Open Chrome's menu and tap Install app.");
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      setMessage(
        choice.outcome === "accepted"
          ? "Installation accepted."
          : "Installation cancelled."
      );
    } catch {
      setMessage("Use Chrome's menu to install GigNest.");
    }
  };

  return (
    <main style={{
      minHeight: "100svh",
      display: "grid",
      placeItems: "center",
      padding: "28px 18px",
      color: "#fff",
      background: "radial-gradient(circle at 50% 8%, #9333ea, #581c87 55%, #2e1065)",
      fontFamily: "Arial, Helvetica, sans-serif"
    }}>
      <section style={{
        width: "100%",
        maxWidth: 440,
        padding: "34px 24px",
        textAlign: "center",
        borderRadius: 28,
        border: "1px solid rgba(233,213,255,.4)",
        background: "linear-gradient(155deg,#7e22ce,#3b0764)",
        boxShadow: "0 24px 70px rgba(0,0,0,.4)"
      }}>
        <img
          src="/gignest-icon.svg?v=2"
          alt="GigNest"
          width="112"
          height="112"
          style={{ borderRadius: 25, margin: "0 auto 22px", display: "block" }}
        />

        <div style={{ color: "#fff", fontSize: 25, fontWeight: 900, letterSpacing: 2 }}>
          GIGNEST
        </div>

        <div style={{ color: "#e9d5ff", fontSize: 10, letterSpacing: 3, marginTop: 7 }}>
          POWERED BY BWK SOLUTIONS
        </div>

        <h1 style={{ color: "#fff", fontSize: 29, margin: "30px 0 12px" }}>
          Install the App
        </h1>

        <p style={{ color: "#f3e8ff", fontSize: 15, lineHeight: 1.7 }}>
          Install GigNest on your phone for quick access from your home screen.
        </p>

        <button
          type="button"
          onClick={installApp}
          disabled={installed}
          style={{
            width: "100%",
            border: 0,
            borderRadius: 999,
            padding: "17px 20px",
            color: "#fff",
            background: installed ? "#6b7280" : "linear-gradient(100deg,#a855f7,#6d28d9)",
            fontSize: 16,
            fontWeight: 900,
            cursor: installed ? "default" : "pointer"
          }}
        >
          {installed ? "GIGNEST IS INSTALLED" : "INSTALL GIGNEST"}
        </button>

        <p role="status" aria-live="polite"
          style={{ color: "#e9d5ff", fontSize: 13, lineHeight: 1.6, marginTop: 16 }}>
          {message}
        </p>

        {!installed && !installPrompt && (
          <div style={{
            marginTop: 18,
            padding: 17,
            borderRadius: 17,
            textAlign: "left",
            background: "rgba(255,255,255,.08)",
            color: "#f3e8ff",
            fontSize: 13,
            lineHeight: 1.8
          }}>
            <strong>Manual installation</strong>
            <p>In Google Chrome, tap the three dots (⋮), then tap Install app.</p>
          </div>
        )}

        <Link href="/app/login" style={{
          display: "inline-block",
          marginTop: 25,
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          textDecoration: "none"
        }}>
          Continue to GigNest →
        </Link>
      </section>
    </main>
  );
}
