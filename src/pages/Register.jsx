import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, User, Briefcase, ShieldCheck, MailCheck } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import AuthLayout from "../components/AuthLayout";

export default function Register() {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    role: "tenant",
  });
  const [step, setStep] = useState("register");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || data.errors?.[0]?.msg || "Registration failed";
        toast.error(msg);
        return;
      }
      toast.success("Account created! Check your email for the OTP.");
      setStep("verify");
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Verification failed");
        return;
      }
      toast.success("Email verified! You can now log in.");
      navigate("/login");
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout caption="List your property, meet tenants directly, and manage bookings in one place.">
      <div className="auth-container w-full">
        <div className="text-center mb-8">
          <div className="h-14 w-14 rounded-xl bg-ink text-white flex items-center justify-center mx-auto mb-4">
            {step === "register" ? <UserPlus size={24} /> : <MailCheck size={24} />}
          </div>
          <span className="eyebrow">{step === "register" ? "Join Aawash" : "Step 2 of 2"}</span>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {step === "register" ? "Create your account" : "Verify your email"}
          </h2>
          <p className="page-subtitle">
            {step === "register"
              ? "Start finding your perfect space in minutes."
              : `We sent a 6-digit code to ${form.email}`}
          </p>
        </div>

        <div className="card p-7 sm:p-8">
          {step === "register" ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="label">I am a</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { role: "tenant", icon: User, label: "Tenant", desc: "Find a place" },
                    { role: "landlord", icon: Briefcase, label: "Landlord", desc: "List rooms" },
                  ].map(({ role, icon: Icon, label, desc }) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setForm({ ...form, role })}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                        form.role === role
                          ? "border-ink bg-slate-50 shadow-sm"
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      <Icon size={20} className={form.role === role ? "text-accent" : "text-slate-400"} />
                      <p className="font-bold text-sm text-slate-900 mt-1.5">{label}</p>
                      <p className="text-xs text-slate-500">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">First name</label>
                  <input
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder="Bimal"
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Last name</label>
                  <input
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder="Bhandari"
                    className="input"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Email address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">Phone number <span className="text-slate-400 font-normal">(optional)</span></label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+977 98XXXXXXXX"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="input"
                  minLength={6}
                  required
                />
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full !mt-6">
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-5">
              <div>
                <label className="label">Verification code</label>
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  maxLength={6}
                  className="input !text-center !text-2xl !tracking-[0.5em] font-bold"
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Verifying..." : "Verify Email"}
              </button>
              <button
                type="button"
                onClick={() => setStep("register")}
                className="w-full text-sm text-slate-500 hover:text-accent"
              >
                Use a different email
              </button>
            </form>
          )}
        </div>

        <p className="text-sm text-slate-500 text-center mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-accent font-semibold hover:underline">
            Sign in
          </Link>
        </p>
        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 mt-4">
          <ShieldCheck size={14} /> Your details are protected
        </p>
      </div>
    </AuthLayout>
  );
}
