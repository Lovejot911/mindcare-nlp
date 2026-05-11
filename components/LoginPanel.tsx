"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, MessageSquareText, Phone, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export function LoginPanel() {
  const router = useRouter();
  const {
    error,
    loading,
    hasFirebaseConfig,
    signInWithGoogle,
    sendPhoneOtp,
    confirmPhoneOtp,
    signInDemo
  } = useAuth();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setLocalError(null);
    try {
      await action();
      router.replace("/chat");
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Login failed.");
    }
  }

  return (
    <section className="login-layout">
      <div className="login-copy">
        <span className="eyebrow">MindCare NLP</span>
        <h1>Mental-health support chat for college demonstration</h1>
        <p>
          Education, coping steps, risk detection, Indian crisis resources, and doctor-type guidance without diagnosis
          or prescriptions.
        </p>
        <div className="notice">
          <ShieldAlert size={18} aria-hidden />
          <span>For immediate danger in India, call 112. For mental-health support, call KIRAN 1800-599-0019.</span>
        </div>
      </div>

      <div className="login-panel">
        <div className="panel-heading">
          <LogIn size={20} aria-hidden />
          <div>
            <h2>Login</h2>
            <p>Google, mobile OTP, or demo mode</p>
          </div>
        </div>

        <label className="field">
          <span>Admin invite code</span>
          <input
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
            placeholder="Optional"
            autoComplete="one-time-code"
          />
        </label>

        <button
          className="primary-button"
          disabled={loading || !hasFirebaseConfig}
          onClick={() => run(() => signInWithGoogle(inviteCode || undefined))}
        >
          <KeyRound size={18} aria-hidden />
          Continue with Google
        </button>

        <div className="divider">Mobile OTP</div>

        <label className="field">
          <span>Phone number</span>
          <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91XXXXXXXXXX" />
        </label>

        <div id="recaptcha-container" />

        <button
          className="secondary-button"
          disabled={loading || !hasFirebaseConfig || !phone}
          onClick={async () => {
            setLocalError(null);
            try {
              await sendPhoneOtp(phone);
              setOtpSent(true);
            } catch (err) {
              setLocalError(err instanceof Error ? err.message : "Could not send OTP.");
            }
          }}
        >
          <Phone size={18} aria-hidden />
          Send OTP
        </button>

        {otpSent ? (
          <>
            <label className="field">
              <span>OTP code</span>
              <input value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="123456" />
            </label>
            <button
              className="primary-button"
              disabled={loading || !otp}
              onClick={() => run(() => confirmPhoneOtp(otp, inviteCode || undefined))}
            >
              <Phone size={18} aria-hidden />
              Verify OTP
            </button>
          </>
        ) : null}

        <button
          className="ghost-button"
          disabled={loading}
          onClick={() => run(() => signInDemo(inviteCode || undefined))}
        >
          <MessageSquareText size={18} aria-hidden />
          Demo login
        </button>

        {!hasFirebaseConfig ? (
          <p className="helper-text">
            Firebase client variables are empty. Demo login can be used locally when MongoDB is configured.
          </p>
        ) : null}
        {error || localError ? <p className="error-text">{localError || error}</p> : null}
      </div>
    </section>
  );
}
