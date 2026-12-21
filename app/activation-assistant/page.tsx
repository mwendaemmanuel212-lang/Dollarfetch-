
"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const WOMEN = [1, 5, 9, 12, 16, 20, 24, 28, 32, 36, 40, 44];
const MEN = [2, 6, 10, 13, 17, 21, 25, 29, 33, 37, 41, 45];

const WOMEN_NAMES = [
  "Melissa", "Grace", "Aisha", "Faith", "Lydia", "Sharon",
  "Naomi", "Brenda", "Diana", "Angela", "Ruth", "Joy"
];

const MEN_NAMES = [
  "Daniel", "Brian", "Kevin", "Samuel", "David", "Michael",
  "Peter", "James", "Eric", "Victor", "Joseph", "Mark"
];

function getDailyAssistant() {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [year, month, day] = date.split("-").map(Number);
  const dayNumber = Math.floor(
    Date.UTC(year, month - 1, day) / 86400000
  );

  const isWoman = dayNumber % 2 === 0;
  const index = Math.floor(dayNumber / 2) % WOMEN.length;

  return {
    name: (isWoman ? WOMEN_NAMES : MEN_NAMES)[index],
    avatar:
      "https://randomuser.me/api/portraits/" +
      (isWoman ? "women" : "men") +
      "/" +
      (isWoman ? WOMEN : MEN)[index] +
      ".jpg",
  };
}


type Message = {
  role: "user" | "assistant";
  content: string;
  time?: string;
  ts?: number;
  tutorial?: boolean;
};

