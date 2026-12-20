
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type Message = {
  role: "user" | "assistant";
  content: string;
  time?: string;
};

const STORAGE_KEY = "gignest-ai-chat-history";

const emojis = [
  "😀", "😂", "🥰", "😍", "😊", "😎",
  "👍", "👏", "🙏", "❤️", "🔥", "🎉",
  "💯", "🤝", "💰", "💵", "🚀", "✅",
];

export default function ActivationAssistantPage() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! 👋 Welcome to GigNest AI. I'm your GigNest assistant. I can help you with Proxy Plans, Proxy Tasks, activation, payments, Wallet, withdrawals, referrals and Scratch & Win. What would you like help with today?",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {
      console.error("Could not load GigNest chat history.");
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages, hydrated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    const text = message.trim();

    if (!text || loading) return;

    const updatedMessages: Message[] = [
      ...messages,
      {
        role: "user",
        content: text,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ];

    setMessages(updatedMessages);
    setMessage("");
    setShowEmojis(false);
    setLoading(true);

    if (inputRef.current) {
      inputRef.current.style.height = "44px";
    }

    try {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw new Error(sessionError.message);

      const token = data.session?.access_token;

      if (!token) {
        throw new Error("Please log in again to use GigNest AI.");
      }

      const response = await fetch("/api/activation-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const responseText = await response.text();

      let result: { reply?: string; error?: string };

      try {
        result = JSON.parse(responseText);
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

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: result.reply!,
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function addEmoji(emoji: string) {
    setMessage((previous) => previous + emoji);
    inputRef.current?.focus();
  }

  function clearChat() {
    if (!window.confirm("Clear your GigNest AI conversation?")) return;

    const welcome: Message = {
      role: "assistant",
      content:
        "Hello! 👋 Welcome back to GigNest AI. How can I help you today?",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages([welcome]);
    setShowMenu(false);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([welcome]));
  }

  const filteredMessages = messages
    .map((item, index) => ({ ...item, originalIndex: index }))
    .filter((item) =>
      item.content.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <main className="fixed inset-0 z-[200] flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0b141a] text-white">

      {/* Chat header */}
      <header className="relative z-30 flex min-h-[64px] shrink-0 items-center gap-2 bg-[#202c33] px-2 py-2 shadow-md">
        <button
          onClick={() => {
            window.location.href = "/dashboard";
          }}
          className="flex h-12 w-9 shrink-0 items-center justify-center text-3xl text-white"
          aria-label="Back"
        >
          ‹
        </button>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#075e54] text-2xl font-black">
          G
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">
            GigNest AI
          </h1>
          <p className="text-xs text-[#b5c4cc]">
            {loading ? "typing..." : "online"}
          </p>
        </div>

        <button
          onClick={() => {
            setShowSearch(!showSearch);
            setShowMenu(false);
            setSearch("");
          }}
          className="flex h-11 w-10 shrink-0 items-center justify-center text-2xl"
          aria-label="Search messages"
        >
          ⌕
        </button>

        <button
          onClick={() => {
            setShowMenu(!showMenu);
            setShowSearch(false);
          }}
          className="flex h-11 w-9 shrink-0 items-center justify-center text-2xl"
          aria-label="Chat menu"
        >
          ⋮
        </button>

        {showMenu && (
          <div className="absolute right-2 top-16 z-50 w-56 overflow-hidden rounded-lg bg-[#233039] py-1 shadow-xl">
            <button
              onClick={() => {
                setShowMenu(false);
                setShowSearch(true);
              }}
              className="w-full px-4 py-4 text-left text-sm"
            >
              Search messages
            </button>

            <button
              onClick={clearChat}
              className="w-full px-4 py-4 text-left text-sm text-red-300"
            >
              Clear conversation
            </button>
          </div>
        )}
      </header>

      {/* Search */}
      {showSearch && (
        <div className="z-20 flex shrink-0 items-center gap-2 bg-[#202c33] px-3 pb-3">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search messages..."
            className="h-12 min-w-0 flex-1 rounded-lg bg-[#0b141a] px-4 text-base text-white outline-none"
          />
          <button
            onClick={() => {
              setShowSearch(false);
              setSearch("");
            }}
            className="flex h-11 w-11 items-center justify-center text-2xl"
          >
            ×
          </button>
        </div>
      )}

      {/* Conversation */}
      <section
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-4"
        style={{
          backgroundColor: "#0b141a",
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255,255,255,.035) 1px, transparent 1.5px), radial-gradient(circle at 80% 70%, rgba(255,255,255,.025) 1px, transparent 1.5px)",
          backgroundSize: "28px 28px, 36px 36px",
        }}
      >
        <div className="mb-3 self-center rounded-lg bg-[#182229] px-4 py-2 text-center text-xs text-[#c4cdd2] shadow">
          Your messages are private to this conversation
        </div>

        {filteredMessages.map((item) => (
          <div
            key={item.originalIndex}
            className="flex w-full"
            style={{
              justifyContent:
                item.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            <div
              className="flex w-fit flex-col rounded-xl px-3 py-2 shadow-sm"
              style={{
                maxWidth: "88%",
                backgroundColor:
                  item.role === "user" ? "#005c4b" : "#202c33",
                color: "#f1f1f2",
                borderTopLeftRadius:
                  item.role === "assistant" ? "4px" : "12px",
                borderTopRightRadius:
                  item.role === "user" ? "4px" : "12px",
              }}
            >
              {item.role === "assistant" && (
                <span className="mb-1 text-[10px] font-bold text-[#25d366]">
                  GigNest AI
                </span>
              )}

              <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.5]">
                {item.content}
              </p>

              <div className="mt-1 flex items-center justify-end gap-1">
                <span className="text-[10px] text-[#b8c7c0]">
                  {item.time}
                </span>

                {item.role === "user" && (
                  <span className="text-[13px] font-bold text-[#53bdeb]">
                    ✓✓
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredMessages.length === 0 && search && (
          <p className="mt-8 text-center text-sm text-[#8696a0]">
            No matching messages found.
          </p>
        )}

        {loading && (
          <div className="flex w-full justify-start">
            <div className="rounded-xl rounded-tl-sm bg-[#202c33] px-4 py-3 text-sm text-[#b8c7c0]">
              <span className="mr-2 text-[#25d366]">
                GigNest AI
              </span>
              <span className="inline-flex gap-1 align-middle">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400 [animation-delay:240ms]" />
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </section>

      {/* Emoji picker */}
      {showEmojis && (
        <div className="shrink-0 border-t border-[#303d45] bg-[#202c33] p-3">
          <div className="grid grid-cols-8 gap-2">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => addEmoji(emoji)}
                className="flex min-h-11 items-center justify-center rounded-lg text-2xl active:bg-white/10"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* WhatsApp-style composer */}
      <footer className="shrink-0 bg-[#0b141a] px-2 pt-2 pb-[max(10px,env(safe-area-inset-bottom))]">
        <div className="flex w-full items-end gap-2">

          {/* Attachment button */}
          <button
            type="button"
            aria-label="Attach"
            className="mb-1 flex h-11 w-10 shrink-0 items-center justify-center text-[30px] text-[#aebac1] active:opacity-60"
          >
            +
          </button>

          {/* Message input */}
          <div className="flex min-h-12 min-w-0 flex-1 items-end rounded-3xl bg-[#202c33] px-3 py-1">
            <button
              type="button"
              onClick={() => setShowEmojis(!showEmojis)}
              aria-label="Emoji"
              className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center text-2xl text-[#aebac1]"
            >
              ☺
            </button>

            <textarea
              ref={inputRef}
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);

                if (inputRef.current) {
                  inputRef.current.style.height = "44px";
                  inputRef.current.style.height =
                    Math.min(inputRef.current.scrollHeight, 112) + "px";
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message"
              rows={1}
              className="max-h-28 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-3 text-[15px] text-white outline-none placeholder:text-[#8696a0]"
            />

            <button
              type="button"
              aria-label="Camera"
              className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center text-[22px] text-[#aebac1]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9" />
                <circle cx="11" cy="12" r="3" />
                <path d="m17 5 4 4m0-4-4 4" />
              </svg>
            </button>
          </div>

          {/* Improved microphone / send button */}
          <button
            type="button"
            onClick={() => {
              if (message.trim() && !loading) {
                sendMessage();
              }
            }}
            disabled={loading}
            aria-label={message.trim() ? "Send message" : "Microphone"}
            className="mb-0.5 flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-lg transition-all duration-150 hover:bg-[#06cf9b] active:scale-90 disabled:opacity-60"
          >
            {message.trim() ? (
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2 11 13" />
                <path d="m22 2-7 20-4-9-9-4Z" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <path d="M12 17v5" />
                <path d="M8 22h8" />
              </svg>
            )}
          </button>
        </div>
      </footer>
    </main>
  );
}
