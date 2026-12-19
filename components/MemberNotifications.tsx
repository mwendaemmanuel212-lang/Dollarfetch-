
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const PUBLIC_VAPID_KEY =
  "BOflvHEnDuEbs47WIbExsmc5n64XesBVWv3mDyeSpr0LrMqv3WBQTHIUigunkCUgIGUEoSuvQPFihVCE-L0uajE";

type Notification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
};

function withTimeout<T>(
  promise: PromiseLike<T> | Promise<T>,
  milliseconds = 15000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(new Error("timeout")),
      milliseconds
    );

    Promise.resolve(promise).then(
      (result) => {
        window.clearTimeout(timer);
        resolve(result);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function urlBase64ToUint8Array(value: string): Uint8Array {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const raw = window.atob(
    (value + padding).replace(/-/g, "+").replace(/_/g, "/")
  );
  const output = new Uint8Array(raw.length);

  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }

  return output;
}

export default function MemberNotifications() {
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pushStatus, setPushStatus] = useState(
    "Checking phone notification support..."
  );
  const [pushLoading, setPushLoading] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);

  async function loadNotifications() {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("member_notifications")
        .select("id,title,message,created_at,is_read")
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) throw error;
      setItems((data || []) as Notification[]);
    } catch {
      setError("Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }

  async function registerDevice(subscription: PushSubscription) {
    const keys = subscription.toJSON().keys;

    if (!keys?.p256dh || !keys?.auth) {
      throw new Error("Invalid subscription");
    }

    const result = await withTimeout(
      supabase.rpc("register_member_push_subscription", {
        p_endpoint: subscription.endpoint,
        p_p256dh: keys.p256dh,
        p_auth: keys.auth,
      })
    );

    if (result.error) throw result.error;

    setPushEnabled(true);
    setPushStatus("Phone notifications are enabled.");
  }

  useEffect(() => {
    void loadNotifications();

    let cancelled = false;

    async function checkPushStatus() {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setPushStatus("Enable notifications in a supported browser.");
        return;
      }

      if (Notification.permission === "denied") {
        setPushStatus("Notifications are blocked in browser settings.");
        return;
      }

      try {
        await withTimeout(
          navigator.serviceWorker.register("/sw.js", { scope: "/" })
        );

        const registration = await withTimeout(
          navigator.serviceWorker.ready
        );

        const subscription = await withTimeout(
          registration.pushManager.getSubscription()
        );

        if (cancelled) return;

        if (!subscription) {
          setPushEnabled(false);
          setPushStatus("Enable phone notifications to receive GigNest alerts.");
          return;
        }

        const user = await withTimeout(supabase.auth.getUser());

        if (user.error || !user.data.user) {
          throw new Error("Sign in required");
        }

        await registerDevice(subscription);
      } catch {
        if (!cancelled) {
          setPushEnabled(false);
          setPushStatus("Please enable phone notifications.");
        }
      }
    }

    void checkPushStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  async function enablePhoneNotifications() {
    if (pushLoading) return;

    setPushLoading(true);
    setError("");
    setPushEnabled(false);
    setPushStatus("Enabling phone notifications...");

    const watchdog = window.setTimeout(() => {
      setPushLoading(false);
      setPushEnabled(false);
      setPushStatus("Please try enabling phone notifications again.");
    }, 25000);

    try {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        throw new Error("unsupported");
      }

      const permission = await withTimeout(
        Notification.requestPermission(),
        15000
      );

      if (permission !== "granted") {
        throw new Error("permission");
      }

      const user = await withTimeout(supabase.auth.getUser());

      if (user.error || !user.data.user) {
        throw new Error("account");
      }

      await withTimeout(
        navigator.serviceWorker.register("/sw.js", { scope: "/" })
      );

      const registration = await withTimeout(
        navigator.serviceWorker.ready
      );

      let subscription = await withTimeout(
        registration.pushManager.getSubscription()
      );

      if (!subscription) {
        subscription = await withTimeout(
          registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey:
              urlBase64ToUint8Array(PUBLIC_VAPID_KEY) as BufferSource,
          }),
          15000
        );
      }

      await registerDevice(subscription);

      setPushEnabled(true);
      setPushStatus("Phone notifications are enabled.");
    } catch {
      setPushEnabled(false);
      setPushStatus(
        "Phone notifications could not be enabled. Please try again."
      );
    } finally {
      window.clearTimeout(watchdog);
      setPushLoading(false);
    }
  }

  async function markRead(item: Notification) {
    if (item.is_read) return;

    const { error } = await supabase.rpc(
      "member_mark_notification_read",
      { p_notification_id: item.id }
    );

    if (error) {
      setError(error.message);
      return;
    }

    setItems((current) =>
      current.map((row) =>
        row.id === item.id ? { ...row, is_read: true } : row
      )
    );
  }

  const unread = items.filter((item) => !item.is_read).length;

  return (
    <div style={{ position: "relative" }}>
      {!pushEnabled &&
        pushStatus !== "Checking phone notification support..." && (
          <div
            style={{
              position: "fixed",
              left: 12,
              right: 12,
              bottom: 90,
              zIndex: 9999,
              padding: 16,
              borderRadius: 14,
              background: "linear-gradient(135deg,#4c1d95,#7c3aed)",
              color: "white",
              boxShadow: "0 8px 25px #0005",
            }}
          >
            <strong>🔔 Enable GigNest Phone Notifications</strong>
            <p style={{ fontSize: 12, lineHeight: 1.5 }}>
              Receive alerts about new tasks, rewards and announcements.
            </p>
            <p style={{ fontSize: 12 }}>{pushStatus}</p>
            <button
              onClick={enablePhoneNotifications}
              disabled={pushLoading}
              style={{
                width: "100%",
                padding: 12,
                border: 0,
                borderRadius: 9,
                background: "white",
                color: "#6d28d9",
                fontWeight: 900,
                opacity: pushLoading ? 0.65 : 1,
              }}
            >
              {pushLoading ? "PLEASE WAIT..." : "TRY AGAIN"}
            </button>
          </div>
        )}

      <button
        className="round"
        aria-label="Notifications"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        style={{ position: "relative" }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
        {unread > 0 && (
          <span
            style={{
              position: "absolute",
              top: -4,
              right: -4,
              minWidth: 17,
              height: 17,
              borderRadius: 20,
              background: "#ef4444",
              color: "white",
              fontSize: 10,
              fontWeight: 900,
              display: "grid",
              placeItems: "center",
              padding: "0 3px",
            }}
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            zIndex: 1000,
            top: 48,
            right: 0,
            width: "min(340px, calc(100vw - 32px))",
            maxHeight: 430,
            overflowY: "auto",
            padding: 14,
            borderRadius: 15,
            background: "#171329",
            border: "1px solid #6841a5",
            boxShadow: "0 15px 40px #0009",
            color: "white",
            textAlign: "left",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <strong style={{ color: "#d8b4fe" }}>Notifications</strong>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              style={{
                background: "transparent",
                color: "white",
                border: 0,
                fontSize: 22,
              }}
            >
              ×
            </button>
          </div>

          <div
            style={{
              marginTop: 12,
              padding: 11,
              borderRadius: 11,
              background: "#241b38",
              border: "1px solid #6841a5",
            }}
          >
            <strong style={{ fontSize: 12, color: "#d8b4fe" }}>
              GigNest phone alerts
            </strong>
            <span
              style={{
                display: "block",
                fontSize: 11,
                color: "#e5def0",
                marginTop: 5,
              }}
            >
              {pushStatus}
            </span>
            {!pushEnabled && (
              <button
                onClick={enablePhoneNotifications}
                disabled={pushLoading}
                style={{
                  width: "100%",
                  marginTop: 9,
                  padding: "10px 12px",
                  border: 0,
                  borderRadius: 9,
                  background: "#8b5cf6",
                  color: "white",
                  fontWeight: 800,
                  opacity: pushLoading ? 0.65 : 1,
                }}
              >
                {pushLoading ? "PLEASE WAIT..." : "Enable Phone Notifications"}
              </button>
            )}
          </div>

          {error && (
            <p style={{ color: "#fca5a5", fontSize: 12 }}>{error}</p>
          )}

          {loading && (
            <p style={{ color: "#c4b5fd", fontSize: 13 }}>
              Loading notifications...
            </p>
          )}

          {!loading && items.length === 0 && (
            <p style={{ color: "#c4b5fd", fontSize: 13 }}>
              You have no notifications yet.
            </p>
          )}

          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => void markRead(item)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                marginTop: 10,
                padding: 12,
                borderRadius: 11,
                border: "1px solid " + (item.is_read ? "#3d3450" : "#8b5cf6"),
                background: item.is_read ? "#211b31" : "#302044",
                color: "white",
              }}
            >
              <strong style={{ fontSize: 13 }}>{item.title}</strong>
              {!item.is_read && (
                <span
                  style={{
                    color: "#c4b5fd",
                    fontSize: 10,
                    fontWeight: 900,
                    marginLeft: 8,
                  }}
                >
                  NEW
                </span>
              )}
              <span
                style={{
                  display: "block",
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: "#e5def0",
                  marginTop: 6,
                }}
              >
                {item.message}
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: 10,
                  color: "#a99abb",
                  marginTop: 8,
                }}
              >
                {new Date(item.created_at).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
