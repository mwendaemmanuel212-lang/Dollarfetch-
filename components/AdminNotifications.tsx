
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Member = {
  user_id: string;
  email: string | null;
  full_name: string | null;
};

export default function AdminNotifications() {
  const [audience, setAudience] = useState("all");
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase.rpc("admin_list_members");
      if (error) setError(error.message);
      else setMembers(data || []);
    }
    load();
  }, []);

  async function sendNotification() {
    setError("");
    setNotice("");

    if (!title.trim() || !message.trim()) {
      setError("Enter a title and message.");
      return;
    }

    if (audience === "individual" && !selectedUser) {
      setError("Select a member.");
      return;
    }

    if (!confirm("Send this notification now?")) return;

    setSending(true);

    const { data, error } = await supabase.rpc(
      "admin_send_member_notification",
      {
        p_title: title.trim(),
        p_message: message.trim(),
        p_audience: audience,
        p_user_id: audience === "individual" ? selectedUser : null
      }
    );

    if (error) {
      setError(error.message);
    } else {
      setNotice(`Successfully sent to ${data} members.`);
      setTitle("");
      setMessage("");
      setSelectedUser("");
    }

    setSending(false);
  }

  const input: React.CSSProperties = {
    width: "100%",
    padding: 12,
    marginTop: 8,
    borderRadius: 9,
    border: "1px solid #52627b",
    background: "#102039",
    color: "white",
    boxSizing: "border-box"
  };

  return (
    <section style={{
      marginTop: 25,
      padding: 18,
      borderRadius: 16,
      background: "#1d2d48",
      border: "1px solid #30445f"
    }}>
      <h2 style={{ color: "#c4b5fd" }}>
        Send GigNest Notification
      </h2>

      <p style={{ color: "#b9c5d5" }}>
        Send announcements directly to members.
      </p>

      <label>Recipients</label>
      <select
        value={audience}
        onChange={e => setAudience(e.target.value)}
        style={input}
      >
        <option value="all">All members</option>
        <option value="active">Active members</option>
        <option value="inactive">Inactive members</option>
        <option value="individual">Individual member</option>
      </select>

      {audience === "individual" && (
        <select
          value={selectedUser}
          onChange={e => setSelectedUser(e.target.value)}
          style={input}
        >
          <option value="">Choose member</option>
          {members.map(member => (
            <option key={member.user_id} value={member.user_id}>
              {member.full_name || "Member"} — {member.email}
            </option>
          ))}
        </select>
      )}

      <label style={{ display: "block", marginTop: 18 }}>
        Notification title
      </label>
      <input
        value={title}
        maxLength={120}
        onChange={e => setTitle(e.target.value)}
        placeholder="GigNest announcement"
        style={input}
      />

      <label style={{ display: "block", marginTop: 18 }}>
        Message
      </label>
      <textarea
        value={message}
        maxLength={2000}
        rows={5}
        onChange={e => setMessage(e.target.value)}
        placeholder="Write your message..."
        style={{ ...input, resize: "vertical" }}
      />

      {error && <p style={{ color: "#ffaaaa" }}>{error}</p>}
      {notice && <p style={{ color: "#86efac" }}>{notice}</p>}

      <button
        onClick={sendNotification}
        disabled={sending}
        style={{
          width: "100%",
          padding: 14,
          marginTop: 15,
          border: 0,
          borderRadius: 10,
          background: "#7c3aed",
          color: "white",
          fontWeight: 900
        }}
      >
        {sending ? "Sending..." : "Send Notification"}
      </button>
    </section>
  );
}
