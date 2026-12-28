import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, Mail, Lock, MailCheck, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import AuthLayout from "../components/AuthLayout";

export default function ForgotPassword() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const requestOtp = async () => {
    const res = await fetch(`${API}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Could not send reset code");
      return false;
    }
    return true;
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const ok = await requestOtp();
      if (ok) {
        toast.success("Password reset code sent to your email!");
        setStep("reset");
      }
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    try {
      const ok = await requestOtp();
      if (ok) toast.success("A new code has been sent!");
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Password reset failed");
        return;
      }
      toast.success("Password reset successful! Please sign in.");
      navigate("/login");
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout caption="Reset your password securely with a one-time code sent to your email.">
      <div className="auth-container w-full">
        <div className="text-center mb-8">
          <div className="h-14 w-14 rounded-xl bg-ink text-white flex items-center justify-center mx-auto mb-4">
            {step === "email" ? <KeyRound size={24} /> : <MailCheck size={24} />}
          </div>
          <span className="eyebrow">{step === "email" ? "Account recovery" : "Step 2 of 2"}</span>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {step === "email" ? "Forgot password?" : "Set a new password"}
          </h2>
          <p className="page-subtitle">
            {step === "email"
              ? "Enter your account email and we'll send you a 6-digit reset code."
              : `Enter the code sent to ${email} and choose a new password.`}
          </p>
        </div>

        <div className="card p-7 sm:p-8">
          {step === "email" ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label className="label">Email address</label>
                <div className="relative">
                  <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input !pl-10"
                    required
                  />
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Sending code..." : "Send Reset Code"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-5">
              <div>
                <label className="label">Reset code</label>
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  maxLength={6}
                  className="input !text-center !text-2xl !tracking-[0.5em] font-bold"
                  required
                />
              </div>
              <div>
                <label className="label">New password</label>
                <div className="relative">
                  <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="input !pl-10"
                    minLength={6}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="label">Confirm new password</label>
                <div className="relative">
                  <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input !pl-10"
                    minLength={6}
                    required
                  />
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Resetting password..." : "Reset Password"}
              </button>
              <div className="flex items-center justify-between text-sm pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtp("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                  className="text-slate-500 hover:text-accent"
                >
                  Use a different email
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="text-accent font-semibold hover:underline disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-sm text-slate-500 text-center mt-6">
          Remembered your password?{" "}
          <Link to="/login" className="text-accent font-semibold hover:underline">
            Back to sign in
          </Link>
        </p>
        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 mt-4">
          <ShieldCheck size={14} /> Reset codes expire after 5 minutes
        </p>
      </div>
    </AuthLayout>
  );
}
