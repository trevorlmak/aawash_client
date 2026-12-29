import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  MapPin, ClipboardList, BedDouble, CalendarDays,
  ArrowUpRight, MessageSquare, Clock, CheckCircle2, Heart,
} from "lucide-react";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";
import { isActiveBooking, statusBadge, statusLabel } from "../../utils/bookingStatus";

const cards = [
  { to: "/room", title: "Browse Listings", desc: "Find rooms, flats & houses", icon: BedDouble, tile: "bg-amber-100 text-amber-900" },
  { to: "/tenant/visits", title: "My Visits", desc: "Track scheduled property tours", icon: CalendarDays, tile: "bg-violet-100 text-violet-900" },
  { to: "/tenant/bookings", title: "My Bookings", desc: "Manage your reservations", icon: ClipboardList, tile: "bg-blue-100 text-blue-900" },
  { to: "/tenant/favorites", title: "Saved Rooms", desc: "Compare your wishlist anytime", icon: Heart, tile: "bg-rose-100 text-rose-900" },
  { to: "/map", title: "Map View", desc: "Explore locations visually", icon: MapPin, tile: "bg-orange-100 text-orange-900" },
  { to: "/chat", title: "Messages", desc: "Chat directly with landlords", icon: MessageSquare, tile: "bg-emerald-100 text-emerald-900" },
];

export default function TenantDashboard() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [visits, setVisits] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const [pRes, vRes, bRes, mRes] = await Promise.all([
          fetch(`${API}/auth/profile`, { headers }),
          fetch(`${API}/visits/my-visits`, { headers }),
          fetch(`${API}/tenant/my-bookings`, { headers }),
          fetch(`${API}/messages/unread/count`, { headers }),
        ]);
        if (pRes.ok) setProfile(await pRes.json());
        if (vRes.ok) setVisits((await vRes.json()).visits || []);
        if (bRes.ok) setBookings((await bRes.json()).bookings || []);
        if (mRes.ok) setUnread((await mRes.json()).count || 0);
      } catch {
        // Leave partial/empty data cleanly
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const activeBookings = bookings.filter((b) => isActiveBooking(b));
  const upcomingVisits = visits.filter((v) => ["Requested", "Approved"].includes(v.status));

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <div className="bg-ink rounded-xl p-7 sm:p-9 text-white mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-300">Tenant workspace</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
              Welcome{profile?.firstName ? `, ${profile.firstName}` : ""}
            </h2>
            <p className="text-slate-300 mt-2 max-w-lg text-sm sm:text-base">
              Discover verified homes, schedule visits, complete bookings, and chat with landlords in one place.
            </p>
          </div>
          <Link
            to="/room"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-ink font-semibold text-sm hover:bg-slate-100 transition-colors shrink-0"
          >
            Explore Listings <ArrowUpRight size={16} />
          </Link>
        </div>

        {loading ? (
          <Spinner />
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link to="/tenant/visits" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-violet-100 text-violet-900 flex items-center justify-center mb-3">
                  <CalendarDays size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Visits</p>
                <p className="text-3xl font-extrabold text-ink mt-1">{upcomingVisits.length}</p>
                <p className="text-xs text-slate-500 mt-1">{visits.length} total scheduled</p>
              </Link>

              <Link to="/tenant/bookings" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center mb-3">
                  <ClipboardList size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Bookings</p>
                <p className="text-3xl font-extrabold text-ink mt-1">{activeBookings.length}</p>
                <p className="text-xs text-slate-500 mt-1">{bookings.length} total application{bookings.length === 1 ? "" : "s"}</p>
              </Link>

              <Link to="/chat" className="card p-5 hover:border-slate-400">
                <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center mb-3">
                  <MessageSquare size={19} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Unread Messages</p>
                <p className="text-3xl font-extrabold text-ink mt-1">{unread}</p>
                <p className="text-xs text-slate-500 mt-1">Direct chats with owners</p>
              </Link>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-bold text-ink flex items-center gap-2">
                    <ClipboardList size={17} className="text-accent" /> Your bookings
                  </h3>
                  <Link to="/tenant/bookings" className="text-xs font-semibold text-accent hover:underline">
                    View all →
                  </Link>
                </div>
                {activeBookings.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-500">
                    <CheckCircle2 size={24} className="text-slate-300 mx-auto mb-2" />
                    No active bookings yet. Browse listings to find your next home.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeBookings.slice(0, 3).map((b) => (
                      <Link
                        key={b._id}
                        to={["Approved", "Confirmed"].includes(b.status) ? `/pay/${b._id}` : b.status === "Paid" ? `/agreement/${b._id}` : "/tenant/bookings"}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-slate-400 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{b.room?.title || "Listing"}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {b.room?.locationName} · Rs. {Number(b.room?.price || 0).toLocaleString()}/mo
                          </p>
                        </div>
                        <span className={`badge border shrink-0 ${statusBadge(b.status)}`}>
                          {statusLabel(b.status)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="card p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-bold text-ink flex items-center gap-2">
                    <Clock size={17} className="text-accent" /> Upcoming visits
                  </h3>
                  <Link to="/tenant/visits" className="text-xs font-semibold text-accent hover:underline">
                    View all →
                  </Link>
                </div>
                {upcomingVisits.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-500">
                    <CalendarDays size={24} className="text-slate-300 mx-auto mb-2" />
                    No upcoming visits scheduled yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {upcomingVisits.slice(0, 3).map((v) => (
                      <Link
                        key={v._id}
                        to="/tenant/visits"
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-slate-400 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{v.room?.title || "Listing"}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {new Date(v.date).toLocaleDateString("en-GB")} · {v.timeSlot}
                          </p>
                        </div>
                        <span className={`badge border shrink-0 ${v.status === "Approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                          {v.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-4">Quick actions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cards.map(({ to, title, desc, icon: Icon, tile }) => (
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
