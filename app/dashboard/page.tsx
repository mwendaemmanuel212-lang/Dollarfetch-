"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ActivationChat from "@/components/ActivationChat";
import MemberNotifications from "@/components/MemberNotifications";
import SampleWithdrawalActivity from "@/components/SampleWithdrawalActivity";
type Screen = "Home" | "Earnings" | "Browse Tasks" | "Rewards" | "Scratch" | "Settings" | "Activation" | "Withdraw" | "Wallet";
type ActivationStatus = "checking" | "active" | "pending" | "rejected" | "not_submitted" | "unknown";

const paymentMethods = [
  { id: "SIM Toolkit", note: "Recommended M-PESA payment", logo: "" },
  { id: "Postbank", note: "Kenya Post Office Savings Bank", logo: "https://www.google.com/s2/favicons?domain=postbank.co.ke&sz=256" },
  { id: "Equity Bank", note: "Equity Bank Kenya", logo: "https://www.google.com/s2/favicons?domain=equitybankgroup.com&sz=256" },
  { id: "Binance", note: "Cryptocurrency payment", logo: "https://cdn.simpleicons.org/binance/F0B90B" },
  { id: "Airtel Money", note: "Airtel mobile money", logo: "https://www.google.com/s2/favicons?domain=airtelkenya.com&sz=256" },
];


function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, ReactNode> = {
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    wallet: <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v16H6.5A2.5 2.5 0 0 1 4 17.5z" /><path d="M4 7h14a2 2 0 0 1 2 2v2h-5a2 2 0 0 0 0 4h5v2" /><path d="M15 13h.01" /></>,
    rocket: <><path d="M5 14c-2 1-3 4-3 5 1 0 4-1 5-3" /><path d="M9 15 5 11c2-5 7-8 15-8 0 8-3 13-8 15z" /><path d="M14 10h.01" /><path d="m8 17 4-4" /></>,
    card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 9h18M7 15h3" /></>,
    gift: <><rect x="3" y="9" width="18" height="12" rx="2" /><path d="M2 6h20v4H2zM12 6v15M12 6H8a2 2 0 1 1 2-2c0 2 2 2 2 2zm0 0h4a2 2 0 1 0-2-2c0 2-2 2-2 2z" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2z" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="m9 12 2 2 4-4" /></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    whatsapp: <><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.7A8.5 8.5 0 1 1 20.5 11.5Z" /><path d="M8.5 8.2c.3-.6.6-.6.9-.6h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .7.6 1 1.5 1.8 2.5 2.3.3.1.5.1.7-.1l.8-1c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.6-.5.4-1.2.6-2 .4-1.1-.2-2.5-.9-3.9-2.1-1.2-1.1-2-2.5-2.3-3.5-.3-.9 0-1.8.3-2.3Z" /></>,
    telegram: <><path d="m21 3-7.2 18-3.7-7.1L3 10.2 21 3Z" /><path d="m10.1 13.9 5.2-5.1" /></>,
  };
  return <svg {...common}>{paths[name] || paths.wallet}</svg>;
}


const activationPreviewMembers = [
  { name: "Brian Mwangi", phone: "+254 7** *** 214", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Faith Wanjiku", phone: "+254 7** *** 583", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Kevin Otieno", phone: "+254 7** *** 761", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Mercy Njeri", phone: "+254 7** *** 492", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "David Kiptoo", phone: "+254 7** *** 138", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Esther Achieng", phone: "+254 7** *** 826", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Samuel Kamau", phone: "+254 7** *** 357", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Linda Chebet", phone: "+254 7** *** 905", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Peter Maina", phone: "+254 7** *** 641", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Joyce Atieno", phone: "+254 7** *** 283", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Dennis Barasa", phone: "+254 7** *** 519", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Ruth Muthoni", phone: "+254 7** *** 746", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Collins Kibet", phone: "+254 7** *** 192", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Ann Wafula", phone: "+254 7** *** 834", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Martin Ouma", phone: "+254 7** *** 467", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Grace Nyambura", phone: "+254 7** *** 315", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Joseph Mutua", phone: "+254 7** *** 628", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Beatrice Wairimu", phone: "+254 7** *** 951", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Allan Karanja", phone: "+254 7** *** 174", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Diana Chepkemoi", phone: "+254 7** *** 542", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Felix Njoroge", phone: "+254 7** *** 398", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Sharon Adhiambo", phone: "+254 7** *** 716", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "George Muli", phone: "+254 7** *** 245", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Irene Jepkosgei", phone: "+254 7** *** 863", country: "Kenya", flag: "🇰🇪", amount: "KES 99", currency: "KES" },
  { name: "Amina Nakato", phone: "+256 7** *** 412", country: "Uganda", flag: "🇺🇬", amount: "UGX 3,052", currency: "UGX" },
  { name: "Moses Kato", phone: "+256 7** *** 735", country: "Uganda", flag: "🇺🇬", amount: "UGX 3,052", currency: "UGX" },
  { name: "Sarah Namusoke", phone: "+256 7** *** 268", country: "Uganda", flag: "🇺🇬", amount: "UGX 3,052", currency: "UGX" },
  { name: "Chiamaka Okafor", phone: "+234 8** *** 631", country: "Nigeria", flag: "🇳🇬", amount: "NGN 1,026", currency: "NGN" },
  { name: "Tunde Adeyemi", phone: "+234 8** *** 459", country: "Nigeria", flag: "🇳🇬", amount: "NGN 1,026", currency: "NGN" },
  { name: "Ngozi Eze", phone: "+234 8** *** 872", country: "Nigeria", flag: "🇳🇬", amount: "NGN 1,026", currency: "NGN" },
];


function SampleActivationFeed() {
  const members = [...activationPreviewMembers, ...activationPreviewMembers];

  return (
    <div style={{
      marginTop: 22,
      marginBottom: 20,
      padding: 16,
      borderRadius: 18,
      background: "linear-gradient(145deg,#260044,#490078)",
      border: "1px solid #ffffff35",
      color: "#fff",
      overflow: "hidden"
    }}>
      <div style={{
        fontSize: 16,
        fontWeight: 900,
        textAlign: "center",
        marginBottom: 5
      }}>
        MEMBERS ACTIVATION ACTIVITY
      </div>

      <div style={{
        fontSize: 10,
        textAlign: "center",
        color: "#e5caff",
        marginBottom: 13
      }}>
         activity preview
      </div>

      <div style={{
        height: 250,
        overflow: "hidden",
        position: "relative"
      }}>
        <style>{`
          @keyframes activationFeedUp {
            from { transform: translateY(0); }
            to { transform: translateY(-50%); }
          }
        `}</style>

        <div style={{
          display: "flex",
          flexDirection: "column",
          animation: "activationFeedUp 32s linear infinite"
        }}>
          {members.map((member, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "11px 8px",
                borderBottom: "1px solid #ffffff20",
                minHeight: 65
              }}
            >
              <div style={{ fontSize: 25 }}>{member.flag}</div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 13,
                  fontWeight: 800
                }}>
                  {member.name}
                </div>
                <div style={{
                  fontSize: 11,
                  color: "#d9c2ed"
                }}>
                  {member.phone} · {member.country}
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{
                  fontSize: 12,
                  fontWeight: 900,
                  color: "#ffdf83"
                }}>
                  {member.amount}
                </div>
                <div style={{
                  fontSize: 10,
                  color: "#aaffc5",
                  fontWeight: 800
                }}>
                  Activating
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const COUNTDOWN_END = new Date("2026-11-29T10:15:00+03:00").getTime();

function LaunchCountdown() {
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    const update = () => {
      setRemainingMs(Math.max(0, COUNTDOWN_END - Date.now()));
    };

    update();
    const timer = window.setInterval(update, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const total = Math.floor(remainingMs / 1000);

  const units = [
    { label: "DAYS", value: Math.floor(total / 86400) },
    { label: "HOURS", value: Math.floor((total % 86400) / 3600) },
    { label: "MINS", value: Math.floor((total % 3600) / 60) },
    { label: "SECS", value: total % 60 },
  ];

  return (
    <section style={{
      margin: "18px 0",
      padding: "20px 15px",
      borderRadius: 20,
      color: "#fff",
      textAlign: "center",
      background: "linear-gradient(145deg,#101C32,#1d2c45)",
      border: "1px solid #D5A83D",
      boxShadow: "0 0 18px rgba(213,168,61,0.18)"
    }}>
      {remainingMs > 0 ? (
        <>
          <div style={{
            color: "#F5D47A",
            fontSize: 12,
            fontWeight: 900,
            letterSpacing: 1.5
          }}>
            ✨ GIGNEST MEMBER UPDATE ✨
          </div>

          <h2 style={{
            color: "#F5D47A",
            fontSize: 21,
            fontWeight: 900,
            margin: "10px 0 6px"
          }}>
            BIG THINGS ARE COMING!
          </h2>

          <p style={{
            color: "#E5E7EB",
            fontSize: 13,
            margin: "0 0 16px"
          }}>
            New earning opportunities and an additional cash-out method are on the way.
          </p>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,minmax(0,1fr))",
            gap: 8
          }}>
            {units.map(unit => (
              <div key={unit.label} style={{
                padding: "12px 4px",
                borderRadius: 12,
                background: "#29364A",
                border: "1px solid #ffffff18"
              }}>
                <div style={{
                  color: "#F5D47A",
                  fontSize: 25,
                  fontWeight: 900,
                  fontVariantNumeric: "tabular-nums"
                }}>
                  {String(unit.value).padStart(2, "0")}
                </div>
                <div style={{
                  color: "#fff",
                  fontSize: 9,
                  fontWeight: 800
                }}>
                  {unit.label}
                </div>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: 15,
            color: "#F5D47A",
            fontSize: 11,
            fontWeight: 800
          }}>
            LAUNCH: 29 NOVEMBER 2026 · 10:15 AM EAT
          </div>

          <p style={{ color: "#C7CED8", fontSize: 11 }}>
            Stay active. Your next opportunity awaits!
          </p>
        </>
      ) : (
        <>
          <div style={{ fontSize: 30 }}>🎉</div>
          <h2 style={{ color: "#F5D47A", fontSize: 21 }}>
            THE COUNTDOWN IS OVER!
          </h2>
          <p>
            The GigNest launch date has arrived.
            Watch this space for announcements about
            new earning opportunities and cash-out options.
          </p>
        </>
      )}

      <div style={{
        color: "#AAB5C5",
        fontSize: 10,
        marginTop: 14
      }}>
        Powered by BWK Solutions
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [withdrawalActivity, setWithdrawalActivity] = useState<any[]>([]);
const [withdrawalActivityLoading, setWithdrawalActivityLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
    const [payoutStatus, setPayoutStatus] = useState<any>(null);
  const [payoutLoading, setPayoutLoading] = useState(true);
  const [selectedPayoutMethod, setSelectedPayoutMethod] = useState("");
  const [payoutPhone, setPayoutPhone] = useState("");
  const [payoutAgreed, setPayoutAgreed] = useState(false);
  const [payoutActionLoading, setPayoutActionLoading] = useState(false);
  const [payoutActionMessage, setPayoutActionMessage] = useState("");
  const [screen, setScreen] = useState<Screen>("Home");
  const [showPolicies, setShowPolicies] = useState(false);
  const [policyAgreed, setPolicyAgreed] = useState(false);
  const [scratchCards, setScratchCards] = useState<Array<{
    card_id: string;
    card_status: string;
    created_at: string;
  }>>([]);
  const [scratchLoading, setScratchLoading] = useState(false);
  const [scratchError, setScratchError] = useState("");
const [offerwallLoading, setOfferwallLoading] = useState(false);
const [offerwallError, setOfferwallError] = useState("");
  const [proxyPasses, setProxyPasses] = useState<any[]>([]);
  const [selectedTaskPlan, setSelectedTaskPlan] = useState<number | null>(null);
const [proxyTasks, setProxyTasks] = useState<any[]>([]);
const [proxyTasksLoading, setProxyTasksLoading] = useState(false);
const [proxyTasksError, setProxyTasksError] = useState("");
  const [selectedProxyTask, setSelectedProxyTask] = useState<any>(null);
const [taskProof, setTaskProof] = useState("");
const [taskSubmitting, setTaskSubmitting] = useState(false);
const [taskSubmitMessage, setTaskSubmitMessage] = useState("");
const [proxyLoading, setProxyLoading] = useState(false);
const [selectedProxy, setSelectedProxy] = useState<number | null>(null);
const [proxyPhone, setProxyPhone] = useState("");
const [proxyBuying, setProxyBuying] = useState(false);
const [proxyPaymentMethod, setProxyPaymentMethod] = useState<"M-PESA" | "BLUPAY" | "PAYPAL" | "SPENDA">("M-PESA");
const [blupayCountry, setBlupayCountry] = useState("");
  const [showProxyReason, setShowProxyReason] = useState(false);
  const [spendaTxHash, setSpendaTxHash] = useState("");
const [proxyMessage, setProxyMessage] = useState("");
  const [proxyOnlyMode, setProxyOnlyMode] = useState(false);
const [proxyOnlyLoaded, setProxyOnlyLoaded] = useState(false);
    useEffect(() => {
    if (screen !== "Scratch" || !user?.id) return;

    let mounted = true;

    async function loadScratchCards() {
      setScratchLoading(true);
      setScratchError("");

      const { data, error } = await supabase.rpc("member_list_scratch_cards");

      if (!mounted) return;

      if (error) {
        setScratchError(error.message);
      } else {
        setScratchCards(data || []);
      }

      setScratchLoading(false);
    }

    loadScratchCards();

    return () => {
      mounted = false;
    };
  }, [screen, user?.id]);
  useEffect(() => {
  let mounted = true;

  async function loadProxyOnlyMode() {
    setProxyOnlyLoaded(false);

    const { data, error } = await supabase.rpc(
      "get_proxy_only_earning_mode"
    );

    if (!mounted) return;

    if (error) {
      console.error("Could not load earning mode:", error.message);
      setProxyOnlyMode(false);
    } else {
      setProxyOnlyMode(Boolean(data));
    }

    setProxyOnlyLoaded(true);
  }

  loadProxyOnlyMode();

  return () => {
    mounted = false;
  };
}, [user?.id]);
  
useEffect(() => {
  if (!proxyOnlyLoaded) return;

  setScreen(proxyOnlyMode ? "Browse Tasks" : "Home");
}, [proxyOnlyLoaded, proxyOnlyMode]);
  
    useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    async function loadProxyPasses() {
      setProxyLoading(true);

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;

        if (!token) throw new Error("Please log in again.");

        const response = await fetch("/api/task-access/passes", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load proxy access.");
        }

        if (mounted) setProxyPasses(result.passes || []);
      } catch (error) {
        if (mounted) {
          setProxyMessage(
            error instanceof Error ? error.message : "Could not load proxy access."
          );
        }
      } finally {
        if (mounted) setProxyLoading(false);
      }
    }

    loadProxyPasses();

    return () => {
      mounted = false;
    };
  }, [user?.id]);
  useEffect(() => {
  if (!user?.id) return;

  const params = new URLSearchParams(window.location.search);
  const paypalStatus = params.get("paypal");

  if (paypalStatus === "cancel") {
    setProxyMessage("PayPal payment was cancelled.");
    window.history.replaceState({}, "", "/dashboard");
    return;
  }

  if (paypalStatus !== "return") return;

  const orderId = params.get("token");

  if (!orderId) {
    setProxyMessage("PayPal order reference is missing.");
    window.history.replaceState({}, "", "/dashboard");
    return;
  }

  let mounted = true;

  async function confirmPayPalPayment() {
    setProxyBuying(true);
    setProxyMessage("Verifying your PayPal payment...");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Please log in again.");

      const response = await fetch("/api/paypal/capture-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ orderId })
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.error || "PayPal payment verification failed.");
      }

      const passesResponse = await fetch("/api/task-access/passes", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store"
      });

      const passesResult = await passesResponse.json();

      if (!passesResponse.ok) {
        throw new Error("Payment confirmed, but proxy access could not refresh.");
      }

      if (mounted) {
        setProxyPasses(passesResult.passes || []);
        setProxyMessage("Payment successful! Your proxy plan is now activated.");
      }
    } catch (error) {
      if (mounted) {
        setProxyMessage(
          error instanceof Error
            ? error.message
            : "Could not verify PayPal payment."
        );
      }
    } finally {
      if (mounted) setProxyBuying(false);
      window.history.replaceState({}, "", "/dashboard");
    }
  }

  confirmPayPalPayment();

  return () => {
    mounted = false;
  };
}, [user?.id]);
  const [method, setMethod] = useState("M-PESA");
  const [phone, setPhone] = useState("");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const [activationStatus, setActivationStatus] = useState<ActivationStatus>("checking");
  const [receiptCode, setReceiptCode] = useState("");
