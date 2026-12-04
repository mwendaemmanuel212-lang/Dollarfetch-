
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Submission = {
  id: string;
  survey_id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  task_title: string | null;
  proof_details: string;
  reward_amount: number;
  status: string;
  submitted_at: string;
  reviewed_at: string | null;
  admin_note: string | null;
};

export default function TaskVerificationPage() {
  const [items, setItems] = useState<Submission[]>([]);
  const [filter, setFilter] = useState("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc(
      "admin_list_gignest_submissions"
    );

    if (error) setMessage(error.message);
    else {
      setItems((data || []) as Submission[]);
      setMessage("");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(
    item: Submission,
    decision: "approved" | "rejected"
  ) {
    if (!window.confirm(
      decision === "approved"
        ? "Approve this work and credit the member?"
        : "Reject this submission?"
    )) return;

    setBusy(item.id);
    setMessage("");

    const { data, error } = await supabase.rpc(
      "admin_review_gignest_submission",
      {
        p_submission_id: item.id,
        p_decision: decision,
        p_admin_note: notes[item.id] || null,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(
        decision === "approved"
          ? `Approved. $${Number(data?.reward || item.reward_amount).toFixed(2)} credited.`
          : "Submission rejected. No reward credited."
      );
      await load();
    }

    setBusy("");
  }

  const visible = items.filter(
    item => filter === "all" || item.status === filter
  );

  const button: React.CSSProperties = {
    border: 0,
    borderRadius: 9,
    padding: "11px 14px",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0b1425",
      color: "#f7f8fb",
      padding: "20px 14px 40px",
      fontFamily: "Arial,sans-serif"
    }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <a href="/admin" style={{ color: "#c4b5fd" }}>
          ← Admin Dashboard
        </a>

        <header style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          margin: "18px 0"
        }}>
          <div>
            <h1>GigNest Task Verification</h1>
            <p style={{ color: "#aab8cc" }}>
              Review member proof before releasing rewards.
            </p>
          </div>

          <button
            onClick={() => void load()}
            style={{ ...button, background: "#334155" }}
          >
            Refresh
          </button>
        </header>

        <nav style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 18
        }}>
          {["pending", "approved", "rejected", "all"].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              style={{
                ...button,
                background: filter === status ? "#6d28d9" : "#24334a",
                textTransform: "capitalize"
              }}
            >
              {status} ({status === "all"
                ? items.length
                : items.filter(x => x.status === status).length})
            </button>
          ))}
        </nav>

        {message && (
          <p role="status" style={{
            background: "#26364d",
            padding: 12,
            borderRadius: 10,
            overflowWrap: "anywhere"
          }}>
            {message}
          </p>
        )}

        {loading ? (
          <p>Loading submissions...</p>
        ) : visible.length === 0 ? (
          <section style={{
            padding: 22,
            background: "#17243a",
            borderRadius: 14
          }}>
            No submissions found.
          </section>
        ) : visible.map(item => (
          <article key={item.id} style={{
            background: "#17243a",
            border: "1px solid #30445f",
            borderRadius: 15,
            padding: 16,
            marginBottom: 14
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap"
            }}>
              <div>
                <h2 style={{ fontSize: 18 }}>
                  {item.task_title || "GigNest task"}
                </h2>
                <p>{item.full_name || "Member"}</p>
                <p>{item.email || item.user_id}</p>
                <small style={{ color: "#94a3b8" }}>
                  Submitted: {new Date(item.submitted_at).toLocaleString()}
                </small>
              </div>

              <div style={{ textAlign: "right" }}>
                <strong style={{ fontSize: 21 }}>
                  ${Number(item.reward_amount).toFixed(2)}
                </strong>
                <p style={{ textTransform: "capitalize" }}>
                  {item.status}
                </p>
              </div>
            </div>

            <h3>Member proof / findings</h3>
            <div style={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              background: "#0b1425",
              padding: 13,
              borderRadius: 10,
              lineHeight: 1.55
            }}>
              {item.proof_details}
            </div>

            {item.status === "pending" ? (
              <>
                <label>Review note (optional)</label>
                <textarea
                  rows={3}
                  value={notes[item.id] || ""}
                  onChange={e => setNotes(prev => ({
                    ...prev,
                    [item.id]: e.target.value
                  }))}
                  placeholder="Explain your decision..."
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: 11,
                    marginTop: 8,
                    borderRadius: 9,
                    border: "1px solid #52627b",
                    background: "#0b1425",
                    color: "white"
                  }}
                />

                <div style={{
                  display: "flex",
                  gap: 9,
                  marginTop: 12,
                  flexWrap: "wrap"
                }}>
                  <button
                    disabled={!!busy}
                    onClick={() => void review(item, "approved")}
                    style={{ ...button, background: "#15803d" }}
                  >
                    {busy === item.id
                      ? "Processing..."
                      : "APPROVE & CREDIT"}
                  </button>

                  <button
                    disabled={!!busy}
                    onClick={() => void review(item, "rejected")}
                    style={{ ...button, background: "#b91c1c" }}
                  >
                    REJECT
                  </button>
                </div>
              </>
            ) : (
              <p style={{ color: "#aab8cc" }}>
                Reviewed: {item.reviewed_at
                  ? new Date(item.reviewed_at).toLocaleString()
                  : "—"}
                {item.admin_note
                  ? ` · Note: ${item.admin_note}`
                  : ""}
              </p>
            )}
          </article>
        ))}
      </div>
    </main>
  );
  }
      
