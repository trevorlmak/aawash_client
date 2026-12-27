import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, CalendarDays, FileText, DoorOpen, Receipt, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";
import { statusBadge, statusLabel } from "../../utils/bookingStatus";

export default function LandlordBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

    fetchBookings();
  }, []);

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
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span className={`badge border ${statusBadge(b.status)}`}>
                    {statusLabel(b.status)}
                  </span>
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
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/agreement/${b._id}`} className="btn-primary !py-2 !text-sm">
                        <FileText size={15} /> Agreement
                      </Link>
                      <Link to={`/move-in/${b._id}`} className="btn-secondary !py-2 !text-sm">
                        <DoorOpen size={15} /> Move-in Details
                      </Link>
                      <Link to={`/pay/${b._id}`} className="btn-secondary !py-2 !text-sm">
                        <Receipt size={15} /> Receipt
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
