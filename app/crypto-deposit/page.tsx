
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

const WALLETS = {
  TRC20: "TFugFLXaV7vfkYSxqqDrGsGcVZUr26jpjy",
  BEP20: "0x030E69AC0C09E09afF0e4969238b49524A1a5Df9",
};

export default function CryptoDepositPage() {
  const [network, setNetwork] = useState<"TRC20" | "BEP20">("TRC20");
  const [txHash, setTxHash] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitDeposit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (!txHash.trim() || !amount || Number(amount) <= 0) {
      setMessage("Enter a valid amount and transaction hash.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.getSession();

      if (error || !data.session?.access_token) {
        setMessage("Please log in again before submitting.");
        return;
      }

      const response = await fetch("/api/crypto-deposit/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({
          network,
          tx_hash: txHash.trim(),
          amount: Number(amount),
        }),
      });

      const result = await response.json();

      setMessage(
        result.message || result.error || "Verification response received."
      );

      if (response.ok && result.success) {
        setTxHash("");
        setAmount("");
      }
    } catch {
      setMessage("Could not contact verification service. Try again later.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#100b20] px-4 py-8 text-white">
      <div className="mx-auto max-w-lg space-y-6">
        <a href="/dashboard" className="text-purple-300">
          ← Back to GigNest
        </a>

        <header>
          <p className="text-sm font-semibold tracking-widest text-purple-300">
            GIGNEST WALLET
          </p>
          <h1 className="mt-2 text-3xl font-bold">Deposit USDT</h1>
          <p className="mt-2 text-gray-300">
            Deposit using TRC20 or BEP20.
          </p>
        </header>

        <section className="rounded-2xl border border-purple-700 bg-[#1d1532] p-5">
          <label className="mb-3 block font-semibold">
            Select network
          </label>

          <div className="grid grid-cols-2 gap-3">
            {(["TRC20", "BEP20"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setNetwork(item)}
                className={`rounded-xl border p-3 font-bold ${
                  network === item
                    ? "border-purple-400 bg-purple-700"
                    : "border-gray-600 bg-[#100b20]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <p className="mb-2 mt-5 text-sm text-gray-300">
            Deposit address ({network}):
          </p>

          <div className="break-all rounded-xl bg-[#100b20] p-4 text-sm">
            {WALLETS[network]}
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(WALLETS[network]);
              setMessage("Wallet address copied.");
            }}
            className="mt-3 w-full rounded-xl bg-purple-600 p-3 font-semibold"
          >
            Copy deposit address
          </button>
        </section>

        <form
          onSubmit={submitDeposit}
          className="space-y-4 rounded-2xl border border-purple-700 bg-[#1d1532] p-5"
        >
          <h2 className="text-xl font-bold">Submit your transaction</h2>

          <label className="block text-sm text-gray-300">
            Amount sent
          </label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Example: 10"
            className="w-full rounded-xl bg-[#100b20] p-3 text-white outline-none"
          />

          <label className="block text-sm text-gray-300">
            Transaction hash
          </label>
          <textarea
            required
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            placeholder="Paste your transaction hash"
            rows={3}
            className="w-full break-all rounded-xl bg-[#100b20] p-3 text-white outline-none"
          />

          <button
            disabled={loading}
            className="w-full rounded-xl bg-purple-600 p-4 font-bold disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Submit for verification"}
          </button>

          {message && (
            <p className="break-words text-sm text-purple-200">
              {message}
            </p>
          )}
        </form>

        <p className="text-center text-xs text-gray-400">
          Funds are credited only after blockchain verification.
          Never send funds on the wrong network.
        </p>
      </div>
    </main>
  );
}
