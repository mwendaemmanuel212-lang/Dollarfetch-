import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: "28px 18px",
      color: "#fff",
      background: "radial-gradient(circle at 50% 10%, #9333ea, #581c87 55%, #2e1065)",
      fontFamily: "Arial, Helvetica, sans-serif"
    }}>
      <section style={{
        width: "100%",
        maxWidth: 440,
        padding: "34px 24px",
        textAlign: "center",
        borderRadius: 28,
        border: "1px solid rgba(233,213,255,.4)",
        background: "linear-gradient(155deg,#7e22ce,#3b0764)",
        boxShadow: "0 24px 70px rgba(0,0,0,.4)"
      }}>
        <img
          src="/gignest-icon.svg?v=7"
          alt="GigNest"
          width="120"
          height="120"
          style={{ borderRadius: 25, margin: "0 auto 22px", display: "block" }}
        />

        <h1 style={{ fontSize: 32, margin: 0, fontWeight: 900 }}>
          GigNest
        </h1>

        <p style={{
          color: "#e9d5ff",
          fontSize: 10,
          letterSpacing: 3,
          marginTop: 8
        }}>
          POWERED BY BWK SOLUTIONS
        </p>

        <h2 style={{ fontSize: 29, marginTop: 35 }}>
          Welcome Aboard!
        </h2>

        <p style={{ color: "#f3e8ff", lineHeight: 1.7 }}>
          Discover opportunities, complete tasks and earn rewards with GigNest.
        </p>

        <Link href="/app/login" style={{
          display: "block",
          marginTop: 30,
          padding: "17px 20px",
          borderRadius: 999,
          textDecoration: "none",
          background: "linear-gradient(100deg,#c084fc,#7c3aed)",
          color: "#fff",
          fontSize: 16,
          fontWeight: 900
        }}>
          GET STARTED →
        </Link>

        <p style={{ color: "#e9d5ff", fontSize: 11, marginTop: 28 }}>
          © 2026 GIGNEST. All rights reserved.
        </p>
      </section>
    </main>
  );
}
