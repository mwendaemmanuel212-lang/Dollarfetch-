"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

const AVATAR_SRC =
  "data:image/jpeg;base64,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";

type Message = {
  role: "user" | "assistant";
  content: string;
  time?: string;
  ts?: number;
};

const STORAGE_KEY = "gignest-ai-chat-history";

const emojis = [
  "😀", "😂", "🥰", "😍", "😊", "😎", "👍", "👏", "🙏", "❤️", "🔥", "🎉",
  "💯", "🤝", "💰", "💵", "🚀", "✅",
];

const WELCOME =
  "Hello! 👋 Welcome to GigNest AI. I'm your GigNest assistant. I can help you with Proxy Plans, Proxy Tasks, activation, payments, Wallet, withdrawals, referrals and Scratch & Win. What would you like help with today?";

const clock = (d = new Date()) =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const stamp = (role: Message["role"], content: string): Message => ({
  role,
  content,
  time: clock(),
  ts: Date.now(),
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
        setMessages([stamp("assistant", WELCOME)]);
      }
    } catch {
      setMessages([stamp("assistant", WELCOME)]);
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
        body: JSON.stringify({ messages: updated }),
      });

      const raw = await response.text();
      let result: { reply?: string; error?: string };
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
      setMessages((prev) => [...prev, stamp("assistant", reply)]);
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
        "Hello! 👋 Welcome back to GigNest AI. How can I help you today?"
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
          <img className="gn-av" src={AVATAR_SRC} alt="GigNest AI" />
        </button>

        <div className="gn-title">
          <h1>GigNest AI</h1>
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
            🔒 Your messages stay in this chat. GigNest AI can only help with
            GigNest topics.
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
