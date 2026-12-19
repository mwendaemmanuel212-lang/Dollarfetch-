
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Notification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
};

export default function MemberNotifications() {
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadNotifications() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("member_notifications")
      .select("id,title,message,created_at,is_read")
      .order("created_at", { ascending: false })
      .limit(30);

    if (error) setError(error.message);
    else setItems((data || []) as Notification[]);

    setLoading(false);
  }

  useEffect(() => {
    loadNotifications();
  }, []);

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

    setItems(current =>
      current.map(row =>
        row.id === item.id ? { ...row, is_read: true } : row
      )
    );
  }

  const unread = items.filter(item => !item.is_read).length;

  return (
    <div style={{ position: "relative" }}>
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
        <svg width="24" height="24" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {unread > 0 && (
          <span style={{
            position: "absolute", top: -4, right: -4,
            minWidth: 17, height: 17, borderRadius: 20,
            background: "#ef4444", color: "white",
            fontSize: 10, fontWeight: 900,
            display: "grid", placeItems: "center",
            padding: "0 3px"
          }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: "absolute", zIndex: 1000, top: 48, right: 0,
          width: "min(340px, calc(100vw - 32px))",
          maxHeight: 430, overflowY: "auto", padding: 14,
          borderRadius: 15, background: "#171329",
          border: "1px solid #6841a5",
          boxShadow: "0 15px 40px #0009",
          color: "white", textAlign: "left"
        }}>
          <div style={{
            display: "flex", justifyContent: "space-between",
            alignItems: "center"
          }}>
            <strong style={{ color: "#d8b4fe" }}>
              Notifications
            </strong>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              style={{
                background: "transparent", color: "white",
                border: 0, fontSize: 22
              }}
            >
              ×
            </button>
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

          {items.map(item => (
            <button
              key={item.id}
              onClick={() => markRead(item)}
              style={{
                display: "block", width: "100%",
                textAlign: "left", marginTop: 10,
                padding: 12, borderRadius: 11,
                border: "1px solid " +
                  (item.is_read ? "#3d3450" : "#8b5cf6"),
                background: item.is_read ? "#211b31" : "#302044",
                color: "white"
              }}
            >
              <strong style={{ fontSize: 13 }}>
                {item.title}
              </strong>
              {!item.is_read && (
                <span style={{
                  color: "#c4b5fd", fontSize: 10,
                  fontWeight: 900, marginLeft: 8
                }}>
                  NEW
                </span>
              )}

              <span style={{
                display: "block", fontSize: 12,
                lineHeight: 1.5, color: "#e5def0", marginTop: 6
              }}>
                {item.message}
              </span>

              <span style={{
                display: "block", fontSize: 10,
                color: "#a99abb", marginTop: 8
              }}>
                {new Date(item.created_at).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
