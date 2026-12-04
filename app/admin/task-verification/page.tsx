
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Submission = {
  id: string;
  survey_id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  task_title: string | null;
  proof_details: string | null;
  reward_amount: number | string;
  status: string;
  submitted_at: string;
  reviewed_at: string | null;
  admin_note: string | null;
};

type Filter = "pending" | "approved" | "rejected" | "all";

export default function TaskVerificationPage() {
  const [items, setItems] = useState<Submission[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData.session) {
      window.location.href = "/app/login";
      return;
    }

    const { data, error: rpcError } = await supabase.rpc(
      "admin_list_gignest_submissions"
    );

    if (rpcError) {
      setError(rpcError.message);
      setItems([]);
    } else {
      setItems((data || []) as Submission[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  async function review(
    id: string,
    decision: "approve" | "reject"
  ) {
    const message =
      decision === "approve"
        ? "Approve this submission and credit its reward?"
        : "Reject this submission?";

    if (!window.confirm(message)) return;

    setWorking(id);
    setError("");
    setNotice("");

    const { error: reviewError } = await supabase.rpc(
      "admin_review_gignest_submission",
      {
        p_submission_id: id,
        p_decision: decision,
        p_admin_note: null,
      }
    );

    if (reviewError) {
      setError(reviewError.message);
    } else {
      setNotice(
        decision === "approve"
          ? "Submission approved and reward processed."
          : "Submission rejected."
      );
      await loadItems();
    }

    setWorking("");
  }

  const counts = useMemo(
    () => ({
      pending: items.filter((x) => x.status === "pending").length,
      approved: items.filter((x) => x.status === "approved").length,
      rejected: items.filter((x) => x.status === "rejected").length,
    }),
    [items]
  );

  const visible = items.filter(
    (x) => filter === "all" || x.status === filter
  );

  const panel: React.CSSProperties = {
    background: "#111a2e",
    border: "1px solid #26334e",
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
  };

  const button: React.CSSProperties = {
    border: 0,
    borderRadius: 9,
    padding: "11px 15px",
    fontWeight: 700,
    cursor: "pointer",
    color: "#fff",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#080d1b",
        color: "#f8fafc",
        padding: "24px 16px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <a
          href="/admin"
          style={{ color: "#c4b5fd", textDecoration: "none" }}
        >
          ← Back to Admin Panel
        </a>

        <header style={{ margin: "28px 0 24px" }}>
          <div style={{ fontSize: 36 }}>🧾</div>
          <h1 style={{ fontSize: 27, margin: "8px 0" }}>
            GigNest Task Verification
          </h1>
          <p style={{ color: "#aab6cc", lineHeight: 1.6 }}>
            Review member task proof before approving rewards.
            Submissions remain pending until an admin approves them.
          </p>
        </header>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
            gap: 12,
            marginBottom: 22,
          }}
        >
          {[
            { label: "Pending", count: counts.pending, color: "#fbbf24" },
            { label: "Approved", count: counts.approved, color: "#34d399" },
            { label: "Rejected", count: counts.rejected, color: "#fb7185" },
          ].map((x) => (
            <div key={x.label} style={panel}>
              <div style={{ color: "#aab6cc", fontSize: 13 }}>
                {x.label}
              </div>
              <div
                style={{
                  fontSize: 29,
                  fontWeight: 800,
                  color: x.color,
                  marginTop: 7,
                }}
              >
                {x.count}
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: "#451a25",
              border: "1px solid #be123c",
              color: "#fecdd3",
              padding: 14,
              borderRadius: 10,
              marginBottom: 16,
              overflowWrap: "anywhere",
            }}
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            style={{
              background: "#123329",
              border: "1px solid #047857",
              color: "#a7f3d0",
              padding: 14,
              borderRadius: 10,
              marginBottom: 16,
            }}
          >
            {notice}
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 16,
          }}
        >
          <h2 style={{ fontSize: 19, margin: 0 }}>
            Member submissions
          </h2>
          <button
            onClick={() => void loadItems()}
            disabled={loading}
            style={{
              ...button,
              background: "#4338ca",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          {(["pending", "approved", "rejected", "all"] as Filter[]).map(
            (value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                style={{
                  ...button,
                  background:
                    filter === value ? "#6d28d9" : "#1e293b",
                  border:
                    filter === value
                      ? "1px solid #c4b5fd"
                      : "1px solid #334155",
                  textTransform: "capitalize",
                }}
              >
                {value}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div style={panel}>Loading task submissions...</div>
        ) : visible.length === 0 ? (
          <div style={panel}>
            <strong>
              No {filter === "all" ? "" : filter + " "}submissions found.
            </strong>
            <p style={{ color: "#aab6cc", marginBottom: 0 }}>
              New member task submissions will appear here.
            </p>
          </div>
        ) : (
          visible.map((item) => (
            <section key={item.id} style={panel}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 16,
                }}
              >
                <strong style={{ color: "#c4b5fd" }}>
                  {item.task_title || "GigNest task"}
                </strong>
                <span
                  style={{
                    color:
                      item.status === "approved"
                        ? "#34d399"
                        : item.status === "rejected"
                          ? "#fb7185"
                          : "#fbbf24",
                    fontSize: 12,
                    fontWeight: 800,
                    textTransform: "uppercase",
                  }}
                >
                  {item.status}
                </span>
              </div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ color: "#94a3b8", fontSize: 12 }}>
                  MEMBER
                </div>
                <strong>
                  {item.full_name || "Name unavailable"}
                </strong>
                <div style={{ color: "#cbd5e1", fontSize: 13 }}>
                  {item.email || item.user_id}
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ color: "#94a3b8", fontSize: 12 }}>
                  SUBMITTED PROOF
                </div>
                <div
                  style={{
                    marginTop: 7,
                    padding: 12,
                    borderRadius: 10,
                    background: "#080d1b",
                    border: "1px solid #26334e",
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                    lineHeight: 1.6,
                  }}
                >
                  {item.proof_details || "No proof supplied."}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 18,
                  flexWrap: "wrap",
                  color: "#aab6cc",
                  fontSize: 13,
                  marginBottom: 16,
                }}
              >
                <span>
                  Reward:{" "}
                  <strong style={{ color: "#34d399" }}>
                    ${Number(item.reward_amount || 0).toFixed(2)}
                  </strong>
                </span>
                <span>
                  Submitted:{" "}
                  {item.submitted_at
                    ? new Date(item.submitted_at).toLocaleString()
                    : "Unknown"}
                </span>
              </div>

              {item.admin_note && (
                <p style={{ color: "#cbd5e1", fontSize: 13 }}>
                  Admin note: {item.admin_note}
                </p>
              )}

              {item.status === "pending" && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    disabled={!!working}
                    onClick={() => void review(item.id, "approve")}
                    style={{
                      ...button,
                      background: "#059669",
                      opacity: working ? 0.6 : 1,
                    }}
                  >
                    {working === item.id
                      ? "Processing..."
                      : "APPROVE & CREDIT"}
                  </button>
                  <button
                    disabled={!!working}
                    onClick={() => void review(item.id, "reject")}
                    style={{
                      ...button,
                      background: "#be123c",
                      opacity: working ? 0.6 : 1,
                    }}
                  >
                    REJECT
                  </button>
                </div>
              )}
            </section>
          ))
        )}
      </div>
    </main>
  );
      }
              
