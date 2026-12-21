
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type ActivationChatProps = {
  memberName?: string;
};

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

  const portraitId = (isWoman ? WOMEN : MEN)[index];
  const name = (isWoman ? WOMEN_NAMES : MEN_NAMES)[index];

  return {
    name,
    avatar:
      "https://randomuser.me/api/portraits/" +
      (isWoman ? "women" : "men") +
      "/" +
      portraitId +
      ".jpg",
  };
}

export default function ActivationChat({
  memberName,
}: ActivationChatProps) {
  const router = useRouter();
  const [assistant, setAssistant] = useState(getDailyAssistant);

  useEffect(() => {
    const updateAssistant = () => {
      setAssistant(getDailyAssistant());
    };

    updateAssistant();

    const interval = window.setInterval(updateAssistant, 60000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <button
      type="button"
      onClick={() => router.push("/activation-assistant")}
      aria-label={"Chat with " + assistant.name}
      title={
        memberName
          ? "Chat with " + assistant.name
          : assistant.name
      }
      style={{
        position: "fixed",
        right: 18,
        bottom: "calc(88px + env(safe-area-inset-bottom))",
        zIndex: 9999,
        width: 70,
        height: 70,
        padding: 3,
        borderRadius: "50%",
        border: "3px solid #00d68f",
        background: "#071b25",
        display: "block",
        boxShadow:
          "0 0 0 4px rgba(0,214,143,.16), 0 5px 22px rgba(0,0,0,.4)",
        cursor: "pointer",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assistant.avatar}
        alt={assistant.name + ", your GigNest assistant"}
        width={64}
        height={64}
        style={{
          width: "100%",
          height: "100%",
          borderRadius: "50%",
          objectFit: "cover",
        }}
      />

      <span
        style={{
          position: "absolute",
          right: -1,
          bottom: -1,
          width: 17,
          height: 17,
          borderRadius: "50%",
          background: "#00d68f",
          border: "3px solid #071b25",
        }}
      />

      <span
        style={{
          position: "absolute",
          right: 0,
          bottom: 76,
          whiteSpace: "nowrap",
          padding: "7px 11px",
          borderRadius: 18,
          background: "#071b25",
          color: "white",
          border: "1px solid #00d68f",
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        Talk to Assistant
      </span>
    </button>
  );
}
