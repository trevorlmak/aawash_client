import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FileText, PenLine, CheckCircle2, Clock, ShieldCheck, Download, Printer, DoorOpen } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import Spinner from "../components/Spinner";

export default function Agreement() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signature, setSignature] = useState("");
  const [signing, setSigning] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Failed to load agreement");
      setData(body);
    } catch (err) {
      toast.error(err.message);
      navigate("/tenant/bookings");
    } finally {
      setLoading(false);
    }
  }, [bookingId, navigate]);

  useEffect(() => { load(); }, [load]);

  const sign = async (e) => {
    e.preventDefault();
    setSigning(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/bookings/${bookingId}/agreement/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ signature }),
      });
      const body = await res.json();
      if (!res.ok) return toast.error(body.message || "Failed to sign");
      toast.success(body.message);
      setSignature("");
      load();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setSigning(false);
    }
  };

  const download = () => {
    if (!data?.agreement) return;
    const blob = new Blob([data.agreement.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Aawash-Agreement-${bookingId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="page-shell"><Navbar /><div className="page-container"><Spinner /></div></div>;
  const { booking, agreement, breakdown } = data || {};
  const isTenant = localStorage.getItem("role") === "tenant";
  const mySigned = isTenant ? agreement?.tenantSigned : agreement?.landlordSigned;
  const otherSigned = isTenant ? agreement?.landlordSigned : agreement?.tenantSigned;
  const completed = agreement?.tenantSigned && agreement?.landlordSigned;
  const unlocked = ["Approved", "Confirmed", "Paid"].includes(booking?.status);

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-5xl">
        <Link to={isTenant ? "/tenant/bookings" : "/landlord/bookings"} className="no-print inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-accent mb-6">
          <ArrowLeft size={16} /> Back to bookings
        </Link>

        <span className="eyebrow">Step 4 · Digital agreement</span>
        <h2 className="page-title mb-2">Rental Agreement</h2>
        <p className="page-subtitle mb-8">Both parties review and sign the terms for {booking?.room?.title}.</p>

        {!unlocked ? (
          <div className="empty-state">
            <FileText size={28} className="text-accent mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 mb-1">Agreement not available yet</h3>
            <p className="text-sm">The landlord needs to approve your booking first.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-bold text-slate-900">Agreement document</h3>
                <div className="no-print flex items-center gap-2">
                  <button onClick={() => window.print()} className="btn-secondary !py-1.5 !text-xs">
                    <Printer size={14} /> Print
                  </button>
                  <button onClick={download} className="btn-secondary !py-1.5 !text-xs">
                    <Download size={14} /> Download copy
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-5 max-h-[560px] overflow-auto">
                {agreement?.text}
              </pre>
              <p className="text-xs text-slate-400 mt-3 flex items-start gap-1.5">
                <ShieldCheck size={14} className="shrink-0 mt-0.5 text-accent" />
                This is an in-app record of agreement between the parties, not a legally certified e-signature.
              </p>
            </div>

            <div className="lg:col-span-2 space-y-5">
              <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-4">Signatures</h3>
                <div className="space-y-3">
                  <div className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${agreement?.tenantSigned ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50"}`}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tenant</p>
                      <p className="text-sm font-semibold text-slate-900">{agreement?.tenantName}</p>
                      {agreement?.tenantSignature && <p className="text-xs italic text-slate-600">Signed: {agreement.tenantSignature}</p>}
                    </div>
                    {agreement?.tenantSigned ? <CheckCircle2 size={20} className="text-emerald-600 shrink-0" /> : <Clock size={20} className="text-slate-400 shrink-0" />}
                  </div>
                  <div className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${agreement?.landlordSigned ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50"}`}>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Landlord</p>
                      <p className="text-sm font-semibold text-slate-900">{agreement?.landlordName}</p>
                      {agreement?.landlordSignature && <p className="text-xs italic text-slate-600">Signed: {agreement.landlordSignature}</p>}
                    </div>
                    {agreement?.landlordSigned ? <CheckCircle2 size={20} className="text-emerald-600 shrink-0" /> : <Clock size={20} className="text-slate-400 shrink-0" />}
                  </div>
                </div>

                {mySigned ? (
                  <p className="text-sm font-semibold text-emerald-700 mt-5 flex items-center gap-2">
                    <CheckCircle2 size={16} /> You have signed. Waiting for the other party.
                  </p>
                ) : (
                  <form onSubmit={sign} className="mt-5">
                    <label className="label">Type your full name to sign</label>
                    <input
                      value={signature}
                      onChange={(e) => setSignature(e.target.value)}
                      placeholder="Your full legal name"
                      className="input"
                      required
                    />
                    <button type="submit" disabled={signing} className="btn-primary w-full mt-3">
                      <PenLine size={16} /> {signing ? "Signing..." : "Sign Agreement"}
                    </button>
                  </form>
                )}
                {!otherSigned && !mySigned && (
                  <p className="text-xs text-slate-400 mt-3">Once both parties sign, move-in details can be shared.</p>
                )}
              </div>

              {completed && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="font-bold text-sm text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 size={17} /> Agreement completed
                  </p>
                  <p className="text-xs text-emerald-800 mt-1.5">
                    Both parties signed on {new Date(agreement.completedAt).toLocaleDateString("en-GB")}.
                  </p>
                  <Link to={`/move-in/${bookingId}`} className="btn-primary w-full !py-2 !text-sm mt-4">
                    <DoorOpen size={15} /> View Move-in Details
                  </Link>
                </div>
              )}

              <div className="card p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Financial summary</p>
                <p className="text-sm text-slate-700">Monthly rent: <strong>Rs. {Number(breakdown?.firstMonthRent || 0).toLocaleString()}</strong></p>
                <p className="text-sm text-slate-700">Security deposit: <strong>Rs. {Number(breakdown?.securityDeposit || 0).toLocaleString()}</strong></p>
                <p className="text-sm text-slate-700">Total paid: <strong>Rs. {Number(booking?.payment?.amount || breakdown?.total || 0).toLocaleString()}</strong></p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
