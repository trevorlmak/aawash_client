import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, Mail, Lock, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Login failed");
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      toast.success("Welcome back!");
      navigate(
        data.role === "admin"
          ? "/admin/dashboard"
          : data.role === "landlord"
            ? "/landlord/dashboard"
            : "/tenant/dashboard"
      );
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout caption="A home is more than four walls. Explore a space before you even book it.">
      <div className="auth-container w-full">
        <div className="text-center mb-8">
          <div className="h-14 w-14 rounded-xl bg-ink text-white flex items-center justify-center mx-auto mb-4">
            <LogIn size={24} />
          </div>
          <span className="eyebrow">Welcome back</span>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Sign in to Aawash</h2>
          <p className="page-subtitle">Access your dashboard, bookings and messages.</p>
        </div>

        <div className="card p-7 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email address</label>
              <div className="relative">
                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input !pl-10"
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="input !pl-10"
                  required
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-sm text-slate-500 text-center mt-6">
            New to Aawash?{" "}
            <Link to="/register" className="text-accent font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-900">
          <div className="flex items-center gap-1.5 font-semibold mb-1.5">
            <Sparkles size={14} /> Demo accounts
          </div>
          <p>bimal.tenant@example.com · ram.landlord@example.com</p>
          <p className="text-accent">Password: testpass123</p>
        </div>
      </div>
    </AuthLayout>
  );
}