function ProxyTutorial() {
  const steps = [
    {
      title: "1. Open Proxy Plans",
      detail: "Open Proxy Plans from your GigNest dashboard.",
      screen: "PROXY PLANS",
      items: ["SRP 1.0 — $0.76", "DCP 1.2 — $1.00", "RRP — $1.50", "PRP — $2.00", "RCP — $5.00", "ELP — $7.00"],
    },
    {
      title: "2. Select your plan",
      detail: "Choose the plan you want and check its price.",
      screen: "SELECT YOUR PLAN",
      items: ["Review plan details", "Check country eligibility", "Tap ACTIVATE THIS PROXY"],
    },
    {
      title: "3. Review checkout",
      detail: "Confirm the plan and amount before continuing.",
      screen: "PROXY CHECKOUT",
      items: ["Selected plan", "Exact USD amount", "CONTINUE TO PAYMENT"],
    },
    {
      title: "4. Choose payment",
      detail: "Select a payment method displayed in your checkout.",
      screen: "PAYMENT METHOD",
      items: ["M-PESA", "BluPay", "PayPal", "Spenda · USDT"],
    },
    {
      title: "5. Follow payment instructions",
      detail: "Follow the instructions shown for your chosen method. For Spenda, verify the amount, address and TRON (TRC20) network in your own checkout.",
      screen: "PAYMENT INSTRUCTIONS",
      items: ["Check the exact amount", "Check the receiving details", "Submit the requested reference or transaction hash"],
    },
    {
      title: "6. Verify activation",
      detail: "Wait for GigNest to verify payment and confirm that your Proxy Plan is active.",
      screen: "ACTIVATION STATUS",
      items: ["Payment verification", "Plan status confirmation"],
    },
  ];

  return (
    <div style={{ width: "min(100%, 340px)", margin: "10px 0 20px", display: "grid", gap: 12 }}>
      <div style={{ padding: 12, borderRadius: 10, background: "#142b35" }}>
        <strong style={{ display: "block", color: "#53bdeb", fontSize: 11 }}>
          GIGNEST VISUAL WALKTHROUGH
        </strong>
        <strong style={{ display: "block", marginTop: 5, fontSize: 15 }}>
          How to activate a Proxy Plan
        </strong>
        <small style={{ display: "block", marginTop: 5, color: "#bdcbd1", lineHeight: 1.4 }}>
          Illustrated demonstrations based on the GigNest plan and checkout flow. These are not actual app screenshots.
        </small>
      </div>

      {steps.map((step, index) => (
        <div key={step.screen} style={{ overflow: "hidden", borderRadius: 10, background: "#18262d", border: "1px solid #34454d" }}>
          <div style={{ padding: 12, background: "#f7f8fa", color: "#18232b" }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#6935b5", fontSize: 11, fontWeight: 800 }}>
              <span>GigNest</span>
              <span>{step.screen}</span>
            </div>
            <div style={{ height: 1, background: "#e0e4e8", margin: "9px 0" }} />
            {step.items.map((item) => (
              <div key={item} style={{ padding: "9px 8px", marginTop: 5, border: "1px solid #e1e5e9", borderRadius: 6, background: "#fff", fontSize: 11, fontWeight: 650 }}>
                {item}
              </div>
            ))}
            {index === 3 && (
              <div style={{ marginTop: 8, color: "#75551b", fontSize: 10 }}>
                Only use payment methods shown in your own checkout.
              </div>
            )}
          </div>
          <div style={{ padding: 11 }}>
            <strong style={{ fontSize: 12 }}>{step.title}</strong>
            <p style={{ marginTop: 5, fontSize: 11, lineHeight: 1.5, color: "#c4d0d5" }}>{step.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}


const STORAGE_KEY = "gignest-ai-chat-history";

const emojis = [
  "😀", "😂", "🥰", "😍", "😊", "😎", "👍", "👏", "🙏", "❤️", "🔥", "🎉",
  "💯", "🤝", "💰", "💵", "🚀", "✅",
];

const getWelcome = (name: string) =>
  `Hello! 👋 I'm ${name}, your GigNest assistant for today. I can help you with Proxy Plans, Proxy Tasks, activation, payments, Wallet, withdrawals, referrals and Scratch & Win. What would you like help with today?`;

const clock = (d = new Date()) =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const stamp = (
  role: Message["role"],
  content: string,
  tutorial = false
): Message => ({
  role,
  content,
  time: clock(),
  ts: Date.now(),
  ...(tutorial ? { tutorial: true } : {}),
});

function dayLabel(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const CSS = `
.gn-root{position:fixed;top:0;right:0;bottom:0;left:0;z-index:200;display:flex;flex-direction:column;width:100%;height:100dvh;overflow:hidden;background:#0b141a;color:#e9edef;-webkit-text-size-adjust:100%}
.gn-root,.gn-root *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Color Emoji","Apple Color Emoji",sans-serif}
.gn-root button{background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.gn-root textarea,.gn-root input{font:inherit;color:inherit;background:transparent;border:0;outline:0;margin:0;padding:0;border-radius:0}
.gn-root h1,.gn-root p{margin:0}
.gn-hd{position:relative;z-index:30;display:flex;align-items:center;gap:4px;flex-shrink:0;height:60px;padding:0 4px;background:#202c33}
.gn-back{display:flex;align-items:center;height:40px;padding:0 4px;border-radius:20px}
.gn-back:active,.gn-ib:active{background:rgba(255,255,255,.1)}
.gn-root .gn-av{display:block;width:40px;height:40px;flex:0 0 40px;border-radius:50%;object-fit:cover;background:#00a884}
.gn-title{flex:1;min-width:0;margin-left:8px}
.gn-title h1{font-size:16px;font-weight:500;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gn-title p{font-size:13px;line-height:1.25;color:#8696a0}
.gn-ib{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%}
.gn-overlay{position:fixed;top:0;right:0;bottom:0;left:0;z-index:40}
.gn-menu{position:absolute;right:8px;top:52px;z-index:50;width:208px;padding:8px 0;border-radius:6px;background:#233138;box-shadow:0 8px 24px rgba(0,0,0,.5)}
.gn-menu button{display:block;width:100%;padding:12px 20px;text-align:left;font-size:15px}
.gn-menu button:active{background:rgba(255,255,255,.1)}
.gn-search{z-index:20;display:flex;align-items:center;gap:8px;flex-shrink:0;padding:4px 12px 12px;background:#202c33}
.gn-sbox{display:flex;align-items:center;gap:8px;flex:1;height:40px;padding:0 16px;border-radius:20px;background:#2a3942}
.gn-sbox input{flex:1;min-width:0;font-size:15px}
.gn-sbox input::placeholder,.gn-ta::placeholder{color:#8696a0}
.gn-chat{position:relative;display:flex;flex-direction:column;flex:1;min-height:0;overflow-y:auto;padding:12px 6% 8px;background-color:#0b141a;background-image:radial-gradient(circle at 18% 22%,rgba(255,255,255,.045) 1.2px,transparent 1.6px),radial-gradient(circle at 72% 64%,rgba(255,255,255,.035) 1.2px,transparent 1.6px),radial-gradient(circle at 46% 88%,rgba(255,255,255,.03) 1px,transparent 1.4px);background-size:44px 44px,58px 58px,70px 70px}
.gn-notice{align-self:center;max-width:86%;margin-bottom:12px;padding:8px 12px;border-radius:8px;background:#182229;color:#ffd279;font-size:12.5px;line-height:1.4;text-align:center}
.gn-date{align-self:center;margin:8px 0;padding:4px 12px;border-radius:8px;background:#182229;color:#8696a0;font-size:12.5px}
.gn-row{display:flex;width:100%}
.gn-bub{position:relative;min-width:72px;max-width:85%;padding:6px 9px;border-radius:8px;box-shadow:0 1px 0.5px rgba(11,20,26,.35)}
.gn-in{background:#202c33}
.gn-out{background:#005c4b}
.gn-txt{white-space:pre-wrap;word-break:break-word;font-size:14.2px;line-height:19px}
.gn-meta{position:absolute;right:8px;bottom:4px;display:flex;align-items:center;gap:3px;font-size:11px;line-height:1;color:rgba(255,255,255,.6)}
.gn-tail{position:absolute;top:0}
.gn-mark{background:rgba(255,210,121,.85);color:#000;border-radius:2px}
.gn-empty{margin-top:40px;text-align:center;font-size:14px;color:#8696a0}
.gn-dots{display:inline-flex;gap:4px}
.gn-dot{width:7px;height:7px;border-radius:50%;background:#8696a0;animation:gnb 1s infinite}
@keyframes gnb{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-4px)}}
.gn-down{position:absolute;right:16px;bottom:84px;z-index:30;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#202c33;box-shadow:0 2px 8px rgba(0,0,0,.5)}
.gn-emo{flex-shrink:0;padding:12px;background:#202c33}
.gn-emo-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}
.gn-emo-grid button{height:44px;border-radius:8px;font-size:24px}
.gn-emo-grid button:active{background:rgba(255,255,255,.1)}
.gn-root .gn-foot{display:flex!important;flex-direction:row!important;align-items:flex-end!important;justify-content:flex-start!important;gap:6px;flex:0 0 auto;width:100%!important;max-width:none!important;margin:0!important;padding:6px 6px max(8px,env(safe-area-inset-bottom))!important;background:#0b141a;position:static!important}
.gn-root .gn-pill{display:flex!important;align-items:flex-end;flex:1 1 0%!important;width:auto!important;min-width:0;min-height:46px;padding:0 4px;border-radius:24px;background:#2a3942}
.gn-root .gn-emoji-btn{display:flex;align-items:center;justify-content:center;flex:0 0 36px;width:36px;height:36px;margin-bottom:5px}
.gn-root .gn-ta{display:block!important;flex:1 1 0%!important;width:100%!important;min-width:0;height:44px;min-height:44px;max-height:112px;padding:11px 4px!important;resize:none;font-size:16px!important;line-height:22px!important;color:#e9edef;overflow-y:auto}
.gn-root .gn-send{display:flex;align-items:center;justify-content:center;flex:0 0 46px!important;width:46px!important;height:46px!important;border-radius:50%;background:#00a884;color:#fff;transition:transform .12s}
.gn-root .gn-send:active{transform:scale(.9)}
.gn-root .gn-send:disabled{opacity:.6}
`;

const TAIL_PATH = "M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z";

function Tail({ out }: { out: boolean }) {
  return (
    <svg
      className="gn-tail"
      viewBox="0 0 8 13"
      width="8"
      height="13"
      style={out ? { right: -8 } : { left: -8, transform: "scaleX(-1)" }}
      aria-hidden
    >
      <path d={TAIL_PATH} fill={out ? "#005c4b" : "#202c33"} />
    </svg>
  );
}

function DoubleTick() {
  return (
    <svg viewBox="0 0 16 11" width="16" height="11" aria-label="Read">
      <path
        d="M11.07.65 10.5.2a.4.4 0 0 0-.55.07L5.4 6.2 3.2 4.5a.4.4 0 0 0-.55.07l-.45.6a.4.4 0 0 0 .07.55l2.9 2.2c.17.13.4.1.54-.06L11.14 1.2a.4.4 0 0 0-.07-.55z"
        fill="#53bdeb"
      />
      <path
        d="M15.07.65 14.5.2a.4.4 0 0 0-.55.07L9.4 6.2l-.6-.45-.7.9 1.2.9c.17.13.4.1.54-.06L15.14 1.2a.4.4 0 0 0-.07-.55z"
        fill="#53bdeb"
      />
    </svg>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${safe})`, "ig"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} className="gn-mark">
            {p}
          </mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        )
      )}
    </>
  );
}

export default function ActivationAssistantPage() {
  const [message, setMessage] = useState("");
  const [dailyAssistant, setDailyAssistant] = useState(getDailyAssistant);

  useEffect(() => {
    const updateAssistant = () => {
      setDailyAssistant(getDailyAssistant());
    };

    updateAssistant();

    const interval = window.setInterval(updateAssistant, 60000);
    return () => window.clearInterval(interval);
  }, []);

  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed) && parsed.length > 0) {
        setMessages(parsed);
      } else {
        setMessages([stamp("assistant", getWelcome(dailyAssistant.name))]);
      }
    } catch {
      setMessages([stamp("assistant", getWelcome(dailyAssistant.name))]);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages, hydrated]);

  useEffect(() => {
    if (atBottom) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, atBottom]);

  async function sendMessage() {
    const text = message.trim();
    if (!text || loading) return;

    const updated: Message[] = [...messages, stamp("user", text)];
    setMessages(updated);
    setMessage("");
    setShowEmojis(false);
    setLoading(true);
    setAtBottom(true);
    if (inputRef.current) inputRef.current.style.height = "44px";

    try {
      const sessionResult = await supabase.auth.getSession();
      if (sessionResult.error) throw new Error(sessionResult.error.message);

      const token = sessionResult.data.session?.access_token;
      if (!token) throw new Error("Please log in again to use GigNest AI.");

      const response = await fetch("/api/activation-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
  messages: updated,
  assistantName: dailyAssistant.name,
}),
      });

      const raw = await response.text();
      let result: { reply?: string; error?: string; tutorial?: boolean };
      try {
        result = JSON.parse(raw);
      } catch {
        throw new Error(
          `Server returned an invalid response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error || `GigNest AI error (HTTP ${response.status}).`
        );
      }
      if (!result.reply || typeof result.reply !== "string") {
        throw new Error("GigNest AI returned an empty reply.");
      }

      const reply = result.reply;
setMessages((prev) => [
  ...prev,
  stamp("assistant", reply, result.tutorial === true),
]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        stamp(
          "assistant",
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again."
        ),
      ]);
    } finally {
      setLoading(false);
    }
  }

  function clearChat() {
    if (!window.confirm("Clear your GigNest AI conversation?")) return;
    setMessages([
      stamp(
        "assistant",
        getWelcome(dailyAssistant.name)
      ),
    ]);
    setShowMenu(false);
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages
      .map((m, i) => ({ ...m, i }))
      .filter((m) => !q || m.content.toLowerCase().includes(q));
  }, [messages, search]);

  const hasText = message.trim().length > 0;

  return (
    <main className="gn-root">
      <style>{CSS}</style>

      <header className="gn-hd">
        <button
          className="gn-back"
          onClick={() => (window.location.href = "/dashboard")}
          aria-label="Back"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#e9edef" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 8 12l7 7" />
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="gn-av"
            src={dailyAssistant.avatar}
            alt={dailyAssistant.name}
          />
        </button>

        <div className="gn-title">
          <h1>{dailyAssistant.name}</h1>
          <p>{loading ? "typing…" : "online"}</p>
        </div>

        <button
          className="gn-ib"
          onClick={() => {
            setShowSearch((s) => !s);
            setShowMenu(false);
            setSearch("");
          }}
          aria-label="Search messages"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#e9edef" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
        </button>

        <button
          className="gn-ib"
          onClick={() => {
            setShowMenu((s) => !s);
            setShowSearch(false);
          }}
          aria-label="Menu"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="#e9edef">
            <circle cx="12" cy="5" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="12" cy="19" r="1.8" />
          </svg>
        </button>

        {showMenu && (
          <>
            <div className="gn-overlay" onClick={() => setShowMenu(false)} />
            <div className="gn-menu">
              <button
                onClick={() => {
                  setShowMenu(false);
                  setShowSearch(true);
                }}
              >
                Search
              </button>
              <button onClick={clearChat}>Clear chat</button>
            </div>
          </>
        )}
      </header>

      {showSearch && (
        <div className="gn-search">
          <div className="gn-sbox">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
            />
            {search && (
              <span style={{ fontSize: 12, color: "#8696a0" }}>
                {visible.length}
              </span>
            )}
          </div>
          <button
            style={{ color: "#00a884", fontSize: 15, padding: "0 4px" }}
            onClick={() => {
              setShowSearch(false);
              setSearch("");
            }}
          >
            Cancel
          </button>
        </div>
      )}

      <section
        className="gn-chat"
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
        }}
      >
        {!search && (
          <div className="gn-notice">
        🔒 You're chatting with {dailyAssistant.name}, your GigNest assistant. I can help with GigNest topics.
          </div>
        )}

        {visible.map((m, idx) => {
          const prev = visible[idx - 1];
          const out = m.role === "user";
          const showDate =
            !!m.ts &&
            (!prev?.ts ||
              new Date(prev.ts).toDateString() !==
                new Date(m.ts).toDateString());
          const first = !prev || prev.role !== m.role || showDate;

          return (
            <Fragment key={m.i}>
              {showDate && m.ts && (
                <div className="gn-date">{dayLabel(m.ts)}</div>
              )}

              <div
                className="gn-row"
                style={{
                  justifyContent: out ? "flex-end" : "flex-start",
                  marginTop: first ? 8 : 2,
                }}
              >
                <div
                  className={"gn-bub " + (out ? "gn-out" : "gn-in")}
                  style={{
                    borderTopRightRadius: out && first ? 0 : 8,
                    borderTopLeftRadius: !out && first ? 0 : 8,
                  }}
                >
                  {first && <Tail out={out} />}

                  <p className="gn-txt">
                    <Highlight text={m.content} query={search} />
                    <span
                      aria-hidden
                      style={{
                        display: "inline-block",
                        width: out ? 74 : 52,
                        height: 1,
                      }}
                    />
                  </p>
{m.tutorial && !search && <ProxyTutorial />}
                  <span className="gn-meta">
                    {m.time}
                    {out && <DoubleTick />}
                  </span>
                </div>
              </div>
            </Fragment>
          );
        })}

        {visible.length === 0 && search && (
          <p className="gn-empty">No results found for “{search}”</p>
        )}

        {loading && (
          <div className="gn-row" style={{ marginTop: 8 }}>
            <div
              className="gn-bub gn-in"
              style={{ borderTopLeftRadius: 0, padding: "12px 16px" }}
            >
              <Tail out={false} />
              <span className="gn-dots">
                <span className="gn-dot" />
                <span className="gn-dot" style={{ animationDelay: "120ms" }} />
                <span className="gn-dot" style={{ animationDelay: "240ms" }} />
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </section>

      {!atBottom && (
        <button
          className="gn-down"
          aria-label="Scroll to latest"
          onClick={() => {
            setAtBottom(true);
            bottomRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#8696a0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}

      {showEmojis && (
        <div className="gn-emo">
          <div className="gn-emo-grid">
            {emojis.map((e) => (
              <button
                key={e}
                onClick={() => {
                  setMessage((p) => p + e);
                  inputRef.current?.focus();
                }}
              >
                {e}
              </button>
            
            ))}
            
          </div>
        </div>
      )}

      <div className="gn-foot">
        <div className="gn-pill">
          <button
            type="button"
            className="gn-emoji-btn"
            onClick={() => setShowEmojis((s) => !s)}
            aria-label="Emoji"
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#8696a0" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8" />
              <circle cx="9" cy="10" r="1" fill="#8696a0" stroke="none" />
              <circle cx="15" cy="10" r="1" fill="#8696a0" stroke="none" />
            </svg>
          </button>

          <textarea
            ref={inputRef}
            className="gn-ta"
            value={message}
            rows={1}
            placeholder="Message"
            onFocus={() => setShowEmojis(false)}
            onChange={(e) => {
              setMessage(e.target.value);
              const el = inputRef.current;
              if (el) {
                el.style.height = "44px";
                el.style.height = Math.min(el.scrollHeight, 112) + "px";
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />
        </div>

        <button
          type="button"
          className="gn-send"
          onClick={() => hasText && sendMessage()}
          disabled={loading}
          aria-label={hasText ? "Send" : "Voice message"}
        >
          {hasText ? (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15zm6-3.5a1 1 0 0 0-2 0 4 4 0 0 1-8 0 1 1 0 0 0-2 0 6 6 0 0 0 5 5.9V20H9.5a1 1 0 0 0 0 2h5a1 1 0 0 0 0-2H13v-2.6a6 6 0 0 0 5-5.9z" />
            </svg>
          )}
        </button>
      </div>
    </main>
  );
}
