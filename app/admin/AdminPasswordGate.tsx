"use client";

import { FormEvent, useState } from "react";

export default function AdminPasswordGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || busy) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ password }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        setError(result.error || "Incorrect password. Try again.");
        setPassword("");
        return;
      }

      setPassword("");
      setUnlocked(true);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (unlocked) return <>{children}</>;

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: 22,
      background: "#f4f4f4",
      color: "#111",
      fontFamily: "Arial, sans-serif",
    }}>
      <section style={{
        width: "100%",
        maxWidth: 390,
        padding: 28,
        background: "#fff",
        border: "1px solid #111",
        borderRadius: 18,
        boxShadow: "0 18px 50px rgba(0,0,0,.12)",
      }}>
        <div style={{
          width: 54,
          height: 54,
          display: "grid",
          placeItems: "center",
          borderRadius: 14,
          background: "#111",
          color: "#fff",
          fontSize: 25,
          fontWeight: 900,
          marginBottom: 22,
        }}>G</div>

        <p style={{
          margin: "0 0 7px",
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: 2,
          color: "#555",
        }}>GIGNEST · BWK</p>

        <h1 style={{ margin: "0 0 9px", fontSize: 25 }}>
          Admin access
        </h1>

        <p style={{
          margin: "0 0 23px",
          color: "#555",
          fontSize: 14,
          lineHeight: 1.5,
        }}>
          Enter the shared administrator password to open the control centre.
        </p>

        <form onSubmit={unlock}>
          <label htmlFor="admin-panel-password" style={{
            display: "block",
            fontSize: 12,
            fontWeight: 800,
            marginBottom: 8,
          }}>ADMIN PASSWORD</label>

          <input
            id="admin-panel-password"
            type="password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            maxLength={128}
            placeholder="Enter password"
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "14px 13px",
              border: "1px solid #777",
              borderRadius: 9,
              background: "#fff",
              color: "#111",
              fontSize: 16,
            }}
          />

          {error && (
            <p role="alert" style={{
              color: "#b00020",
              fontSize: 13,
              margin: "11px 0 0",
            }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={busy || !password}
            style={{
              width: "100%",
              marginTop: 17,
              padding: 14,
              border: "1px solid #111",
              borderRadius: 9,
              background: "#111",
              color: "#fff",
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            {busy ? "VERIFYING..." : "UNLOCK ADMIN PANEL"}
          </button>
        </form>

        <p style={{
          margin: "19px 0 0",
          color: "#777",
          fontSize: 11,
          textAlign: "center",
        }}>Restricted administrator access</p>
      </section>
    </main>
  );
}
