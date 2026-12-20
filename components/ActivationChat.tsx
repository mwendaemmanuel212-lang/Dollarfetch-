
"use client";

import { useRouter } from "next/navigation";

type ActivationChatProps = {
  memberName?: string;
};

export default function ActivationChat({
  memberName,
}: ActivationChatProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.push("/activation-assistant")}
      aria-label="Open GigNest AI chat"
      title={memberName ? `Chat with GigNest AI` : "Chat with GigNest AI"}
      style={{
        position: "fixed",
        right: 20,
        bottom: "calc(88px + env(safe-area-inset-bottom))",
        zIndex: 9999,
        width: 62,
        height: 62,
        borderRadius: "50%",
        border: "3px solid white",
        background: "#25D366",
        color: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 5px 18px rgba(0,0,0,0.35)",
        cursor: "pointer",
      }}
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 32 32"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M16 .8A15.1 15.1 0 0 0 3.1 23.8L1 31l7.4-2A15.2 15.2 0 1 0 16 .8Zm0 27.5a12.3 12.3 0 0 1-6.3-1.7l-.5-.3-4.4 1.2 1.2-4.3-.3-.5A12.4 12.4 0 1 1 16 28.3Zm6.8-9.2c-.4-.2-2.1-1.1-2.5-1.2-.3-.1-.6-.2-.8.2-.3.4-.9 1.2-1.1 1.4-.2.2-.4.3-.8.1-.4-.2-1.5-.6-2.9-1.8-1.1-1-1.8-2.1-2-2.5-.2-.4 0-.6.2-.8l.6-.7c.2-.2.2-.4.4-.6.1-.2 0-.5 0-.7l-1.1-2.6c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.5c.2.3 2.4 3.7 5.8 5.2.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 2.1-.9 2.4-1.7.3-.8.3-1.5.2-1.7-.1-.1-.4-.3-.8-.5Z" />
      </svg>
    </button>
  );
}
