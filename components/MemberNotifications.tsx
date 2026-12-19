
"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";

const PUBLIC_VAPID_KEY =
  "BOflvHEnDuEbs47WIbExsmc5n64XesBVWv3mDyeSpr0LrMqv3WBQTHIUigunkCUgIGUEoSuvQPFihVCE-L0uajE";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
};

function withTimeout<T>(
  promise: PromiseLike<T> | Promise<T>,
  milliseconds = 20000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(new Error("The operation timed out. Please try again.")),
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
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [pushStatus, setPushStatus] = useState(
    "Checking phone notification support..."
  );

  const [pushLoading, setPushLoading] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);

  const permissionDenied =
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "denied";

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("member_notifications")
        .select("id,title,message,created_at,is_read")
        .order("created_at", { ascending: false })
        .limit(30);

      if (queryError) throw queryError;

      setItems((data || []) as NotificationItem[]);
    } catch (err) {
      console.error("GigNest notification loading failed:", err);
      setError("Could not load notifications. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const registerDevice = useCallback(
    async (subscription: PushSubscription) => {
      const user = await withTimeout(supabase.auth.getUser());

      if (user.error || !user.data.user) {
        throw new Error("Please sign in again to register this phone.");
      }

      const keys = subscription.toJSON().keys;

      if (!keys?.p256dh || !keys?.auth) {
        throw new Error("The phone subscription is incomplete.");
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
      setPushStatus(
        "This phone is successfully registered for GigNest notifications."
      );
    },
    []
  );

  // Corrected phone push registration.
  const createOrRestoreSubscription = useCallback(async () => {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      throw new Error(
        "Phone notifications are not supported by this browser."
      );
    }

    if (Notification.permission !== "granted") {
      throw new Error("Notification permission has not been granted.");
    }

    const user = await withTimeout(supabase.auth.getUser());

    if (user.error || !user.data.user) {
      throw new Error("Please sign in again to register phone notifications.");
    }

    // Register the worker without forcing a network update.
    await withTimeout(
      navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      })
    );

    // Wait for the active service worker.
    const readyRegistration = await withTimeout(
      navigator.serviceWorker.ready,
      20000
    );

    // Restore the existing subscription if one exists.
    let subscription = await withTimeout(
      readyRegistration.pushManager.getSubscription()
    );

    // Create a subscription only when necessary.
    if (!subscription) {
      subscription = await withTimeout(
        readyRegistration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey:
            urlBase64ToUint8Array(PUBLIC_VAPID_KEY) as BufferSource,
        }),
        20000
      );
    }

    // Save the phone subscription to the signed-in member.
    await registerDevice(subscription);
  }, [registerDevice]);

  useEffect(() => {
    void loadNotifications();

    let cancelled = false;

    async function checkPushStatus() {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setPushEnabled(false);
        setPushStatus(
          "You can continue using GigNest and receive account updates inside your account."
        );
        return;
      }

      if (Notification.permission === "denied") {
        setPushEnabled(false);
        setPushStatus(
          "GigNest alerts are available inside your account. You can continue using the app."
        );
        return;
      }

      if (Notification.permission === "default") {
        setPushEnabled(false);
        setPushStatus(
          "Tap Enable to receive GigNest notifications on your phone."
        );
        return;
      }

      try {
        setPushStatus("Registering this phone with GigNest...");

        await createOrRestoreSubscription();

        if (cancelled) return;
      } catch (err) {
        console.error(
          "GigNest automatic push registration failed:",
          err
        );

        if (!cancelled) {
          setPushEnabled(false);
          setPushStatus(
            err instanceof Error
              ? err.message
              : "Could not register this phone. Please try again."
          );
        }
      }
    }

    void checkPushStatus();

    return () => {
      cancelled = true;
    };
  }, [loadNotifications, createOrRestoreSubscription]);

  const enablePhoneNotifications = useCallback(async () => {
    if (pushLoading) return;

    setPushLoading(true);
    setError("");
    setPushEnabled(false);
    setPushStatus("GigNest is checking your phone settings...");

    try {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        throw new Error(
          "You can continue using GigNest and receive account updates inside your account."
        );
      }

      let permission = Notification.permission;

      if (permission === "denied") {
        setPushStatus(
          "GigNest alerts are available inside your account. You can continue using the app."
        );
        return;
      }

      if (permission === "default") {
        setPushStatus("Waiting for notification permission...");

        permission = await withTimeout(
          Notification.requestPermission(),
          20000
        );
      }

      if (permission !== "granted") {
        setPushStatus(
          "You can continue using GigNest and receive account updates inside your account."
        );
        return;
      }

      setPushStatus("Permission granted. Registering this phone...");

      await createOrRestoreSubscription();
    } catch (err) {
      console.error("GigNest phone notification setup failed:", err);

      setPushEnabled(false);

      setPushStatus(
        err instanceof Error
          ? err.message
          : "Phone notifications could not be enabled. Please retry."
      );
    } finally {
      setPushLoading(false);
    }
  }, [pushLoading, createOrRestoreSubscription]);

  async function markRead(item: NotificationItem) {
    if (item.is_read) return;

    const { error: updateError } = await supabase.rpc(
      "member_mark_notification_read",
      { p_notification_id: item.id }
    );

    if (updateError) {
      setError("Could not mark this notification as read.");
      return;
    }

    setItems((current) =>
      current.map((row) =>
        row.id === item.id ? { ...row, is_read: true } : row
      )
    );
  }

  const unread = items.filter((item) => !item.is_read).length;

  const enablePrompt =
    !pushEnabled &&
    !permissionDenied &&
    pushStatus !== "Checking phone notification support..." &&
    typeof document !== "undefined"
      ? createPortal(
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 2147483647,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              padding: "16px 12px 90px",
              paddingBottom: "calc(90px + env(safe-area-inset-bottom))",
              pointerEvents: "none",
              isolation: "isolate",
            }}
          >
            <div
              role="dialog"
              aria-label="GigNest phone notifications"
              style={{
                width: "100%",
                maxWidth: 520,
                padding: 17,
                borderRadius: 17,
                background: "linear-gradient(135deg,#4c1d95,#7c3aed)",
                color: "white",
                boxShadow: "0 12px 35px #0008",
                pointerEvents: "auto",
                position: "relative",
                touchAction: "manipulation",
              }}
            >
              <strong style={{ fontSize: 15 }}>
                🔔 GigNest Phone Notifications
              </strong>

              <p
                style={{
                  fontSize: 12,
                  lineHeight: 1.6,
                  margin: "9px 0",
                }}
              >
                Receive GigNest alerts about your account activity, tasks,
                wallet, referrals and rewards directly on your phone.
              </p>

              <p
                aria-live="polite"
                style={{
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: "#f3e8ff",
                  overflowWrap: "anywhere",
                  margin: "8px 0 12px",
                }}
              >
                {pushStatus}
              </p>

              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void enablePhoneNotifications();
                }}
                disabled={pushLoading}
                style={{
                  display: "block",
                  position: "relative",
                  zIndex: 2,
                  pointerEvents: "auto",
                  touchAction: "manipulation",
                  WebkitTapHighlightColor: "transparent",
                  appearance: "none",
                  width: "100%",
                  minHeight: 48,
                  padding: "13px 16px",
                  border: 0,
                  borderRadius: 11,
                  background: "white",
                  color: "#6d28d9",
                  fontSize: 14,
                  fontWeight: 900,
                  cursor: pushLoading ? "wait" : "pointer",
                  opacity: pushLoading ? 0.65 : 1,
                }}
              >
                {pushLoading ? "PLEASE WAIT..." : "ENABLE NOTIFICATIONS"}
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {enablePrompt}

      <div style={{ position: "relative" }}>
        <button
          type="button"
          className="round"
          aria-label="Notifications"
          aria-expanded={open}
          onClick={() => {
            const next = !open;
            setOpen(next);

            if (next) {
              void loadNotifications();
            }
          }}
          style={{
            position: "relative",
            touchAction: "manipulation",
          }}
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
              <strong style={{ color: "#d8b4fe" }}>
                Notifications
              </strong>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                style={{
                  background: "transparent",
                  color: "white",
                  border: 0,
                  fontSize: 22,
                  cursor: "pointer",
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
                  fontSize: 12,
                  color: "#d8b4fe",
                }}
              >
                GigNest phone alerts
              </strong>

              <span
                aria-live="polite"
                style={{
                  display: "block",
                  fontSize: 11,
                  color: "#e5def0",
                  marginTop: 5,
                  lineHeight: 1.5,
                }}
              >
                {pushStatus}
              </span>

              {!pushEnabled && !permissionDenied && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void enablePhoneNotifications();
                  }}
                  disabled={pushLoading}
                  style={{
                    width: "100%",
                    minHeight: 44,
                    marginTop: 9,
                    padding: "10px 12px",
                    border: 0,
                    borderRadius: 9,
                    background: "#8b5cf6",
                    color: "white",
                    fontWeight: 800,
                    cursor: pushLoading ? "wait" : "pointer",
                    touchAction: "manipulation",
                    opacity: pushLoading ? 0.65 : 1,
                  }}
                >
                  {pushLoading
                    ? "PLEASE WAIT..."
                    : "Enable Phone Notifications"}
                </button>
              )}
            </div>

            {error && (
              <p style={{ color: "#fca5a5", fontSize: 12 }}>
                {error}
              </p>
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
                type="button"
                key={item.id}
                onClick={() => void markRead(item)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  marginTop: 10,
                  padding: 12,
                  borderRadius: 11,
                  border:
                    "1px solid " +
                    (item.is_read ? "#3d3450" : "#8b5cf6"),
                  background: item.is_read ? "#211b31" : "#302044",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                <strong style={{ fontSize: 13 }}>
                  {item.title}
                </strong>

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
    </>
  );
}
