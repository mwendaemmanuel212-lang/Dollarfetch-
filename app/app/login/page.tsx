
"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

function Icon({ name }: { name: string }) {
  const icons: Record<string, ReactNode> = {
    mail: <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 7 9-7" />
    </>,
    lock: <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>,
    eye: <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
    eyeoff: <>
      <path d="m3 3 18 18" />
      <path d="M10.6 5.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-4 4.5M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7a9 9 0 0 0 3-.5" />
    </>,
    arrow: <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>,
    shield: <>
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
      <path d="m9 12 2 2 4-4" />
    </>,
  };

  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

type Language = "EN" | "SW" | "NG";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [language, setLanguage] = useState<Language>("EN");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reset") === "1") {
      setMode("reset");
    }
  }, []);

  const translations = {
    EN: {
      welcome: "Welcome Back",
      subtitle: "Sign in to continue your earning journey.",
      email: "Email Address",
      password: "Password",
      remember: "Remember me",
      forgot: "Forgot password?",
      login: "Sign In",
      noAccount: "New to GigNest?",
      signup: "Create a free account",
      resetTitle: "Reset Password",
      resetSubtitle: "Choose a new password for your account.",
      newPassword: "New Password",
      update: "Update Password",
      secure: "Secure sign-in · Your account is protected",
      or: "OR",
      wait: "Please wait...",
    },
    SW: {
      welcome: "Karibu Tena",
      subtitle: "Ingia ili uendelee na safari yako ya kupata pesa.",
      email: "Anwani ya Barua Pepe",
      password: "Nenosiri",
      remember: "Nikumbuke",
      forgot: "Umesahau nenosiri?",
      login: "Ingia",
      noAccount: "Mpya kwenye GigNest?",
      signup: "Fungua akaunti bure",
      resetTitle: "Weka Upya Nenosiri",
      resetSubtitle: "Chagua nenosiri jipya la akaunti yako.",
      newPassword: "Nenosiri Jipya",
      update: "Badilisha Nenosiri",
      secure: "Ingia kwa usalama · Akaunti yako imelindwa",
      or: "AU",
      wait: "Subiri tafadhali...",
    },
    NG: {
      welcome: "You Don Come Back!",
      subtitle: "Sign in make you continue to dey earn.",
      email: "Your Email Address",
      password: "Your Password",
      remember: "Make I remember you",
      forgot: "You forget password?",
      login: "Sign In",
      noAccount: "You never join GigNest?",
      signup: "Create free account",
      resetTitle: "Reset Your Password",
      resetSubtitle: "Choose another password for your account.",
      newPassword: "New Password",
      update: "Update Password",
      secure: "Secure sign-in · Your account dey protected",
      or: "OR",
      wait: "Abeg wait...",
    },
  };

  const words = translations[language];

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      const errorText = error.message.toLowerCase();

      setMessage(
        errorText.includes("banned") || errorText.includes("ban")
          ? "Unable to login"
          : error.message
      );
      return;
    }

    if (data.user) {
      await supabase.rpc("record_member_login");
      window.location.assign("/dashboard");
    }
  }

  async function forgotPassword() {
    if (!email.trim()) {
      setMessage("Enter your email address first.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/app/login?reset=1`,
      }
    );

    setLoading(false);

    setMessage(
      error
        ? error.message
        : "Password recovery email sent. Check your inbox."
    );
  }

  async function updatePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (newPassword.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setNewPassword("");
    setPassword("");
    setMode("login");
    setMessage("Password updated successfully.");
    window.history.replaceState({}, "", "/app/login");
  }

  return (
    <main className="page">
      <div className="glow glow-one" />
      <div className="glow glow-two" />

      <header className="topbar">
        <a href="/" className="brand">
          <div className="brand-logo">
            G<span>N</span>
          </div>

          <div className="brand-text">
            <strong>GigNest</strong>
            <small>POWERED BY BWK SOLUTIONS</small>
          </div>
        </a>

        <select
          className="language"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          aria-label="Select language"
        >
          <option value="EN">EN · English</option>
          <option value="SW">SW · Kiswahili</option>
          <option value="NG">NG · Nigerian Pidgin</option>
        </select>
      </header>

      <section className="login-area">
        <div className="welcome">
          <div className="welcome-logo">
            G<span>N</span>
          </div>

          <div className="eyebrow">WELCOME TO GIGNEST</div>

          <h1>
            {mode === "reset" ? words.resetTitle : words.welcome}
          </h1>

          <p>
            {mode === "reset" ? words.resetSubtitle : words.subtitle}
          </p>
        </div>

        <div className="card">
          {mode === "reset" ? (
            <form onSubmit={updatePassword}>
              <label className="field-label">{words.newPassword}</label>

              <div className="field">
                <span className="input-icon">
                  <Icon name="lock" />
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={words.newPassword}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Show or hide password"
                >
                  <Icon name={showPassword ? "eyeoff" : "eye"} />
                </button>
              </div>

              <button
                className="primary-button"
                type="submit"
                disabled={loading}
              >
                {loading ? words.wait : words.update}
                <Icon name="arrow" />
              </button>
            </form>
          ) : (
            <form onSubmit={login}>
              <label className="field-label">{words.email}</label>

              <div className="field">
                <span className="input-icon">
                  <Icon name="mail" />
                </span>

                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="password-heading">
                <label className="field-label">{words.password}</label>

                <button
                  type="button"
                  className="forgot"
                  onClick={forgotPassword}
                  disabled={loading}
                >
                  {words.forgot}
                </button>
              </div>

              <div className="field">
                <span className="input-icon">
                  <Icon name="lock" />
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                />

                <button
                  type="button"
                  className="eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Show or hide password"
                >
                  <Icon name={showPassword ? "eyeoff" : "eye"} />
                </button>
              </div>

              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>{words.remember}</span>
              </label>

              <button
                className="primary-button"
                type="submit"
                disabled={loading}
              >
                {loading ? words.wait : words.login}
                <Icon name="arrow" />
              </button>
            </form>
          )}

          {message && (
            <div className="message" role="status">
              {message}
            </div>
          )}

          {mode === "login" && (
            <>
              <div className="divider">
                <span />
                <small>{words.or}</small>
                <span />
              </div>

              <a href="/register" className="signup-button">
                <span>{words.signup}</span>
                <Icon name="arrow" />
              </a>

              <div className="register-text">
                {words.noAccount}
              </div>
            </>
          )}

          {mode === "reset" && (
            <button
              type="button"
              className="back-button"
              onClick={() => {
                setMode("login");
                setMessage("");
                window.history.replaceState({}, "", "/app/login");
              }}
            >
              Back to Sign In
            </button>
          )}
        </div>

        <div className="secure-note">
          <Icon name="shield" />
          <span>{words.secure}</span>
        </div>
      </section>

      <footer>
        <span>© 2026 GigNest</span>
        <span>POWERED BY BWK SOLUTIONS</span>
      </footer>

      <style jsx>{`
        * {
          box-sizing: border-box;
        }

        .page {
          min-height: 100vh;
          min-height: 100dvh;
          padding: 24px 20px;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background: #111322;
          color: #fff;
          font-family: Arial, Helvetica, sans-serif;
        }

        .glow {
          position: absolute;
          z-index: -1;
          border-radius: 50%;
          filter: blur(100px);
          pointer-events: none;
        }

        .glow-one {
          width: 340px;
          height: 340px;
          background: #7139d9;
          opacity: .22;
          top: 5%;
          left: 50%;
          transform: translateX(-50%);
        }

        .glow-two {
          width: 250px;
          height: 250px;
          background: #5023a6;
          opacity: .16;
          bottom: 3%;
          right: -100px;
        }

        .topbar {
          width: 100%;
          max-width: 950px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          position: relative;
          z-index: 1;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          color: #fff;
          text-decoration: none;
        }

        .brand-logo {
          width: 45px;
          height: 45px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          background: linear-gradient(135deg, #a78bfa, #6d28d9);
          font-size: 27px;
          font-weight: 900;
          box-shadow: 0 5px 20px #8b5cf640;
        }

        .brand-logo span {
          position: absolute;
          right: 5px;
          top: 3px;
          font-size: 11px;
          color: #ddd6fe;
        }

        .brand-text {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .brand-text strong {
          font-size: 20px;
          letter-spacing: -.5px;
        }

        .brand-text small {
          color: #c4b5fd;
          font-size: 8px;
          letter-spacing: 1.2px;
        }

        .language {
          max-width: 160px;
          padding: 10px 8px;
          border: 1px solid #45405d;
          border-radius: 10px;
          background: #1b1d31;
          color: #fff;
          outline: none;
          font-size: 12px;
        }

        .login-area {
          width: 100%;
          max-width: 420px;
          margin: auto;
          position: relative;
          z-index: 1;
        }

        .welcome {
          text-align: center;
          margin-bottom: 27px;
        }

        .welcome-logo {
          width: 72px;
          height: 72px;
          margin: 0 auto 19px;
          border-radius: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          background: linear-gradient(145deg, #9465fa, #6228d5);
          font-size: 39px;
          font-weight: 900;
          box-shadow: 0 12px 35px #8b5cf640;
        }

        .welcome-logo span {
          position: absolute;
          right: 9px;
          top: 6px;
          color: #ddd6fe;
          font-size: 13px;
        }

        .eyebrow {
          color: #bca3ff;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2.5px;
          margin-bottom: 10px;
        }

        .welcome h1 {
          margin: 0 0 9px;
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -.8px;
        }

        .welcome p {
          margin: 0;
          color: #b9bbcc;
          font-size: 14px;
          line-height: 1.5;
        }

        .card {
          padding: 27px 23px;
          border: 1px solid #39334f;
          border-radius: 20px;
          background: #1b1d31f2;
          box-shadow: 0 22px 60px #0005;
          backdrop-filter: blur(16px);
        }

        .field-label {
          display: block;
          margin-bottom: 9px;
          color: #e6e1f4;
          font-size: 13px;
          font-weight: 700;
        }

        .field {
          min-height: 56px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 14px;
          margin-bottom: 19px;
          border: 1px solid #45405d;
          border-radius: 12px;
          background: #121426;
          color: #a78bfa;
          transition: border-color .2s, box-shadow .2s;
        }

        .field:focus-within {
          border-color: #9b78f6;
          box-shadow: 0 0 0 3px #8b5cf626;
        }

        .input-icon {
          display: flex;
          flex-shrink: 0;
          color: #a78bfa;
        }

        .field input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: #fff;
          font-size: 14px;
        }

        .field input::placeholder {
          color: #777b92;
        }

        .eye-button {
          display: flex;
          padding: 5px;
          border: 0;
          background: transparent;
          color: #aaa0c9;
          cursor: pointer;
        }

        .password-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .forgot {
          margin-bottom: 9px;
          border: 0;
          background: none;
          color: #b99aff;
          font-size: 12px;
          cursor: pointer;
        }

        .forgot:hover {
          color: #fff;
          text-decoration: underline;
        }

        .remember {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: -3px 0 22px;
          color: #c6c5d2;
          font-size: 12px;
          cursor: pointer;
        }

        .remember input {
          width: 16px;
          height: 16px;
          accent-color: #8b5cf6;
        }

        .primary-button {
          width: 100%;
          min-height: 55px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(135deg, #9465fa, #6d28d9);
          color: #fff;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 8px 24px #6d28d94d;
          transition: transform .2s, box-shadow .2s;
        }

        .primary-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px #8b5cf65c;
        }

        button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .divider {
          display: flex;
          align-items: center;
          gap: 13px;
          margin: 23px 0;
        }

        .divider span {
          flex: 1;
          height: 1px;
          background: #403b53;
        }

        .divider small {
          color: #85869a;
          font-size: 10px;
          font-weight: 700;
        }

        .signup-button {
          width: 100%;
          min-height: 54px;
          padding: 0 17px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border: 1px solid #66518e;
          border-radius: 12px;
          background: #252039;
          color: #e6dcff;
          text-decoration: none;
          font-size: 14px;
          font-weight: 700;
          transition: background .2s, border-color .2s;
        }

        .signup-button:hover {
          background: #30264b;
          border-color: #a78bfa;
        }
        .register-text {
          margin-top: 16px;
          text-align: center;
          color: #9999ac;
          font-size: 12px;
        }

        .message {
          padding: 12px;
          margin-top: 15px;
          border-radius: 10px;
          border: 1px solid #7055a0;
          background: #352454;
          color: #e9dfff;
          font-size: 13px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .back-button {
          display: block;
          margin: 19px auto 0;
          border: 0;
          background: none;
          color: #c4b5fd;
          cursor: pointer;
        }

        .secure-note {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 20px;
          color: #a5a5b8;
          font-size: 11px;
        }

        .secure-note :global(svg) {
          width: 17px;
          height: 17px;
          color: #a78bfa;
        }

        footer {
          width: 100%;
          max-width: 950px;
          margin: 30px auto 0;
          display: flex;
          justify-content: space-between;
          gap: 10px;
          color: #85869a;
          font-size: 10px;
          position: relative;
          z-index: 1;
        }

        @media (max-width: 380px) {
          .page {
            padding: 20px 14px;
          }

          .card {
            padding: 23px 16px;
          }

          .welcome h1 {
            font-size: 26px;
          }

          .language {
            max-width: 125px;
          }
        }
      `}</style>
    </main>
  );
}
