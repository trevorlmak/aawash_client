import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, MapPin, XCircle, ArrowRight, CreditCard, FileText, DoorOpen, Receipt, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";
import useMyBookings from "../../hooks/useMyBookings";
import { formatDeadline, statusBadge, statusLabel } from "../../utils/bookingStatus";

const CANCELLABLE = ["Applied", "Approved", "Confirmed"];

export default function Bookings() {
  const { bookings, loading, refresh } = useMyBookings();
  const [cancellingId, setCancellingId] = useState(null);

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setCancellingId(bookingId);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/tenant/bookings/${bookingId}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Booking cancelled");
        await refresh();
      } else {
        toast.error(data.message || "Failed to cancel booking");
      }
    } catch {
      toast.error("Error cancelling booking");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">My reservations</span>
        <h2 className="page-title mb-2">My Bookings</h2>
        <p className="page-subtitle mb-8">Track your booking requests and stay updated.</p>

        {loading ? (
          <Spinner />
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <CalendarDays size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No bookings yet</h3>
            <p className="text-sm mb-5">You haven&apos;t booked any rooms yet.</p>
            <Link to="/room" className="btn-primary">
              Browse Listings <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-5">
            {bookings.map((b) => (
              <div key={b._id} className="card p-4 sm:p-5 flex flex-col sm:flex-row gap-5">
                <Link to={`/room/${b.room?._id}`} className="shrink-0">
                  <img
                    src={b.room?.images?.[0] || "/no-image.jpg"}
                    alt={b.room?.title}
                    className="w-full sm:w-52 h-40 sm:h-36 object-cover rounded-xl bg-slate-100"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/room/${b.room?._id}`}
                        className="text-lg font-bold text-slate-900 hover:text-accent"
                      >
                        {b.room?.title || "Untitled Room"}
                      </Link>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin size={14} className="text-accent" /> {b.room?.locationName}
                      </p>
                    </div>
                    {b.moveOut?.endedAt ? (
                      <span className="badge border bg-slate-100 text-slate-600 border-slate-200">Tenancy ended</span>
                    ) : (
                      <span className={`badge border ${statusBadge(b.status, b.closeReason)}`}>
                        {statusLabel(b.status, b.closeReason)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4 text-sm text-slate-600">
                    <span><strong className="text-slate-900">Rs. {b.room?.price?.toLocaleString()}</strong> / month</span>
                    {b.checkInDate && <span>Check-in: {new Date(b.checkInDate).toLocaleDateString()}</span>}
                    {b.checkOutDate && <span>Check-out: {new Date(b.checkOutDate).toLocaleDateString()}</span>}
                  </div>

                  {b.status === "Applied" && (
                    <p className="text-xs text-slate-500 mt-3">
                      Waiting for the landlord to review your request
                      {b.applicationDeadline ? ` · Expires ${new Date(b.applicationDeadline).toLocaleString("en-GB")} (${formatDeadline(b.applicationDeadline)})` : ""}.
                    </p>
                  )}
                  {["Approved", "Confirmed"].includes(b.status) && (
                    <p className="text-xs text-slate-500 mt-3">
                      Approved! Review the price breakdown and complete payment to confirm your booking.
                      {b.paymentDeadline && (
                        <span className="ml-1 font-semibold text-amber-700">
                          Pay within {formatDeadline(b.paymentDeadline)} (by {new Date(b.paymentDeadline).toLocaleString("en-GB")}).
                        </span>
                      )}
                    </p>
                  )}
                  {["Approved", "Confirmed"].includes(b.status) && b.room?.isPaused && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                      This listing is temporarily paused by the landlord, so payment is on hold until it is resumed.
                    </p>
                  )}
                  {b.status === "Paid" && !b.moveOut?.endedAt && (
                    <p className="text-xs text-slate-500 mt-3">
                      Payment recorded ({b.payment?.receiptNo || "Receipt"}). Sign the agreement and check move-in details.
                    </p>
                  )}
                  {b.status === "Paid" && b.moveOut?.endedAt && (
                    <p className="text-xs text-slate-600 mt-3 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                      Tenancy ended on{" "}
                      <strong>{new Date(b.moveOut.moveOutDate || b.moveOut.endedAt).toLocaleDateString("en-GB")}</strong>
                      {b.moveOut.note ? ` · ${b.moveOut.note}` : ""}. Your receipt and signed agreement remain available below.
                    </p>
                  )}
                  {b.closeReason === "room_booked" && (
                    <p className="text-xs text-slate-500 mt-3">
                      This room was booked by another tenant, so your application was closed.
                    </p>
                  )}
                  {b.closeReason === "payment_expired" && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                      Your approved booking expired because payment was not completed before the deadline. You can re-apply if the room is still listed.
                    </p>
                  )}
                  {b.closeReason === "application_expired" && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                      This application expired because it was not reviewed in time. You can submit a new request if the room is still available.
                    </p>
                  )}
                  {b.payment?.refundRequired && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                      Your Khalti payment for this booking was received but could not be applied, so it has been flagged for refund.{" "}
                      <Link to={`/pay/${b._id}`} className="font-semibold underline">View refund reference</Link>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    {["Approved", "Confirmed"].includes(b.status) && (
                      <Link to={`/pay/${b._id}`} className="btn-primary !py-2 !text-sm">
                        <CreditCard size={15} /> Pay &amp; Confirm
                      </Link>
                    )}
                    {b.status === "Paid" && (
                      <>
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
                      </>
                    )}
                    {b.room?.owner && (
                      <Link
                        to={`/chat?user=${b.room.owner._id || b.room.owner}`}
                        className="btn-secondary !py-2 !text-sm"
                      >
                        <MessageSquare size={15} /> Message Landlord
                      </Link>
                    )}
                    {CANCELLABLE.includes(b.status) && (
                      <button
                        onClick={() => handleCancel(b._id)}
                        disabled={cancellingId === b._id}
                        className="btn-danger !py-2 !text-sm"
                      >
                        <XCircle size={15} /> {cancellingId === b._id ? "Cancelling..." : "Cancel Booking"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
