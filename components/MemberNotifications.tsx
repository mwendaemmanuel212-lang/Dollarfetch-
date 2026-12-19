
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
  promise: Promise<T>,
  step: string,
  milliseconds = 20000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${step} timed out. Please refresh and try again.`));
    }, milliseconds);

    promise.then(
      (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function urlBase64ToUint8Array(value: string): Uint8Array {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  async function registerDevice(subscription: PushSubscription) {
    const keys = subscription.toJSON().keys;

    if (!keys?.p256dh || !keys?.auth) {
      throw new Error("The phone did not provide valid notification keys.");
    }

    setPushStatus("Linking your phone to your GigNest account...");

    // Convert the Supabase RPC builder into a real Promise.
    const rpcPromise = Promise.resolve(
      supabase.rpc("register_member_push_subscription", {
        p_endpoint: subscription.endpoint,
        p_p256dh: keys.p256dh,
        p_auth: keys.auth,
      })
    );

    const { error } = await withTimeout(
      rpcPromise,
      "Saving your phone registration"
    );

    if (error) throw error;

    setPushEnabled(true);
    setPushStatus(
      "Phone notifications are enabled and linked to your GigNest account."
    );
  }

  useEffect(() => {
    loadNotifications();

    let cancelled = false;

    async function checkPushStatus() {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setPushStatus(
          "This browser does not support phone push notifications."
        );
        return;
      }

      if (Notification.permission === "denied") {
        setPushStatus(
          "Notifications are blocked. Allow them in your browser settings."
        );
        return;
      }

      try {
        await withTimeout(
          navigator.serviceWorker.register("/sw.js", { scope: "/" }),
          "Registering the notification service worker"
        );

        const readyRegistration = await withTimeout(
          navigator.serviceWorker.ready,
          "Activating the notification service worker"
        );

        const subscription = await withTimeout(
          readyRegistration.pushManager.getSubscription(),
          "Checking your phone subscription"
        );

        if (cancelled) return;

        if (!subscription) {
          setPushEnabled(false);
          setPushStatus(
            "Enable phone notifications to receive GigNest alerts."
          );
          return;
        }

        const { data, error } = await withTimeout(
          supabase.auth.getUser(),
          "Checking your GigNest sign-in"
        );

        if (error || !data.user) {
          throw new Error("Please sign in again.");
        }

        await registerDevice(subscription);
      } catch (err) {
        if (cancelled) return;

        setPushEnabled(false);
        setPushStatus(
          err instanceof Error
            ? err.message
            : "Could not check phone notification settings."
        );
      }
    }

    checkPushStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  async function enablePhoneNotifications() {
    if (pushLoading) return;

    setPushLoading(true);
    setError("");
    setPushEnabled(false);

    try {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        throw new Error(
          "Your browser does not support phone push notifications."
        );
      }

      setPushStatus("Requesting notification permission...");

      const permission = await withTimeout(
        Notification.requestPermission(),
        "Requesting notification permission",
        60000
      );

      if (permission !== "granted") {
        throw new Error(
          permission === "denied"
            ? "Notifications are blocked. Allow them in your browser or phone settings."
            : "Please allow notifications to continue."
        );
      }

      setPushStatus("Checking your GigNest account...");

      const { data: userData, error: userError } = await withTimeout(
        supabase.auth.getUser(),
        "Checking your GigNest sign-in"
      );

      if (userError || !userData.user) {
        throw new Error("Please sign in again before enabling notifications.");
      }

      setPushStatus("Registering GigNest notification service...");

      await withTimeout(
        navigator.serviceWorker.register("/sw.js", { scope: "/" }),
        "Registering the notification service worker"
      );

      setPushStatus("Activating notification service...");

      const registration = await withTimeout(
        navigator.serviceWorker.ready,
        "Activating the notification service worker"
      );

      setPushStatus("Checking your phone subscription...");

      let subscription = await withTimeout(
        registration.pushManager.getSubscription(),
        "Checking your phone subscription"
      );

      if (!subscription) {
        setPushStatus("Creating your phone notification subscription...");

        const applicationServerKey =
          urlBase64ToUint8Array(PUBLIC_VAPID_KEY);

        subscription = await withTimeout(
          registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: applicationServerKey as BufferSource,
          }),
          "Creating your phone notification subscription",
          30000
        );
      }

      await registerDevice(subscription);
      setError("");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not enable phone notifications.";

      setPushEnabled(false);
      setPushStatus(message);
      setError(message);
    } finally {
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
            <strong style={{ display: "block", fontSize: 15 }}>
              🔔 Enable GigNest Phone Notifications
            </strong>

            <p style={{ fontSize: 12, lineHeight: 1.5, margin: "7px 0" }}>
              Allow notifications so GigNest can alert you about new tasks,
              rewards and important announcements, even when the app is closed.
            </p>

            <p style={{ fontSize: 12, margin: "7px 0" }}>
              {pushStatus}
            </p>

            {!pushEnabled && (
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
            )}
          </div>
        )}

      <button
        className="round"
        aria-label="Notifications"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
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
            <strong
              style={{
                display: "block",
                fontSize: 12,
                color: "#d8b4fe",
              }}
            >
              GigNest phone alerts
            </strong>

            <span
              style={{
                display: "block",
                fontSize: 11,
                color: "#e5def0",
                lineHeight: 1.5,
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
              onClick={() => markRead(item)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                marginTop: 10,
                padding: 12,
                borderRadius: 11,
                border:
                  "1px solid " + (item.is_read ? "#3d3450" : "#8b5cf6"),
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
