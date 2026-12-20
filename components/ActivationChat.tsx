"use client";

import { useRouter } from "next/navigation";

const AVATAR_SRC =
  "data:image/jpeg;base64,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";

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