const [stkPromptSent, setStkPromptSent] = useState(false);
const [verifyingReceipt, setVerifyingReceipt] = useState(false);
  useEffect(() => {
  if (!user?.id) return;
  setStkPromptSent(
    localStorage.getItem(`dollarfetch-stk-${user.id}`) === "yes"
  );
}, [user?.id]);
  const [usd, setUsd] = useState("1");
  const [rate, setRate] = useState<number | null>(null);
  const [rateError, setRateError] = useState("");
  const [rateLoading, setRateLoading] = useState(true);
const [depositAmount, setDepositAmount] = useState("5");
const [depositPhone, setDepositPhone] = useState("");
  const [depositReference, setDepositReference] = useState("");
const [withdrawAmount, setWithdrawAmount] = useState("");
const [withdrawPhone, setWithdrawPhone] = useState("");
  const [withdrawMethod, setWithdrawMethod] = useState("M-PESA");
const [withdrawPaypalEmail, setWithdrawPaypalEmail] = useState("");
  const [withdrawCryptoAddress, setWithdrawCryptoAddress] = useState("");
const [withdrawCryptoNetwork, setWithdrawCryptoNetwork] = useState("USDT TRC20");
const [withdrawBinanceId, setWithdrawBinanceId] = useState("");
  const [withdrawSpendaAddress, setWithdrawSpendaAddress] = useState("");
  const [withdrawalSuccess, setWithdrawalSuccess] = useState(false);
  const [withdrawalTransactionId, setWithdrawalTransactionId] = useState("");
const [completedWithdrawalAmount, setCompletedWithdrawalAmount] = useState(0);
  const [completedWithdrawalPhone, setCompletedWithdrawalPhone] = useState("");
const [completedWithdrawalKES, setCompletedWithdrawalKES] = useState(0);
  const [completedWithdrawalAt, setCompletedWithdrawalAt] = useState<Date | null>(null);
  const [withdrawalCountdown, setWithdrawalCountdown] = useState(0);
  useEffect(() => {
  if (withdrawalCountdown <= 0) return;

  const timer = setTimeout(() => {
    if (withdrawalCountdown === 1) {
      setWithdrawalCountdown(0);
      setWithdrawalSuccess(true);
      setCompletedWithdrawalAt(new Date());
    } else {
      setWithdrawalCountdown(current => current - 1);
    }
  }, 1000);

  return () => clearTimeout(timer);
}, [withdrawalCountdown]);
  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!mounted) return;

      if (error || !data.user) {
        router.replace("/app/login");
        return;
      }

      const currentUser = data.user;

      const { data: referralCodeRow } = await supabase
        .from("member_referral_codes")
        .select("referral_code")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (!mounted) return;

      const code = referralCodeRow?.referral_code ||
        `BWK${currentUser.id.replace(/-/g, "").slice(0, 10).toUpperCase()}`;

      setUser({
        ...currentUser,
        user_metadata: {
          ...currentUser.user_metadata,
          referral_code: code
        }
      });

      setLoading(false);
    }

    loadUser();

    return () => {
      mounted = false;
    };
  }, [router]);
    useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    async function checkPayoutStatus() {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;

        if (!token) throw new Error("Login required");

        const response = await fetch("/api/payout-confirmation/status", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not check payout status");
        }

        if (mounted) setPayoutStatus(result);
      } catch (error) {
        console.error("Payout status check failed:", error);
      } finally {
        if (mounted) setPayoutLoading(false);
      }
    }

    checkPayoutStatus();

    const timer = setInterval(checkPayoutStatus, 15000);

    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    let mounted = true;
    async function checkStatus() {
      const { data, error } = await supabase.from("activation_requests").select("status").eq("user_id", user.id);
      if (!mounted) return;
      if (error) {
        setActivationStatus("unknown");
        return;
      }
      const statuses = (data || []).map((item: any) => String(item.status || "").toLowerCase());
      if (statuses.includes("active") || statuses.includes("approved")) setActivationStatus("active");
      else if (statuses.includes("pending")) setActivationStatus("pending");
      else if (statuses.includes("rejected")) setActivationStatus("rejected");
      else setActivationStatus("not_submitted");
    }
    checkStatus();
    return () => { mounted = false; };
  }, [user?.id]);
  
  useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    async function loadWalletBalance() {
      const { data, error } = await supabase
        .from("member_wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!error && mounted) {
        setWalletBalance(Number(data?.balance ?? 0));
      }
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        loadWalletBalance();
      }
    }

    loadWalletBalance();

    window.addEventListener("focus", loadWalletBalance);
    window.addEventListener("pageshow", loadWalletBalance);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      mounted = false;
      window.removeEventListener("focus", loadWalletBalance);
      window.removeEventListener("pageshow", loadWalletBalance);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [user?.id]);
  useEffect(() => {
  if (!user?.id) return;

  let mounted = true;

  async function loadWithdrawalActivity() {
    setWithdrawalActivityLoading(true);

    const { data, error } = await supabase
      .from("withdrawal_requests")
      .select("id,amount,currency,method,status,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && mounted) {
      setWithdrawalActivity(data || []);
    }

    if (mounted) setWithdrawalActivityLoading(false);
  }

  loadWithdrawalActivity();

  return () => {
    mounted = false;
  };
}, [user?.id]);
  useEffect(() => {
    let mounted = true;
    fetch("https://open.er-api.com/v6/latest/USD")
      .then(response => response.json())
      .then(data => {
        const value = Number(data?.rates?.KES);
        if (data?.result === "success" && Number.isFinite(value) && value > 0) {
          if (mounted) setRate(value);
        } else if (mounted) setRateError("Exchange rate is temporarily unavailable.");
      })
      .catch(() => { if (mounted) setRateError("Exchange rate is temporarily unavailable."); })
      .finally(() => { if (mounted) setRateLoading(false); });
    return () => { mounted = false; };
  }, []);

  const isAdminWithdrawalAccount =
  user?.email?.toLowerCase() === "mwendaemmanuel212@gmail.com";
  const memberName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "Member";
  const referralCode = user?.user_metadata?.referral_code || (user?.id ? `BWK-${user.id.replace(/-/g, "").slice(0, 12).toUpperCase()}` : "");
  const referralLink = typeof window !== "undefined" && referralCode ? `${window.location.origin}/invite?ref=${encodeURIComponent(referralCode)}` : "";
  const kes = rate === null ? null : Number(usd || 0) * rate;

  function openScreen(next: Screen) {
    setScreen(next);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function openOfferwall() {
    if (activationStatus !== "active") {
      setOfferwallError("Activate your GigNest account before earning.");
      return;
    }

    setOfferwallLoading(true);
    setOfferwallError("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session?.access_token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch("/api/offerwall/launch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.url) {
        throw new Error(result.error || "Could not open earning tasks.");
      }

      window.location.assign(result.url);
    } catch (error: any) {
      setOfferwallError(error.message || "Unable to open earning tasks.");
      setOfferwallLoading(false);
    }
  }
  
  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(`${label} copied`);
    } catch {
      setCopied(`Please select and copy: ${value}`);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/app/login");
  }

  async function submitActivation() {
  setMessage("");

  if (method === "M-PESA") {
    if (!phone.trim()) {
      setMessage("Enter your M-PESA phone number.");
      return;
    }
  } else if (!reference.trim()) {
    setMessage("Enter the payment transaction reference/details.");
    return;
  }

  if (!user?.id) {
    setMessage("Please log in again.");
    return;
  }

  setBusy(true);

  try {
    if (method === "M-PESA") {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) throw new Error("Please log in again.");

      const response = await fetch("/api/lipawin/stkpush", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone: phone.trim() }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not start M-PESA payment.");
      }

      setPhone("");
setStkPromptSent(true);
localStorage.setItem(`dollarfetch-stk-${user.id}`, "yes");
setMessage(
  `STK prompt sent! Enter your M-PESA PIN to pay KES ${result.amount}. After paying, enter your M-PESA confirmation code below.`
);
    } else {
      const { error } = await supabase.from("activation_requests").insert({
        user_id: user.id,
        amount: 0.76,
        currency: "USD",
        method,
        phone: reference.trim(),
        status: "pending",
      });

      if (error) throw error;

      setReference("");
      setActivationStatus("pending");
      setMessage("Payment details submitted for administrator verification.");
    }
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Payment request failed.");
  } finally {
    setBusy(false);
  }
  }
    

async function verifyActivationReceipt() {
  setMessage("");

  if (!stkPromptSent) {
    setMessage("Complete Step 1 first by requesting the M-PESA prompt.");
    return;
  }

  const receipt = receiptCode.trim().toUpperCase();

  if (!receipt) {
    setMessage("Enter your M-PESA confirmation code.");
    return;
  }

  setVerifyingReceipt(true);

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) throw new Error("Please log in again.");

    const response = await fetch("/api/activation/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ receipt }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Payment verification failed.");
    }

    setActivationStatus("active");
    setReceiptCode("");
    setStkPromptSent(false);
    localStorage.removeItem(`dollarfetch-stk-${user.id}`);
    setMessage(
      result.message || "Payment verified! Your account is now activated."
    );
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Payment verification failed. Please try again."
    );
  } finally {
    setVerifyingReceipt(false);
  }
}
  
  
async function submitDeposit() {
  setMessage("");

  const amount = Number(depositAmount);

  if (!amount || amount <= 0) {
    setMessage("Enter a valid deposit amount.");
    return;
  }

  if (!/^\+254\d{9}$/.test(depositPhone.trim())) {
    setMessage("Enter your M-PESA number in format +2547XXXXXXXX.");
    return;
  }

  if (!user?.id) {
    setMessage("Please log in again.");
    return;
  }

  setBusy(true);

  try {
    const { data: request, error } = await supabase
      .from("deposit_requests")
      .insert({
        user_id: user.id,
        amount,
        currency: "USD",
        method: "M-PESA",
        sender_phone: depositPhone.trim(),
        status: "pending",
      })
      .select("id")
      .single();

    if (error) throw error;

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) throw new Error("Please log in again.");

    const response = await fetch("/api/lipawin/stkpush", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        phone: depositPhone.trim(),
        purpose: "deposit",
        deposit_request_id: request.id,
        amount,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not start M-PESA payment.");
    }

    setDepositAmount("5");
    setDepositPhone("");
    setMessage(
      `M-PESA prompt sent. Enter your PIN to pay KES ${result.amount}. Your deposit will be verified before your wallet is credited.`
    );
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Deposit failed.");
  } finally {
    setBusy(false);
  }
}
async function submitManualDeposit() {
  setMessage("");

  const amount = Number(depositAmount);
  const transactionCode = depositReference.trim().toUpperCase();

  if (!amount || amount <= 0) {
    setMessage("Enter a valid deposit amount.");
    return;
  }

  if (!transactionCode) {
    setMessage("Enter your M-PESA transaction code.");
    return;
  }

  if (!user?.id) {
    setMessage("Please log in again.");
    return;
  }

  setBusy(true);

  try {
    const { error } = await supabase.from("deposit_requests").insert({
      user_id: user.id,
      amount,
      currency: "USD",
      method: "SIM Toolkit",
      payment_reference: transactionCode,
      status: "pending",
    });

    if (error) throw error;

    setDepositReference("");
    setDepositAmount("5");
    setMessage(
      "Deposit details submitted. Your payment will be verified before your wallet is credited."
    );
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Could not submit deposit details."
    );
  } finally {
    setBusy(false);
  }
}
async function submitWithdrawal() {
  setMessage("");
  setWithdrawalSuccess(false);

  const amount = Number(withdrawAmount);

  if (!amount || amount <= 0 || (!isAdminWithdrawalAccount && amount < 30)) {
    setMessage(
      isAdminWithdrawalAccount
        ? "Enter a withdrawal amount greater than zero."
        : "Minimum withdrawal amount is $30 USD."
    );
    return;
  }

  if (amount > walletBalance) {
    setMessage("Your withdrawal amount exceeds your available balance.");
    return;
  }

      const destination = withdrawMethod === "PayPal"
    ? withdrawPaypalEmail.trim()
    : withdrawMethod === "Spenda"
      ? withdrawSpendaAddress.trim()
      : withdrawMethod === "Crypto"
        ? `${withdrawCryptoNetwork} | ${withdrawCryptoAddress.trim()}`
        : withdrawMethod === "Binance"
          ? withdrawBinanceId.trim()
          : withdrawPhone.trim();

  if (withdrawMethod === "PayPal") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination)) {
      setMessage("Enter a valid PayPal email address.");
      return;
    }
      } else if (withdrawMethod === "Spenda") {
    if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(destination)) {
      setMessage("Enter a valid Spenda TRON (TRC20) wallet address.");
      return;
    }
  } else if (withdrawMethod === "M-PESA") {
    if (!/^\+254\d{9}$/.test(destination)) {
      setMessage("Enter your M-PESA number in format +2547XXXXXXXX.");
      return;
    }
  } else if (withdrawMethod === "Crypto") {
    if (withdrawCryptoAddress.trim().length < 12) {
      setMessage("Enter a valid crypto wallet address.");
      return;
    }
  } else if (withdrawMethod === "Binance" && destination.length < 3) {
    setMessage("Enter your Binance Pay ID or Binance UID.");
    return;
  }

  if (!user?.id) {
    setMessage("Please log in again.");
    return;
  }

  setBusy(true);

  try {
    const { data, error } = await supabase.rpc("member_request_withdrawal", {
      p_amount: amount,
      p_method: withdrawMethod,
p_destination_details: destination,
    });

    if (error) throw error;
    if (!data) throw new Error("Withdrawal request was not created.");

        const { data: updatedWallet, error: walletRefreshError } = await supabase
      .from("member_wallets")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!walletRefreshError && updatedWallet) {
      setWalletBalance(Number(updatedWallet.balance) || 0);
    } else {
      setWalletBalance(currentBalance =>
        Math.max(0, currentBalance - amount)
      );
    }
    setWithdrawalTransactionId(String(data));
    setCompletedWithdrawalAmount(amount);
    setCompletedWithdrawalPhone(destination);
    setCompletedWithdrawalKES(amount * (rate ?? 0));

    setWithdrawAmount("");
    setWithdrawPhone("");
    setWithdrawalCountdown(5);
    setWithdrawPaypalEmail("");
    setWithdrawCryptoAddress("");
