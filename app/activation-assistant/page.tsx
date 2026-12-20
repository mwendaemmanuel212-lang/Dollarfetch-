"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type Message = {
  role: "user" | "assistant";
  content: string;
  time?: string;
  ts?: number;
};

const STORAGE_KEY = "gignest-ai-chat-history";

const C = {
  bg: "#0b141a",
  header: "#202c33",
  incoming: "#202c33",
  outgoing: "#005c4b",
  input: "#2a3942",
  green: "#00a884",
  tick: "#53bdeb",
  chip: "#182229",
  muted: "#8696a0",
  text: "#e9edef",
  notice: "#ffd279",
};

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

function Tail({ out }: { out: boolean }) {
  return (
    <svg
      viewBox="0 0 8 13"
      width="8"
      height="13"
      className="absolute top-0"
      style={{
        [out ? "right" : "left"]: "-8px",
        transform: out ? undefined : "scaleX(-1)",
      }}
      aria-hidden
    >
      <path
        d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"
        fill={out ? C.outgoing : C.incoming}
      />
    </svg>
  );
}

function DoubleTick() {
  return (
    <svg viewBox="0 0 16 11" width="16" height="11" aria-label="Read">
      <path
        d="M11.07.65 10.5.2a.4.4 0 0 0-.55.07L5.4 6.2 3.2 4.5a.4.4 0 0 0-.55.07l-.45.6a.4.4 0 0 0 .07.55l2.9 2.2c.17.13.4.1.54-.06L11.14 1.2a.4.4 0 0 0-.07-.55z"
        fill={C.tick}
      />
      <path
        d="M15.07.65 14.5.2a.4.4 0 0 0-.55.07L9.4 6.2l-.6-.45-.7.9 1.2.9c.17.13.4.1.54-.06L15.14 1.2a.4.4 0 0 0-.07-.55z"
        fill={C.tick}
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
          <mark key={i} className="rounded-sm bg-[#ffd279]/80 text-black">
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
  const scrollRef = useRef<HTMLElement>(null);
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
    const welcome = stamp(
      "assistant",
      "Hello! 👋 Welcome back to GigNest AI. How can I help you today?"
    );
    setMessages([welcome]);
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
    <main
      className="fixed inset-0 z-[200] flex h-[100dvh] w-full flex-col overflow-hidden"
      style={{ backgroundColor: C.bg, color: C.text }}
    >
      <header
        className="relative z-30 flex h-[60px] shrink-0 items-center gap-1 pl-1 pr-1"
        style={{ backgroundColor: C.header }}
      >
        <button
          onClick={() => (window.location.href = "/dashboard")}
          className="flex h-10 items-center gap-0.5 rounded-full pl-1 pr-1 active:bg-white/10"
          aria-label="Back"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke={C.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 8 12l7 7" />
          </svg>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00a884] text-lg font-bold text-white">
            G
          </span>
        </button>

        <div className="ml-2 min-w-0 flex-1">
          <h1 className="truncate text-[16px] font-medium leading-tight">
            GigNest AI
          </h1>
          <p className="truncate text-[13px] leading-tight" style={{ color: C.muted }}>
            {loading ? "typing…" : "online"}
          </p>
        </div>

        <button
          onClick={() => {
            setShowSearch((s) => !s);
            setShowMenu(false);
            setSearch("");
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full active:bg-white/10"
          aria-label="Search messages"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={C.text} strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
        </button>

        <button
          onClick={() => {
            setShowMenu((s) => !s);
            setShowSearch(false);
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full active:bg-white/10"
          aria-label="Menu"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill={C.text}>
            <circle cx="12" cy="5" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="12" cy="19" r="1.8" />
          </svg>
        </button>

        {showMenu && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
            <div
              className="absolute right-2 top-[52px] z-50 w-52 overflow-hidden rounded-md py-2 shadow-2xl"
              style={{ backgroundColor: "#233138" }}
            >
              <button
                onClick={() => {
                  setShowMenu(false);
                  setShowSearch(true);
                }}
                className="w-full px-5 py-3 text-left text-[15px] active:bg-white/10"
              >
                Search
              </button>
              <button
                onClick={clearChat}
                className="w-full px-5 py-3 text-left text-[15px] active:bg-white/10"
              >
                Clear chat
              </button>
            </div>
          </>
        )}
      </header>

      {showSearch && (
        <div
          className="z-20 flex shrink-0 items-center gap-2 px-3 pb-3 pt-1"
          style={{ backgroundColor: C.header }}
        >
          <div
            className="flex h-10 flex-1 items-center gap-2 rounded-full px-4"
            style={{ backgroundColor: C.input }}
          >
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#8696a0]"
            />
            {search && (
              <span className="text-xs" style={{ color: C.muted }}>
                {visible.length}
              </span>
            )}
          </div>
          <button
            onClick={() => {
              setShowSearch(false);
              setSearch("");
            }}
            className="px-1 text-[15px]"
            style={{ color: C.green }}
          >
            Cancel
          </button>
        </div>
      )}

      <section
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
        }}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-[6%] pb-2 pt-3 sm:px-[8%]"
        style={{
          backgroundColor: C.bg,
          backgroundImage:
            "radial-gradient(circle at 18% 22%, rgba(255,255,255,.045) 1.2px, transparent 1.6px), radial-gradient(circle at 72% 64%, rgba(255,255,255,.035) 1.2px, transparent 1.6px), radial-gradient(circle at 46% 88%, rgba(255,255,255,.03) 1px, transparent 1.4px)",
          backgroundSize: "44px 44px, 58px 58px, 70px 70px",
        }}
      >
        {!search && (
          <div
            className="mx-auto mb-3 max-w-[86%] rounded-lg px-3 py-2 text-center text-[12.5px] leading-snug shadow"
            style={{ backgroundColor: C.chip, color: C.notice }}
          >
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
              new Date(prev.ts).toDateString() !== new Date(m.ts).toDateString());
          const firstInGroup = !prev || prev.role !== m.role || showDate;

          return (
            <Fragment key={m.i}>
              {showDate && m.ts && (
                <div className="my-2 flex justify-center">
                  <span
                    className="rounded-lg px-3 py-1 text-[12.5px] shadow"
                    style={{ backgroundColor: C.chip, color: C.muted }}
                  >
                    {dayLabel(m.ts)}
                  </span>
                </div>
              )}

              <div
                className="flex w-full"
                style={{
                  justifyContent: out ? "flex-end" : "flex-start",
                  marginTop: firstInGroup ? 8 : 2,
                }}
              >
                <div
                  className="relative min-w-[72px] max-w-[85%] px-[9px] pb-[6px] pt-[6px] shadow-[0_1px_0.5px_rgba(11,20,26,.35)]"
                  style={{
                    backgroundColor: out ? C.outgoing : C.incoming,
                    borderRadius: 8,
                    borderTopRightRadius: out && firstInGroup ? 0 : 8,
                    borderTopLeftRadius: !out && firstInGroup ? 0 : 8,
                  }}
                >
                  {firstInGroup && <Tail out={out} />}

                  <p className="whitespace-pre-wrap break-words text-[14.2px] leading-[19px]">
                    <Highlight text={m.content} query={search} />
                    <span
                      aria-hidden
                      className="inline-block"
                      style={{ width: out ? 74 : 52, height: 1 }}
                    />
                  </p>

                  <span
                    className="absolute bottom-[4px] right-[8px] flex items-center gap-[3px] text-[11px] leading-none"
                    style={{ color: "rgba(255,255,255,.6)" }}
                  >
                    {m.time}
                    {out && <DoubleTick />}
                  </span>
                </div>
              </div>
            </Fragment>
          );
        })}

        {visible.length === 0 && search && (
          <p className="mt-10 text-center text-sm" style={{ color: C.muted }}>
            No results found for “{search}”
          </p>
        )}

        {loading && (
          <div className="mt-2 flex w-full justify-start">
            <div
              className="relative rounded-lg px-4 py-3"
              style={{ backgroundColor: C.incoming, borderTopLeftRadius: 0 }}
            >
              <Tail out={false} />
              <span className="inline-flex gap-1">
                {[0, 120, 240].map((d) => (
                  <span
                    key={d}
                    className="h-[7px] w-[7px] animate-bounce rounded-full"
                    style={{ backgroundColor: C.muted, animationDelay: `${d}ms` }}
                  />
                ))}
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </section>

      {!atBottom && (
        <button
          onClick={() => {
            setAtBottom(true);
            bottomRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className="absolute bottom-[84px] right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full shadow-lg"
          style={{ backgroundColor: C.header }}
          aria-label="Scroll to latest"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={C.muted} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}

      {showEmojis && (
        <div className="shrink-0 p-3" style={{ backgroundColor: C.header }}>
          <div className="grid grid-cols-8 gap-1">
            {emojis.map((e) => (
              <button
                key={e}
                onClick={() => {
                  setMessage((p) => p + e);
                  inputRef.current?.focus();
                }}
                className="flex h-11 items-center justify-center rounded-lg text-2xl active:bg-white/10"
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      <footer className="shrink-0 px-[6px] pb-[max(8px,env(safe-area-inset-bottom))] pt-[6px]">
        <div className="flex items-end gap-[6px]">
          <div
            className="flex min-h-[46px] min-w-0 flex-1 items-end rounded-[24px] px-1"
            style={{ backgroundColor: C.input }}
          >
            <button
              type="button"
              onClick={() => setShowEmojis((s) => !s)}
              aria-label="Emoji"
              className="mb-[5px] flex h-9 w-9 shrink-0 items-center justify-center"
            >
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke={C.muted} strokeWidth="1.8" strokeLinecap="round">
                <circle cx="12" cy="12" r="9.5" />
                <path d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8" />
                <circle cx="9" cy="10" r="1" fill={C.muted} stroke="none" />
                <circle cx="15" cy="10" r="1" fill={C.muted} stroke="none" />
              </svg>
            </button>

            <textarea
              ref={inputRef}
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
              className="max-h-28 min-h-[44px] min-w-0 flex-1 resize-none bg-transparent px-1 py-[11px] text-[16px] leading-[22px] outline-none placeholder:text-[#8696a0]"
              style={{ color: C.text }}
            />
          </div>

          <button
            type="button"
            onClick={() => hasText && sendMessage()}
            disabled={loading}
            aria-label={hasText ? "Send" : "Voice message"}
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-90 disabled:opacity-60"
            style={{ backgroundColor: C.green }}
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
      </footer>
    </main>
  );
}
