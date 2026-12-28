import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users, FileText, DoorOpen, Receipt, MessageSquare,
  Plus, CheckCircle2, Clock, Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";

function monthLabel(date) {
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

function monthKey(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function rentMonthOptions(booking) {
  const recorded = new Set((booking?.rentPayments || []).map((rp) => monthKey(rp.month)));
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return Array.from({ length: 13 }, (_, index) => {
    const label = monthLabel(new Date(start.getFullYear(), start.getMonth() + index, 1));
    return { label, recorded: recorded.has(monthKey(label)) };
  });
}

export default function LandlordTenants() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeBookingId, setActiveBookingId] = useState(null);
  const [rentForm, setRentForm] = useState({
    month: "",
    amount: "",
    method: "khalti",
    status: "paid",
    note: "",
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/tenants`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Failed to load tenants");
      setTenants(body.tenants || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openRentForm = (booking) => {
    const options = rentMonthOptions(booking);
    const current = monthLabel(new Date());
    const pick = options.find((option) => option.label === current && !option.recorded)
      || options.find((option) => !option.recorded);
    setActiveBookingId(booking._id);
    setRentForm({
      month: pick?.label || "",
      amount: booking.room?.price || "",
      method: "khalti",
      status: "paid",
      note: "",
    });
  };

  const recordPayment = async (e) => {
    e.preventDefault();
    const booking = tenants.find((t) => t._id === activeBookingId);
    const alreadyRecorded = (booking?.rentPayments || []).some(
      (rp) => monthKey(rp.month) === monthKey(rentForm.month)
    );
    if (alreadyRecorded) {
      toast.error(`Rent for ${rentForm.month.trim()} is already recorded`);
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/bookings/${activeBookingId}/rent-payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(rentForm),
      });
      const body = await res.json();
      if (!res.ok) return toast.error(body.message || "Failed to record rent payment");
      toast.success("Rent payment recorded");
      setActiveBookingId(null);
      load();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Active leases</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">Tenants &amp; Agreements</h2>
            <p className="page-subtitle">Manage active tenants, signed agreements, and monthly rent payments.</p>
          </div>
          <Link to="/landlord/earnings" className="btn-secondary !py-2 !text-sm">
            <Wallet size={15} /> Earnings &amp; Payouts
          </Link>
        </div>

        {loading ? (
          <Spinner />
        ) : tenants.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <Users size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No active tenants yet</h3>
            <p className="text-sm mb-5">Tenants appear here once their booking payment is confirmed.</p>
            <Link to="/landlord/bookings" className="btn-primary">View Booking Requests</Link>
          </div>
        ) : (
          <div className="grid gap-5">
            {tenants.map((b) => {
              const agreementDone = Boolean(b.agreement?.completedAt);
              const payments = b.rentPayments || [];
              return (
                <div key={b._id} className="card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="h-12 w-12 rounded-xl bg-blue-50 text-accent flex items-center justify-center font-bold shrink-0">
                        {b.tenant?.firstName?.[0] || "?"}{b.tenant?.lastName?.[0] || ""}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">
                          {b.tenant?.firstName} {b.tenant?.lastName}
                        </h3>
                        <p className="text-sm text-slate-600 truncate">
                          {b.room?.title} · Rs. {Number(b.room?.price || 0).toLocaleString()}/month
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {b.tenant?.email}{b.tenant?.phone ? ` · ${b.tenant.phone}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`badge border ${agreementDone ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                        {agreementDone ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                        {agreementDone ? "Agreement signed" : "Agreement pending"}
                      </span>
                      <span className="badge bg-slate-100 text-slate-700 capitalize">
                        Payout: {b.payout?.status || "pending"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link to={`/agreement/${b._id}`} className="btn-secondary !py-2 !text-sm">
                      <FileText size={15} /> Agreement
                    </Link>
                    <Link to={`/move-in/${b._id}`} className="btn-secondary !py-2 !text-sm">
                      <DoorOpen size={15} /> Move-in
                    </Link>
                    <Link to={`/pay/${b._id}`} className="btn-secondary !py-2 !text-sm">
                      <Receipt size={15} /> Receipt
                    </Link>
                    <Link to={`/chat?user=${b.tenant?._id}`} className="btn-secondary !py-2 !text-sm">
                      <MessageSquare size={15} /> Message
                    </Link>
                    <button onClick={() => openRentForm(b)} className="btn-primary !py-2 !text-sm">
                      <Plus size={15} /> Record Rent Payment
                    </button>
                  </div>

                  {activeBookingId === b._id && (
                    <form onSubmit={recordPayment} className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                      <div>
                        <label className="label !text-xs">Month</label>
                        <select
                          value={rentForm.month}
                          onChange={(e) => setRentForm({ ...rentForm, month: e.target.value })}
                          className="input !py-2 !text-sm"
                          required
                        >
                          <option value="" disabled>Select month</option>
                          {rentMonthOptions(b).map((option) => (
                            <option key={option.label} value={option.label} disabled={option.recorded}>
                              {option.recorded ? `${option.label} (recorded)` : option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label !text-xs">Amount (Rs.)</label>
                        <input
                          type="number"
                          min="1"
                          value={rentForm.amount}
                          onChange={(e) => setRentForm({ ...rentForm, amount: e.target.value })}
                          className="input !py-2 !text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="label !text-xs">Method</label>
                        <select
                          value={rentForm.method}
                          onChange={(e) => setRentForm({ ...rentForm, method: e.target.value })}
                          className="input !py-2 !text-sm"
                        >
                          <option value="khalti">Khalti</option>
                        </select>
                      </div>
                      <div>
                        <label className="label !text-xs">Status</label>
                        <select
                          value={rentForm.status}
                          onChange={(e) => setRentForm({ ...rentForm, status: e.target.value })}
                          className="input !py-2 !text-sm"
                        >
                          <option value="paid">Paid</option>
                          <option value="pending">Pending</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" disabled={saving} className="btn-primary !py-2 !text-sm flex-1">
                          {saving ? "Saving..." : "Save"}
                        </button>
                        <button type="button" onClick={() => setActiveBookingId(null)} className="btn-secondary !py-2 !text-sm">
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {payments.length > 0 && (
                    <div className="border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Monthly rent history</p>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {payments.map((rp) => (
                          <div key={rp._id} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-slate-800">{rp.month}</p>
                              <p className="text-slate-500 capitalize">Rs. {Number(rp.amount).toLocaleString()} · {rp.method}</p>
                            </div>
                            <span className={`badge ${rp.status === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {rp.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
