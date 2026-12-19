
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Payment = {
  id: number;
  phone: string;
  amount: number;
  status: string;
  checkout_request_id?: string | null;
  result_description?: string | null;
  mpesa_receipt_number?: string | null;
  prompt_reference?: string | null;
  prompt_description?: string | null;
  created_at: string;
};

export default function MpesaPromptsPage() {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("99");
  const [reference, setReference] = useState("GIGNEST");
  const [description, setDescription] = useState("GigNest payment");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function getToken() {
    const { data } = await supabase.auth.getSession();

    if (!data.session?.access_token) {
      router.push("/app/login");
      return null;
    }

    return data.session.access_token;
  }

  async function loadHistory() {
    setLoading(true);
    setError("");

    try {
      const token = await getToken();
      if (!token) return;

      const response = await fetch("/api/admin/mpesa-prompts", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load payment history.");
      }

      setPayments(result.payments || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function sendPrompt(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    const numericAmount = Number(amount);

    if (!phone.trim() || !Number.isInteger(numericAmount) || numericAmount < 1) {
      setError("Enter a valid phone number and whole-number amount.");
      return;
    }

    const confirmed = window.confirm(
      `Send an M-PESA STK Push for KES ${numericAmount} to ${phone}? The recipient will enter their PIN on their phone.`
    );

    if (!confirmed) return;

    setSending(true);

    try {
      const token = await getToken();
      if (!token) return;

      const response = await fetch("/api/admin/mpesa-prompts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone,
          amount: numericAmount,
          reference,
          description,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not send STK Push.");
      }

      setMessage(
        result.message || "STK Push accepted. Ask the recipient to check their phone."
      );

      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "STK Push failed.");
    } finally {
      setSending(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "14px",
    border: "1px solid #555",
    borderRadius: "8px",
    background: "#111",
    color: "#fff",
    fontSize: "16px",
    boxSizing: "border-box",
    marginTop: "7px",
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#000",
      color: "#fff",
      padding: "20px",
      fontFamily: "Arial, sans-serif",
    }}>
      <div style={{ maxWidth: "850px", margin: "0 auto" }}>
        <a href="/admin" style={{
          color: "#ccc",
          textDecoration: "none",
          display: "inline-block",
          marginBottom: "22px",
        }}>
          ← Back to Admin
        </a>

        <h1 style={{ fontSize: "27px", margin: "0 0 8px" }}>
          M-PESA STK Push
        </h1>

        <p style={{ color: "#aaa", marginBottom: "25px" }}>
          Send payment prompts to any valid Kenyan M-PESA number.
        </p>

        <form onSubmit={sendPrompt} style={{
          background: "#101010",
          border: "1px solid #444",
          borderRadius: "14px",
          padding: "20px",
        }}>
          <h2 style={{ fontSize: "19px", marginTop: 0 }}>
            Create payment prompt
          </h2>

          <label>
            Phone number
            <input
              style={inputStyle}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0712345678"
              inputMode="tel"
              required
            />
          </label>

          <label style={{ display: "block", marginTop: "18px" }}>
            Amount (KES)
            <input
              style={inputStyle}
              type="number"
              min="1"
              max="250000"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>

          <label style={{ display: "block", marginTop: "18px" }}>
            Payment reference
            <input
              style={inputStyle}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              maxLength={20}
              required
            />
          </label>

          <label style={{ display: "block", marginTop: "18px" }}>
            Description
            <input
              style={inputStyle}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={20}
              required
            />
          </label>

          {error && (
            <p style={{
              background: "#321010",
              color: "#ffbaba",
              padding: "12px",
              borderRadius: "8px",
            }}>
              {error}
            </p>
          )}

          {message && (
            <p style={{
              background: "#202020",
              color: "#fff",
              padding: "12px",
              borderRadius: "8px",
            }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            style={{
              width: "100%",
              marginTop: "22px",
              padding: "15px",
              background: "#fff",
              color: "#000",
              border: "none",
              borderRadius: "8px",
              fontWeight: "bold",
              fontSize: "16px",
              cursor: sending ? "wait" : "pointer",
              opacity: sending ? 0.6 : 1,
            }}
          >
            {sending ? "Sending prompt..." : "Send M-PESA STK Push"}
          </button>

          <p style={{
            color: "#aaa",
            fontSize: "12px",
            lineHeight: 1.6,
            marginBottom: 0,
          }}>
            The recipient enters their M-PESA PIN only in the secure
            Safaricom prompt. Never ask them to share their PIN.
            The wording shown on their phone is controlled by LipaWin
            and Safaricom.
          </p>
        </form>

        <section style={{ marginTop: "32px" }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
          }}>
            <h2 style={{ fontSize: "20px" }}>Payment history</h2>

            <button
              onClick={loadHistory}
              disabled={loading}
              style={{
                background: "#222",
                color: "#fff",
                border: "1px solid #555",
                borderRadius: "7px",
                padding: "10px 13px",
              }}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <p style={{ color: "#aaa" }}>Loading payment history...</p>
          ) : payments.length === 0 ? (
            <p style={{ color: "#aaa" }}>No admin payment prompts yet.</p>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {payments.map((payment) => (
                <article key={payment.id} style={{
                  background: "#101010",
                  border: "1px solid #444",
                  borderRadius: "10px",
                  padding: "15px",
                }}>
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}>
                    <strong>{payment.phone}</strong>
                    <strong>KES {Number(payment.amount).toLocaleString()}</strong>
                  </div>

                  <p style={{ margin: "9px 0", color: "#ddd" }}>
                    Status: {payment.status}
                  </p>

                  <p style={{ margin: "5px 0", color: "#aaa", fontSize: "13px" }}>
                    Reference: {payment.prompt_reference || "—"}
                  </p>

                  <p style={{ margin: "5px 0", color: "#aaa", fontSize: "13px" }}>
                    Description: {payment.prompt_description || "—"}
                  </p>

                  {payment.mpesa_receipt_number && (
                    <p style={{ margin: "5px 0", color: "#fff", fontSize: "13px" }}>
                      Receipt: {payment.mpesa_receipt_number}
                    </p>
                  )}

                  {payment.result_description && (
                    <p style={{ margin: "5px 0", color: "#aaa", fontSize: "13px" }}>
                      {payment.result_description}
                    </p>
                  )}

                  <p style={{ margin: "8px 0 0", color: "#777", fontSize: "12px" }}>
                    {new Date(payment.created_at).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
