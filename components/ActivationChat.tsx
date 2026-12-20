"use client";

import { useRouter } from "next/navigation";
import { AVATAR_SRC } from "@/lib/avatar";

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
        padding: 0,
        borderRadius: "50%",
        border: "3px solid white",
        background: "#25D366",
        display: "block",
        boxShadow: "0 5px 18px rgba(0,0,0,0.35)",
        cursor: "pointer",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={AVATAR_SRC}
        alt="GigNest AI"
        width={56}
        height={56}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          borderRadius: "50%",
          objectFit: "cover",
        }}
      />

      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          right: -1,
          bottom: -1,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: "#25D366",
          border: "2.5px solid white",
        }}
      />
    </button>
  );
}
