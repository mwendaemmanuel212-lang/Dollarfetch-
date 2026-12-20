"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type Message = {
  role: "user" | "assistant";
  content: string;
  time?: string;
  ts?: number; // epoch ms, used for date separators
};

const STORAGE_KEY = "gignest-ai-chat-history";

/* WhatsApp dark-theme palette */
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

/* ---------- small icons ---------- */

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

/* ---------- page ---------- */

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

  /* Load history (welcome message is created here to avoid hydration mismatch) */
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
      const { data, error: sessionError } = await supabase.auth.getSession(
