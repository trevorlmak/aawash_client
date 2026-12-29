import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Building2, ShieldCheck, Users, ClipboardList,
  CalendarDays, Wallet, MessageSquare, Check, X, Trash2, Eye,
  Search, ExternalLink, BadgeCheck, Clock, AlertCircle, EyeOff, RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";
import { statusBadge, statusLabel } from "../../utils/bookingStatus";

function getTokenUserId() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1]))?.id || null;
  } catch {
    return null;
  }
}

const VISIT_BADGE = {
  Requested: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Completed: "bg-blue-50 text-accent border-slate-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const ROOM_BADGE = {
  approved: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  rejected: "bg-rose-50 text-rose-700",
  draft: "bg-slate-100 text-slate-600",
};

const ID_BADGE = {
  verified: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  rejected: "bg-rose-50 text-rose-700",
  unverified: "bg-slate-100 text-slate-500",
};

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "—");
const fmtRs = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [visits, setVisits] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const myId = getTokenUserId();

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const [oRes, rRes, uRes, bRes, vRes, aRes] = await Promise.all([
        fetch(`${API}/admin/overview`, { headers }),
        fetch(`${API}/admin/rooms`, { headers }),
        fetch(`${API}/admin/users`, { headers }),
        fetch(`${API}/admin/bookings`, { headers }),
        fetch(`${API}/admin/visits`, { headers }),
        fetch(`${API}/admin/audit-logs`, { headers }),
      ]);
      if (!oRes.ok || !rRes.ok || !uRes.ok || !bRes.ok || !vRes.ok) {
        throw new Error("Admin access required");
      }
      setOverview(await oRes.json());
      setRooms(await rRes.json());
      setUsers(await uRes.json());
      setBookings(await bRes.json());
      setVisits(await vRes.json());
      if (aRes.ok) setAuditLogs((await aRes.json()).logs || []);
    } catch (err) {
      toast.error(err.message || "Failed to load admin data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const switchTab = (next) => {
    setTab(next);
    setSearch("");
    setFilter("all");
  };

  const apiAction = async (url, method, body, confirmMsg) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}${url}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.message || "Action failed");
      toast.success(data.message || "Done");
      await load(true);
      return true;
    } catch {
      toast.error("Unable to connect to server");
      return false;
    }
  };

  const verifyRoom = (roomId, status) => {
    const note = status === "rejected" ? window.prompt("Reason for rejection (optional):") ?? null : "";
    if (status === "rejected" && note === null) return Promise.resolve(false);
    return apiAction(`/admin/rooms/${roomId}/verify`, "PATCH", { status, note });
  };

  const toggleAvailability = (room) =>
    apiAction(`/admin/rooms/${room._id}/availability`, "PATCH", { adminHidden: !room.adminHidden });

  const deleteRoom = (room) =>
    apiAction(`/admin/rooms/${room._id}`, "DELETE", null, `Permanently delete "${room.title}"?`);

  const verifyIdentity = (userId, status) => {
    const note = status === "rejected" ? window.prompt("Reason for rejection (optional):") ?? null : "";
    if (status === "rejected" && note === null) return;
    apiAction(`/admin/users/${userId}/verify-identity`, "PATCH", { status, note });
  };

  const deleteUser = (user) =>
    apiAction(`/admin/users/${user._id}`, "DELETE", null, `Permanently delete ${user.firstName} ${user.lastName} (${user.email})?`);

  const deleteVisit = (visit) =>
    apiAction(`/admin/visits/${visit._id}`, "DELETE", null, "Delete this visit record?");

  const releasePayout = (bookingId) => {
    const reference = window.prompt("Khalti payout reference ID (optional):") ?? null;
    if (reference === null) return;
    apiAction(`/admin/bookings/${bookingId}/release-payout`, "PATCH", { reference });
  };

  const q = search.trim().toLowerCase();

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const status = r.verificationStatus || "approved";
      if (filter !== "all" && status !== filter) return false;
      if (!q) return true;
      return `${r.title} ${r.locationName} ${r.address || ""} ${r.owner?.firstName || ""} ${r.owner?.lastName || ""} ${r.owner?.email || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [rooms, filter, q]);

  const identityUsers = useMemo(() => {
    return users
      .filter((u) => u.identityVerification?.documentUrl || ["pending", "verified", "rejected"].includes(u.identityVerification?.status))
      .filter((u) => {
        const status = u.identityVerification?.status || "unverified";
        if (filter !== "all" && status !== filter) return false;
        if (!q) return true;
        return `${u.firstName} ${u.lastName} ${u.email} ${u.identityVerification?.documentNumber || ""}`.toLowerCase().includes(q);
      });
  }, [users, filter, q]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (filter !== "all" && u.role !== filter) return false;
      if (!q) return true;
      return `${u.firstName} ${u.lastName} ${u.email} ${u.phone || ""}`.toLowerCase().includes(q);
    });
  }, [users, filter, q]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (filter !== "all" && b.status !== filter) return false;
      if (!q) return true;
      return `${b.room?.title || ""} ${b.tenant?.firstName || ""} ${b.tenant?.lastName || ""} ${b.tenant?.email || ""} ${b.room?.owner?.firstName || ""} ${b.payment?.receiptNo || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [bookings, filter, q]);

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (filter !== "all" && v.status !== filter) return false;
      if (!q) return true;
      return `${v.room?.title || ""} ${v.tenant?.firstName || ""} ${v.tenant?.lastName || ""} ${v.owner?.firstName || ""} ${v.timeSlot || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [visits, filter, q]);

  const paidBookings = useMemo(() => bookings.filter((b) => b.status === "Paid"), [bookings]);
  const filteredPayouts = useMemo(() => {
    return paidBookings.filter((b) => {
      const pStatus = b.payout?.status || (b.agreement?.completedAt || b.moveIn?.confirmedAt ? "eligible" : "pending");
      if (filter !== "all" && pStatus !== filter) return false;
      if (!q) return true;
      return `${b.room?.title || ""} ${b.room?.owner?.firstName || ""} ${b.room?.owner?.lastName || ""} ${b.tenant?.firstName || ""} ${b.payout?.reference || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [paidBookings, filter, q]);

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (filter !== "all" && log.targetType !== filter) return false;
      if (!q) return true;
      return `${log.action} ${log.actorName || ""} ${log.actorEmail || ""} ${log.targetLabel || ""} ${log.targetId || ""} ${JSON.stringify(log.details || {})}`
        .toLowerCase()
        .includes(q);
    });
  }, [auditLogs, filter, q]);

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "properties", label: "Properties", count: overview?.rooms?.pending, icon: Building2 },
    { id: "identities", label: "Identities", count: overview?.users?.idPending, icon: ShieldCheck },
    { id: "users", label: "Users", icon: Users },
    { id: "bookings", label: "Bookings", icon: ClipboardList },
    { id: "visits", label: "Visits", icon: CalendarDays },
    { id: "payouts", label: "Payouts", count: overview?.financials?.openPayoutsCount, icon: Wallet },
    { id: "audit", label: "Audit Logs", icon: Clock },
  ];

  const filterBar = (options, placeholder) => (
    <div className="flex flex-col sm:flex-row gap-3 mb-5">
      <div className="relative flex-1">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
          className="input !pl-10 !py-2.5 !text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            className={`badge !px-3.5 !py-2 border text-xs ${
              filter === val
                ? "bg-ink text-white border-transparent"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="eyebrow">Administration</span>
            <h2 className="page-title">Admin Control Center</h2>
            <p className="page-subtitle">Monitor users, verify properties and identities, manage bookings, visits, and Khalti payouts.</p>
          </div>
          <button onClick={() => load(true)} disabled={refreshing} className="btn-secondary !py-2 !text-sm">
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-4">
          {tabs.map(({ id, label, count, icon: Icon }) => (
            <button
              key={id}
              onClick={() => switchTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                tab === id
                  ? "bg-ink text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-slate-400 hover:text-ink"
              }`}
            >
              <Icon size={15} />
              {label}
              {count > 0 && (
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${
                  tab === id ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
                }`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <Spinner />
        ) : tab === "overview" && overview ? (
          <div className="space-y-6">
            {/* Primary KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Total Users",
                  value: overview.users.total,
                  sub: `${overview.users.tenants} tenants · ${overview.users.landlords} landlords · ${overview.users.admins} admin`,
                  icon: Users,
                  cls: "bg-blue-100 text-blue-900",
                  onClick: () => switchTab("users"),
                },
                {
                  label: "Properties",
                  value: overview.rooms.total,
                  sub: `${overview.rooms.approved} verified · ${overview.rooms.pending} pending · ${overview.rooms.occupied ?? overview.rooms.booked ?? 0} occupied · ${overview.rooms.paused || 0} paused/hidden`,
                  icon: Building2,
                  cls: "bg-emerald-100 text-emerald-900",
                  onClick: () => switchTab("properties"),
                },
                {
                  label: "Bookings",
                  value: overview.bookings.total,
                  sub: `${overview.bookings.applied} applied · ${overview.bookings.approved} approved · ${overview.bookings.paid} paid`,
                  icon: ClipboardList,
                  cls: "bg-amber-100 text-amber-900",
                  onClick: () => switchTab("bookings"),
                },
                {
                  label: "Visits",
                  value: overview.visits.total,
                  sub: `${overview.visits.requested} requested · ${overview.visits.approved} approved · ${overview.visits.completed} done`,
                  icon: CalendarDays,
                  cls: "bg-violet-100 text-violet-900",
                  onClick: () => switchTab("visits"),
                },
                {
                  label: "Gross Volume",
                  value: fmtRs(overview.financials.grossVolume),
                  sub: `Rent ledger: ${fmtRs(overview.financials.recurringRentRecorded)}`,
                  icon: Wallet,
                  cls: "bg-cyan-100 text-cyan-900",
                  onClick: () => switchTab("payouts"),
                },
                {
                  label: "Platform Fee (5%)",
                  value: fmtRs(overview.financials.platformFees),
                  sub: "Retained across paid bookings",
                  icon: ShieldCheck,
                  cls: "bg-slate-200 text-slate-900",
                  onClick: () => switchTab("payouts"),
                },
                {
                  label: "Open Payouts",
                  value: fmtRs(overview.financials.pendingPayoutsAmount + overview.financials.eligiblePayoutsAmount),
                  sub: `${overview.financials.openPayoutsCount} open · ${fmtRs(overview.financials.releasedPayoutsAmount)} released`,
                  icon: Clock,
                  cls: "bg-rose-100 text-rose-900",
                  onClick: () => switchTab("payouts"),
                },
                {
                  label: "Chat Messages",
                  value: overview.messages.total,
                  sub: `${overview.users.emailVerified} email-verified · ${overview.users.idVerified} ID-verified`,
                  icon: MessageSquare,
                  cls: "bg-indigo-100 text-indigo-900",
                },
              ].map(({ label, value, sub, icon: Icon, cls, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className={`card p-5 text-left ${onClick ? "hover:border-slate-400 cursor-pointer" : "cursor-default"}`}
                >
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center mb-3 ${cls}`}>
                    <Icon size={19} />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                  <p className="text-2xl font-extrabold text-ink mt-1">{value}</p>
                  <p className="text-xs text-slate-500 mt-1">{sub}</p>
                </button>
              ))}
            </div>

            {/* Action queue */}
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { label: "Properties awaiting review", count: overview.rooms.pending, tabId: "properties", desc: "Approve or reject new listings" },
                { label: "ID verifications pending", count: overview.users.idPending, tabId: "identities", desc: "Review uploaded owner documents" },
                { label: "Open owner payouts", count: overview.financials.openPayoutsCount, tabId: "payouts", desc: "Release eligible Khalti payouts" },
              ].map(({ label, count, tabId, desc }) => (
                <button
                  key={label}
                  onClick={() => switchTab(tabId)}
                  className={`card p-5 text-left flex items-center justify-between gap-4 hover:border-slate-400 ${
                    count > 0 ? "border-amber-200 bg-amber-50/40" : ""
                  }`}
                >
                  <div>
                    <p className="font-bold text-sm text-ink">{label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                  </div>
                  <span className={`text-2xl font-extrabold ${count > 0 ? "text-amber-700" : "text-slate-300"}`}>
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {/* Recent activity */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-ink">Recent bookings</h3>
                  <button onClick={() => switchTab("bookings")} className="text-xs font-semibold text-accent hover:underline">
                    View all →
                  </button>
                </div>
                {overview.recentBookings.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">No bookings yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {overview.recentBookings.map((b) => (
                      <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{b.room?.title || "Property"}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {b.tenant?.firstName} {b.tenant?.lastName} · {fmtDate(b.createdAt)}
                          </p>
                        </div>
                        <span className={`badge border shrink-0 ${statusBadge(b.status, b.closeReason)}`}>
                          {statusLabel(b.status, b.closeReason)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-ink">Newest users</h3>
                  <button onClick={() => switchTab("users")} className="text-xs font-semibold text-accent hover:underline">
                    View all →
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {overview.recentUsers.map((u) => (
                    <div key={u._id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate flex items-center gap-1">
                          {u.firstName} {u.lastName}
                          {u.isVerified && <BadgeCheck size={14} className="text-emerald-600 shrink-0" />}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{u.email} · {fmtDate(u.createdAt)}</p>
                      </div>
                      <span className="badge bg-blue-50 text-accent capitalize shrink-0">{u.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : tab === "properties" ? (
          <div>
            {filterBar(
              [["all", "All"], ["pending", "Pending"], ["approved", "Live"], ["rejected", "Rejected"], ["draft", "Draft"]],
              "Search title, city, address, or owner..."
            )}
            <div className="grid gap-4">
              {filteredRooms.length === 0 ? (
                <div className="empty-state text-sm">No matching properties found.</div>
              ) : (
                filteredRooms.map((r) => {
                  const status = r.verificationStatus || "approved";
                  return (
                    <div key={r._id} className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <img
                          src={r.images?.[0] || "/no-image.jpg"}
                          alt={r.title}
                          className="h-20 w-24 rounded-xl object-cover bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-ink truncate">{r.title}</h3>
                            <span className={`badge capitalize ${ROOM_BADGE[status] || ROOM_BADGE.draft}`}>{status}</span>
                            {r.activeBooking ? (
                              <span className="badge bg-blue-50 text-blue-700">Occupied</span>
                            ) : r.isAvailable !== false ? (
                              <span className="badge bg-emerald-50 text-emerald-700">Vacant</span>
                            ) : (
                              <span className="badge bg-slate-100 text-slate-600">Unavailable</span>
                            )}
                            {r.isPaused && (
                              <span className="badge bg-amber-50 text-amber-700">Paused by landlord</span>
                            )}
                            {r.adminHidden && (
                              <span className="badge bg-slate-800 text-white">Hidden by admin</span>
                            )}
                          </div>
                          {r.activeBooking && (
                            <p className="text-xs text-blue-700 mt-1">
                              Active tenancy: {r.activeBooking.tenant?.firstName
                                ? `${r.activeBooking.tenant.firstName} ${r.activeBooking.tenant.lastName || ""}`.trim()
                                : "Paid tenant"}
                              {r.activeBooking.moveIn?.date ? ` · Move-in ${new Date(r.activeBooking.moveIn.date).toLocaleDateString("en-GB")}` : ""}
                            </p>
                          )}
                          <p className="text-sm text-slate-600 mt-1">
                            {r.locationName}{r.address ? `, ${r.address}` : ""} · <strong>{fmtRs(r.price)}/mo</strong> · Deposit: {fmtRs(r.deposit)}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 capitalize">
                            {r.category} · {r.bedrooms || 1} bd · {r.furnished || "unfurnished"} · Owner: {r.owner?.firstName} {r.owner?.lastName} ({r.owner?.email})
                          </p>
                          {r.verificationNote && (
                            <p className="text-xs text-rose-700 mt-1 flex items-center gap-1">
                              <AlertCircle size={12} /> {r.verificationNote}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0">
                        <button onClick={() => setSelectedRoom(r)} className="btn-secondary !py-1.5 !px-3 !text-xs">
                          <Eye size={13} /> Details
                        </button>
                        <button onClick={() => toggleAvailability(r)} title="Admin hide/show only affects listing visibility, never occupancy" className="btn-secondary !py-1.5 !px-3 !text-xs">
                          {r.adminHidden ? <Eye size={13} /> : <EyeOff size={13} />}
                          {r.adminHidden ? "Show" : "Hide"}
                        </button>
                        {status !== "approved" && (
                          <button onClick={() => verifyRoom(r._id, "approved")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                            <Check size={13} /> Approve
                          </button>
                        )}
                        {status !== "rejected" && (
                          <button onClick={() => verifyRoom(r._id, "rejected")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700">
                            <X size={13} /> Reject
                          </button>
                        )}
                        <button onClick={() => deleteRoom(r)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50" title="Delete property">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : tab === "identities" ? (
          <div>
            {filterBar(
              [["all", "All"], ["pending", "Pending"], ["verified", "Verified"], ["rejected", "Rejected"]],
              "Search name, email, or document number..."
            )}
            <div className="grid gap-4">
              {identityUsers.length === 0 ? (
                <div className="empty-state">
                  <ShieldCheck size={28} className="text-accent mx-auto mb-3" />
                  <p className="text-sm">No identity verification submissions match this filter.</p>
                </div>
              ) : (
                identityUsers.map((u) => {
                  const status = u.identityVerification?.status || "unverified";
                  return (
                    <div key={u._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-ink">{u.firstName} {u.lastName}</h3>
                          <span className={`badge capitalize ${ID_BADGE[status]}`}>{status}</span>
                        </div>
                        <p className="text-sm text-slate-600 capitalize mt-1">
                          {u.role} · {u.email}{u.phone ? ` · ${u.phone}` : ""}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 capitalize">
                          {u.identityVerification?.documentType?.replace("_", " ")} · No: <strong>{u.identityVerification?.documentNumber}</strong>
                          {u.identityVerification?.submittedAt ? ` · Submitted ${fmtDate(u.identityVerification.submittedAt)}` : ""}
                        </p>
                        {u.identityVerification?.rejectionReason && (
                          <p className="text-xs text-rose-700 mt-1">Reason: {u.identityVerification.rejectionReason}</p>
                        )}
                        {u.identityVerification?.documentUrl && (
                          <a
                            href={u.identityVerification.documentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-accent mt-2 hover:underline"
                          >
                            View submitted document <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {status !== "verified" && (
                          <button onClick={() => verifyIdentity(u._id, "verified")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                            <Check size={13} /> Verify
                          </button>
                        )}
                        {status !== "rejected" && (
                          <button onClick={() => verifyIdentity(u._id, "rejected")} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700">
                            <X size={13} /> Reject
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : tab === "users" ? (
          <div>
            {filterBar(
              [["all", "All"], ["tenant", "Tenants"], ["landlord", "Landlords"], ["admin", "Admins"]],
              "Search name, email, or phone..."
            )}
            <div className="card overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Verification</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const idStatus = u.identityVerification?.status || "unverified";
                    return (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img src={u.profilePicture || "/avatar.png"} alt="" className="h-9 w-9 rounded-full object-cover bg-slate-100 shrink-0" />
                            <div className="font-semibold text-ink whitespace-nowrap">
                              {u.firstName} {u.lastName}
                              {u._id === myId && <span className="ml-1.5 text-[10px] font-bold text-slate-400">(You)</span>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="badge bg-blue-50 text-accent capitalize">{u.role}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div>{u.email}</div>
                          <div className="text-slate-400">{u.phone || "No phone"}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <span className={`badge ${u.isVerified ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                              Email: {u.isVerified ? "Yes" : "No"}
                            </span>
                            {u.role === "landlord" && (
                              <span className={`badge capitalize ${ID_BADGE[idStatus]}`}>
                                ID: {idStatus}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{fmtDate(u.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          {u._id !== myId && (
                            <button
                              onClick={() => deleteUser(u)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete user"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === "bookings" ? (
          <div>
            {filterBar(
              [["all", "All"], ["Applied", "Applied"], ["Approved", "Approved"], ["Paid", "Paid"], ["Rejected", "Rejected"], ["Cancelled", "Cancelled"]],
              "Search room, tenant, owner, or receipt..."
            )}
            <div className="grid gap-4">
              {filteredBookings.length === 0 ? (
                <div className="empty-state text-sm">No matching bookings found.</div>
              ) : (
                filteredBookings.map((b) => (
                  <div key={b._id} className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-ink">{b.room?.title || "Property"}</h3>
                        <span className={`badge border ${statusBadge(b.status, b.closeReason)}`}>{statusLabel(b.status, b.closeReason)}</span>
                        {b.agreement?.completedAt && (
                          <span className="badge bg-emerald-50 text-emerald-700">Agreement signed</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        Tenant: <strong>{b.tenant?.firstName} {b.tenant?.lastName}</strong> ({b.tenant?.email}) · Owner:{" "}
                        <strong>{b.room?.owner?.firstName} {b.room?.owner?.lastName}</strong>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Created {fmtDate(b.createdAt)} · Rent: {fmtRs(b.room?.price)}/mo
                        {b.payment?.receiptNo ? ` · Receipt: ${b.payment.receiptNo} (${fmtRs(b.payment.amount)})` : ""}
                        {b.rentPayments?.length ? ` · ${b.rentPayments.length} rent record(s)` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => setSelectedBooking(b)} className="btn-secondary !py-1.5 !px-3 !text-xs">
                        <Eye size={13} /> Inspect
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : tab === "visits" ? (
          <div>
            {filterBar(
              [["all", "All"], ["Requested", "Requested"], ["Approved", "Approved"], ["Completed", "Completed"], ["Rejected", "Rejected"], ["Cancelled", "Cancelled"]],
              "Search room, tenant, owner, or time slot..."
            )}
            <div className="grid gap-4">
              {filteredVisits.length === 0 ? (
                <div className="empty-state text-sm">No matching visits found.</div>
              ) : (
                filteredVisits.map((v) => (
                  <div key={v._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-ink">{v.room?.title || "Property"}</h3>
                        <span className={`badge border ${VISIT_BADGE[v.status] || ""}`}>{v.status}</span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        Tenant: <strong>{v.tenant?.firstName} {v.tenant?.lastName}</strong> · Owner:{" "}
                        <strong>{v.owner?.firstName} {v.owner?.lastName}</strong>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {fmtDate(v.date)} · {v.timeSlot} {v.room?.locationName ? `· ${v.room.locationName}` : ""}
                      </p>
                      {v.notes && <p className="text-xs text-slate-500 mt-1">Note: {v.notes}</p>}
                    </div>
                    <button
                      onClick={() => deleteVisit(v)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 self-start sm:self-center"
                      title="Delete visit"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div>
            {overview && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {[
                  { label: "Gross Collected", value: fmtRs(overview.financials.grossVolume) },
                  { label: "Platform Fees (5%)", value: fmtRs(overview.financials.platformFees) },
                  { label: "Pending / Eligible", value: fmtRs(overview.financials.pendingPayoutsAmount + overview.financials.eligiblePayoutsAmount) },
                  { label: "Released Payouts", value: fmtRs(overview.financials.releasedPayoutsAmount) },
                ].map(({ label, value }) => (
                  <div key={label} className="card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                    <p className="text-xl font-extrabold text-ink mt-1">{value}</p>
                  </div>
                ))}
              </div>
            )}

            {filterBar(
              [["all", "All"], ["pending", "Pending"], ["eligible", "Eligible"], ["released", "Released"]],
              "Search room, owner, tenant, or reference..."
            )}

            <div className="grid gap-4">
              {filteredPayouts.length === 0 ? (
                <div className="empty-state">
                  <Wallet size={28} className="text-accent mx-auto mb-3" />
                  <p className="text-sm">No paid bookings match this filter yet.</p>
                </div>
              ) : (
                filteredPayouts.map((b) => {
                  const pStatus = b.payout?.status || (b.agreement?.completedAt || b.moveIn?.confirmedAt ? "eligible" : "pending");
                  const ownerAcc = b.room?.owner?.payoutAccount;
                  return (
                    <div key={b._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-ink">{b.room?.title || "Property"}</h3>
                        <p className="text-sm text-slate-600">
                          Owner: {b.room?.owner?.firstName} {b.room?.owner?.lastName} · Tenant: {b.tenant?.firstName} {b.tenant?.lastName}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Gross: {fmtRs(b.payout?.grossAmount || b.payment?.amount)} · Fee: {fmtRs(b.payout?.platformFee)} · Net payout:{" "}
                          <strong className="text-emerald-700">{fmtRs(b.payout?.netAmount)}</strong>
                        </p>
                        {ownerAcc?.accountNumber ? (
                          <p className="text-xs text-slate-500 mt-0.5">
                            Khalti destination: {ownerAcc.accountName} ({ownerAcc.accountNumber})
                          </p>
                        ) : (
                          <p className="text-xs text-amber-700 mt-0.5">Owner has not saved a Khalti payout account yet</p>
                        )}
                        {b.payout?.reference && (
                          <p className="text-xs text-emerald-700 mt-1">
                            Released {fmtDate(b.payout.releasedAt)} · Ref: {b.payout.reference}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className={`badge capitalize ${
                          pStatus === "released" ? "bg-emerald-50 text-emerald-700" : pStatus === "eligible" ? "bg-blue-50 text-accent" : "bg-amber-50 text-amber-700"
                        }`}>
                          {pStatus}
                        </span>
                        {pStatus !== "released" && (
                          <button onClick={() => releasePayout(b._id)} className="btn-primary !py-2 !text-xs">
                            Release Payout
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* AUDIT LOGS TAB */}
        {!loading && tab === "audit" && (
          <div>
            {filterBar(
              [
                ["all", `All (${auditLogs.length})`],
                ["Room", "Rooms"],
                ["User", "Users & IDs"],
                ["Booking", "Payouts"],
                ["Visit", "Visits"],
              ],
              "Search action, admin, target, note or reference..."
            )}
            <div className="space-y-3">
              {filteredAuditLogs.length === 0 ? (
                <div className="empty-state"><p className="text-sm">No admin audit logs recorded yet.</p></div>
              ) : (
                filteredAuditLogs.map((log) => (
                  <div key={log._id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="badge bg-ink text-white">{log.action}</span>
                        <span className="badge bg-slate-100 text-slate-700">{log.targetType}</span>
                        <span className="text-xs text-slate-400">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString("en-GB") : "—"}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-ink mt-1.5 truncate">
                        {log.targetLabel || log.targetId || "—"}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        By <strong>{log.actorName || log.actorEmail || "Admin"}</strong>
                        {log.actorEmail && log.actorName ? ` (${log.actorEmail})` : ""}
                      </p>
                      {log.details && Object.keys(log.details).length > 0 && (
                        <p className="text-xs text-slate-600 mt-1 break-all">
                          {Object.entries(log.details)
                            .filter(([, v]) => v !== "" && v !== undefined && v !== null)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Property Detail Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedRoom(null)}>
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-bold text-ink">{selectedRoom.title}</h3>
                  <span className={`badge capitalize ${ROOM_BADGE[selectedRoom.verificationStatus || "approved"] || ROOM_BADGE.draft}`}>
                    {selectedRoom.verificationStatus || "approved"}
                  </span>
                </div>
                <p className="text-sm text-slate-500">{selectedRoom.locationName}{selectedRoom.address ? `, ${selectedRoom.address}` : ""}</p>
              </div>
              <button onClick={() => setSelectedRoom(null)} className="p-2 rounded-lg hover:bg-slate-100"><X size={18} /></button>
            </div>
            {selectedRoom.images?.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {selectedRoom.images.map((img, i) => (
                  <img key={i} src={img} alt="" className="h-24 w-full object-cover rounded-lg border border-slate-200" />
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 rounded-xl p-3">
              <div><p className="text-slate-400">Rent</p><p className="font-bold text-ink">{fmtRs(selectedRoom.price)}</p></div>
              <div><p className="text-slate-400">Deposit</p><p className="font-bold text-ink">{fmtRs(selectedRoom.deposit)}</p></div>
              <div><p className="text-slate-400">Bedrooms</p><p className="font-bold text-ink">{selectedRoom.bedrooms || 1}</p></div>
              <div><p className="text-slate-400">Furnished</p><p className="font-bold text-ink capitalize">{selectedRoom.furnished || "unfurnished"}</p></div>
            </div>
            <div className="text-xs bg-slate-50 rounded-xl p-3 space-y-1">
              <p>
                <span className="text-slate-400">Occupancy: </span>
                <strong className="text-ink">{selectedRoom.activeBooking ? "Occupied (active paid tenancy)" : selectedRoom.isAvailable !== false ? "Vacant" : "Unavailable"}</strong>
              </p>
              <p>
                <span className="text-slate-400">Listing visibility: </span>
                <strong className="text-ink">
                  {[
                    selectedRoom.adminHidden ? "Hidden by admin" : null,
                    selectedRoom.isPaused ? "Paused by landlord" : null,
                  ].filter(Boolean).join(" · ") || "Visible (when vacant and verified)"}
                </strong>
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-400 mb-1">Description</p>
              <p className="text-sm text-slate-700 whitespace-pre-line">{selectedRoom.description || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-400 mb-1">House rules</p>
              <p className="text-sm text-slate-700 whitespace-pre-line">{selectedRoom.houseRules || "Default rules"}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(selectedRoom.amenities || []).map((a) => (
                <span key={a} className="badge bg-slate-100 text-slate-700">{a}</span>
              ))}
            </div>
            {(selectedRoom.videoUrl || selectedRoom.tour360Url) && (
              <div className="flex flex-wrap gap-3 text-xs">
                {selectedRoom.videoUrl && (
                  <a href={selectedRoom.videoUrl} target="_blank" rel="noreferrer" className="text-accent font-semibold hover:underline inline-flex items-center gap-1">
                    Video walkthrough <ExternalLink size={12} />
                  </a>
                )}
                {selectedRoom.tour360Url && (
                  <a href={selectedRoom.tour360Url} target="_blank" rel="noreferrer" className="text-accent font-semibold hover:underline inline-flex items-center gap-1">
                    360° virtual tour <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}
            {(() => {
              const status = selectedRoom.verificationStatus || "approved";
              return (
                <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    {status === "approved"
                      ? "This listing is approved. Only Reject is available if you need to revoke approval."
                      : status === "rejected"
                        ? "This listing is rejected. Only Approve is available to restore it."
                        : "This listing is waiting for verification."}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    {status !== "approved" && (
                      <button
                        onClick={async () => { if (await verifyRoom(selectedRoom._id, "approved")) setSelectedRoom(null); }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <Check size={14} /> Approve
                      </button>
                    )}
                    {status !== "rejected" && (
                      <button
                        onClick={async () => { if (await verifyRoom(selectedRoom._id, "rejected")) setSelectedRoom(null); }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                      >
                        <X size={14} /> Reject
                      </button>
                    )}
                    <button onClick={() => setSelectedRoom(null)} className="btn-secondary !py-2 !px-4 !text-xs">Close</button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedBooking(null)}>
          <div className="bg-white rounded-xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">{selectedBooking.room?.title || "Booking"}</h3>
                <p className="text-xs text-slate-500">ID: {selectedBooking._id}</p>
              </div>
              <button onClick={() => setSelectedBooking(null)} className="p-2 rounded-lg hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-4">
              <div>
                <p className="text-slate-400">Tenant</p>
                <p className="font-bold text-ink">{selectedBooking.tenant?.firstName} {selectedBooking.tenant?.lastName}</p>
                <p className="text-slate-500">{selectedBooking.tenant?.email}</p>
                {selectedBooking.tenant?.phone && <p className="text-slate-500">{selectedBooking.tenant.phone}</p>}
              </div>
              <div>
                <p className="text-slate-400">Landlord</p>
                <p className="font-bold text-ink">{selectedBooking.room?.owner?.firstName} {selectedBooking.room?.owner?.lastName}</p>
                <p className="text-slate-500">{selectedBooking.room?.owner?.email}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <p><strong>Status:</strong> {statusLabel(selectedBooking.status, selectedBooking.closeReason)}</p>
              <p><strong>Payment:</strong> {selectedBooking.payment?.refundRequired ? `Refund required · Txn ${selectedBooking.payment.transactionId || selectedBooking.payment.pidx || "—"} (${fmtRs(selectedBooking.payment.amount)})` : selectedBooking.payment?.receiptNo ? `${selectedBooking.payment.receiptNo} · ${fmtRs(selectedBooking.payment.amount)} (${selectedBooking.payment.method}${selectedBooking.payment.sandbox ? " sandbox" : ""})` : "Not paid yet"}</p>
              <p><strong>Agreement:</strong> Tenant {selectedBooking.agreement?.tenantSigned ? "✓ Signed" : "Pending"} · Landlord {selectedBooking.agreement?.landlordSigned ? "✓ Signed" : "Pending"}</p>
              <p><strong>Move-in:</strong> {selectedBooking.moveIn?.date ? fmtDate(selectedBooking.moveIn.date) : "Not set"}</p>
              <p><strong>Payout:</strong> {selectedBooking.payout?.status ? `${selectedBooking.payout.status} (${fmtRs(selectedBooking.payout.netAmount)})` : "—"}</p>
            </div>
            {selectedBooking.rentPayments?.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase text-slate-400 mb-2">Monthly rent records</p>
                <div className="space-y-1.5">
                  {selectedBooking.rentPayments.map((rp) => (
                    <div key={rp._id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-3 py-2">
                      <span>{rp.month} · {rp.method}</span>
                      <span className="font-bold">{fmtRs(rp.amount)} ({rp.status})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
