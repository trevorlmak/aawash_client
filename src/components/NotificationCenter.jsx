import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  Bell, CheckCheck, CalendarCheck, CalendarDays, MessageSquare,
  CheckCircle2, XCircle, Clock, Send, CreditCard, FileText, DoorOpen,
  ShieldCheck, Wallet, Building2,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";

const SOCKET_URL = API.replace(/\/api$/, "");

const typeIcons = {
  "booking.applied": Clock,
  "booking.approved": CheckCircle2,
  "booking.rejected": XCircle,
  "booking.cancelled": XCircle,
  "booking.paid": CalendarCheck,
  "visit.requested": CalendarDays,
  "visit.approved": CheckCircle2,
  "visit.rejected": XCircle,
  "visit.completed": CalendarCheck,
  "visit.cancelled": XCircle,
  "payment.recorded": CreditCard,
  "agreement.signed": FileText,
  "agreement.completed": FileText,
  "movein.ready": DoorOpen,
  "tenancy.ended": DoorOpen,
  "property.submitted": Building2,
  "property.approved": CheckCircle2,
  "property.rejected": XCircle,
  "identity.submitted": ShieldCheck,
  "identity.verified": CheckCircle2,
  "identity.rejected": XCircle,
  "payout.eligible": Wallet,
  "payout.released": Wallet,
  "rent.recorded": CreditCard,
  message: MessageSquare,
};

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState(null);
  const containerRef = useRef(null);
  const location = useLocation();
  const locationRef = useRef(location.pathname);
  locationRef.current = location.pathname;
  const navigate = useNavigate();

  const load = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await fetch(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {}
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setUserId(null);
      return;
    }
    load();

    const loadUser = async () => {
      try {
        const res = await fetch(`${API}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setUserId((await res.json())._id);
      } catch {}
    };
    loadUser();
  }, [location.pathname]);

  useEffect(() => {
    if (!userId) return;
    const socket = io(SOCKET_URL);
    socket.on("connect", () => socket.emit("join", { userId }));
    socket.on("notification", (item) => {
      setNotifications((prev) =>
        prev.some((n) => n._id === item._id) ? prev : [item, ...prev].slice(0, 50)
      );
      setUnreadCount((c) => (item.read ? c : c + 1));
      if (item.type === "message" && locationRef.current === "/chat") return;
      toast(item.title, { icon: <Bell size={16} /> });
    });
    return () => socket.disconnect();
  }, [userId]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const markRead = async (id) => {
    const token = localStorage.getItem("token");
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await fetch(`${API}/notifications/${id}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {}
  };

  const markAllRead = async () => {
    const token = localStorage.getItem("token");
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await fetch(`${API}/notifications/read-all`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {}
  };

  const handleClick = (item) => {
    if (!item.read) markRead(item._id);
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  if (!userId) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Notifications"
        className="relative h-10 w-10 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-ink flex items-center justify-center transition-colors"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-ink text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-soft z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="badge bg-blue-50 text-accent !py-0.5 !px-2">{unreadCount} new</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <Send size={22} className="text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">You&apos;re all caught up</p>
                <p className="text-xs text-slate-500 mt-1">Booking updates and messages appear here.</p>
              </div>
            ) : (
              notifications.map((item) => {
                const Icon = typeIcons[item.type] || Bell;
                return (
                  <button
                    key={item._id}
                    onClick={() => handleClick(item)}
                    className={`w-full text-left flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors ${
                      item.read ? "" : "bg-blue-50"
                    }`}
                  >
                    <div
                      className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                        item.read ? "bg-slate-100 text-slate-500" : "bg-ink text-white"
                      }`}
                    >
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                        <span className="text-[11px] text-slate-400 shrink-0">{timeAgo(item.createdAt)}</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed mt-0.5 line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                    {!item.read && <span className="h-2 w-2 rounded-full bg-accent mt-1.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          <Link
            to={
              localStorage.getItem("role") === "admin"
                ? "/admin/dashboard"
                : localStorage.getItem("role") === "landlord"
                  ? "/landlord/bookings"
                  : "/tenant/bookings"
            }
            onClick={() => setOpen(false)}
            className="block text-center text-xs font-semibold text-accent py-3 border-t border-slate-100 hover:bg-slate-50"
          >
            {localStorage.getItem("role") === "admin"
              ? "Open Admin Panel"
              : localStorage.getItem("role") === "landlord"
                ? "View booking requests"
                : "View my bookings"}
          </Link>
        </div>
      )}
    </div>
  );
}
