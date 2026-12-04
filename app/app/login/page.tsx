
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
    eyeoff: <><path d="m3 3 18 18"/><path d="M10.6 5.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-4 4.5M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7a9 9 0 0 0 3-.5"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>
  };

  return (
    <svg width="21" height="21" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [language, setLanguage] = useState("EN");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reset") === "1") {
      setMode("reset");
    }
  }, []);

  const words = language === "SW"
    ? {
        welcome: "Karibu Tena",
        subtitle: "Ingia kwenye akaunti yako.",
        email: "Anwani ya Barua Pepe",
        password: "Nenosiri",
        remember: "Nikumbuke",
        forgot: "Umesahau Nenosiri?",
        login: "Ingia",
        signup: "Jisajili",
        noaccount: "Huna akaunti?",
        reset: "Tuma Kiungo",
        newpassword: "Nenosiri Jipya",
        update: "Badilisha Nenosiri"
      }
    : {
        welcome: "Welcome Back",
        subtitle: "Your next opportunity starts here.",
        email: "Email Address",
        password: "Password",
        remember: "Remember me",
        forgot: "Forgot password?",
        login: "Login",
        signup: "Create Account",
        noaccount: "New to GigNest?",
        reset: "Send Reset Link",
        newpassword: "New Password",
        update: "Update Password"
      };

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    setLoading(false);

    if (error) {
      const text = error.message.toLowerCase();

      setMessage(
        text.includes("banned") || text.includes("ban")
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
        redirectTo: `${window.location.origin}/app/login?reset=1`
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
      password: newPassword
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
      <div className="glow glow-one"/>
      <div className="glow glow-two"/>

      <header className="topbar">
        <a href="/" className="brand">
          <div className="logo">
            <span>G</span>
            <small>N</small>
          </div>
          <div className="brand-text">
            <strong>GigNest</strong>
            <small>POWERED BY BWK SOLUTIONS</small>
          </div>
        </a>

        <select
          className="language"
          value={language}
          onChange={e => setLanguage(e.target.value)}
          aria-label="Language"
        >
          <option value="EN">EN</option>
          <option value="SW">SW</option>
        </select>
      </header>

      <section className="login-area">
        <div className="welcome">
          <div className="welcome-mark">
            <span>G</span>
            <small>N</small>
          </div>

          <div className="eyebrow">WELCOME TO GIGNEST</div>

          <h1>
            {mode === "reset" ? "Reset Password" : words.welcome}
          </h1>

          <p>
            {mode === "reset"
              ? "Choose a new password."
              : words.subtitle}
          </p>
        </div>

        <div className="card">
          {mode === "reset" ? (
            <form onSubmit={updatePassword}>
              <label className="field">
                <Icon name="lock"/>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder={words.newpassword}
                  autoComplete="new-password"
                />
              </label>

              <button className="login-button" disabled={loading}>
                {loading ? "Updating..." : words.update}
                <Icon name="arrow"/>
              </button>
            </form>
          ) : (
            <form onSubmit={login}>
              <label className="field">
                <Icon name="mail"/>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={words.email}
                />
              </label>

              <label className="field">
                <Icon name="lock"/>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={words.password}
                />

                <button
                  type="button"
                  className="eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Show or hide password"
                >
                  <Icon name={showPassword ? "eyeoff" : "eye"}/>
                </button>
              </label>

              <div className="options">
                <label className="remember">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={e => setRemember(e.target.checked)}
                  />
                  {words.remember}
                </label>

                <button
                  type="button"
                  className="forgot"
                  onClick={forgotPassword}
                  disabled={loading}
                >
                  {words.forgot}
                </button>
              </div>

              <button
                className="login-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Please wait..." : words.login}
                <Icon name="arrow"/>
              </button>
            </form>
          )}

          {message && (
            <div className="message">{message}</div>
          )}

          {mode === "login" && (
            <div className="register">
              <span>{words.noaccount}</span>
              <a href="/register">{words.signup}</a>
            </div>
          )}

          {mode === "reset" && (
            <button
              type="button"
              className="back"
              onClick={() => {
                setMode("login");
                setMessage("");
              }}
            >
              Back to Login
            </button>
          )}
        </div>

        <div className="secure-note">
          <span className="secure-dot"/> Secure sign-in · Your account is protected
        </div>
      </section>

      <footer>
        <span>© 2026 GigNest</span>
        <span>Powered by BWK Solutions</span>
      </footer>

      <style jsx>{`
        * {
          box-sizing: border-box;
        }

        .page {
          min-height: 100vh;
          min-height: 100dvh;
          background: #17102F;
          color: #FFFFFF;
          font-family: Arial, Helvetica, sans-serif;
          padding: 25px 20px;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }

        .glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(100px);
          pointer-events: none;
          z-index: -1;
        }

        .glow-one {
          width: 340px;
          height: 340px;
          background: #8B5CF6;
          opacity: .24;
          top: 8%;
          left: 50%;
          transform: translateX(-50%);
        }

        .glow-two {
          width: 240px;
          height: 240px;
          background: #6D28D9;
          opacity: .18;
          bottom: 5%;
          right: -100px;
        }

        .topbar {
          width: 100%;
          max-width: 950px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
          z-index: 1;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: white;
        }

        .logo {
          width: 45px;
          height: 45px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          color: white;
          font-size: 27px;
          font-weight: 900;
          background: linear-gradient(135deg, #A78BFA, #6D28D9);
          box-shadow: 0 5px 20px rgba(139,92,246,.3);
        }

        .logo small {
          position: absolute;
          color: #DDD6FE;
          font-size: 11px;
          right: 5px;
          top: 3px;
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
          color: #C4B5FD;
          font-size: 8px;
          letter-spacing: 1.3px;
        }

        .language {
          background: #211638;
          color: white;
          border: 1px solid #594477;
          border-radius: 10px;
          padding: 9px 11px;
          outline: none;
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
          margin-bottom: 28px;
        }

        .welcome-mark {
          width: 76px;
          height: 76px;
          border-radius: 23px;
          margin: 0 auto 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(145deg, #8B5CF6, #6D28D9);
          color: white;
          font-size: 40px;
          font-weight: 900;
          position: relative;
          box-shadow: 0 12px 35px rgba(139,92,246,.3);
        }

        .welcome-mark small {
          position: absolute;
          color: #DDD6FE;
          font-size: 14px;
          top: 6px;
          right: 9px;
        }

        .eyebrow {
          color: #C4B5FD;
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
          color: #D6CBEA;
          font-size: 14px;
        }

        .card {
          padding: 28px 23px;
          background: rgba(33,22,56,.94);
          border: 1px solid #594477;
          border-radius: 20px;
          box-shadow: 0 22px 60px rgba(0,0,0,.3);
          backdrop-filter: blur(16px);
        }

        .field {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 57px;
          padding: 0 15px;
          border: 1px solid #594477;
          background: #17102F;
          border-radius: 12px;
          margin-bottom: 15px;
          color: #A78BFA;
          transition: border-color .2s, box-shadow .2s;
        }

        .field:focus-within {
          border-color: #A78BFA;
          box-shadow: 0 0 0 3px rgba(139,92,246,.15);
        }

        .field input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: 0;
          outline: 0;
          color: white;
          font-size: 14px;
        }

        .field input::placeholder {
          color: #B8A9D1;
        }

        .eye {
          display: flex;
          background: none;
          border: none;
          color: #C4B5FD;
          cursor: pointer;
          padding: 4px;
        }

        .options {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin: 7px 0 23px;
        }

        .remember {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          color: #D6CBEA;
        }

        .remember input {
          accent-color: #8B5CF6;
          width: 15px;
          height: 15px;
        }

        .forgot {
          border: 0;
          background: none;
          color: #C4B5FD;
          font-size: 12px;
          cursor: pointer;
        }

        .login-button {
          width: 100%;
          min-height: 56px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(135deg, #8B5CF6, #6D28D9);
          color: #FFFFFF;
          font-size: 16px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(109,40,217,.3);
          transition: transform .2s, box-shadow .2s;
        }

        .login-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px rgba(139,92,246,.35);
        }

        .login-button:active {
          transform: scale(.99);
        }

        button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .register {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 24px;
          font-size: 13px;
          color: #D6CBEA;
        }

        .register a {
          color: #C4B5FD;
          font-weight: 800;
          text-decoration: none;
        }

        .register a:hover,
        .forgot:hover {
          color: white;
          text-decoration: underline;
        }

        .message {
          padding: 12px;
          margin-top: 15px;
          border-radius: 10px;
          background: #352454;
          border: 1px solid #7055A0;
          color: #E9DFFF;
          font-size: 13px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .back {
          display: block;
          margin: 18px auto 0;
          background: none;
          border: 0;
          color: #C4B5FD;
          cursor: pointer;
        }

        .secure-note {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 20px;
          color: #B8A9D1;
          font-size: 11px;
        }

        .secure-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #A78BFA;
          box-shadow: 0 0 10px #8B5CF6;
        }

        footer {
          width: 100%;
          max-width: 950px;
          margin: 30px auto 0;
          display: flex;
          justify-content: space-between;
          gap: 10px;
          color: #B8A9D1;
          font-size: 10px;
          position: relative;
          z-index: 1;
        }

        @media(max-width: 380px) {
          .page {
            padding: 20px 14px;
          }

          .card {
            padding: 23px 16px;
          }

          .welcome h1 {
            font-size: 26px;
          }
        }
      `}</style>
    </main>
  );
               }
        