setWithdrawBinanceId("");
setWithdrawCryptoNetwork("USDT TRC20");
    setWithdrawSpendaAddress("");
  } catch (error) {
    setMessage(
      error instanceof Error ? error.message : "Withdrawal request failed."
    );
  } finally {
    setBusy(false);
  }
}
  if (loading || activationStatus === "checking" || payoutLoading) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#310064",
        color: "#fff",
        fontWeight: 800
      }}>
        Checking account status...
      </main>
    );
  }

  
    if (payoutStatus?.dashboard_locked) {
    const methods = [
      { name: "PayPal", fee: "$1 USD" },
      ...(payoutStatus.methods?.includes("M-PESA")
        ? [{ name: "M-PESA", fee: "KES 5" }]
        : []),
      { name: "Spenda", fee: "$1 USD" },
      { name: "Crypto", fee: "$1 USD" }
    ];

    async function startPayoutConfirmation() {
      if (selectedPayoutMethod !== "M-PESA") {
        setPayoutActionMessage(
          "This payment option is not connected yet. M-PESA confirmation is currently available."
        );
        return;
      }

      if (!payoutPhone.trim()) {
        setPayoutActionMessage("Enter your M-PESA phone number.");
        return;
      }

      if (!payoutAgreed) {
        setPayoutActionMessage(
          "Please agree to the KES 5 confirmation charge first."
        );
        return;
      }

      setPayoutActionLoading(true);
      setPayoutActionMessage("");

      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;

        if (!token) throw new Error("Please log in again.");

        const response = await fetch(
          "/api/payout-confirmation/mpesa",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ phone: payoutPhone })
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Could not start M-PESA confirmation."
          );
        }

        setPayoutActionMessage(
          result.message ||
          "M-PESA prompt sent. Enter your PIN to complete payment."
        );
      } catch (error) {
        setPayoutActionMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setPayoutActionLoading(false);
      }
    }

    return (
      <main style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg,#210044,#6500ad,#30005e)",
        color: "#fff",
        padding: "35px 20px",
        fontFamily: "Arial,sans-serif",
        display: "flex",
        justifyContent: "center",
        alignItems: "center"
      }}>
        <div style={{ width: "100%", maxWidth: 430 }}>
          <h1 style={{ textAlign: "center", fontSize: 28 }}>
            Welcome to GigNest!
          </h1>

          <h2 style={{ textAlign: "center", color: "#ffdf70" }}>
            Confirm Your Payout Method
          </h2>

          <p style={{ textAlign: "center", lineHeight: 1.6 }}>
            Your free two-minute dashboard access has ended.
            Confirm your payout method to continue using your dashboard.
          </p>

          {methods.map((method) => (
            <button
              key={method.name}
              type="button"
              onClick={() => {
                setSelectedPayoutMethod(method.name);
                setPayoutActionMessage("");
              }}
              style={{
                width: "100%",
                background: selectedPayoutMethod === method.name
                  ? "#ffdf70"
                  : "#fff",
                color: "#310064",
                padding: 18,
                marginTop: 12,
                borderRadius: 12,
                border: selectedPayoutMethod === method.name
                  ? "3px solid #fff"
                  : "2px solid transparent",
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 800,
                cursor: "pointer"
              }}
            >
              <span>{method.name}</span>
              <span>{method.fee}</span>
            </button>
          ))}

          {selectedPayoutMethod === "M-PESA" && (
            <div style={{
              background: "#fff",
              color: "#310064",
              padding: 18,
              marginTop: 18,
              borderRadius: 12
            }}>
              <label style={{ fontWeight: 800 }}>
                M-PESA phone number
              </label>

              <input
                type="tel"
                value={payoutPhone}
                onChange={(e) => setPayoutPhone(e.target.value)}
                placeholder="07XXXXXXXX or 2547XXXXXXXX"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 14,
                  marginTop: 9,
                  border: "1px solid #aaa",
                  borderRadius: 8,
                  fontSize: 16
                }}
              />

              <p style={{ fontSize: 13, lineHeight: 1.5 }}>
                A payment request of KES 5 will be sent to this number.
                Enter your M-PESA PIN only if you agree to make this payment.
              </p>

              <label style={{
                display: "flex",
                gap: 9,
                alignItems: "flex-start",
                fontSize: 13
              }}>
                <input
                  type="checkbox"
                  checked={payoutAgreed}
                  onChange={(e) => setPayoutAgreed(e.target.checked)}
                />
                I agree to pay KES 5 to confirm my M-PESA payout method.
              </label>

              <button
                type="button"
                disabled={payoutActionLoading}
                onClick={startPayoutConfirmation}
                style={{
                  width: "100%",
                  padding: 15,
                  marginTop: 16,
                  border: 0,
                  borderRadius: 9,
                  background: "#310064",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 16,
                  opacity: payoutActionLoading ? 0.6 : 1
                }}
              >
                {payoutActionLoading
                  ? "Sending payment request..."
                  : "Confirm M-PESA — KES 5"}
              </button>
            </div>
          )}

          {selectedPayoutMethod &&
            selectedPayoutMethod !== "M-PESA" && (
              <p style={{
                background: "#fff",
                color: "#310064",
                padding: 14,
                borderRadius: 10,
                marginTop: 16
              }}>
                {selectedPayoutMethod} confirmation is not connected yet.
                Please use M-PESA if it is available on your account.
              </p>
            )}

          {payoutActionMessage && (
            <p style={{
              background: "#fff",
              color: "#310064",
              padding: 14,
              borderRadius: 10,
              marginTop: 16,
              lineHeight: 1.5
            }}>
              {payoutActionMessage}
            </p>
          )}

          <p style={{
            textAlign: "center",
            fontSize: 12,
            marginTop: 22
          }}>
            Your dashboard unlocks after successful payout method confirmation.
          </p>
        </div>
      </main>
    );
  }

    if (
    activationStatus !== "active" &&
    screen !== "Activation" &&
    !isAdminWithdrawalAccount &&
    !payoutStatus?.grace_period_active
  ) {
    return (
      <main style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg,#210044,#6500ad,#30005e)",
        color: "#fff",
        padding: "35px 20px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Arial,sans-serif"
      }}>
        <style>{`
          @keyframes activatePulse {
            0%,100% { transform: scale(1); }
            50% { transform: scale(1.09); }
          }
          @keyframes activateSpin {
            to { transform: rotate(360deg); }
          }
        `}</style>

        <div style={{
          width: "100%",
          maxWidth: 430,
          textAlign: "center"
        }}>
          <h1 style={{
            fontSize: 29,
            fontWeight: 900,
            marginBottom: 12
          }}>
            Welcome to GigNest!
          </h1>

          <div style={{
            fontSize: 25,
            fontWeight: 900,
            color: "#ffdf70",
            marginBottom: 10
          }}>
            $0.76 USD
          </div>

          <p style={{ fontSize: 14, marginBottom: 30 }}>
            One-time account activation fee
          </p>

          <h2 style={{
            fontSize: 22,
            fontWeight: 900,
            textDecoration: "underline",
            textUnderlineOffset: 8,
            marginBottom: 32
          }}>
            ACTIVATE YOUR ACCOUNT
          </h2>

          <div style={{
            width: 180,
            height: 180,
            position: "relative",
            margin: "0 auto 35px",
            display: "grid",
            placeItems: "center"
          }}>
            <div style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "5px solid transparent",
              borderTopColor: "#fff",
              borderRightColor: "#ffdf70",
              animation: "activateSpin 2s linear infinite"
            }} />

            <button
              type="button"
              onClick={() => setScreen("Activation")}
              style={{
                width: 148,
                height: 148,
                borderRadius: "50%",
                border: "3px solid #fff",
                background: "linear-gradient(145deg,#bd63ff,#4b0099)",
                color: "#fff",
                fontSize: 21,
                fontWeight: 900,
                boxShadow: "0 0 30px #ffffff80",
                animation: "activatePulse 1.5s ease-in-out infinite"
              }}
            >
              TAP TO
              <br />
              ACTIVATE
            </button>
          </div>
