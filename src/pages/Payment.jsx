import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ShieldCheck, Receipt, BadgeCheck,
  Smartphone, Lock, FileText, Printer, Loader2, AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import Spinner from "../components/Spinner";
import { formatDeadline } from "../utils/bookingStatus";

function getTokenUserId() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload?.id || null;
  } catch {
    return null;
  }
}

const Row = ({ label, value, hint, strong }) => (
  <div className={`flex items-start justify-between gap-4 py-3 ${strong ? "border-t border-slate-200 font-bold text-slate-900" : "border-b border-slate-100 text-slate-600"}`}>
    <div>
      <p className={`text-sm ${strong ? "" : "font-medium"}`}>{label}</p>
      {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
    </div>
    <span className={strong ? "text-xl font-extrabold" : "text-sm font-semibold text-slate-900 whitespace-nowrap"}>
      Rs. {Number(value || 0).toLocaleString()}
    </span>
  </div>
);

export default function Payment() {
  const { bookingId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const verifiedPidxRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Failed to load booking");
      setData(body);
      return body;
    } catch (err) {
      toast.error(err.message);
      navigate("/tenant/bookings");
      return null;
    } finally {
      setLoading(false);
    }
  }, [bookingId, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  // Handle Khalti redirect callback (?pidx=...&status=...)
  useEffect(() => {
    const pidx = searchParams.get("pidx");
    const status = searchParams.get("status");
    if (!pidx || !data?.booking) return;
    if (verifiedPidxRef.current === pidx) return;

    if (status && status !== "Completed") {
      verifiedPidxRef.current = pidx;
      setPaymentError(`Khalti payment was not completed (status: ${status}). You can try again below.`);
      setSearchParams({}, { replace: true });
      return;
    }

    if (data.booking.status === "Paid") {
      verifiedPidxRef.current = pidx;
      setSearchParams({}, { replace: true });
      return;
    }

    verifiedPidxRef.current = pidx;
    const verify = async () => {
      setVerifying(true);
      setPaymentError("");
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/bookings/${bookingId}/khalti/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ pidx }),
        });
        const body = await res.json();
        if (!res.ok) {
          const msg = body.message || "Khalti payment verification failed";
          setPaymentError(msg);
          toast.error(msg);
          if (body.refundRequired) {
            await load();
            setSearchParams({}, { replace: true });
          }
          return;
        }
        toast.success(body.message || "Khalti payment verified!");
        setSearchParams({}, { replace: true });
        await load();
      } catch {
        const msg = "Unable to verify payment with server";
        setPaymentError(msg);
        toast.error(msg);
      } finally {
        setVerifying(false);
      }
    };

    verify();
  }, [searchParams, data?.booking, bookingId, load, setSearchParams]);

  const payWithKhalti = async () => {
    setPaying(true);
    setPaymentError("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/bookings/${bookingId}/khalti/initiate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) {
        const msg = body.message || "Failed to initiate Khalti payment";
        setPaymentError(msg);
        toast.error(msg);
        return;
      }
      window.location.href = body.payment_url;
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="page-shell">
        <Navbar />
        <div className="page-container">
          <Spinner />
        </div>
      </div>
    );
  }

  const { booking, breakdown } = data || {};
  const currentUserId = getTokenUserId();
  const isOwner = Boolean(
    currentUserId && (booking?.room?.owner?._id || booking?.room?.owner) === currentUserId
  ) || localStorage.getItem("role") === "landlord";
  const paid = booking?.status === "Paid";
  const roomPaused = Boolean(booking?.room?.isPaused || booking?.room?.adminHidden);
  const roomUnavailable = booking?.room?.isAvailable === false;
  const canPay =
    !isOwner &&
    ["Approved", "Confirmed"].includes(booking?.status) &&
    !roomPaused &&
    !roomUnavailable;

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-5xl">
        <Link
          to={isOwner ? "/landlord/bookings" : "/tenant/bookings"}
          className="no-print inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-accent mb-6"
        >
          <ArrowLeft size={16} /> Back to bookings
        </Link>

        <span className="eyebrow">
          {isOwner ? (paid ? "Payment receipt" : "Tenant payment status") : "Step 3 · Khalti Sandbox Payment"}
        </span>
        <h2 className="page-title mb-2">{isOwner && !paid ? "Awaiting Tenant Payment" : "Payment & Breakdown"}</h2>
        <p className="page-subtitle mb-8">
          {isOwner
            ? `Payment details for ${booking?.room?.title}.`
            : `Review every charge before reserving ${booking?.room?.title}.`}
        </p>

        {verifying && (
          <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 flex items-center gap-3 text-sm font-semibold text-slate-800">
            <Loader2 size={18} className="animate-spin text-accent" />
            Verifying your Khalti payment with the server...
          </div>
        )}

        {paymentError && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5 text-sm text-rose-800">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{paymentError}</span>
          </div>
        )}

        {["Approved", "Confirmed"].includes(booking?.status) && booking?.paymentDeadline && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-sm text-amber-900">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>
              Payment deadline: <strong>{new Date(booking.paymentDeadline).toLocaleString("en-GB")}</strong>{" "}
              ({formatDeadline(booking.paymentDeadline)}). Complete payment before then to keep this reservation.
            </span>
          </div>
        )}

        {booking?.closeReason === "payment_expired" && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-sm text-amber-900">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>
              This booking expired because the payment deadline passed. Please apply again if the room is still available.
            </span>
          </div>
        )}

        {booking?.payment?.refundRequired && !paid && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5 text-sm text-amber-900 space-y-2">
            <p className="font-bold flex items-center gap-2">
              <AlertCircle size={17} /> Payment received, but room unavailable
            </p>
            <p className="text-xs leading-relaxed">
              This room is no longer available, so the booking could not be confirmed. A Khalti payment of{" "}
              <strong>Rs. {Number(booking.payment?.amount || 0).toLocaleString()}</strong> was received and has been flagged for refund.
            </p>
            <p className="text-xs text-amber-800">
              Reference (Txn): <strong>{booking.payment?.transactionId || booking.payment?.pidx}</strong> — please contact Aawash support with this reference to process the refund.
            </p>
            <div className="no-print pt-2">
              <Link to="/room" className="btn-primary !py-2 !text-xs">Browse Available Rooms</Link>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 card p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-4">
              <Receipt size={18} className="text-accent" />
              <h3 className="font-bold text-slate-900">Price breakdown</h3>
            </div>
            <p className="text-sm text-slate-500 mb-4">
              {booking?.room?.title} · {booking?.room?.locationName}
            </p>
            <Row label="Booking token" value={breakdown?.bookingToken} hint="10% of monthly rent to reserve the property" />
            <Row label="Security deposit" value={breakdown?.securityDeposit} hint="Refundable subject to property condition" />
            <Row label="First month's rent" value={breakdown?.firstMonthRent} hint={`Monthly rent for ${booking?.room?.category || "property"}`} />
            <Row label="Platform service fee" value={breakdown?.serviceFee} hint="5% of monthly rent" />
            <Row label="Total due" value={breakdown?.total} strong />

            {paid && (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                  <BadgeCheck size={17} /> Khalti payment verified · Booking confirmed
                </div>
                <p className="text-xs text-emerald-800 mt-1.5">
                  Receipt: <strong>{booking.payment?.receiptNo}</strong>
                  {booking.payment?.transactionId ? ` · Txn: ${booking.payment.transactionId}` : ""}
                  {booking.payment?.sandbox ? " · Sandbox" : ""}
                </p>
                <div className="no-print flex flex-wrap gap-2 mt-4">
                  <Link to={`/agreement/${bookingId}`} className="btn-primary !py-2 !text-sm">
                    <FileText size={15} /> Sign Rental Agreement
                  </Link>
                  <Link to={`/move-in/${bookingId}`} className="btn-secondary !py-2 !text-sm">
                    Move-in Details
                  </Link>
                  <button onClick={() => window.print()} className="btn-secondary !py-2 !text-sm">
                    <Printer size={15} /> Print Receipt
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 card p-6 sm:p-8 h-fit">
            <div className="flex items-center gap-2 mb-4">
              <Smartphone size={18} className="text-purple-700" />
              <h3 className="font-bold text-slate-900">{isOwner ? "Payment status" : "Pay with Khalti"}</h3>
            </div>

            {paid ? (
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  Paid via <strong>Khalti{booking.payment?.sandbox ? " (Sandbox)" : ""}</strong> on{" "}
                  {new Date(booking.payment?.paidAt).toLocaleDateString("en-GB")}.
                </p>
                {booking.moveOut?.endedAt && (
                  <p className="text-xs bg-slate-50 border border-slate-200 text-slate-700 rounded-lg p-2.5 mt-2 leading-relaxed">
                    Tenancy ended · Move-out date:{" "}
                    <strong>{new Date(booking.moveOut.moveOutDate || booking.moveOut.endedAt).toLocaleDateString("en-GB")}</strong>.
                    This receipt remains valid proof of your completed payment.
                  </p>
                )}
                {isOwner && (
                  <Link to="/landlord/earnings" className="inline-block text-xs font-semibold text-accent hover:underline pt-1">
                    View payout status →
                  </Link>
                )}
              </div>
            ) : booking?.payment?.refundRequired ? (
              <div className="space-y-2 text-sm text-amber-900">
                <p className="font-bold">Refund flagged</p>
                <p className="text-xs leading-relaxed">
                  {isOwner
                    ? "This payment was not applied to the booking and must be refunded to the tenant."
                    : "This payment was not applied to a booking and is queued for refund via Khalti."}
                </p>
              </div>
            ) : isOwner ? (
              roomPaused || roomUnavailable ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-1.5">
                  <p className="font-bold">{roomPaused ? "Listing paused / hidden" : "Room not available"}</p>
                  <p className="text-xs leading-relaxed">
                    {roomPaused
                      ? "Payments are disabled while this listing is paused or hidden. Resume the listing to allow the tenant to pay."
                      : "This room is currently occupied or unavailable, so this booking cannot accept payment."}
                  </p>
                </div>
              ) : ["Rejected", "Cancelled"].includes(booking?.status) ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-1.5">
                  <p className="font-bold">Booking {booking.status.toLowerCase()}</p>
                  <p className="text-xs leading-relaxed">
                    {booking?.closeReason === "room_booked"
                      ? "This application was closed because the room was booked by another tenant."
                      : "This booking is no longer awaiting payment."}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
                  <p className="font-bold">Waiting for tenant payment</p>
                  <p className="text-xs leading-relaxed">
                    Only the tenant ({booking?.tenant?.firstName} {booking?.tenant?.lastName}) can pay for this booking.
                    You&apos;ll be notified as soon as their Khalti payment is verified.
                  </p>
                </div>
              )
            ) : canPay ? (
              <>
                <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm text-purple-900">Khalti ePayment</p>
                    <span className="badge bg-purple-100 text-purple-800">Sandbox</span>
                  </div>
                  <p className="text-xs text-purple-800 mt-1.5 leading-relaxed">
                    You will be redirected to Khalti&apos;s secure test checkout to complete payment, then brought back here automatically for verification.
                  </p>
                </div>

                <button
                  onClick={payWithKhalti}
                  disabled={paying || verifying}
                  className="w-full mt-5 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#5C2D91] text-white font-semibold hover:bg-[#4b2377] active:bg-[#3c1c60] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {paying ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Redirecting to Khalti...
                    </>
                  ) : (
                    <>
                      <Lock size={16} /> Pay Rs. {Number(breakdown?.total || 0).toLocaleString()} with Khalti
                    </>
                  )}
                </button>

                <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800">Khalti Sandbox test credentials</p>
                  <p>Test ID: <strong>9800000000</strong> – <strong>9800000005</strong></p>
                  <p>MPIN: <strong>1111</strong> · OTP: <strong>987654</strong></p>
                </div>

                <p className="text-xs text-slate-400 mt-3 flex items-start gap-1.5">
                  <ShieldCheck size={14} className="shrink-0 mt-0.5 text-accent" />
                  Amount is verified server-side via Khalti Lookup API before confirming your booking.
                </p>
              </>
            ) : (
              <div className="space-y-3 text-sm text-slate-600">
                <p>
                  {booking?.closeReason === "room_booked"
                    ? "This room was booked by another tenant, so this booking was closed."
                    : roomPaused && !paid
                      ? "This listing is currently paused or hidden, so payments are temporarily disabled. Your approved booking is saved — you can pay once the landlord resumes the listing."
                      : roomUnavailable && ["Approved", "Confirmed"].includes(booking?.status)
                        ? "This room has already been booked and can no longer accept payment."
                        : ["Rejected", "Cancelled"].includes(booking?.status)
                          ? `This booking has been ${booking.status.toLowerCase()} and can no longer be paid.`
                          : paid
                            ? "Payment for this booking has already been completed."
                            : <>Payment unlocks once your booking is approved. Current status: <strong>{booking?.status}</strong>.</>}
                </p>
                {(["Rejected", "Cancelled"].includes(booking?.status) || (!paid && (roomPaused || roomUnavailable))) && (
                  <Link to="/room" className="btn-secondary w-full !py-2 !text-sm">Browse Available Rooms</Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
