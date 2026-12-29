import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  PlusSquare, Building2, ClipboardList, CalendarDays,
  ArrowUpRight, Wallet, Users, ShieldCheck, AlertCircle, Clock, CheckCircle2,
} from "lucide-react";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";

const VERIFY_BADGE = {
  approved: { label: "Verified & live", cls: "bg-emerald-50 text-emerald-700" },
  pending: { label: "Pending review", cls: "bg-amber-50 text-amber-700" },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700" },
  draft: { label: "Draft", cls: "bg-slate-100 text-slate-600" },
};

const quickActions = [
  { to: "/landlord/add-room", title: "List Your Property", desc: "Add photos, video, 360° tour & submit", icon: PlusSquare, tile: "bg-blue-100 text-blue-900" },
  { to: "/landlord/my-rooms", title: "Manage Properties", desc: "Edit details or track verification", icon: Building2, tile: "bg-emerald-100 text-emerald-900" },
  { to: "/landlord/visits", title: "Visit Requests", desc: "Approve or complete property tours", icon: CalendarDays, tile: "bg-rose-100 text-rose-900" },
  { to: "/landlord/bookings", title: "Booking Requests", desc: "Accept or reject tenant applications", icon: ClipboardList, tile: "bg-amber-100 text-amber-900" },
  { to: "/landlord/tenants", title: "Tenants & Agreements", desc: "Leases, agreements & rent ledger", icon: Users, tile: "bg-violet-100 text-violet-900" },
  { to: "/landlord/earnings", title: "Earnings & Payouts", desc: "Khalti payout account & release status", icon: Wallet, tile: "bg-cyan-100 text-cyan-900" },
];