<SampleActivationFeed />
          <div style={{
            textAlign: "left",
            background: "#ffffff16",
            border: "1px solid #ffffff35",
            borderRadius: 18,
            padding: 20
          }}>
            <div style={{
              fontSize: 17,
              fontWeight: 900,
              textAlign: "center",
              marginBottom: 18
            }}>
              MEMBER FEATURES
            </div>

            <p>1. Dollar Wheel Roll</p>
            <p>2. Scratch Dollar Prize</p>
            <p>3. Referrals — Earn $0.50</p>
          </div>
          
          <button
            type="button"
            onClick={() => setShowPolicies(value => !value)}
            style={{
              marginTop: 15,
              padding: "12px 22px",
              borderRadius: 30,
              border: "1px solid #fff",
              background: "#ffffff20",
              color: "#fff",
              fontWeight: 900,
              textDecoration: "underline"
            }}
          >
            {showPolicies ? "READ LESS" : "READ MORE"}
          </button>

          {showPolicies && (
            <div style={{
              marginTop: 16,
              padding: 18,
              borderRadius: 16,
              background: "#fff",
              color: "#321052",
              textAlign: "left",
              maxHeight: 430,
              overflowY: "auto"
            }}>
              <h2 style={{ textAlign: "center", color: "#6b21a8" }}>
              GIGNEST MEMBER POLICIES
              </h2>
              <p style={{ textAlign: "center" }}>Powered by BWK Solutions</p>

              <h3>1. Account Activation</h3>
              <p>Account activation costs $0.76 USD. Your account becomes active after your payment has been verified and approved. Always submit accurate payment details.</p>
<h4>M-PESA STK Push Payment</h4>
<p>
  GigNest uses secure M-PESA STK Push for activation payments.
  Enter your Safaricom M-PESA phone number and submit your payment request.
</p>
<p>
  A payment prompt will appear directly on your phone.
  Enter your M-PESA PIN to complete the payment.
</p>
<p>
  Your activation status will remain pending until your payment
  has been verified and approved by the administrator.
</p>
<p>
  Always confirm the amount before entering your PIN.
  Never share your M-PESA PIN with anyone.
</p>
              <h3>2. Referral Policy</h3>
              <p>Earn $0.50 USD for each person who registers using your referral code and successfully activates their account. Registration alone does not qualify for a referral reward.</p>

              <h3>3. GigNest Wheel Policy</h3>
              <p>Members may participate in the Dollar Wheel according to the platform's spin rules and fair-use requirements.</p>

              <h3>4. Scratch Card Policy</h3>
              <p>Scratch-card participation and rewards are subject to the platform's reward rules. Fraudulent activity is prohibited.</p>

              <h3>5. Withdrawals</h3>
              <p>Withdrawals are sent to your active payment method (M-PESA). Ensure your M-PESA number is correct and active.</p>

              <h3>6. Fair Use</h3>
              <p>Fake accounts, referral manipulation, payment fraud and attempts to exploit the platform are prohibited.</p>

              <h3>7. Policy Updates</h3>
              <p>GigNest may update these policies when necessary. Members should review the latest version.</p>

              <div style={{
                marginTop: 18,
                padding: 14,
                background: "#f3e8ff",
                borderRadius: 12
              }}>
                <label style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  fontWeight: 800
                }}>
                  <input
                    type="checkbox"
                    checked={policyAgreed}
                    onChange={e => setPolicyAgreed(e.target.checked)}
                    style={{ width: 20, height: 20 }}
                  />
                  I have read and agree to the GigNest Member Policies.
                </label>
                <p style={{ fontSize: 12 }}>
                  {policyAgreed ? "✓ Agreement confirmed." : "Please tick the box to agree."}
                </p>
              </div>
            </div>
          )}
          
        </div>
        <ActivationChat memberName={memberName} />
      </main>
    );
  }
  

  

      
  return (
    <main className="df-app">
      <style>{`
        *{box-sizing:border-box}
        body{margin:0;background:#f5f0ff}
        ..df-app{
  min-height:100vh;
  background:linear-gradient(180deg,#25005d 0%,#4c0b91 24%,#f3eaff 55%,#f3eaff 100%);
  color:#211044;
  font-family:Arial,Helvetica,sans-serif;
  padding-bottom:100px
}
.loading{min-height:100vh;display:grid;place-content:center;justify-items:center;gap:14px;color:#4b12b2}
.spinner{width:36px;height:36px;border:4px solid #e8ddff;border-top-color:#6726d9;border-radius:50%;animation:spin .8s linear infinite} 
@keyframes spin{to{transform:rotate(360deg)}}
.wrap{width:min(100%,760px);margin:auto;padding:20px 17px 35px}
.top{display:flex;align-items:center;justify-content:space-between;color:#fff;padding:8px 2px 24px}
.brand{display:flex;align-items:center;gap:10px;font-size:25px;font-weight:900;letter-spacing:-1px}
.brandmark{width:42px;height:42px;border-radius:14px;background:linear-gradient(145deg,#fff,#cbb0ff);color:#4c13bb;display:grid;place-items:center;font-size:26px;font-weight:900}
.brand small{display:block;font-size:10px;letter-spacing:1.5px;color:#d9c9ff;margin-top:3px}
.topicons{display:flex;gap:10px}
.round{width:43px;height:43px;border-radius:50%;border:1px solid #ffffff55;background:#ffffff18;color:#fff;display:grid;place-items:center}
.hero{
  position:relative;
  overflow:hidden;
  border-radius:25px;
  padding:26px 22px 28px;
  min-height:190px;
  background:radial-gradient(circle at 78% 40%,#a855f7 0,#6b21a8 38%,#25005d 100%);
  color:#fff;
  box-shadow:0 15px 32px #4a13a744
}
.announcement{
  margin:14px 0;
  padding:13px;
  background:linear-gradient(90deg,#3b0764,#7e22ce);
  border-radius:14px;
  overflow:hidden;
  color:#fff;
  white-space:nowrap
}
.announcement-track{
  display:inline-block;
  width:max-content;
  animation:announcementMove 22s linear infinite
}
.withdrawal-activity{margin:16px 0;padding:17px 0 12px;background:linear-gradient(135deg,#fff,#f4eaff);border:1px solid #e6d5ff;border-radius:20px;overflow:hidden;box-shadow:0 8px 22px #43128a12}
.withdrawal-activity-head{padding:0 17px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.withdrawal-activity-head h2{margin:0;color:#32105d;font-size:17px;font-weight:900}
.sample-label{font-size:9px;font-weight:900;letter-spacing:.7px;color:#6d28d9;background:#eee2ff;border-radius:20px;padding:6px 9px;white-space:nowrap}
.withdrawal-viewport{overflow:hidden;width:100%;display:flex;flex-direction:column;gap:9px;padding:2px 0 8px}
.withdrawal-entry{width:max-content;max-width:none;display:flex;align-items:center;gap:11px;margin-left:0;padding:10px 13px;border:1px solid #eadfff;border-radius:13px;background:#fff;box-shadow:0 3px 10px #32105d0b;white-space:nowrap;animation:withdrawalSlide 19s linear infinite}
.withdrawal-entry:nth-child(even){animation-duration:23s}
.withdrawal-avatar{width:34px;height:34px;flex:0 0 34px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#8b35e8,#4c0b91);color:#fff;font-size:13px;font-weight:900}
.withdrawal-person{display:flex;flex-direction:column;gap:3px}
.withdrawal-person strong{font-size:12px;color:#291044}
.withdrawal-person small{font-size:10px;color:#87769a}
.withdrawal-amount{font-size:13px;font-weight:900;color:#5b21b6;margin-left:5px}
@keyframes withdrawalSlide{from{transform:translateX(105vw)}to{transform:translateX(-110%)}}
@media(prefers-reduced-motion:reduce){.withdrawal-entry{animation:none;transform:none;margin-left:12px}}
@keyframes announcementMove{
  from{transform:translateX(-100%)}
  to{transform:translateX(100vw)}
}
.hero:after{content:"";position:absolute;width:230px;height:230px;border:1px solid #ffffff28;border-radius:50%;right:-50px;top:-90px;box-shadow:0 0 0 24px #ffffff08,0 0 0 48px #ffffff08}
@keyframes announcementMove{
  from{transform:translateX(-100%)}
  to{transform:translateX(100vw)}
}{position:relative;overflow:hidden;border-radius:25px;padding:26px 22px 28px;min-height:190px;background:radial-gradient(circle at 78% 40%,#8f3dff 0,#5412c5 35%,#25005d 100%);color:#fff;box-shadow:0 15px 32px #4a13a744}
        .hero:after{content:"";position:absolute;width:230px;height:230px;border:1px solid #ffffff28;border-radius:50%;right:-50px;top:-90px;box-shadow:0 0 0 24px #ffffff08,0 0 0 48px #ffffff08}
        .hero h1{font-size:30px;line-height:1.1;margin:12px 0 8px;max-width:70%;position:relative;z-index:1}
        .hero p{margin:0;color:#e4d4ff;font-size:14px;position:relative;z-index:1}
        .hero-art{position:absolute;right:18px;bottom:13px;font-size:94px;filter:drop-shadow(0 12px 12px #14002f88);z-index:1}
        .hero-tag{font-size:10px;letter-spacing:2px;color:#d7c2ff;font-weight:800}
        .balance{margin-top:17px;background:linear-gradient(115deg,#fff,#f0e6ff);border:1px solid #e5d5ff;border-radius:22px;padding:19px;display:flex;align-items:center;gap:14px;box-shadow:0 8px 24px #43128a12}
        .balance-icon{width:62px;height:62px;flex-shrink:0;border-radius:18px;background:linear-gradient(145deg,#8d35f4,#4a0cbd);color:#fff;display:grid;place-items:center}
        .balance-label{font-size:13px;color:#77658f;font-weight:700}
        .balance-value{font-size:34px;font-weight:900;letter-spacing:-1.5px;margin-top:4px;color:#18083d}
        .balance-note{font-size:10px;color:#8d7da2;margin-top:3px}
        .actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin-top:17px}
        .action{border:1px solid #e4d5ff;background:#fff;border-radius:17px;min-height:112px;padding:13px 5px;color:#4e16b7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-weight:800;font-size:12px;box-shadow:0 7px 18px #4811a20d}
        .action span{text-align:center;color:#2c1653}
        .referral{margin-top:17px;border-radius:22px;background:linear-gradient(110deg,#fff,#e8d7ff);border:1px solid #e0ccff;padding:18px;display:flex;align-items:center;gap:14px;box-shadow:0 8px 24px #43128a12}
        .gift{width:58px;height:58px;display:grid;place-items:center;color:#4b12b2}
        .referral small{font-size:12px;color:#705a8c;font-weight:700}
        .referral strong{display:block;font-size:32px;color:#4b12b2;margin:3px 0}
        .referral p{margin:0;font-size:11px;color:#705a8c}
        .activation-prompt{margin-top:16px;padding:17px;border-radius:18px;background:linear-gradient(110deg,#2a075e,#7624d7);color:#fff;display:flex;align-items:center;gap:14px;box-shadow:0 9px 25px #4b14a52b}
        .activation-prompt p{margin:5px 0 0;color:#e5d7ff;font-size:12px;line-height:1.5}
        .activation-prompt button{margin-left:auto;white-space:nowrap;border:0;border-radius:10px;padding:11px;background:#fff;color:#5715bb;font-weight:800}
        .activation-banner{display:flex;align-items:center;gap:14px;padding:18px;border-radius:18px;background:radial-gradient(circle at 80% 20%,#9d5aff,#4b0fb0 65%,#26005e);color:#fff;margin-bottom:15px;box-shadow:0 10px 25px #4b14a533}
        .activation-rocket{font-size:40px}
        .referral-tools{margin-top:15px;padding:14px;border:1px solid #e8def5;border-radius:14px;background:#fcfaff}
        .referral-value{overflow-wrap:anywhere;font-weight:800;color:#4c168f;font-size:13px;margin:8px 0}
        .copy-action{border:0;border-radius:9px;padding:10px 12px;background:#5b18c7;color:white;font-weight:800;font-size:12px}
        .secure{margin-top:16px;border-radius:18px;padding:16px;background:linear-gradient(110deg,#26005e,#6a19d4);color:#fff;display:flex;align-items:center;gap:14px}
        .secure b{display:block;font-size:14px}.secure small{display:block;color:#dfcaff;margin-top:4px;font-size:11px}
        .socials{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
        .social-link{display:flex;align-items:center;justify-content:center;gap:9px;padding:13px 10px;border-radius:13px;text-decoration:none;font-size:12px;font-weight:800;background:#fff;border:1px solid #e7dcf5;color:#4b168f;box-shadow:0 6px 18px #39116b0b}
        .social-link.whatsapp{color:#168b4b}.social-link.telegram{color:#168ac0}
        .section{margin-top:20px;background:#fff;border:1px solid #e9def8;border-radius:20px;padding:19px;box-shadow:0 8px 22px #39116b0c}
        .section h2{margin:0 0 7px;font-size:19px;color:#2b1154}
        .muted{font-size:12px;color:#857796;line-height:1.6;margin:0 0 15px}
        .primary{border:0;border-radius:13px;padding:14px 18px;background:linear-gradient(100deg,#7d24ed,#4300ae);color:white;font-weight:800;width:100%;font-size:14px}
        .primary:disabled{opacity:.6}
        .method-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
        .method{border:1px solid #e7ddf2;border-radius:13px;background:#fff;padding:11px;display:flex;align-items:center;gap:10px;text-align:left;color:#261244;min-width:0}
        .method.selected{border:2px solid #7524e5;background:#faf6ff;padding:10px}
        .logo{width:43px;height:40px;flex-shrink:0;display:grid;place-items:center;background:#fff;border:1px solid #f0eaf7;border-radius:9px;overflow:hidden}
        .logo img{width:100%;height:100%;object-fit:contain;padding:4px}
        .method b{font-size:12px;display:block}.method small{font-size:9px;color:#8a7b9a;display:block;margin-top:4px}
        .field{margin:14px 0}.field label{display:block;font-size:12px;font-weight:800;margin-bottom:7px}
        .field input{width:100%;padding:13px;border:1px solid #e2d8ed;border-radius:10px;font-size:14px;color:#25133e;background:#fff}
        .payment-steps{background:#fbf8ff;border:1px solid #e7dcf8;border-radius:13px;padding:14px;margin:13px 0;color:#38205e;font-size:12px;line-height:1.7}
        .copy-number{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border:1px dashed #8b5bd2;border-radius:11px;padding:12px;margin:10px 0;font-size:20px;font-weight:900;letter-spacing:1px}
        .copy-btn{border:0;border-radius:9px;background:#5b18c7;color:#fff;padding:10px 12px;font-weight:800}
        .notice{background:#f5edff;color:#59318e;border:1px solid #e6d7ff;border-radius:11px;padding:12px;font-size:12px;line-height:1.5;margin:13px 0}
        .message{background:#f4efff;color:#4c2382;padding:12px;border-radius:10px;font-size:12px;line-height:1.5;margin:12px 0;overflow-wrap:anywhere}
        .bottom{position:fixed;z-index:10;bottom:0;left:0;right:0;background:#ffffffed;backdrop-filter:blur(12px);border-top:1px solid #e9def8;display:grid;grid-template-columns:repeat(3,1fr)}
        .bottom button{border:0;background:transparent;color:#817198;display:grid;justify-items:center;gap:4px;font-size:10px;font-weight:700;padding:4px}
        .bottom button.active{color:#5c14c8}
        .bottom button.active:after{content:"";width:34px;height:3px;border-radius:3px;background:#6a20d7;margin-top:2px}
        .pagehead{display:flex;align-items:center;justify-content:space-between;margin:7px 0 17px;color:#fff}
        .pagehead h1{font-size:22px;margin:0}
        .back{border:1px solid #ffffff55;background:#ffffff18;color:white;border-radius:10px;padding:9px 12px}
        .rowline{display:flex;justify-content:space-between;gap:10px;padding:13px 0;border-bottom:1px solid #f0eaf6;font-size:13px}
        .rowline:last-child{border-bottom:0}
        @media(max-width:390px){.wrap{padding-left:12px;padding-right:12px}.brand{font-size:21px}.hero h1{font-size:26px}.hero-art{font-size:75px}.balance-value{font-size:29px}.actions{gap:6px}.action{font-size:10px;min-height:102px}.activation-prompt{align-items:flex-start;flex-wrap:wrap}.activation-prompt button{margin-left:0}.copy-number{font-size:16px}}
      `}</style>

      <div className="wrap">
        <header className="top">
          <div className="brand"><div className="brandmark">BWK</div><div>GigNest<small>POWERED BY BWK SOLUTIONS</small></div></div>
          <div className="topicons">
            <MemberNotifications />
          </div>
        </header>

        {screen === "Home" && <>
          <section className="hero">
            <div className="hero-tag">DASHBOARD</div>
            <h1>Bravo, {memberName}!</h1>
            <p>lets make some cash 💷💰</p>
            <div className="hero-art">$</div>
                    </section>
{activationStatus === "active" && <LaunchCountdown />}
          <section className="announcement">
            <div className="announcement-track">
              📢 SPECIAL ANNOUNCEMENT: TO OUR SPECIAL AND TRUSTED GIGNEST MEMBERS, THE ACTIVATION FEE IS NOW AS LOW AS $0.76 USD (APPROXIMATELY KSH 99). • TRANSACT WISELY. • IN CASE OF ANY WITHDRAWAL DELAYS, PLEASE CONTACT OUR TEAM FOR ASSISTANCE. • THANK YOU FOR BEING PART OF DOLLARFETCH! 💜 •
            </div>
                    </section>
<SampleWithdrawalActivity />
          <section className="balance">
            <div className="balance-icon">🇺🇸</div>
            <div className="balance-value">${walletBalance.toFixed(2)}</div>
          </section>
          <section className="actions">
            <button className="action" onClick={() => openScreen("Activation")}><Icon name="rocket" size={29} /><span>{activationStatus === "active" ? "Account Active" : "Activate Account"}</span></button>
            
            <button className="action" onClick={() => openScreen("Withdraw")}><Icon name="wallet" size={29} /><span>Withdraw</span></button>
                      </section>

          {!proxyOnlyMode && (
            <button className="action" onClick={() => openScreen("Rewards")}>
              <Icon name="gift" size={29} />
              <span>Referral</span>
            </button>
          )}

          {activationStatus === "active" && !proxyOnlyMode && (
            <a
              href="/app/lucky-spin"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: 14,
                padding: 18,
                borderRadius: 18,
                background: "linear-gradient(110deg,#102b68,#2563eb)",
                color: "#fff",
                textDecoration: "none",
                fontWeight: 800
              }}
            >
              <span>🎡 Lucky Spin<br />
                <small>Spin daily for wallet rewards</small>
              </span>
              <span>PLAY →</span>
            </a>
          )}

          {!proxyOnlyMode && (
            <button
              className="referral"
              style={{ width: "100%", textAlign: "left", marginTop: 16 }}
              onClick={() => openScreen("Scratch")}
            >
              <div className="gift"><Icon name="gift" size={48} /></div>
              <div>
                <small>GIGNESTGAME</small>
                <strong>Scratch & Win</strong>
                <p>Refer verified members to unlock scratch cards!</p>
              </div>
              <span style={{ marginLeft: "auto", fontWeight: 900 }}>PLAY →</span>
            </button>
          )}
          <div className="activation-prompt">
            <div>
              <b>{activationStatus === "active" ? "Account Activated 鉁�" : activationStatus === "pending" ? "Activation Pending" : activationStatus === "unknown" ? "Checking account status" : activationStatus === "rejected" ? "Activation not approved" : "You’re one step away!"}</b>
              <p>{activationStatus === "active" ? "Your account has been approved. You can now enjoy your member benefits." : activationStatus === "pending" ? "Your payment details have been submitted. An administrator will verify them." : activationStatus === "unknown" ? "We could not read your activation status. Please try again later." : activationStatus === "rejected" ? "Your activation request was rejected. Contact support for help." : "Activate your account to unlock your DollarFetch member benefits."}</p>
            </div>
            {activationStatus !== "active" && <button onClick={() => openScreen("Activation")}> {activationStatus === "pending" ? "View status" : "Activate"} </button>}
          </div>
          <button className="referral" style={{ width: "100%", textAlign: "left" }} onClick={() => openScreen("Rewards")}>
            <div className="gift"><Icon name="gift" size={48} /></div><div><small>REFERRAL REWARD</small><strong>$0.50</strong><p>Invite friends and earn more!</p></div>
          </button>
          <div className="secure"><Icon name="shield" size={38} /><div><b>Your account is secure</b><small>Protected member access</small></div></div>
          <div className="socials">
            <a className="social-link whatsapp" href="https://whatsapp.com/channel/0029VbEm5GNHAdNQQ8QEXb2f" target="_blank" rel="noreferrer"><Icon name="whatsapp" size={21} /> WhatsApp Channel</a>
            <a className="social-link telegram" href="https://t.me/dollafetch" target="_blank" rel="noreferrer"><Icon name="telegram" size={21} /> Telegram Channel</a>
          </div>
          <section className="section">
            <h2>USD to KES Converter</h2>
            <p className="muted">Convert US Dollars into Kenyan Shillings using a live reference rate.</p>
            <div className="field">
              <label>Amount in USD ($)</label>
              <input type="number" min="0" step="0.01" value={usd} onChange={e => setUsd(e.target.value)} placeholder="Enter USD amount" />
            </div>
            {rateLoading ? <p className="muted">Loading exchange rate...</p> : rateError ? <p className="notice">{rateError}</p> : <>
              <div className="rowline"><span>Exchange rate</span><b>1 USD = {rate?.toFixed(2)} KES</b></div>
              <div className="notice"><b>Estimated conversion</b><h2>KES {kes?.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2></div>
            </>}
          </section>
        </>}

        {screen === "Activation" && <>
          <div className="pagehead"><h1>{activationStatus === "active" ? "Account Active" : "Activate Account"}</h1><button className="back" onClick={() => openScreen("Home")}>Back</button></div>
          <section className="section">
            {activationStatus === "active" ? <>
              <div className="activation-banner"><div className="activation-rocket">✓</div><div><h2>Account activated</h2><p>Your account has been approved by the administrator.</p></div></div>
              <div className="notice">You do not need to submit another activation payment.</div>
            </> : <>
              <div className="activation-banner"><div className="activation-rocket">🚀</div><div><h2>Activate your account</h2><p>Submit your $0.76 app KES 99 activation payment details for  verification.</p></div></div>
              ="button"
      <h2>Pay with M-PESA</h2>

<p className="muted">
  Enter your Safaricom M-PESA number. We will send a secure payment prompt directly to your phone.
</p>

<div className="field">
  <label>M-PESA phone number</label>
  <input
    type="tel"
    value={phone}
    onChange={e => setPhone(e.target.value)}
    placeholder="+254712345678"
    inputMode="tel"
  />
</div>


  
<div className="notice">
  Payment must be verified  before account activation.
  Confirm Details and amount before sending.
</div>

{(message || copied) && (
  <div className="message">{message || copied}</div>
)}

<div className="notice" style={{ marginTop: 18 }}>
  <h3>Step 2: Verify your payment</h3>
  <p>After paying, copy the M-PESA confirmation code from your SMS and paste it below.</p>

  <input
    type="text"
    value={receiptCode}
    onChange={e => setReceiptCode(e.target.value.toUpperCase())}
    placeholder="Enter M-PESA code"
    autoCapitalize="characters"
    disabled={!stkPromptSent || verifyingReceipt}
  />

  <button
    className="primary"
    style={{
      marginTop: 12,
      opacity: !stkPromptSent || !receiptCode.trim() || verifyingReceipt ? 0.45 : 1,
      cursor: !stkPromptSent || !receiptCode.trim() || verifyingReceipt ? "not-allowed" : "pointer"
    }}
    disabled={!stkPromptSent || !receiptCode.trim() || verifyingReceipt}
    onClick={verifyActivationReceipt}
  >
    {verifyingReceipt ? "Checking payment..." : "Verify M-PESA code"}
  </button>

  {!stkPromptSent && (
    <p className="muted">
      Complete Step 1 first. This button becomes available after the payment prompt is sent.
    </p>
  )}
</div>
              
<button className="primary" disabled={busy} onClick={submitActivation}>
  {busy ? "Submitting..." : "Submit payment details"}
</button>
            </>}
          </section>
        </>}
{screen === "Wallet" && <>
  <div style={{
    padding:"8px 0 18px",
    display:"flex",
    justifyContent:"space-between",
    alignItems:"center"
  }}>
    <div>
      <p style={{fontSize:11,fontWeight:900,letterSpacing:2,color:"#a78bfa",margin:0}}>
        GIGNEST ACCOUNT
      </p>
      <h1 style={{fontSize:27,fontWeight:900,margin:"7px 0"}}>
        My Wallet
      </h1>
      <p className="muted" style={{fontSize:12,margin:0}}>
        Your earnings and available funds
      </p>
    </div>
    <div style={{
      width:48,height:48,borderRadius:16,
      background:"#54218b",color:"#fff",
      display:"flex",alignItems:"center",justifyContent:"center"
    }}>
      <Icon name="wallet" size={25}/>
    </div>
  </div>

  <section style={{
    background:"linear-gradient(145deg,#1b0b30,#35145f 55%,#702bd1)",
    color:"#fff",
    borderRadius:25,
    padding:"25px 21px",
    boxShadow:"0 14px 35px rgba(55,20,100,.28)",
    border:"1px solid #7545a5",
    position:"relative",
    overflow:"hidden"
  }}>
    <p style={{fontSize:11,letterSpacing:1.8,opacity:.8,fontWeight:900,margin:0}}>
      EST. TOTAL VALUE
    </p>

    <div style={{fontSize:39,fontWeight:900,marginTop:13}}>
      ${walletBalance.toFixed(2)}
      <span style={{fontSize:13,color:"#e9d5ff"}}> USD</span>
    </div>

    <div style={{
      marginTop:24,
      paddingTop:17,
      borderTop:"1px solid #ffffff35",
      display:"flex",
      justifyContent:"space-between",
      alignItems:"center"
    }}>
      <div>
        <p style={{fontSize:11,opacity:.75,margin:0,letterSpacing:1}}>
          AVAILABLE BALANCE
        </p>
        <strong style={{fontSize:22}}>
          ${walletBalance.toFixed(2)}
        </strong>
      </div>
      <div style={{
        background:"#ffffff20",
        padding:12,
        borderRadius:15
      }}>
        <Icon name="wallet" size={27}/>
      </div>
    </div>

    <button
      className="primary"
      style={{
        width:"100%",
        marginTop:23,
        padding:16,
        borderRadius:14,
        background:"#fff",
        color:"#54218b",
        fontWeight:900,
        fontSize:14
      }}
      onClick={() => openScreen("Withdraw")}
    >
      WITHDRAW FUNDS →
    </button>
  </section>

  <section style={{
    marginTop:20,
    padding:19,
    borderRadius:20,
    background:"linear-gradient(145deg,#211039,#35145f)",
    border:"1px solid #7545a5",
    color:"#fff"
  }}>
    <div style={{display:"flex",alignItems:"center",gap:12}}>
      <div style={{
        width:42,height:42,borderRadius:13,
        background:"#ffffff20",
        display:"flex",alignItems:"center",justifyContent:"center"
      }}>
        <Icon name="shield-check" size={22}/>
      </div>
      <div>
        <strong style={{fontSize:14}}>Your wallet is protected</strong>
        <p style={{fontSize:11,color:"#d8b4fe",margin:"4px 0 0"}}>
          Your available balance is shown in USD.
        </p>
      </div>
    </div>
  </section>

  <section style={{
    marginTop:20,
    padding:19,
    borderRadius:20,
    background:"#211039",
    border:"1px solid #7545a5",
    color:"#fff"
  }}>
    <h3 style={{margin:"0 0 5px",fontSize:17}}>
      Withdrawal Activity
    </h3>
    <p style={{fontSize:11,color:"#d8b4fe",margin:"0 0 16px"}}>
      Your latest withdrawal records
    </p>

    {withdrawalActivityLoading ? (
      <p style={{fontSize:12,color:"#d8b4fe"}}>Loading activity...</p>
    ) : withdrawalActivity.length === 0 ? (
      <p style={{fontSize:12,color:"#d8b4fe"}}>
        No withdrawal activity yet.
      </p>
    ) : (
      <div style={{display:"grid",gap:12}}>
        {withdrawalActivity.map((item) => (
          <div key={item.id} style={{
            padding:13,
            borderRadius:14,
            background:"#ffffff12",
            border:"1px solid #ffffff20"
          }}>
            <div style={{
              display:"flex",
              justifyContent:"space-between",
              gap:8
            }}>
              <strong style={{fontSize:14}}>Withdrawal</strong>
              <strong style={{
                fontSize:11,
                color:item.status === "approved"
                  ? "#86efac"
                  : item.status === "rejected"
                    ? "#fca5a5"
                    : "#fcd34d"
              }}>
                {String(item.status).toUpperCase()}
              </strong>
            </div>

            <div style={{fontSize:19,fontWeight:900,marginTop:9}}>
              ${Number(item.amount).toFixed(2)} USD
            </div>

            <p style={{fontSize:11,color:"#d8b4fe",margin:"6px 0"}}>
              Method: {item.method}
            </p>

            <p style={{fontSize:10,color:"#bda6d8",margin:0}}>
              {new Date(item.created_at).toLocaleString()}
            </p>

            <p style={{fontSize:9,color:"#a78bfa",margin:"6px 0 0"}}>
              Reference: {item.id}
            </p>
          </div>
        ))}
      </div>
    )}
  </section>
    </>}
{screen === "Withdraw" && (withdrawalCountdown > 0 ? (
  <section style={{
    background: "#ffffff",
    color: "#111111",
    borderRadius: "20px",
    padding: "40px 22px",
    textAlign: "center",
    marginTop: "20px"
  }}>
    <div style={{
      fontSize: "75px",
      fontWeight: 900,
      color: "#6d28d9"
    }}>
      {withdrawalCountdown}
    </div>
    <h2>Processing your request...</h2>
    <p>Your withdrawal request was submitted successfully.</p>
    <p>Status withdrawal approved check your wallet</p>
  </section>
) : withdrawalSuccess ? (
    <section style={{
      background: "#ffffff",
      color: "#111111",
      borderRadius: "20px",
      padding: "35px 22px",
      textAlign: "center",
      marginTop: "20px",
      boxShadow: "0 8px 25px rgba(0,0,0,0.08)"
    }}>
      
      <div style={{
        width: "115px",
        height: "115px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        margin: "0 auto 22px"
      }}>
        <svg viewBox="0 0 100 100" width="115" height="115">
          <path
            d="M50 4 L91 19 V45 C91 68 74 87 50 97 C26 87 9 68 9 45 V19 Z"
            fill="#16a34a"
          />
          <path
            d="M23 49 L34 60 L51 41"
            fill="none"
            stroke="#ffffff"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M45 58 L56 69 L77 46"
            fill="none"
            stroke="#ffffff"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      

      <h2 style={{
        color: "#111111",
        fontSize: "24px",
        fontWeight: 800,
        marginBottom: "12px"
      }}>
        Withdrawal Successful 🎉
      </h2>

      
        <div style={{
  background: "#f8fafc",
  borderRadius: "14px",
  padding: "18px",
  marginTop: "18px",
  color: "#111"
}}>
  <div style={{ fontWeight: 800, fontSize: "25px" }}>
  ${completedWithdrawalAmount.toFixed(2)} USD
</div>

<p style={{ fontWeight: 700, marginTop: "12px" }}>
        {withdrawMethod === "PayPal"
      ? "PayPal email:"
      : withdrawMethod === "Spenda"
        ? "Spenda USDT TRC20 address:"
        : withdrawMethod === "Crypto"
          ? "Crypto wallet:"
          : withdrawMethod === "Binance"
            ? "Binance Pay ID / UID:"
            : "M-PESA number:"}
</p>

<p style={{ fontSize: "18px", color: "#6d28d9", fontWeight: 800 }}>
  {completedWithdrawalPhone}
</p>

{withdrawMethod === "M-PESA" && (
  <p style={{
    color: "#15803d",
    fontSize: "21px",
    fontWeight: 800,
    marginTop: "8px"
  }}>
    KES {completedWithdrawalKES.toLocaleString("en-KE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}
  </p>
)}
  

    <div style={{ fontSize: "13px", marginTop: "15px" }}>
    <div style={{
  marginTop: "18px",
  padding: "12px",
  background: "#f1f5f9",
  borderRadius: "10px"
}}>
  <p style={{ fontSize: "13px", fontWeight: 800, margin: 0 }}>
    Withdrawal Date & Time
  </p>
  <p style={{ fontSize: "14px", marginTop: "6px", color: "#32105d", fontWeight: 700 }}>
    {completedWithdrawalAt
      ? completedWithdrawalAt.toLocaleString("en-KE", {
          timeZone: "Africa/Nairobi",
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true
        }) + " EAT"
      : ""}
  </p>
</div>
    Transaction ID
      </div>

      <div style={{
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px"
  }}>
    <strong style={{ fontSize: "13px", wordBreak: "break-all" }}>
      {withdrawalTransactionId}
    </strong>

    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(withdrawalTransactionId)}
      style={{
        background: "#dc2626",
        color: "#fff",
        border: "none",
        borderRadius: "8px",
        padding: "10px"
      }}
    >
      📋 Copy
    </button>
  </div>
</div>

      <p style={{
        color: "#111111",
        fontWeight: 700,
        marginTop: "18px"
      }}>
        Status: Your wallet has been credited.Thankyou!
      </p>

      <p style={{
        color: "#333333",
        fontSize: "14px",
        marginTop: "12px",
        lineHeight: 1.6
      }}>
        Your withdrawal request has been received. your wallet will be credited.
      </p>

      <button
        className="primary"
        style={{ marginTop: "25px" }}
        onClick={() => {
          setWithdrawalSuccess(false);
          openScreen("Home");
        }}
      >
        Back to Dashboard
      </button>
    </section>
  ) : (
    <>
      <div className="pagehead">
        <h1>Withdraw</h1>
        <button className="back" onClick={() => openScreen("Home")}>Back</button>
      </div>

      <section className="section">
        <h2>Withdraw funds</h2>
        <p className="muted">
          Available balance: ${walletBalance.toFixed(2)}
        </p>
<div className="notice">
  {isAdminWithdrawalAccount
    ? "Admin account: minimum withdrawal requirements are waived."
    : "Minimum withdrawal amount: $30 USD."}
</div>
        <div className="field">
          <label>Amount (USD)</label>
          <input
            type="number"
            min={isAdminWithdrawalAccount ? "0.01" : "30"}
            value={withdrawAmount}
            onChange={e => setWithdrawAmount(e.target.value)}
            placeholder="Enter withdrawal amount"
          />
        </div>

        <div className="field">
          <label>Withdrawal method</label>
          <select
            value={withdrawMethod}
            onChange={e => setWithdrawMethod(e.target.value)}
          >
            <option value="M-PESA">M-PESA — Available</option>
            <option value="PayPal">PayPal — Available</option>
            <option value="Crypto">Crypto — Available</option>
            <option value="Binance">Binance — Available</option>
            <option value="Spenda">Spenda USDT (TRC20)</option>
          </select>
        </div>

        {withdrawMethod === "PayPal" ? (
          <div className="field">
            <img src="https://cdn.simpleicons.org/paypal/003087" alt="PayPal" style={{ width: "110px", height: "40px", objectFit: "contain" }} />
            <label>PayPal email address</label>
            <input type="email" value={withdrawPaypalEmail} onChange={e => setWithdrawPaypalEmail(e.target.value)} placeholder="Enter your PayPal email" />
          </div>
          ) : withdrawMethod === "Spenda" ? (
          <div className="field">
            <div
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "10px 18px",
    marginBottom: "12px",
    fontSize: "25px",
    fontWeight: 800,
    letterSpacing: "-1px",
    color: "#202b3a"
  }}
>
  spenda
</div>
            <label>Spenda USDT receiving address (TRON/TRC20)</label>
            <input
              value={withdrawSpendaAddress}
              onChange={e => setWithdrawSpendaAddress(e.target.value.trim())}
              placeholder="Enter your Spenda TRON wallet address"
            />
            <small>Use your TRON (TRC20) receiving address only.</small>
          </div>
        ) : withdrawMethod === "Crypto" ? (
          <div className="field">
            <label>Crypto network</label>
            <select value={withdrawCryptoNetwork} onChange={e => setWithdrawCryptoNetwork(e.target.value)}>
              <option>USDT TRC20</option>
              <option>USDT ERC20</option>
              <option>USDT BEP20</option>
              <option>Bitcoin (BTC)</option>
              <option>Ethereum (ETH)</option>
              <option>Solana (SOL)</option>
            </select>
            <label>Wallet address</label>
            <input value={withdrawCryptoAddress} onChange={e => setWithdrawCryptoAddress(e.target.value)} placeholder="Enter your wallet address" />
          </div>
        ) : withdrawMethod === "Binance" ? (
          <div className="field">
            <label>Binance Pay ID or Binance UID</label>
            <input value={withdrawBinanceId} onChange={e => setWithdrawBinanceId(e.target.value)} placeholder="Enter your Binance Pay ID / UID" />
          </div>
        ) : (
       <div className="field">
  <img
    src="https://commons.wikimedia.org/wiki/Special:FilePath/M-PESA.png"
    alt="M-PESA"
    style={{ width: "110px", height: "40px", objectFit: "contain" }}
  />
  <label>M-PESA phone number</label>
  <input value={withdrawPhone} onChange={e => setWithdrawPhone(e.target.value)} placeholder="+254712345678" inputMode="tel" />
</div>
        )}
            

        <div className="notice">
          Submit your withdrawal for instant payments.
        </div>

        {message && (
          <div className="message">{message}</div>
        )}

        <button
          className="primary"
          disabled={busy}
          onClick={submitWithdrawal}
        >
          {busy ? "Submitting..." : "Request Withdrawal"}
        </button>
      </section>
    </>
          ))}
        
