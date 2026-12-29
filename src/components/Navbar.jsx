import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Home, BedDouble, MapPin, MessageSquare,
  LogIn, UserPlus, Menu, X, User, Settings,
  LayoutDashboard, ChevronDown, ChevronRight, LogOut,
  Building2, CalendarDays, ClipboardList, Users, Wallet, ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import NotificationCenter from "./NotificationCenter";

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showDashboardSubmenu, setShowDashboardSubmenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const res = await fetch(`${API}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        setUser(null);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setUser(data);
        if (data.role) localStorage.setItem("role", data.role);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const res = await fetch(`${API}/messages/unread/count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setUnreadCount(data.count || 0);
    } catch {}
  };

  useEffect(() => {
    fetchProfile();
    fetchUnreadCount();
  }, [location.pathname]);

  useEffect(() => {
    const onUnreadUpdated = () => fetchUnreadCount();
    window.addEventListener("unreadUpdated", onUnreadUpdated);
    return () => window.removeEventListener("unreadUpdated", onUnreadUpdated);
  }, []);

  useEffect(() => {
    setShowDropdown(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setUser(null);
    toast.success("Logged out successfully");
    navigate("/");
  };

  const role = user?.role || (localStorage.getItem("token") ? localStorage.getItem("role") : null);
  const links =
    role === "landlord"
      ? [
          { to: "/landlord/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { to: "/landlord/my-rooms", label: "Properties", icon: Building2 },
          { to: "/landlord/visits", label: "Visits", icon: CalendarDays },
          { to: "/landlord/bookings", label: "Bookings", icon: ClipboardList },
          { to: "/landlord/tenants", label: "Tenants", icon: Users },
          { to: "/landlord/earnings", label: "Earnings", icon: Wallet },
          { to: "/chat", label: "Chat", icon: MessageSquare },
        ]
      : role === "admin"
        ? [
            { to: "/admin/dashboard", label: "Admin Panel", icon: ShieldCheck },
            { to: "/chat", label: "Chat", icon: MessageSquare },
          ]
        : [
            { to: "/", label: "Home", icon: Home },
            { to: "/room", label: "Listings", icon: BedDouble },
            { to: "/map", label: "Map", icon: MapPin },
            { to: "/chat", label: "Chat", icon: MessageSquare },
          ];
  const homePath =
    role === "landlord"
      ? "/landlord/dashboard"
      : role === "admin"
        ? "/admin/dashboard"
        : "/";

  const isActive = (to) => location.pathname === to;

  const navLinks = (
    <>
      {links.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <Link
            to={to}
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              isActive(to)
                ? "bg-blue-50 text-accent"
                : "text-slate-600 hover:text-accent hover:bg-slate-100"
            }`}
          >
            <Icon size={16} />
            {label}
            {to === "/chat" && unreadCount > 0 && (
              <span className="ml-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                {unreadCount}
              </span>
            )}
          </Link>
        </li>
      ))}
    </>
  );

  const userMenu = user && (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition"
      >
        <img
          src={user.profilePicture || "/avatar.png"}
          alt="profile"
          className="h-8 w-8 rounded-full object-cover border border-slate-200"
        />
        <span className="text-sm font-semibold text-slate-700">{user.firstName}</span>
        <ChevronDown size={15} className={`text-slate-400 transition-transform ${showDropdown ? "rotate-180" : ""}`} />
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-3 w-64 bg-white rounded-xl border border-slate-200/80 shadow-soft p-2 z-50">
          <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
            <p className="font-semibold text-slate-900">{user.firstName} {user.lastName}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <span className="badge bg-blue-50 text-accent capitalize mt-2">{user.role}</span>
          </div>

          <button
            onClick={() => setShowDashboardSubmenu(!showDashboardSubmenu)}
            className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <span className="flex items-center gap-2"><LayoutDashboard size={16} /> Dashboard</span>
            <ChevronRight size={15} className={`transition-transform ${showDashboardSubmenu ? "rotate-90" : ""}`} />
          </button>
          {showDashboardSubmenu && (
            <div className="pl-9 pb-1 space-y-1">
              {user.role === "tenant" && (
                <>
                  <Link to="/tenant/dashboard" className="block py-1.5 text-sm text-accent hover:underline">
                    Tenant Dashboard
                  </Link>
                  <Link to="/tenant/bookings" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    My Bookings
                  </Link>
                  <Link to="/tenant/visits" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    My Visits
                  </Link>
                  <Link to="/tenant/favorites" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    Saved / Wishlist
                  </Link>
                </>
              )}
              {user.role === "landlord" && (
                <>
                  <Link to="/landlord/dashboard" className="block py-1.5 text-sm text-accent hover:underline">
                    Landlord Dashboard
                  </Link>
                  <Link to="/landlord/add-room" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    List Your Property
                  </Link>
                  <Link to="/landlord/bookings" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    Booking Requests
                  </Link>
                  <Link to="/landlord/visits" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    Visit Requests
                  </Link>
                  <Link to="/landlord/tenants" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    Tenants &amp; Agreements
                  </Link>
                  <Link to="/landlord/earnings" className="block py-1.5 text-sm text-slate-700 hover:text-accent">
                    Earnings &amp; Payouts
                  </Link>
                </>
              )}
              {user.role === "admin" && (
                <Link to="/admin/dashboard" className="block py-1.5 text-sm text-accent hover:underline">
                  Admin Panel
                </Link>
              )}
            </div>
          )}

          <Link to="/profile" className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-50">
            <User size={16} /> View Profile
          </Link>
          <Link to="/profile/edit" className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-50">
            <Settings size={16} /> Edit Profile
          </Link>

          <div className="border-t border-slate-100 mt-1 pt-1">
            <button
              onClick={() => setShowLogoutModal(true)}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <nav className="sticky top-0 z-40 bg-white border-b border-slate-200/70 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to={homePath} className="flex items-center gap-3 group shrink-0">
          <div className="h-10 w-10 rounded-lg bg-ink flex items-center justify-center text-white font-extrabold text-lg group-hover:bg-slate-800 transition-colors">
            A
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">Aawash</span>
        </Link>

        <ul className="hidden lg:flex items-center gap-0.5">{navLinks}</ul>

        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <NotificationCenter />
              {userMenu}
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary !px-4 !py-2 !text-sm">
                <LogIn size={16} /> Login
              </Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 !text-sm !shadow-none">
                <UserPlus size={16} /> Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-sm">
          <ul className="space-y-1">{navLinks}</ul>
          {user ? (
            <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-800">{user.firstName} {user.lastName}</p>
                <NotificationCenter />
              </div>
              {user.role === "tenant" && (
                <>
                  <Link to="/tenant/dashboard" className="block py-1 text-accent">Tenant Dashboard</Link>
                  <Link to="/tenant/bookings" className="block py-1 text-slate-600">My Bookings</Link>
                  <Link to="/tenant/visits" className="block py-1 text-slate-600">My Visits</Link>
                  <Link to="/tenant/favorites" className="block py-1 text-slate-600">Saved / Wishlist</Link>
                </>
              )}
              {user.role === "landlord" && (
                <>
                  <Link to="/landlord/dashboard" className="block py-1 text-accent">Landlord Dashboard</Link>
                  <Link to="/landlord/add-room" className="block py-1 text-slate-600">List Your Property</Link>
                  <Link to="/landlord/bookings" className="block py-1 text-slate-600">Booking Requests</Link>
                  <Link to="/landlord/visits" className="block py-1 text-slate-600">Visit Requests</Link>
                  <Link to="/landlord/tenants" className="block py-1 text-slate-600">Tenants &amp; Agreements</Link>
                  <Link to="/landlord/earnings" className="block py-1 text-slate-600">Earnings &amp; Payouts</Link>
                </>
              )}
              {user.role === "admin" && (
                <Link to="/admin/dashboard" className="block py-1 text-accent">Admin Panel</Link>
              )}
              <Link to="/profile" className="block py-1 text-slate-600">View Profile</Link>
              <Link to="/profile/edit" className="block py-1 text-slate-600">Edit Profile</Link>
              <button onClick={() => setShowLogoutModal(true)} className="text-rose-600 font-medium">Logout</button>
            </div>
          ) : (
            <div className="flex gap-2 border-t border-slate-100 pt-4">
              <Link to="/login" className="btn-secondary flex-1 !py-2 !text-sm">Login</Link>
              <Link to="/register" className="btn-primary flex-1 !py-2 !text-sm !shadow-none">Sign Up</Link>
            </div>
          )}
        </div>
      )}

      {showLogoutModal && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-sm max-w-sm w-full p-6 text-center">
            <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <LogOut size={22} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Log out?</h3>
            <p className="text-sm text-slate-500 mb-6">You can sign back in anytime.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setShowLogoutModal(false)} className="btn-secondary flex-1 !py-2.5">
                Cancel
              </button>
              <button onClick={handleLogout} className="btn-danger flex-1">
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