export default function LandlordDashboard() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [visits, setVisits] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({});

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [pRes, rRes, vRes, bRes, eRes] = await Promise.all([
          fetch(`${API}/auth/profile`, { headers }),
          fetch(`${API}/landlord/my-rooms`, { headers }),
          fetch(`${API}/visits/landlord`, { headers }),
          fetch(`${API}/landlord/bookings`, { headers }),
          fetch(`${API}/landlord/earnings`, { headers }),
        ]);
        if (pRes.ok) setProfile(await pRes.json());
        if (rRes.ok) setRooms((await rRes.json()).rooms || []);
        if (vRes.ok) setVisits((await vRes.json()).visits || []);
        if (bRes.ok) setBookings((await bRes.json()).bookings || []);
        if (eRes.ok) setSummary((await eRes.json()).summary || {});
      } catch {
        // Leave partial/empty data cleanly
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const liveRooms = rooms.filter((r) => (r.verificationStatus || "approved") === "approved").length;
  const pendingRooms = rooms.filter((r) => r.verificationStatus === "pending").length;
  const pendingVisits = visits.filter((v) => v.status === "Requested");
  const pendingBookings = bookings.filter((b) => b.status === "Applied");
  const activeTenants = bookings.filter((b) => b.status === "Paid" && !b.moveOut?.endedAt).length;
  const idStatus = profile?.identityVerification?.status || "unverified";
  const netTotal = (summary.netPending || 0) + (summary.netEligible || 0) + (summary.netReleased || 0);

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <div className="bg-ink rounded-xl p-7 sm:p-9 text-white mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-300">Property owner workspace</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
              Welcome{profile?.firstName ? `, ${profile.firstName}` : ""}
            </h2>
            <p className="text-slate-300 mt-2 max-w-lg text-sm sm:text-base">
              Manage your listings, approve visits and bookings, track Khalti payouts, and stay on top of active tenants.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/landlord/add-room"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-ink font-semibold text-sm hover:bg-slate-100 transition-colors"
            >
              <PlusSquare size={16} /> List Your Property
            </Link>
            {idStatus !== "verified" && (
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/25 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
              >
                <ShieldCheck size={16} /> Verify Identity
              </Link>
            )}
          </div>
        </div>

        {!loading && profile && (idStatus === "unverified" || idStatus === "rejected") && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-amber-900">
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-amber-700" />
              <div>
                <p className="font-bold">
                  {idStatus === "rejected" ? "Identity verification needs resubmission" : "Complete owner identity verification"}
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Verified owners get an ID Verified badge on listings and build trust faster with tenants.
                </p>
              </div>
            </div>
            <Link to="/profile" className="btn-secondary !py-2 !text-xs shrink-0">
              Go to Profile
            </Link>
          </div>
        )}

        {loading ? (
          <Spinner />
        ) : (
          <div className="space-y-8">
            {/* Live KPI cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link to="/landlord/my-rooms" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center mb-3">
                  <Building2 size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Properties</p>
                <p className="text-3xl font-extrabold text-ink mt-1">{rooms.length}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {liveRooms} live{pendingRooms > 0 ? ` · ${pendingRooms} pending review` : ""}
                </p>
              </Link>

              <Link to="/landlord/visits" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-rose-100 text-rose-900 flex items-center justify-center mb-3">
                  <CalendarDays size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pending Visits</p>
                <p className="text-3xl font-extrabold text-ink mt-1">{pendingVisits.length}</p>
                <p className="text-xs text-slate-500 mt-1">{visits.length} total visit request{visits.length === 1 ? "" : "s"}</p>
              </Link>

              <Link to="/landlord/bookings" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center mb-3">
                  <ClipboardList size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pending Bookings</p>
                <p className="text-3xl font-extrabold text-ink mt-1">{pendingBookings.length}</p>
                <p className="text-xs text-slate-500 mt-1">{activeTenants} active paid tenant{activeTenants === 1 ? "" : "s"}</p>
              </Link>

              <Link to="/landlord/earnings" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center mb-3">
                  <Wallet size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Net Earnings</p>
                <p className="text-3xl font-extrabold text-ink mt-1">Rs. {Number(netTotal).toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Rs. {Number(summary.netReleased || 0).toLocaleString()} released
                </p>
              </Link>
            </div>

            {/* Action queue + recent properties */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-bold text-ink flex items-center gap-2">
                    <Clock size={17} className="text-accent" /> Needs your attention
                  </h3>
                  <span className="badge bg-slate-100 text-slate-600">
                    {pendingVisits.length + pendingBookings.length} open
                  </span>
                </div>
                {pendingVisits.length === 0 && pendingBookings.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-500">
                    <CheckCircle2 size={24} className="text-emerald-600 mx-auto mb-2" />
                    You&apos;re all caught up — no pending visits or bookings.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingBookings.slice(0, 3).map((b) => (
                      <Link
                        key={`b-${b._id}`}
                        to="/landlord/bookings"
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-slate-400 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            Booking: {b.room?.title || "Property"}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {b.tenant?.firstName} {b.tenant?.lastName} wants to reserve
                          </p>
                        </div>
                        <span className="badge bg-amber-50 text-amber-700 shrink-0">Review</span>
                      </Link>
                    ))}
                    {pendingVisits.slice(0, 3).map((v) => (
                      <Link
                        key={`v-${v._id}`}
                        to="/landlord/visits"
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-slate-400 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            Visit: {v.room?.title || "Property"}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {v.tenant?.firstName} {v.tenant?.lastName} · {new Date(v.date).toLocaleDateString("en-GB")} · {v.timeSlot}
                          </p>
                        </div>
                        <span className="badge bg-rose-50 text-rose-700 shrink-0">Schedule</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-bold text-ink flex items-center gap-2">
                    <Building2 size={17} className="text-accent" /> Your properties
                  </h3>
                  <Link to="/landlord/my-rooms" className="text-xs font-semibold text-accent hover:underline">
                    View all →
                  </Link>
                </div>
                {rooms.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-500">
                    <p className="mb-3">You haven&apos;t listed any property yet.</p>
                    <Link to="/landlord/add-room" className="btn-primary !py-2 !text-xs">
                      <PlusSquare size={14} /> List Your Property
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {rooms.slice(0, 4).map((r) => {
                      const status = r.verificationStatus || "approved";
                      const badge = VERIFY_BADGE[status] || VERIFY_BADGE.draft;
                      return (
                        <Link
                          key={r._id}
                          to={`/landlord/edit-room/${r._id}`}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-slate-400 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={r.images?.[0] || "/no-image.jpg"}
                              alt={r.title}
                              className="h-11 w-14 rounded-lg object-cover bg-slate-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-ink truncate">{r.title}</p>
                              <p className="text-xs text-slate-500 truncate">
                                {r.locationName} · Rs. {Number(r.price || 0).toLocaleString()}/mo
                              </p>
                            </div>
                          </div>
                          <span className={`badge shrink-0 ${badge.cls}`}>{badge.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Quick actions */}
            <div>
              <h3 className="text-lg font-bold text-ink mb-4">Quick actions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {quickActions.map(({ to, title, desc, icon: Icon, tile }) => (
                  <Link key={to} to={to} className="group card p-5 hover:border-slate-400">
                    <div className={`h-11 w-11 rounded-lg flex items-center justify-center mb-4 ${tile}`}>
                      <Icon size={20} />
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-ink">{title}</h4>
                        <p className="text-sm text-slate-600 mt-0.5">{desc}</p>
                      </div>
                      <ArrowUpRight size={18} className="text-slate-300 group-hover:text-ink transition-colors shrink-0" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
