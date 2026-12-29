import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  MapPin, Wifi, Car, Bath, ArrowLeft, Send, User, Tag, Home,
  XCircle, CalendarDays, BedDouble, BadgeCheck, Heart,
  Video, Compass, ShieldCheck, FileText, CreditCard, DoorOpen, ExternalLink, MessageSquare, Receipt,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import Spinner from "../components/Spinner";
import useMyBookings from "../hooks/useMyBookings";
import useFavorites from "../hooks/useFavorites";
import { isActiveBooking, statusBadge, statusLabel } from "../utils/bookingStatus";

const amenityIcons = { WiFi: Wifi, Parking: Car, "Attached Bathroom": Bath };
const STEPS = ["Schedule visit", "Reserve", "Pay", "Sign agreement", "Move in"];

function youtubeEmbed(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") && u.searchParams.get("v")) {
      return `https://www.youtube.com/embed/${u.searchParams.get("v")}`;
    }
    if (u.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
  } catch {}
  return null;
}

function isDirectVideo(url) {
  if (!url) return false;
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url) || url.includes("/video/upload/");
}

function getTokenUserId() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1]))?.id || null;
  } catch {
    return null;
  }
}

export default function RoomDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [slots, setSlots] = useState([]);
  const [visitForm, setVisitForm] = useState({ date: "", timeSlot: "", notes: "" });
  const [visiting, setVisiting] = useState(false);
  const [myVisit, setMyVisit] = useState(null);
  const { bookings: myBookings, refresh: refreshBookings } = useMyBookings();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isSaved = isFavorite(id);

  const roomBookings = myBookings.filter((b) => (b.room?._id || b.room) === id);
  const activeBooking = roomBookings.find((b) => isActiveBooking(b)) || null;
  const myBooking =
    roomBookings.find((b) => b.payment?.refundRequired || b.closeReason === "room_booked") ||
    roomBookings[0] ||
    null;
  const listingPaused = Boolean(room?.isPaused || room?.adminHidden);
  const listingOccupied = Boolean(room && room.isAvailable === false);

  const loadVisits = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || localStorage.getItem("role") !== "tenant") return;
    try {
      const [vRes, sRes] = await Promise.all([
        fetch(`${API}/visits/my-visits`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/visits/slots`),
      ]);
      if (vRes.ok) {
        const data = await vRes.json();
        const matching = (data.visits || []).filter((v) => (v.room?._id || v.room) === id);
        const found = matching.find((v) => ["Requested", "Approved", "Completed"].includes(v.status)) || matching[0];
        setMyVisit(found || null);
      }
      if (sRes.ok) setSlots((await sRes.json()).slots || []);
    } catch {}
  }, [id]);

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const res = await fetch(`${API}/public-rooms/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Room not found");
        setRoom(data.room);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchRoom();
    loadVisits();
  }, [id, loadVisits]);

  const handleApply = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to apply for a room");
      navigate("/login");
      return;
    }
    setApplying(true);
    try {
      const res = await fetch(`${API}/tenant/apply-booking/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to apply");
        return;
      }
      toast.success("Booking request sent!");
      refreshBookings();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setApplying(false);
    }
  };

  const handleCancel = async () => {
    if (!activeBooking || !window.confirm("Cancel this booking request?")) return;
    setApplying(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/tenant/bookings/${activeBooking._id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to cancel booking");
        return;
      }
      toast.success("Booking cancelled");
      refreshBookings();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setApplying(false);
    }
  };

  const handleScheduleVisit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to schedule a visit");
      navigate("/login");
      return;
    }
    setVisiting(true);
    try {
      const res = await fetch(`${API}/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ roomId: id, ...visitForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to schedule visit");
        return;
      }
      toast.success("Visit request sent! The landlord will review it.");
      loadVisits();
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setVisiting(false);
    }
  };

  if (loading) return <div className="page-shell"><Navbar /><div className="page-container"><Spinner /></div></div>;
  if (!room) {
    return (
      <div className="page-shell">
        <Navbar />
        <div className="page-container max-w-5xl">
          <div className="empty-state">
            <h3 className="font-bold text-slate-800 mb-1">Room not found</h3>
            <p className="text-sm">This listing may no longer be available.</p>
            <Link to="/room" className="btn-primary !mt-5">Browse Listings</Link>
          </div>
        </div>
      </div>
    );
  }

  const coords = room.location?.coordinates;
  const mapSrc = coords
    ? `https://maps.google.com/maps?q=${coords[1]},${coords[0]}&z=15&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(`${room.locationName} ${room.address || ""}`)}&z=14&output=embed`;
  const videoEmbed = room.videoUrl ? youtubeEmbed(room.videoUrl) : null;
  const activeVisit = myVisit && ["Requested", "Approved", "Completed"].includes(myVisit.status) ? myVisit : null;
  const currentUserId = getTokenUserId();
  const currentRole = localStorage.getItem("role");
  const isRoomOwner = Boolean(currentUserId && room.owner?._id === currentUserId);
  const isLandlordOrAdmin = currentRole === "landlord" || currentRole === "admin";
  const activeStep = activeBooking?.status === "Paid"
    ? (activeBooking?.agreement?.completedAt ? 4 : 3)
    : ["Approved", "Confirmed"].includes(activeBooking?.status)
      ? 2
      : activeBooking?.status === "Applied"
        ? 1
        : activeVisit && ["Approved", "Completed"].includes(activeVisit.status)
          ? 1
          : 0;

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            to="/room"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-accent"
          >
            <ArrowLeft size={16} /> Back to listings
          </Link>
          {!isLandlordOrAdmin && (
            <button
              type="button"
              onClick={() => toggleFavorite(id, () => navigate("/login"))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-semibold transition ${
                isSaved
                  ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              <Heart size={15} className={isSaved ? "fill-rose-500 text-rose-500" : ""} />
              {isSaved ? "Saved" : "Save"}
            </button>
          )}
        </div>

        {/* Step guide */}
        <div className="card p-4 mb-6 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            {STEPS.map((step, i) => (
              <React.Fragment key={step}>
                <span className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg ${
                  i === activeStep
                    ? "bg-ink text-white"
                    : i < activeStep
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                }`}>
                  <span className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] ${
                    i === activeStep ? "bg-white/20" : i < activeStep ? "bg-emerald-200/70" : "bg-slate-200/80"
                  }`}>{i + 1}</span>
                  {step}
                </span>
                {i < STEPS.length - 1 && <span className="text-slate-300">→</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Photo gallery */}
            <div className="card overflow-hidden">
              {room.images?.length > 0 ? (
                <>
                  <div className="h-80 sm:h-[420px] bg-slate-100">
                    <img
                      src={room.images[selectedImage]}
                      alt={`${room.title} ${selectedImage + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {room.images.length > 1 && (
                    <div className="flex gap-2 p-3 overflow-x-auto border-t border-slate-100">
                      {room.images.map((img, i) => (
                        <button
                          key={i}
                          onClick={() => setSelectedImage(i)}
                          className={`h-16 w-24 shrink-0 rounded-lg overflow-hidden border-2 transition ${
                            i === selectedImage ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img src={img} alt={`thumbnail-${i}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="h-72 bg-slate-100 flex items-center justify-center text-slate-400 font-semibold">
                  No images available
                </div>
              )}
            </div>

            {/* Overview */}
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="badge bg-blue-50 text-accent capitalize"><Home size={13} /> {room.category || "Room"}</span>
                <span
                  className={`badge ${
                    listingOccupied
                      ? "bg-slate-100 text-slate-600"
                      : listingPaused
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {listingOccupied ? "Booked" : listingPaused ? "Paused" : "Available"}
                </span>
                <span className="badge bg-slate-100 text-slate-700 capitalize">{room.furnished || "unfurnished"}</span>
                <span className="badge bg-slate-100 text-slate-700">
                  <BedDouble size={13} /> {room.bedrooms || 1} bedroom{(room.bedrooms || 1) > 1 ? "s" : ""}
                </span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{room.title}</h1>
              <p className="text-slate-500 flex items-center gap-1.5 mt-2">
                <MapPin size={17} className="text-accent" />
                {room.locationName}{room.address ? ` · ${room.address}` : ""}
              </p>

              <div className="border-t border-slate-100 my-6" />
              <h3 className="font-bold text-slate-900 mb-2">About this space</h3>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {room.description || "No description provided."}
              </p>

              <h3 className="font-bold text-slate-900 mt-6 mb-3">Amenities</h3>
              <div className="flex flex-wrap gap-2">
                {(room.amenities || []).map((a) => {
                  const Icon = amenityIcons[a];
                  return (
                    <span key={a} className="badge bg-slate-100 text-slate-700 !px-3 !py-2">
                      {Icon && <Icon size={14} className="text-accent" />} {a}
                    </span>
                  );
                })}
                {!room.amenities?.length && <p className="text-sm text-slate-400">No amenities listed</p>}
              </div>

              <h3 className="font-bold text-slate-900 mt-6 mb-2">House rules</h3>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {room.houseRules || "No smoking indoors; no unauthorized subletting; quiet hours after 10 PM."}
              </p>
            </div>

            {/* Media: video walkthrough & 360 tour */}
            {(room.videoUrl || room.tour360Url) && (
              <div className="card p-6 sm:p-8 space-y-4">
                <h3 className="font-bold text-slate-900">Walkthrough</h3>
                <div className="flex flex-wrap gap-2">
                  {room.videoUrl && (
                    <button onClick={() => { setShowVideo(!showVideo); setShowTour(false); }} className="btn-secondary !py-2 !text-sm">
                      <Video size={16} /> {showVideo ? "Hide Video" : "Video Walkthrough"}
                    </button>
                  )}
                  {room.tour360Url && (
                    <button onClick={() => { setShowTour(!showTour); setShowVideo(false); }} className="btn-secondary !py-2 !text-sm">
                      <Compass size={16} /> {showTour ? "Hide 360° Tour" : "360° Virtual Tour"}
                    </button>
                  )}
                </div>
                {showVideo && videoEmbed && (
                  <div className="aspect-video rounded-xl overflow-hidden border border-slate-200">
                    <iframe src={videoEmbed} title="Video walkthrough" className="w-full h-full" allowFullScreen />
                  </div>
                )}
                {showVideo && !videoEmbed && isDirectVideo(room.videoUrl) && (
                  <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-black">
                    <video src={room.videoUrl} controls className="w-full h-full" />
                  </div>
                )}
                {showVideo && !videoEmbed && !isDirectVideo(room.videoUrl) && (
                  <a href={room.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                    Open video walkthrough <ExternalLink size={14} />
                  </a>
                )}
                {showTour && (
                  <div className="aspect-video rounded-xl overflow-hidden border border-slate-200">
                    <iframe src={room.tour360Url} title="360° virtual tour" className="w-full h-full" allowFullScreen />
                  </div>
                )}
              </div>
            )}

            {/* Google Maps location */}
            <div className="card p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="font-bold text-slate-900">Location on map</h3>
                <Link to="/map" className="text-xs font-semibold text-accent hover:underline">Explore map</Link>
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-200 h-72">
                <iframe src={mapSrc} title="Property location" className="w-full h-full border-0" loading="lazy" />
              </div>
            </div>
          </div>

          {/* Sidebar: booking + visit */}
          <div className="space-y-5">
            <div className="card p-6 sticky top-24">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Monthly rent</p>
              <div className="flex items-baseline gap-1 mt-1 mb-1">
                <span className="text-4xl font-extrabold text-slate-900">Rs. {room.price?.toLocaleString()}</span>
              </div>
              <p className="text-sm text-slate-500 mb-5">
                Security deposit: <strong className="text-slate-800">Rs. {(room.deposit || 0).toLocaleString()}</strong>
              </p>

              {isLandlordOrAdmin ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {isRoomOwner ? "This is your listing" : "Viewing as " + currentRole}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isRoomOwner
                      ? "Switch to your landlord workspace to edit details, review visits, or manage bookings."
                      : "Only tenant accounts can schedule visits or apply to book properties."}
                  </p>
                  <Link
                    to={isRoomOwner ? `/landlord/edit-room/${room._id}` : currentRole === "admin" ? "/admin/dashboard" : "/landlord/dashboard"}
                    className="btn-primary w-full !py-2.5 !text-sm"
                  >
                    {isRoomOwner ? "Edit This Listing" : "Back to Dashboard"}
                  </Link>
                </div>
              ) : activeBooking ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your booking</span>
                    <span className={`badge border ${statusBadge(activeBooking.status, activeBooking.closeReason)}`}>
                      {statusLabel(activeBooking.status, activeBooking.closeReason)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {activeBooking.status === "Applied"
                      ? "Waiting for the landlord's approval. We'll notify you as soon as they respond."
                      : activeBooking.status === "Paid"
                        ? "Payment confirmed! Sign the rental agreement and check your move-in details below."
                        : "Approved! Complete payment, sign the agreement, and check your move-in details."}
                  </p>
                  <div className="space-y-2 mt-4">
                    {["Approved", "Confirmed"].includes(activeBooking.status) && !listingOccupied && !listingPaused && (
                      <Link to={`/pay/${activeBooking._id}`} className="btn-primary w-full !py-2.5 !text-sm">
                        <CreditCard size={15} /> Continue to Payment
                      </Link>
                    )}
                    {["Approved", "Confirmed"].includes(activeBooking.status) && (listingOccupied || listingPaused) && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                        {listingPaused && !listingOccupied
                          ? "This listing is temporarily paused. Payment will be available once the landlord resumes it."
                          : "This room is no longer available for payment."}
                      </p>
                    )}
                    {activeBooking.status === "Paid" && (
                      <>
                        <Link to={`/agreement/${activeBooking._id}`} className="btn-primary w-full !py-2.5 !text-sm">
                          <FileText size={15} /> Rental Agreement
                        </Link>
                        <Link to={`/move-in/${activeBooking._id}`} className="btn-secondary w-full !py-2.5 !text-sm">
                          <DoorOpen size={15} /> Move-in Details
                        </Link>
                        <Link to={`/pay/${activeBooking._id}`} className="btn-secondary w-full !py-2.5 !text-sm">
                          <Receipt size={15} /> Payment Receipt
                        </Link>
                      </>
                    )}
                    <Link to="/tenant/bookings" className="btn-secondary w-full !py-2.5 !text-sm">
                      <CalendarDays size={15} /> Manage Booking
                    </Link>
                    {["Applied", "Approved", "Confirmed"].includes(activeBooking.status) && (
                      <button
                        onClick={handleCancel}
                        disabled={applying}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <XCircle size={14} /> Cancel request
                      </button>
                    )}
                  </div>
                </div>
              ) : listingPaused && !listingOccupied ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
                  <p className="text-sm font-semibold text-slate-900">Listing temporarily paused</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    This listing is paused or temporarily unavailable right now, so new applications, visits, and payments are on hold. Check back later or browse other available rooms.
                  </p>
                  <Link to="/room" className="btn-primary w-full !py-2.5 !text-sm">
                    Browse Available Rooms
                  </Link>
                </div>
              ) : listingOccupied || listingPaused ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="text-sm font-semibold text-slate-900">Room already booked</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {myBooking?.payment?.refundRequired
                      ? "This room was booked before your payment could be applied. Your payment has been flagged for refund."
                      : myBooking?.closeReason === "room_booked"
                        ? "This room was booked by another tenant, so your booking request was closed."
                        : "This room has been booked and is no longer accepting applications or visit requests."}
                  </p>
                  {myBooking?.payment?.refundRequired ? (
                    <Link to={`/pay/${myBooking._id}`} className="btn-primary w-full !py-2.5 !text-sm">
                      <Receipt size={15} /> View Payment &amp; Refund Status
                    </Link>
                  ) : (
                    <Link to="/room" className="btn-primary w-full !py-2.5 !text-sm">
                      Browse Available Rooms
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  <button onClick={handleApply} disabled={applying} className="btn-primary w-full">
                    <Send size={16} /> {applying ? "Sending..." : "Apply to Book"}
                  </button>
                  <p className="text-xs text-slate-400 text-center mt-3">
                    {myVisit ? "Schedule approved? Request to reserve this place." : "We recommend scheduling a visit first."}
                  </p>
                </>
              )}

              {/* Schedule a physical visit */}
              {!isLandlordOrAdmin && (
                <div className="border-t border-slate-100 mt-6 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Step 1 · Physical visit</p>
                  {(listingOccupied || listingPaused) && !activeVisit ? (
                    <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
                      {listingPaused && !listingOccupied
                        ? "Visits are paused while this listing is temporarily unavailable."
                        : "Visits are closed for this listing because the room has been booked."}
                    </p>
                  ) : activeVisit ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">Visit request</span>
                        <span className={`badge border ${activeVisit.status === "Approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : activeVisit.status === "Completed" ? "bg-blue-50 text-accent border-slate-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                          {activeVisit.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {new Date(activeVisit.date).toLocaleDateString("en-GB")} · {activeVisit.timeSlot}
                      </p>
                      <Link to="/tenant/visits" className="inline-block text-xs font-semibold text-accent mt-2 hover:underline">
                        Manage visits →
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={handleScheduleVisit} className="space-y-3">
                      <input
                        type="date"
                        value={visitForm.date}
                        min={(() => { const d = new Date(); const p = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); })()}
                        onChange={(e) => setVisitForm({ ...visitForm, date: e.target.value })}
                        className="input"
                        required
                      />
                      <select
                        value={visitForm.timeSlot}
                        onChange={(e) => setVisitForm({ ...visitForm, timeSlot: e.target.value })}
                        className="input"
                        required
                      >
                        <option value="">Select time slot</option>
                        {slots.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <input
                        type="text"
                        placeholder="Note for landlord (optional)"
                        value={visitForm.notes}
                        onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                        className="input"
                      />
                      <button type="submit" disabled={visiting} className="btn-secondary w-full !py-2.5 !text-sm">
                        <CalendarDays size={15} /> {visiting ? "Sending..." : "Schedule a Visit"}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {room.owner && (
                <div className="border-t border-slate-100 mt-6 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Listed by</p>
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-blue-50 text-accent flex items-center justify-center shrink-0">
                      <User size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate flex items-center gap-1">
                        {room.owner.firstName} {room.owner.lastName}
                        {room.owner.isVerified && <BadgeCheck size={15} className="text-emerald-600 shrink-0" title="Email verified" />}
                      </p>
                      {room.owner.identityVerification?.status === "verified" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-0.5">
                          <ShieldCheck size={12} /> ID Verified Owner
                        </span>
                      )}
                      <p className="text-xs text-slate-500 truncate">{room.owner.email}</p>
                      {room.owner.phone && <p className="text-xs text-slate-500">{room.owner.phone}</p>}
                    </div>
                  </div>
                  {!isRoomOwner && (
                    <Link
                      to={`/chat?user=${room.owner._id}`}
                      className="btn-secondary w-full !py-2 !text-sm mt-3"
                    >
                      <MessageSquare size={15} /> Message Owner
                    </Link>
                  )}
                </div>
              )}

              <div className="border-t border-slate-100 mt-5 pt-4 flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={14} className="text-accent" /> Direct booking · No brokerage
              </div>
              <div className="border-t border-slate-100 mt-3 pt-3 flex items-center gap-2 text-xs text-slate-500">
                <Tag size={14} className="text-accent" /> Booking token, deposit & rent itemized at checkout
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
