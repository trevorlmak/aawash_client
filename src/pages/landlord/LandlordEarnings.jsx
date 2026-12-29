import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet, ShieldCheck, CheckCircle2, Clock, Landmark,
  Save, Receipt, FileText, DoorOpen,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";

const PAYOUT_BADGE = {
  pending: { label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  eligible: { label: "Eligible for release", cls: "bg-blue-50 text-accent border-slate-200" },
  released: { label: "Released", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

export default function LandlordEarnings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [account, setAccount] = useState({
    method: "khalti",
    accountName: "",
    accountNumber: "",
  });

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/earnings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Failed to load earnings");
      setData(body);
      if (body.payoutAccount?.accountNumber) {
        setAccount({
          method: "khalti",
          accountName: body.payoutAccount.accountName || "",
          accountNumber: body.payoutAccount.accountNumber || "",
        });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveAccount = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/payout-account`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(account),
      });
      const body = await res.json();
      if (!res.ok) return toast.error(body.message || "Failed to save payout account");
      toast.success("Payout account saved");
      load();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setSaving(false);
    }
  };

  const summary = data?.summary || {};
  const entries = data?.entries || [];

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Payouts &amp; revenue</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">Earnings &amp; Payouts</h2>
            <p className="page-subtitle">Track tenant payments, platform fees, and net payouts.</p>
          </div>
          <Link to="/landlord/tenants" className="btn-secondary !py-2 !text-sm">
            Manage Tenants
          </Link>
        </div>

        {loading ? (
          <Spinner />
        ) : (
          <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Gross Collected", value: summary.grossCollected, icon: Wallet, cls: "bg-blue-50 text-accent" },
                { label: "Platform Fee (5%)", value: summary.platformFees, icon: ShieldCheck, cls: "bg-slate-100 text-slate-600" },
                { label: "Pending / Eligible", value: (summary.netPending || 0) + (summary.netEligible || 0), icon: Clock, cls: "bg-amber-50 text-amber-700" },
                { label: "Released Payouts", value: summary.netReleased, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-700" },
              ].map(({ label, value, icon: Icon, cls }) => (
                <div key={label} className="card p-5">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center mb-3 ${cls}`}>
                    <Icon size={19} />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    Rs. {Number(value || 0).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-5 gap-6">
              {/* Payout policy + account form */}
              <div className="lg:col-span-2 space-y-5">
                <div className="card p-6">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-2">
                    <ShieldCheck size={18} className="text-accent" /> Payout policy
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{data?.policy}</p>
                </div>

                <div className="card p-6">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
                    <Landmark size={18} className="text-accent" /> Khalti payout account
                  </h3>
                  <form onSubmit={saveAccount} className="space-y-3">
                    <div className="rounded-lg bg-purple-50 border border-purple-200 px-3 py-2 text-xs font-semibold text-purple-900 flex items-center justify-between">
                      <span>Payout method: Khalti</span>
                      <span className="badge bg-purple-100 text-purple-800">Sandbox</span>
                    </div>
                    <div>
                      <label className="label">Account holder name</label>
                      <input
                        value={account.accountName}
                        onChange={(e) => setAccount({ ...account, accountName: e.target.value })}
                        placeholder="Full name on Khalti account"
                        className="input"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Khalti mobile number</label>
                      <input
                        value={account.accountNumber}
                        onChange={(e) => setAccount({ ...account, accountNumber: e.target.value })}
                        placeholder="98XXXXXXXX"
                        className="input"
                        required
                      />
                    </div>
                    <button type="submit" disabled={saving} className="btn-primary w-full !py-2.5 !text-sm">
                      <Save size={15} /> {saving ? "Saving..." : "Save Khalti Account"}
                    </button>
                  </form>
                </div>
              </div>

              {/* Ledger */}
              <div className="lg:col-span-3 card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-bold text-slate-900">Payout ledger</h3>
                  <span className="text-xs text-slate-500">
                    Monthly rent recorded: <strong>Rs. {Number(summary.recurringRentCollected || 0).toLocaleString()}</strong>
                  </span>
                </div>

                {entries.length === 0 ? (
                  <div className="py-10 text-center text-slate-500 text-sm">
                    No paid bookings yet. Once a tenant pays for a booking, the breakdown and payout status will appear here.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {entries.map((entry) => {
                      const meta = PAYOUT_BADGE[entry.payout.status] || PAYOUT_BADGE.pending;
                      return (
                        <div key={entry.bookingId} className="rounded-xl border border-slate-200 p-4 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-slate-900">{entry.room?.title || "Property"}</p>
                              <p className="text-xs text-slate-500">
                                Tenant: {entry.tenant?.firstName} {entry.tenant?.lastName} · Receipt: {entry.receiptNo}
                                {entry.sandbox ? " (sandbox)" : ""}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {entry.moveOut && (
                                <span className="badge bg-slate-100 text-slate-600 border border-slate-200">
                                  Tenancy ended
                                </span>
                              )}
                              <span className={`badge border ${meta.cls}`}>{meta.label}</span>
                            </div>
                          </div>
                          {entry.moveOut && (
                            <p className="text-xs text-slate-500">
                              Tenancy ended · Move-out: {new Date(entry.moveOut.moveOutDate || entry.moveOut.endedAt).toLocaleDateString("en-GB")}
                              {entry.moveOut.note ? ` · ${entry.moveOut.note}` : ""}
                            </p>
                          )}

                          <div className="grid grid-cols-3 gap-3 text-xs bg-slate-50 rounded-lg p-3">
                            <div>
                              <p className="text-slate-400">Gross</p>
                              <p className="font-bold text-slate-800">Rs. {entry.payout.grossAmount.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-slate-400">Fee (5%)</p>
                              <p className="font-bold text-slate-800">- Rs. {entry.payout.platformFee.toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="text-slate-400">Net payout</p>
                              <p className="font-bold text-emerald-700">Rs. {entry.payout.netAmount.toLocaleString()}</p>
                            </div>
                          </div>

                          {entry.payout.reference && (
                            <p className="text-xs text-emerald-700">
                              Released on {new Date(entry.payout.releasedAt).toLocaleDateString("en-GB")} · Ref: {entry.payout.reference}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-2">
                            <Link to={`/pay/${entry.bookingId}`} className="btn-secondary !py-1.5 !text-xs">
                              <Receipt size={13} /> Receipt
                            </Link>
                            <Link to={`/agreement/${entry.bookingId}`} className="btn-secondary !py-1.5 !text-xs">
                              <FileText size={13} /> Agreement
                            </Link>
                            <Link to={`/move-in/${entry.bookingId}`} className="btn-secondary !py-1.5 !text-xs">
                              <DoorOpen size={13} /> Move-in
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