{screen === "Earnings" && !proxyOnlyMode && <>
  <div className="pagehead">
    <h1>Earnings</h1>
  </div>

  <section className="section">
    <h2>Your earnings</h2>
    <p className="muted">
      Complete available tasks and eligible offers to earn rewards.
    </p>

    <div className="rowline">
      <span>Available wallet balance</span>
      <b>${walletBalance.toFixed(2)}</b>
    </div>

    <div style={{
      marginTop: 22,
      padding: 20,
      borderRadius: 18,
      background: "linear-gradient(135deg,#310052,#7200a8)",
      color: "#fff"
    }}>
      <div style={{ fontSize: 38, textAlign: "center" }}>💰</div>

      <h2 style={{ textAlign: "center", color: "#fff" }}>
        Earn with Offerwall
      </h2>

      <p style={{ textAlign: "center", color: "#ead8ff" }}>
        Discover tasks and offers. Complete eligible activities proxy and confirm your location to earn
        GigNest rewards.
      </p>

      <button
        className="primary"
        style={{
          width: "100%",
          marginTop: 12,
          background: "#f5d36b",
          color: "#321044",
          fontWeight: 900
        }}
        disabled={offerwallLoading || activationStatus !== "active"}
        onClick={openOfferwall}
      >
        {offerwallLoading
          ? "Opening earning tasks..."
          : activationStatus === "active"
          ? "START EARNING →"
          : "ACTIVATE ACCOUNT TO EARN"}
      </button>

      {offerwallError && (
        <p style={{ color: "#ffd1d1", marginTop: 12 }}>
          {offerwallError}
        </p>
      )}
    </div>

    <p className="muted" style={{ marginTop: 15 }}>
      Rewards are credited after the offer provider confirms completion.
    </p>

  <div style={{
    padding:"22px 18px",
    borderRadius:22,
    background:"linear-gradient(135deg,#211039,#54218b,#762bd1)",
    color:"#fff",
    marginBottom:20,
    boxShadow:"0 12px 28px rgba(35,12,65,.2)"
  }}>
    <p style={{fontSize:11,fontWeight:900,letterSpacing:2,color:"#d8b4fe"}}>
      GIGNEST MEMBERSHIP
    </p>
    <h1 style={{fontSize:27,fontWeight:900,margin:"8px 0"}}>
      Proxy Plans
    </h1>
    <p style={{fontSize:13,color:"#eee2fa",lineHeight:1.6}}>
      Choose your access plan and unlock eligible earning opportunities.
    </p>
    <div style={{
      display:"flex",
      justifyContent:"space-between",
      marginTop:18,
      paddingTop:15,
      borderTop:"1px solid #ffffff35"
    }}>
      <span style={{fontSize:12,color:"#e9d5ff"}}>Available plans</span>
      <strong style={{fontSize:13}}>6 Plans</strong>
    </div>
  </div>

  {proxyOnlyMode && (
    <div style={{
      background:"linear-gradient(135deg,#32105d,#6d28d9)",
      color:"#fff",
      padding:20,
      borderRadius:18,
      marginBottom:18
    }}>
      <p style={{fontSize:12,opacity:.85}}>AVAILABLE USD BALANCE</p>
      <h1 style={{fontSize:34,margin:"8px 0 16px"}}>
        ${walletBalance.toFixed(2)}
      </h1>
      <button
        className="primary"
        style={{width:"100%",background:"#fff",color:"#32105d"}}
        onClick={()=>openScreen("Withdraw")}
      >
        <Icon name="wallet" size={18}/> WITHDRAW
      </button>
    </div>
  )}

  <section className="section">
    <div style={{
      padding:20,
      borderRadius:20,
      background:"linear-gradient(145deg,#211039,#35145f)",
      border:"1px solid #7545a5",
      color:"#fff",
      marginBottom:20
    }}>
      <h3 style={{color:"#fff",marginTop:0}}>🌍 Your Location</h3>
      <p style={{fontSize:13,color:"#e9d5ff"}}>
        Select the country you are paying from. Local currency prices are estimates.
      </p>
      <select
        defaultValue="Kenya (+254) · KES"
        style={{
          width:"100%",
          padding:14,
          borderRadius:12,
          border:"1px solid #a78bfa",
          background:"#fff",
          color:"#211039",
          fontWeight:700
        }}
      >
        <option>Kenya (+254) · KES</option>
        <option>Nigeria (+234) · NGN</option>
        <option>United States · USD</option>
        <option>United Kingdom · GBP</option>
        <option>Canada · CAD</option>
        <option>Australia · AUD</option>
        <option>New Zealand · NZD</option>
        <option>India · INR</option>
        <option>Pakistan · PKR</option>
        <option>United Arab Emirates · AED</option>
        <option>Saudi Arabia · SAR</option>
        <option>Qatar · QAR</option>
        <option>Germany · EUR</option>
        <option>France · EUR</option>
        <option>Netherlands · EUR</option>
        <option>Spain · EUR</option>
        <option>Italy · EUR</option>
        <option>Turkey · TRY</option>
        <option>China · CNY</option>
        <option>Japan · JPY</option>
        <option>Singapore · SGD</option>
        <option>Malaysia · MYR</option>
        <option>Brazil · BRL</option>
        <option>Other country · USD</option>
      </select>
      <button
        type="button"
        onClick={()=>setProxyMessage("Invalid location. Please select your current country.")}
        style={{
          width:"100%",
          marginTop:12,
          padding:14,
          borderRadius:12,
          border:"1px solid #a78bfa",
          background:"#fff",
          color:"#54218b",
          fontWeight:900
        }}
      >
        🇺🇸 USA / 🇳🇿 New Zealand — CONTINUE WITH FREE PLAN
      </button>
    </div>

    {proxyOnlyLoaded && !proxyOnlyMode && (
      <div style={{padding:18,borderRadius:16,background:"#310052",color:"#fff",marginBottom:18}}>
        <h2 style={{color:"#fff"}}>Partner Tasks</h2>
        <p>Explore partner surveys and earning opportunities.</p>
        <button className="primary" onClick={openOfferwall} disabled={offerwallLoading || activationStatus!=="active"}>
          {offerwallLoading?"Opening...":"VIEW PARTNER TASKS →"}
        </button>
        {offerwallError && <p>{offerwallError}</p>}
      </div>
    )}

      <select defaultValue="Kenya (+254) · KES" style={{width:"100%",padding:14,borderRadius:12,border:"1px solid #ddd",background:"#fff"}}>
  <option>Kenya (+254) · KES</option>
        <option>Nigeria (+234) · NGN</option>
  <option>United States · USD</option>
  <option>United Kingdom · GBP</option>
  <option>Canada · CAD</option>
  <option>Australia · AUD</option>
  <option>New Zealand · NZD</option>
  <option>India · INR</option>
  <option>Pakistan · PKR</option>
  <option>United Arab Emirates · AED</option>
  <option>Saudi Arabia · SAR</option>
  <option>Qatar · QAR</option>
  <option>Germany · EUR</option>
  <option>France · EUR</option>
  <option>Netherlands · EUR</option>
  <option>Spain · EUR</option>
  <option>Italy · EUR</option>
  <option>Turkey · TRY</option>
  <option>China · CNY</option>
  <option>Japan · JPY</option>
  <option>Singapore · SGD</option>
  <option>Malaysia · MYR</option>
  <option>Brazil · BRL</option>
  <option>Other country · USD</option>
</select>
<button
  type="button"
  onClick={()=>setProxyMessage("Invalid location. Please select your current country.")}
  style={{width:"100%",marginTop:12,padding:14,borderRadius:12,border:"1px solid #2349ad",background:"#eff6ff",color:"#2349ad",fontWeight:800}}
>
  🇺🇸 USA / 🇳🇿 New Zealand — CONTINUE WITH FREE PLAN
</button>
    </div>

    {proxyMessage && <div className="notice">{proxyMessage}</div>}
    {proxyLoading && <p>Checking active plans...</p>}


    <div style={{display:"grid",gap:16}}>
      {[
        {amount:0.76,code:"SRP",name:"Static Residential Proxy 1.0",description:"Residential proxy access for supported research and review tasks.",region:"Selected supported countries"},
        {amount:1,code:"DCP",name:"Data Center Proxy 1.2",description:"Data center proxy access for supported online tasks.",region:"Selected supported countries"},
        {amount:1.5,code:"RRP",name:"Residential Research Proxy",description:"Expanded access for eligible research and testing tasks.",region:"Selected supported countries"},
        {amount:2,code:"PRP",name:"Premium Research Proxy",description:"Premium access for eligible research and testing tasks.",region:"Selected supported countries"},
        {amount:5,code:"RCP",name:"Recommended Career Proxy",description:"Premium opportunities for Australia and New Zealand.",region:"Australia & New Zealand",recommended:true},
        {amount:7,code:"ELP",name:"Elite Opportunity Proxy",description:"Highest-value opportunities for Australia and New Zealand.",region:"Australia & New Zealand"}
      ].map((plan)=>(
        <div key={plan.amount} style={{
          padding:20,
          borderRadius:22,
          background:"linear-gradient(155deg,#211039,#35145f 65%,#492080)",
          border:"1px solid #7545a5",
          boxShadow:"0 12px 28px rgba(35,12,65,.22)",
          color:"#fff"
        }}>
          <span style={{
            padding:"7px 13px",
            borderRadius:20,
            background:"#ffffff20",
            color:"#e9d5ff",
            fontSize:11,
            fontWeight:900,
            letterSpacing:1
          }}>{plan.code} PROXY PLAN</span>

          {plan.recommended && (
            <div style={{marginTop:12}}>
              <span style={{
                padding:"6px 12px",
                borderRadius:20,
                background:"#dcfce7",
                color:"#166534",
                fontSize:11,
                fontWeight:900
              }}>★ RECOMMENDED</span>
            </div>
          )}

          <h3 style={{marginTop:15,color:"#fff"}}>{plan.name}</h3>

          <div style={{fontSize:38,fontWeight:900,marginTop:12}}>
            ${plan.amount.toFixed(2)}
            <span style={{fontSize:13,color:"#d8b4fe"}}> USD</span>
          </div>

          <p style={{fontSize:12,color:"#d8c7ed"}}>KES amount confirmed at checkout</p>
          <p style={{fontSize:13,color:"#eee2fa"}}>{plan.description}</p>
          <div style={{fontSize:12,color:"#d8b4fe"}}>🌐 {plan.region}</div>
          <div style={{marginTop:14,color:"#86efac",fontSize:12}}>✓ Access after verified payment</div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginTop:15}}>
            <button
              className="primary"
              style={{background:"#16834a"}}
              onClick={async()=>{
                setSelectedTaskPlan(plan.amount);
                setProxyTasks([]);
                setProxyTasksError("");
                setProxyTasksLoading(true);

                const {data,error}=await supabase
                  .from("survey_offers")
                  .select("id,title,description,survey_url,reward_amount,estimated_minutes,country,package_usd")
                  .eq("package_usd",plan.amount)
                  .eq("status","active")
                  .order("created_at",{ascending:false});

                if(error) setProxyTasksError(error.message);
                else setProxyTasks(plan.amount >= 5 ? (data||[]).filter(task => ["Australia","New Zealand"].includes(String(task.country).trim())) : (data||[]));

                setProxyTasksLoading(false);
              }}
            >
              VIEW TASKS
            </button>

            <button
              className="primary"
              style={{background:"#2349ad"}}
              disabled={proxyPasses.some(p=>Number(p.package_usd)===plan.amount)||proxyLoading||activationStatus!=="active"}
              onClick={()=>{
                setSelectedProxy(plan.amount);
                setProxyMessage("");
                setShowProxyReason(true);
              }}
            >
              {proxyPasses.some(p=>Number(p.package_usd)===plan.amount)?"PLAN ACTIVATED":"ACTIVATE THIS PROXY"}
            </button>
          </div>
        </div>
      ))}
    </div>

          </div>
        );
      })}
    </div>
{selectedTaskPlan !== null && (
  <div style={{
    marginTop:20,
    padding:18,
    borderRadius:16,
    background:"#fff",
    border:"1px solid #e2e8f0"
  }}>
    <h2>Available Tasks — ${selectedTaskPlan.toFixed(2)} Plan</h2>

    <button onClick={()=>setSelectedTaskPlan(null)}>
      CLOSE TASKS
    </button>

    {proxyTasksLoading && <p>Loading tasks...</p>}

    {proxyTasksError && <p style={{color:"red"}}>{proxyTasksError}</p>}

    {!proxyTasksLoading && proxyTasks.length===0 && (
      <p>No published tasks are available for this plan yet.</p>
    )}

    {proxyTasks.map(task=>{
      const unlocked=proxyPasses.some(
        p=>Number(p.package_usd)===selectedTaskPlan
      );

      return (
        <div key={task.id} style={{
          padding:14,
          marginTop:12,
          border:"1px solid #ddd",
          borderRadius:12
        }}>
          <h3>{task.title}</h3>
          <p>{task.description}</p>
          <p>Reward: ${Number(task.reward_amount).toFixed(2)}</p>
          <p>Estimated time: {task.estimated_minutes} minutes</p>

          <button
  className="primary"
  style={{width:"100%"}}
  onClick={() => {
    if (!unlocked) {
      setProxyMessage("Activate your Proxy to complete this task.");
      setSelectedProxy(selectedTaskPlan);
      return;
    }

    setSelectedProxyTask(task);
    setTaskProof("");
    setTaskSubmitMessage("");
  }}
>
  {unlocked ? "START TASK" : "ACTIVATE PLAN TO START"}
</button>
        </div>
      );
    })}
    </div>
)}
    </section>
        {selectedProxyTask && (
  <div style={{
    position:"fixed",
    inset:0,
    zIndex:10000,
    background:"rgba(0,0,0,.75)",
    display:"flex",
    alignItems:"center",
    justifyContent:"center",
    padding:16
  }}>
    <div style={{
      width:"100%",
      maxWidth:520,
      maxHeight:"90vh",
      overflowY:"auto",
      background:"#fff",
      color:"#111827",
      borderRadius:18,
      padding:20
    }}>
      <h2>{selectedProxyTask.title}</h2>
      <h2>{selectedProxyTask.title}</h2>

      <div style={{
        marginTop:12,
        padding:14,
        background:"#f0fdf4",
        border:"1px solid #bbf7d0",
        borderRadius:12
      }}>
        <h3 style={{marginTop:0,color:"#166534"}}>
          WHAT YOU MUST DO
        </h3>

        <p style={{
          whiteSpace:"pre-line",
          lineHeight:1.7,
          fontSize:14
        }}>
          {selectedProxyTask.description}
        </p>
      </div>

      <a
        href={selectedProxyTask.survey_url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display:"block",
          textAlign:"center",
          padding:14,
          marginTop:14,
          background:"#16834a",
          color:"#fff",
          borderRadius:10,
          fontWeight:900,
          textDecoration:"none"
        }}
      >
        OPEN TASK WEBSITE ↗
      </a>

      <p style={{fontSize:12,color:"#64748b"}}>
        Follow the instructions on the task website. Return here
        and submit your findings as proof.
      </p>

      <p>
        <strong>Reward:</strong> ${Number(selectedProxyTask.reward_amount).toFixed(2)}
      </p>

      <label style={{display:"block",fontWeight:700,marginTop:18}}>
        Submit your completed work and proof
      </label>

      <textarea
        value={taskProof}
        onChange={e=>setTaskProof(e.target.value)}
        placeholder="Enter your findings and evidence..."
        rows={6}
        style={{
          width:"100%",
          padding:12,
          marginTop:8,
          border:"1px solid #ddd",
          borderRadius:10
        }}
      />

      {taskSubmitMessage && (
        <p style={{marginTop:12}}>{taskSubmitMessage}</p>
      )}

      <button
        className="primary"
        style={{width:"100%",marginTop:15}}
        disabled={taskSubmitting || taskProof.trim().length<10}
        onClick={async()=>{
          setTaskSubmitting(true);
          setTaskSubmitMessage("");

          try {
            const {data,error}=await supabase.rpc("submit_gignest_task",{
              p_survey_id:selectedProxyTask.id,
              p_proof_details:taskProof.trim()
            });

            if(error) throw error;

            setTaskSubmitMessage("Task approved successfully. Reward credited.");

            const {data:balanceData,error:balanceError}=await supabase
              .from("member_wallets")
              .select("balance")
              .eq("user_id",user.id)
              .single();

            if(!balanceError && balanceData) {
              setWalletBalance(Number(balanceData.balance)||0);
            }

            setSelectedProxyTask(null);
            setTaskProof("");
                    } catch(error: any) {
            setTaskSubmitMessage(
              error?.message ||
              error?.details ||
              error?.hint ||
              "Submission failed. Please try again."
            );
          } finally {
            setTaskSubmitting(false);
          }
        }}
      >
        {taskSubmitting?"SUBMITTING...":"SUBMIT COMPLETED TASK"}
      </button>

      <button
        type="button"
        style={{width:"100%",marginTop:10}}
        onClick={()=>setSelectedProxyTask(null)}
      >
        CLOSE
      </button>
    </div>
  </div>
)}

    <p style={{fontSize:12,color:"#64748b",marginTop:16}}>
      Payment is for task access. Earnings are not guaranteed; rewards depend on eligible work being completed and approved.
    </p>
{selectedProxy!==null && showProxyReason && (
  <div style={{
    position:"fixed",
    inset:0,
    zIndex:10000,
    background:"rgba(0,0,0,.78)",
    display:"flex",
    alignItems:"center",
    justifyContent:"center",
    padding:18,
    overflowY:"auto"
  }}>
    <div style={{
      width:"100%",
      maxWidth:480,
      maxHeight:"90vh",
      overflowY:"auto",
      background:"#fff",
      color:"#111827",
      borderRadius:18,
      padding:22
    }}>
      <h2 style={{
        textAlign:"center",
        color:"#2349ad",
        marginTop:0
      }}>
        Why activate a proxy?
      </h2>

      <p style={{
        fontSize:14,
        lineHeight:1.8,
        color:"#475569",
        textAlign:"center"
      }}>
        At GigNest, we believe in transparency, honesty and fairness.
        Before making any payment, we want you to understand why
        proxy activation is required and what your payment covers.
      </p>

      <div style={{
        background:"#eff6ff",
        padding:14,
        borderRadius:12
      }}>
        <h4>Why is activation required?</h4>
        <p style={{fontSize:13,lineHeight:1.8}}>
          Activation gives you access to the proxy services and
          eligible tasks included in your selected GigNest plan.
          It is part of our platform's service-access requirements.
        </p>

        <h4>Our transparency promise</h4>
        <ul style={{fontSize:13,lineHeight:1.8,paddingLeft:20}}>
          <li>
            Your activation payment is made to GigNest for platform
            services, not as a personal payment to a staff member
            or agent.
          </li>
          <li>
            The payment supports platform operations and the
            provision of proxy services.
          </li>
          <li>
            Your selected plan and price are displayed before payment.
          </li>
          <li>
            You can review the payment details before confirming.
          </li>
          <li>
           Completed tasks are reviewed within 2–3 hours. Approved tasks
receive rewards, while tasks that are not approved receive no rewards.
          </li>
        </ul>

        <h4>What does activation provide?</h4>
        <p style={{fontSize:13,lineHeight:1.8}}>
          Access to the proxy features and eligible tasks included
          in your selected plan, subject to the plan's terms.
        </p>
      </div>

      <p style={{
        fontSize:12,
        color:"#b45309",
        lineHeight:1.7,
        marginTop:14
      }}>
        Get started today! Activate your proxy and unlock
access to GigNest tasks and opportunities. Your
next step starts here! 🚀
      </p>

      <button
        type="button"
        className="primary"
        style={{
          width:"100%",
          background:"#2349ad",
          marginTop:12
        }}
        onClick={()=>setShowProxyReason(false)}
      >
        CONTINUE TO PAYMENT
      </button>

      <button
        type="button"
        style={{width:"100%",marginTop:8}}
        onClick={()=>{
          setShowProxyReason(false);
          setSelectedProxy(null);
        }}
      >
        CANCEL
      </button>
    </div>
  </div>
)}
    {selectedProxy!==null && !showProxyReason && (
      <div onClick={()=>{if(!proxyBuying)setSelectedProxy(null);}} style={{position:"fixed",inset:0,zIndex:9999,background:"rgba(0,0,0,.75)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
        <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:560,background:"#fff",borderRadius:"22px 22px 0 0",padding:20,paddingBottom:30,color:"#111827"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <h3>Proxy checkout</h3>
            <button type="button" onClick={()=>{if(!proxyBuying)setSelectedProxy(null);}}>×</button>
          </div>
          
<p style={{textAlign:"center",color:"#64748b"}}>
  ${selectedProxy.toFixed(2)} USD
</p>

<div style={{
  display:"grid",
  gridTemplateColumns:"1fr 1fr",
  gap:8,
  background:"#f1f5f9",
  padding:5,
  borderRadius:12
}}>
  <button
    type="button"
    onClick={()=>{
      setProxyPaymentMethod("M-PESA");
      setProxyMessage("");
    }}
    style={{
      padding:12,
      borderRadius:9,
      border:0,
      background:proxyPaymentMethod==="M-PESA"?"#16834a":"transparent",
      color:proxyPaymentMethod==="M-PESA"?"#fff":"#333",
      fontWeight:800
    }}
  >
    M-PESA
  </button>

  <button
    type="button"
    onClick={()=>{
      setProxyPaymentMethod("BLUPAY");
      setProxyMessage("");
    }}
    style={{
      padding:12,
      borderRadius:9,
      border:0,
      background:proxyPaymentMethod==="BLUPAY"?"#2349ad":"transparent",
      color:proxyPaymentMethod==="BLUPAY"?"#fff":"#333",
      fontWeight:800
    }}
  >
    Crypto · BluPay
  </button>
  <button
  type="button"
  onClick={()=>{
    setProxyPaymentMethod("PAYPAL");
    setProxyMessage("");
  }}
  style={{
    padding:12,
    borderRadius:9,
    border:0,
    background:proxyPaymentMethod==="PAYPAL"?"#fff":"transparent",
    color:"#003087",
    fontWeight:800
  }}
>
  <img
    src="https://www.paypalobjects.com/paypal-ui/logos/svg/paypal-mark-color.svg"
    alt="PayPal"
    style={{
      width:25,
      height:20,
      objectFit:"contain",
      verticalAlign:"middle"
    }}
  />
  PayPal
</button>
  <button
  type="button"
  onClick={()=>{
    setProxyPaymentMethod("SPENDA");
    setProxyMessage("");
  }}
  style={{
    padding:12,
    borderRadius:9,
    border:0,
    background:proxyPaymentMethod==="SPENDA"?"#16a085":"transparent",
    color:proxyPaymentMethod==="SPENDA"?"#fff":"#333",
    fontWeight:800
  }}
>
  Spenda · USDT
</button>
</div>
{proxyPaymentMethod==="M-PESA" ? (
  <>
    <label style={{display:"block",marginTop:20,marginBottom:8}}>
      M-Pesa number
    </label>

    <div style={{display:"flex",gap:8}}>
      <span style={{padding:13,border:"1px solid #ddd",borderRadius:10}}>
        +254
      </span>
      <input
        value={proxyPhone}
        onChange={e=>setProxyPhone(e.target.value)}
        placeholder="07XXXXXXXX"
        inputMode="tel"
        style={{flex:1,minWidth:0,padding:13,border:"1px solid #ddd",borderRadius:10}}
      />
    </div>

    <p style={{fontSize:12,color:"#64748b"}}>
      Enter your M-Pesa PIN only on your phone. Never share it.
    </p>

    <button
      className="primary"
      type="button"
      disabled={proxyBuying||!proxyPhone.trim()}
      style={{width:"100%",background:"#16834a"}}
      onClick={async()=>{
        setProxyBuying(true);
        setProxyMessage("");

        try{
          const {data:sessionData}=await supabase.auth.getSession();
          const token=sessionData.session?.access_token;

          if(!token) throw new Error("Please log in again.");

          const response=await fetch("/api/lipawin/stkpush",{
            method:"POST",
            headers:{
              "Content-Type":"application/json",
              Authorization:`Bearer ${token}`
            },
            body:JSON.stringify({
              purpose:"task_access",
              package_usd:selectedProxy,
              phone:proxyPhone
            })
          });

          const result=await response.json().catch(()=>({}));

          if(!response.ok||!result.success){
            throw new Error(result.error||result.message||"M-PESA request failed.");
          }

          setProxyMessage(
            `STK request accepted. Amount: KES ${result.amount}. Check your phone for the M-PESA prompt.`
          );
                  }catch(error){
          setProxyMessage(
            error instanceof Error?error.message:"Payment request failed."
          );
        }finally{
          setProxyBuying(false);
        }
      }}
    >
      {proxyBuying?"SENDING PROMPT...":"PAY WITH M-PESA"}
    </button>
        {proxyMessage && (
      <div style={{
        marginTop:12,
        padding:12,
        borderRadius:10,
        background:"#fee2e2",
        color:"#991b1b",
        fontSize:13,
        overflowWrap:"anywhere"
      }}>
        {proxyMessage}
      </div>
    )}
  </>
) : proxyPaymentMethod==="BLUPAY" ? (
  <>
    <div style={{
      marginTop:20,
      padding:15,
      background:"#f1f5f9",
      borderRadius:12,
      textAlign:"center"
    }}>
      <img
        src="https://blupay.me/favicon.ico"
        alt="BluPay"
        style={{width:42,height:42,objectFit:"contain"}}
      />
      <h3>Pay securely with Crypto</h3>
      <p style={{fontSize:13,color:"#64748b"}}>
  Select your country and follow the instructions to pay using cryptocurrency.
</p>

<div style={{marginTop:16,textAlign:"left"}}>
  <label style={{display:"block",fontWeight:700,marginBottom:8}}>
    Where are you paying from?
  </label>

  <select
    value={blupayCountry}
    onChange={(e)=>setBlupayCountry(e.target.value)}
    style={{width:"100%",padding:12,borderRadius:8,border:"1px solid #cbd5e1",background:"#fff"}}
  >
    <option value="">Select your country</option>
    <option value="Kenya">🇰🇪 Kenya</option>
<option value="Nigeria">🇳🇬 Nigeria</option>
<option value="Tanzania">🇹🇿 Tanzania</option>
<option value="Uganda">🇺🇬 Uganda</option>
<option value="Ghana">🇬🇭 Ghana</option>
<option value="South Africa">🇿🇦 South Africa</option>
<option value="Rwanda">🇷🇼 Rwanda</option>
<option value="Zambia">🇿🇲 Zambia</option>
<option value="United States">🇺🇸 United States</option>
<option value="United Kingdom">🇬🇧 United Kingdom</option>
<option value="Canada">🇨🇦 Canada</option>
<option value="Australia">🇦🇺 Australia</option>
<option value="New Zealand">🇳🇿 New Zealand</option>
<option value="India">🇮🇳 India</option>
<option value="Pakistan">🇵🇰 Pakistan</option>
<option value="United Arab Emirates">🇦🇪 UAE</option>
<option value="Saudi Arabia">🇸🇦 Saudi Arabia</option>
<option value="Qatar">🇶🇦 Qatar</option>
<option value="Germany">🇩🇪 Germany</option>
<option value="France">🇫🇷 France</option>
<option value="Netherlands">🇳🇱 Netherlands</option>
<option value="Spain">🇪🇸 Spain</option>
<option value="Italy">🇮🇹 Italy</option>
<option value="Turkey">🇹🇷 Turkey</option>
<option value="China">🇨🇳 China</option>
<option value="Japan">🇯🇵 Japan</option>
<option value="Singapore">🇸🇬 Singapore</option>
<option value="Malaysia">🇲🇾 Malaysia</option>
<option value="Brazil">🇧🇷 Brazil</option>
  </select>

  {blupayCountry && (
    <div style={{marginTop:14,padding:13,background:"#fff",borderRadius:10}}>
      <h4>Getting cryptocurrency in {blupayCountry}</h4>
      <p style={{fontSize:13,color:"#475569"}}>
        Use an exchange or wallet that supports the cryptocurrency and network shown on your BluPay invoice.
      </p>

      <p style={{fontSize:13}}>
        {blupayCountry==="Nigeria"
          ? "Example: Quidax or Binance."
          : blupayCountry==="South Africa"
          ? "Example: Luno or Binance."
          : "Example: Binance or Trust Wallet."}
      </p>

      <h4>Blockchain network examples</h4>
      <ul style={{fontSize:13,paddingLeft:20,lineHeight:1.8}}>
        <li>TRON — TRC20</li>
        <li>Ethereum — ERC20</li>
        <li>BNB Smart Chain — BEP20</li>
        <li>Bitcoin — BTC</li>
        <li>Solana — SOL</li>
      </ul>

      <p style={{fontSize:12,color:"#b45309"}}>
        Only use a cryptocurrency and network actually offered on your BluPay invoice.
      </p>

      <h4>How to complete your payment</h4>
      <ol style={{fontSize:13,paddingLeft:20,lineHeight:1.8}}>
        <li>Select your GigNest proxy package.</li>
        <li>Tap CONTINUE TO BLUPAY to create your payment invoice.</li>
        <li>On BluPay, check the payment amount.</li>
        <li>Select an available cryptocurrency and check its network.</li>
        <li>Copy the payment address displayed by BluPay.</li>
        <li>Open your wallet or exchange and choose Send or Withdraw.</li>
        <li>Select the same cryptocurrency and exact same network.</li>
        <li>Paste the BluPay payment address and enter the required amount.</li>
        <li>Check the address, network, amount and transaction fee.</li>
        <li>Confirm the transfer and return to GigNest.</li>
        <li>Wait for payment confirmation and automatic proxy activation.</li>
      </ol>

      <p style={{fontSize:12,color:"#b91c1c"}}>
        IMPORTANT: Copy the payment address from BluPay, not your own wallet address. Never use a different network. Never share your wallet password or recovery phrase.
      </p>
    </div>
  )}
</div>

      {proxyMessage && (
        <div style={{
          marginTop:12,
          padding:12,
          borderRadius:10,
          background:"#fee2e2",
          color:"#991b1b",
          fontSize:13,
          overflowWrap:"anywhere"
        }}>
          {proxyMessage}
        </div>
      )}

      <button
        className="primary"
        type="button"
        disabled={proxyBuying || !blupayCountry}
        style={{width:"100%",background:"#2349ad",marginTop:15}}
        onClick={async () => {
          setProxyBuying(true);
          setProxyMessage("");

          try {
            const {data:sessionData,error:sessionError} =
              await supabase.auth.getSession();

            if(sessionError) throw sessionError;

            const token=sessionData.session?.access_token;
            if(!token) throw new Error("Please log in again.");

            const response=await fetch("/api/blupay/invoice",{
              method:"POST",
              headers:{
                "Content-Type":"application/json",
                Authorization:`Bearer ${token}`
              },
              body:JSON.stringify({package_usd:selectedProxy}),
              signal:AbortSignal.timeout(30000)
            });

            const result=await response.json().catch(()=>({}));

            if(!response.ok||!result.success){
              throw new Error(
                result.error||`Invoice creation failed (HTTP ${response.status}).`
              );
            }

            if(
              typeof result.paymentUrl!=="string"||
              !result.paymentUrl.startsWith("https://")
            ){
              throw new Error("BluPay did not return a valid checkout URL.");
            }

            window.location.assign(result.paymentUrl);
          } catch(error) {
            setProxyMessage(
              error instanceof Error
                ? error.message
                : "BluPay checkout could not be opened."
            );
            setProxyBuying(false);
          }
        }}
      >
        {proxyBuying?"CREATING PAYMENT...":"CONTINUE TO BLUPAY"}
      </button>
    </div>
  </>
) : proxyPaymentMethod==="SPENDA" ? (
    <div style={{marginTop:20,padding:16,background:"#f1f5f9",borderRadius:12}}>
    <h3>Pay with Spenda USDT</h3>
    <p style={{fontSize:13,color:"#475569"}}>
      Send exactly ${selectedProxy?.toFixed(2)} USDT using the TRON (TRC20) network.
    </p>

    <p style={{fontSize:12,fontWeight:700}}>GigNest receiving address</p>
    <div style={{padding:12,background:"#fff",borderRadius:8,overflowWrap:"anywhere"}}>
      TFugFLXaV7vfkYSxqqDrGsGcVZUr26jpjy
    </div>

    <button
      type="button"
      onClick={()=>navigator.clipboard.writeText("TFugFLXaV7vfkYSxqqDrGsGcVZUr26jpjy")}
      style={{marginTop:8,padding:10,width:"100%"}}
    >
      Copy wallet address
    </button>

    <p style={{fontSize:12,color:"#b45309"}}>
      Select TRON/TRC20 in Spenda. Do not send Ethereum or ERC20 USDT to this address.
    </p>

    <label style={{display:"block",marginTop:14,marginBottom:7}}>
      Transaction hash
    </label>
    <input
      value={spendaTxHash}
      onChange={e=>setSpendaTxHash(e.target.value.trim())}
      placeholder="Paste your transaction hash"
      style={{width:"100%",padding:13,border:"1px solid #cbd5e1",borderRadius:9}}
    />

    <button
      className="primary"
      type="button"
      disabled={proxyBuying||spendaTxHash.length!==64}
      style={{width:"100%",marginTop:14,background:"#16a085"}}
      onClick={async()=>{
        setProxyBuying(true);
        setProxyMessage("");

        try{
          const {data:sessionData}=await supabase.auth.getSession();
          const token=sessionData.session?.access_token;

          if(!token) throw new Error("Please log in again.");

          const response=await fetch("/api/crypto-proxy/verify",{
            method:"POST",
            headers:{
              "Content-Type":"application/json",
              Authorization:`Bearer ${token}`
            },
            body:JSON.stringify({
              network:"TRC20",
              tx_hash:spendaTxHash,
              package_usd:selectedProxy
            })
          });

          const result=await response.json();

          if(!response.ok||!result.success){
            throw new Error(result.error||"USDT payment verification failed.");
          }

          const passesResponse=await fetch("/api/task-access/passes",{
            headers:{Authorization:`Bearer ${token}`},
            cache:"no-store"
          });

          const passesResult=await passesResponse.json();

          if(passesResponse.ok){
            setProxyPasses(passesResult.passes||[]);
          }

          setSpendaTxHash("");
          setProxyMessage("USDT payment verified! Your proxy plan is activated.");
        }catch(error){
          setProxyMessage(
            error instanceof Error?error.message:"Payment verification failed."
          );
        }finally{
          setProxyBuying(false);
        }
      }}
    >
      {proxyBuying?"VERIFYING PAYMENT...":"VERIFY USDT & ACTIVATE PLAN"}
    </button>

    {proxyMessage && (
      <p style={{marginTop:12,fontSize:13,overflowWrap:"anywhere"}}>
        {proxyMessage}
      </p>
    )}
  </div>
) : (
  <>
    <div style={{
      marginTop:20,
      padding:15,
      background:"#f1f5f9",
      borderRadius:12,
      textAlign:"center"
    }}>
      <img
        src="https://www.paypalobjects.com/paypal-ui/logos/svg/paypal-wordmark-color.svg"
        alt="PayPal"
        style={{width:140,height:45,objectFit:"contain"}}
      />

      <h3>Pay securely with PayPal</h3>

      <p style={{fontSize:13,color:"#64748b"}}>
        You will be redirected to PayPal to approve your USD payment.
      </p>

      {proxyMessage && (
        <div style={{
          marginTop:12,
          padding:12,
          borderRadius:10,
          background:"#fee2e2",
          color:"#991b1b",
          fontSize:13
        }}>
          {proxyMessage}
        </div>
      )}

      <button
        className="primary"
        type="button"
        disabled={proxyBuying}
        style={{width:"100%",background:"#003087",marginTop:15}}
        onClick={async()=>{
          setProxyBuying(true);
          setProxyMessage("");

          try {
            const {data:sessionData,error:sessionError} =
              await supabase.auth.getSession();

            if(sessionError) throw sessionError;

            const token=sessionData.session?.access_token;
            if(!token) throw new Error("Please log in again.");

            const response=await fetch("/api/paypal/create-order",{
              method:"POST",
              headers:{
                "Content-Type":"application/json",
                Authorization:`Bearer ${token}`
              },
              body:JSON.stringify({package_usd:selectedProxy})
            });

            const result=await response.json().catch(()=>({}));

            if(!response.ok||!result.success){
              throw new Error(result.error||"Could not create PayPal order.");
            }

            if(
              typeof result.approvalUrl!=="string"||
              !result.approvalUrl.startsWith("https://")
            ){
              throw new Error("PayPal did not return a valid approval link.");
            }

            window.location.assign(result.approvalUrl);
          } catch(error) {
            setProxyMessage(
              error instanceof Error?error.message:"PayPal checkout failed."
            );
            setProxyBuying(false);
          }
        }}
      >
        {proxyBuying?"OPENING PAYPAL...":"CONTINUE TO PAYPAL"}
      </button>
    </div>
  </>
)}
        </div>
      </div>
      )}
  </>}
        {screen === "Settings" && <>
  <div className="pagehead"><h1>Settings</h1></div>
          <div style={{ marginTop: 18, textAlign: "center" }}>
  <h3>Gignest Code</h3>
  <p>Scan this code to open your personal invitation link.</p>

  <img
    src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(referralLink)}`}
    alt="GigNest referral QR code"
    style={{
      width: 220,
      height: 220,
      maxWidth: "100%",
      background: "white",
      padding: 10,
      borderRadius: 14
    }}
  />

  <p>Can't scan? Open GigNest directly on this device.</p>

  <button
    className="copy-action"
    type="button"
    onClick={() => window.location.href = referralLink}
  >
    Open GigNest
  </button>
</div>
  <section className="section">
    <h2>Member profile</h2>
    <div className="rowline">
      <span>Name</span><b>{memberName}</b>
    </div>
    <div className="rowline">
      <span>Email</span><b>{user?.email || "—"}</b>
    </div>
    <div className="rowline">
      <span>Account status</span>
      <b>
        {activationStatus === "active"
          ? "Activated"
          : activationStatus === "pending"
          ? "Pending"
          : activationStatus === "rejected"
          ? "Rejected"
          : activationStatus === "unknown"
          ? "Status unavailable"
          : "Not activated"}
      </b>
    </div>
    <button
      className="primary"
      style={{ marginTop: 18 }}
      onClick={logout}
    >
      <Icon name="logout" size={18} /> Log out
    </button>
  </section>
</>}

      

<nav className="bottom">
  <button
    className={screen === "Browse Tasks" ? "active" : ""}
    onClick={() => openScreen("Browse Tasks")}
  >
    <Icon name="list" size={22} />
    Proxy Plans
  </button>

  <button
    className={screen === "Home" ? "active" : ""}
    onClick={() => openScreen("Home")}
  >
    <Icon name="chart" size={22} />
    Home
  </button>

  <button
    className={screen === "Wallet" || screen === "Withdraw" ? "active" : ""}
onClick={() => openScreen("Wallet")}
  >
    <Icon name="wallet" size={22} />
    Wallet
  </button>
</nav>
      
      </div>
      <ActivationChat memberName={memberName} />
    </main>
  );
}
