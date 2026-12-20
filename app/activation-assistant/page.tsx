
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type Message = {
  role: "user" | "assistant";
  content: string;
  time?: string;
};

export default function ActivationAssistantPage() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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
    setLoading(true);

    try {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) {
        throw new Error(sessionError.message);
      }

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

      let result: {
        reply?: string;
        error?: string;
      };

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an invalid response (HTTP ${response.status}). Please try again.`
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error || `GigNest AI error (HTTP ${response.status}).`
        );
      }

      if (!result.reply || typeof result.reply !== "string") {
        throw new Error("GigNest AI returned an empty reply. Please try again.");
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

  return (
    <main className="fixed inset-0 z-[200] flex h-[100dvh] flex-col overflow-hidden bg-[#0b141a] text-white">

      {/* Header */}
      <header className="flex shrink-0 items-center gap-3 bg-[#202c33] px-3 py-3 shadow-md">
        <button
          onClick={() => {
            window.location.href = "/dashboard";
          }}
          className="flex h-10 w-8 shrink-0 items-center justify-center text-3xl text-white"
          aria-label="Back to dashboard"
        >
          ‹
        </button>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#075e54] text-xl font-black text-white">
          G
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-white">
            GigNest AI
          </h1>
          <p className="text-xs text-[#b5c4cc]">
            Online · AI assistant
          </p>
        </div>

        <span className="rounded-full bg-[#075e54] px-3 py-1 text-[10px] font-bold text-white">
          AI
        </span>
      </header>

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
        <div className="mb-3 self-center rounded-lg bg-[#182229] px-3 py-1.5 text-center text-[11px] text-[#c4cdd2] shadow">
          Your conversation with GigNest AI
        </div>

        {messages.map((item, index) => (
          <div
            key={index}
            className="flex w-full"
            style={{
              justifyContent:
                item.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            <div
              className="flex w-fit flex-col rounded-xl px-3 py-2 shadow-sm"
              style={{
                maxWidth: "86%",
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

      {/* Message composer */}
      <footer className="shrink-0 bg-[#0b141a] px-2 pt-2 pb-[max(10px,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-2">
          <div className="flex min-h-12 flex-1 items-end rounded-3xl bg-[#202c33] px-4 py-1">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message GigNest AI"
              rows={1}
              className="max-h-28 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-3 text-sm text-white outline-none placeholder:text-[#8696a0]"
            />
          </div>

          <button
            onClick={sendMessage}
            disabled={loading || !message.trim()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-2xl font-bold text-white shadow-sm disabled:opacity-40"
            aria-label="Send message"
          >
            ➤
          </button>
        </div>

        <p className="mt-2 text-center text-[10px] text-[#8696a0]">
          Never share your M-PESA PIN, OTP or password.
        </p>
      </footer>
    </main>
  );
}
