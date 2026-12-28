import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, DoorOpen, CalendarDays, Receipt, FileText,
  MapPin, CheckCircle2, ShieldCheck, Send, Printer,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import Spinner from "../components/Spinner";

export default function MoveIn() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [instructions, setInstructions] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Failed to load move-in details");
      setData(body);
      setDate(body.moveIn?.date ? new Date(body.moveIn.date).toISOString().slice(0, 10) : "");
      setInstructions(body.moveIn?.instructions || "");
    } catch (err) {
      toast.error(err.message);
      navigate("/tenant/bookings");
    } finally {
      setLoading(false);
    }
  }, [bookingId, navigate]);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/bookings/${bookingId}/move-in`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ date, instructions }),
      });
      const body = await res.json();
      if (!res.ok) return toast.error(body.message || "Failed to save");
      toast.success("Move-in details shared with the tenant");
      load();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="page-shell"><Navbar /><div className="page-container"><Spinner /></div></div>;
  const { booking, agreement, breakdown } = data || {};
  const isOwner = localStorage.getItem("role") === "landlord";
  const paid = booking?.status === "Paid";
  const moveIn = booking?.moveIn;

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-5xl">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link to={isOwner ? "/landlord/bookings" : "/tenant/bookings"} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-accent">
            <ArrowLeft size={16} /> Back to bookings
          </Link>
          {paid && (
            <button onClick={() => window.print()} className="btn-secondary !py-1.5 !text-xs">
              <Printer size={14} /> Print Summary
            </button>
          )}
        </div>

        <span className="eyebrow">Step 5 · Move in</span>
        <h2 className="page-title mb-2">Booking Confirmation &amp; Move-in</h2>
        <p className="page-subtitle mb-8">Everything you need for {booking?.room?.title} in one place.</p>

        {!paid ? (
          <div className="empty-state">
            <DoorOpen size={28} className="text-accent mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 mb-1">Complete payment first</h3>
            <p className="text-sm mb-5">Move-in details unlock after the booking is paid.</p>
            <Link to={`/pay/${bookingId}`} className="btn-primary">Go to Payment</Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <p className="font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 size={19} /> Booking confirmed · Paid
                </p>
                <p className="text-sm text-emerald-900 mt-1.5">
                  {booking?.room?.title} is reserved for {agreement?.tenantName}.
                </p>
                <p className="text-xs text-emerald-800 mt-1">
                  Receipt {booking?.payment?.receiptNo} · {booking?.payment?.sandbox ? "Sandbox payment" : "Verified payment"}
                </p>
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <CalendarDays size={18} className="text-accent" /> Move-in details
                </h3>
                {moveIn?.date || moveIn?.instructions ? (
                  <div className="space-y-3">
                    {moveIn.date && (
                      <div className="flex items-center gap-2 text-sm text-slate-800">
                        <CalendarDays size={16} className="text-accent" />
                        <strong>Date:</strong> {new Date(moveIn.date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      </div>
                    )}
                    {moveIn.instructions && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Instructions from landlord</p>
                        <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{moveIn.instructions}</p>
                      </div>
                    )}
                    <p className="text-xs text-slate-400">
                      Shared on {new Date(moveIn.confirmedAt || moveIn.createdAt || Date.now()).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    {isOwner
                      ? "No move-in date shared yet. Use the form to send details to your tenant."
                      : "Your landlord hasn't shared move-in details yet. We'll notify you as soon as they do."}
                  </p>
                )}
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-3">Address</h3>
                <p className="text-sm text-slate-700 flex items-start gap-2">
                  <MapPin size={16} className="text-accent shrink-0 mt-0.5" />
                  {booking?.room?.locationName}{booking?.room?.address ? `, ${booking.room.address}` : ""}
                </p>
                <Link to={`/room/${booking?.room?._id || ""}`} className="inline-block text-xs font-semibold text-accent mt-3 hover:underline">
                  View property &amp; map →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-5">
              <div className="card p-6">
                <h3 className="font-bold text-slate-900 mb-4">Documents &amp; receipt</h3>
                <div className="space-y-3">
                  <Link to={`/agreement/${bookingId}`} className="btn-secondary w-full !py-2.5 !text-sm justify-start">
                    <FileText size={16} /> Rental Agreement
                    {agreement?.completedAt && <CheckCircle2 size={15} className="text-emerald-600 ml-auto" />}
                  </Link>
                  <Link to={`/pay/${bookingId}`} className="btn-secondary w-full !py-2.5 !text-sm justify-start">
                    <Receipt size={16} /> Payment Receipt
                  </Link>
                </div>
                <div className="border-t border-slate-100 mt-4 pt-4 text-sm text-slate-600 space-y-1.5">
                  <p className="flex justify-between"><span>Rent</span><strong>Rs. {Number(breakdown?.firstMonthRent || 0).toLocaleString()}</strong></p>
                  <p className="flex justify-between"><span>Deposit</span><strong>Rs. {Number(breakdown?.securityDeposit || 0).toLocaleString()}</strong></p>
                  <p className="flex justify-between"><span>Total paid</span><strong>Rs. {Number(booking?.payment?.amount || breakdown?.total || 0).toLocaleString()}</strong></p>
                </div>
              </div>

              {isOwner && (
                <div className="card p-6">
                  <h3 className="font-bold text-slate-900 mb-4">Share move-in details</h3>
                  <form onSubmit={save} className="space-y-3">
                    <div>
                      <label className="label">Move-in date</label>
                      <input type="date" min={(() => { const d = new Date(); const p = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); })()} value={date} onChange={(e) => setDate(e.target.value)} className="input" required />
                    </div>
                    <div>
                      <label className="label">Instructions</label>
                      <textarea
                        rows={4}
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Key handover time, documents to bring, contact number..."
                        className="input"
                      />
                    </div>
                    <button type="submit" disabled={saving} className="btn-primary w-full !py-2.5 !text-sm">
                      <Send size={15} /> {saving ? "Saving..." : "Save & Notify Tenant"}
                    </button>
                  </form>
                </div>
              )}

              <p className="text-xs text-slate-500 flex items-start gap-1.5 px-1">
                <ShieldCheck size={14} className="shrink-0 mt-0.5 text-accent" />
                Keep your receipt and signed agreement for your records.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
