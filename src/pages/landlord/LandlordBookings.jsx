import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, CalendarDays, FileText, DoorOpen, Receipt, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";
import { formatDeadline, statusBadge, statusLabel } from "../../utils/bookingStatus";

const todayLocal = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export default function LandlordBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [endTarget, setEndTarget] = useState(null);
  const [endForm, setEndForm] = useState({ moveOutDate: todayLocal(), note: "", keepHidden: false });
  const [ending, setEnding] = useState(false);

  const fetchBookings = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch {
      toast.error("Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const openEndModal = (b) => {
    setEndTarget(b);
    setEndForm({
      moveOutDate: todayLocal(),
      note: "",
      keepHidden: Boolean(b.room?.isPaused),
    });
  };

  const handleEndTenancy = async (e) => {
    e.preventDefault();
    if (!endTarget) return;
    setEnding(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/bookings/${endTarget._id}/end-tenancy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          moveOutDate: endForm.moveOutDate,
          note: endForm.note,
          keepHidden: endForm.keepHidden,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to end tenancy");
        return;
      }
      toast.success(data.message || "Tenancy ended");
      setEndTarget(null);
      await fetchBookings();
    } catch {
      toast.error("Error ending tenancy");
    } finally {
      setEnding(false);
    }
  };

  const updateStatus = async (bookingId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/bookings/${bookingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(`Booking ${newStatus.toLowerCase()} successfully`);
        setBookings((prev) =>
          prev.map((b) => (b._id === bookingId ? { ...b, status: newStatus } : b))
        );
      } else {
        toast.error(data.message || "Failed to update booking");
      }
    } catch {
      toast.error("Error updating booking");
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Requests</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">Tenant Bookings</h2>
            <p className="page-subtitle">Review applications for your properties.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/landlord/visits" className="btn-secondary !py-2 !text-sm">
              <CalendarDays size={15} /> Visit Requests
            </Link>
            {!loading && (
              <span className="badge bg-blue-50 text-accent !px-3 !py-1.5">
                <CalendarDays size={14} /> {bookings.length} requests
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <CalendarDays size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No bookings found</h3>
            <p className="text-sm">Booking requests for your rooms will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {bookings.map((b) => (
              <div key={b._id} className="card p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-12 w-12 rounded-xl bg-blue-50 text-accent flex items-center justify-center font-bold shrink-0">
                    {b.tenant?.firstName?.[0] || "?"}{b.tenant?.lastName?.[0] || ""}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 truncate">
                      {b.room?.title || "Untitled Room"}
                    </h3>
                    <p className="text-sm text-slate-600">
                      Tenant: <span className="font-semibold">{b.tenant?.firstName} {b.tenant?.lastName}</span>
                    </p>
                    <p className="text-xs text-slate-400 truncate">{b.tenant?.email}{b.tenant?.phone ? ` · ${b.tenant.phone}` : ""}</p>
                    {b.status === "Paid" && b.payment?.receiptNo && (
                      <p className="text-xs text-emerald-700 font-medium mt-1">
                        Receipt: {b.payment.receiptNo}{b.payment.sandbox ? " (sandbox)" : ""}
                        {b.agreement?.completedAt ? " · Agreement signed" : ""}
                      </p>
                    )}
                    {b.moveOut?.endedAt && (
                      <p className="text-xs text-slate-700 mt-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 max-w-md">
                        Tenancy ended · Move-out: {new Date(b.moveOut.moveOutDate || b.moveOut.endedAt).toLocaleDateString("en-GB")}
                        {b.moveOut.note ? ` · "${b.moveOut.note}"` : ""}
                        <span className="block text-slate-500 mt-0.5">
                          {b.room?.isPaused ? "Listing remains paused." : "Room is vacant and re-listed (unless hidden by admin)."}
                        </span>
                      </p>
                    )}
                    {b.closeReason === "room_booked" && (
                      <p className="text-xs text-slate-500 mt-1">
                        Closed automatically because another tenant booked this room.
                      </p>
                    )}
                    {b.closeReason === "payment_expired" && (
                      <p className="text-xs text-amber-700 font-medium mt-1">
                        Expired: tenant did not complete payment before the deadline.
                      </p>
                    )}
                    {b.closeReason === "application_expired" && (
                      <p className="text-xs text-amber-700 font-medium mt-1">
                        Expired: application was not reviewed before the deadline.
                      </p>
                    )}
                    {b.status === "Applied" && b.applicationDeadline && (
                      <p className="text-xs text-slate-500 mt-1">
                        Review deadline: {formatDeadline(b.applicationDeadline)}
                      </p>
                    )}
                    {["Approved", "Confirmed"].includes(b.status) && b.paymentDeadline && (
                      <p className="text-xs text-amber-700 font-medium mt-1">
                        Payment due: {formatDeadline(b.paymentDeadline)}
                      </p>
                    )}
                    {b.payment?.refundRequired && (
                      <p className="text-xs text-amber-700 font-medium mt-1">
                        Refund pending: tenant payment received, but room was unavailable.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  {b.moveOut?.endedAt ? (
                    <span className="badge border bg-slate-100 text-slate-600 border-slate-200">Tenancy ended</span>
                  ) : (
                    <span className={`badge border ${statusBadge(b.status, b.closeReason)}`}>
                      {statusLabel(b.status, b.closeReason)}
                    </span>
                  )}
                  {b.tenant?._id && (
                    <Link to={`/chat?user=${b.tenant._id}`} className="btn-secondary !py-2 !text-sm">
                      <MessageSquare size={15} /> Message
                    </Link>
                  )}
                  {b.status === "Applied" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => updateStatus(b._id, "Approved")}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
                      >
                        <Check size={15} /> Approve
                      </button>
                      <button
                        onClick={() => updateStatus(b._id, "Rejected")}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition"
                      >
                        <X size={15} /> Reject
                      </button>
                    </div>
                  )}
                  {b.status === "Approved" && (
                    <Link to={`/agreement/${b._id}`} className="btn-secondary !py-2 !text-sm">
                      <FileText size={15} /> Agreement
                    </Link>
                  )}
                  {b.status === "Paid" && (
                    <div className="flex flex-wrap gap-2 justify-end max-w-md">
                      <Link to={`/agreement/${b._id}`} className={b.moveOut?.endedAt ? "btn-secondary !py-2 !text-sm" : "btn-primary !py-2 !text-sm"}>
                        <FileText size={15} /> Agreement
                      </Link>
                      {!b.moveOut?.endedAt && (
                        <Link to={`/move-in/${b._id}`} className="btn-secondary !py-2 !text-sm">
                          <DoorOpen size={15} /> Move-in Details
                        </Link>
                      )}
                      <Link to={`/pay/${b._id}`} className="btn-secondary !py-2 !text-sm">
                        <Receipt size={15} /> Receipt
                      </Link>
                      {!b.moveOut?.endedAt && (
                        <button
                          onClick={() => openEndModal(b)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 transition"
                        >
                          <DoorOpen size={15} /> End tenancy
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {endTarget && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center z-50 p-4" onClick={() => !ending && setEndTarget(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
              <DoorOpen size={22} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">End tenancy &amp; move-out</h3>
            <p className="text-sm text-slate-600 mb-5">
              End the active tenancy for <strong>{endTarget.room?.title}</strong> with{" "}
              <strong>{endTarget.tenant?.firstName} {endTarget.tenant?.lastName}</strong>. Their payment receipt,
              signed agreement, and your earnings records are preserved.
            </p>

            <form onSubmit={handleEndTenancy} className="space-y-4">
              <div>
                <label className="label">Move-out date</label>
                <input
                  type="date"
                  value={endForm.moveOutDate}
                  onChange={(e) => setEndForm((prev) => ({ ...prev, moveOutDate: e.target.value }))}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Note (optional)</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={endForm.note}
                  onChange={(e) => setEndForm((prev) => ({ ...prev, note: e.target.value }))}
                  placeholder="e.g. Tenant relocated; keys returned and inspection done."
                  className="input"
                />
              </div>
              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={endForm.keepHidden}
                  onChange={(e) => setEndForm((prev) => ({ ...prev, keepHidden: e.target.checked }))}
                  className="accent-ink h-4 w-4 mt-0.5"
                />
                <span>
                  Keep listing hidden after move-out
                  <span className="block text-xs text-slate-500">
                    Leave unchecked to automatically re-list the vacant room in search right away.
                  </span>
                </span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={ending}
                  onClick={() => setEndTarget(null)}
                  className="btn-secondary !py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={ending || !endForm.moveOutDate}
                  className="btn-primary !py-2.5 disabled:opacity-60"
                >
                  {ending ? "Ending tenancy..." : "Confirm Move-out"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
