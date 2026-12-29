import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Landing from "./pages/Landing";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Rooms from "./pages/Rooms";
import RoomDetails from "./pages/RoomDetails";
import Map from "./pages/Map";
import Chat from "./pages/Chat";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import TenantDashboard from "./pages/tenant/TenantDashboard";
import Bookings from "./pages/tenant/Bookings";
import Favorites from "./pages/tenant/Favorites";
import LandlordDashboard from "./pages/landlord/LandlordDashboard";
import AddRoom from "./pages/landlord/AddRoom";
import EditRoom from "./pages/landlord/EditRoom";
import MyRooms from "./pages/landlord/MyRooms";
import LandlordBookings from "./pages/landlord/LandlordBookings";
import LandlordEarnings from "./pages/landlord/LandlordEarnings";
import LandlordTenants from "./pages/landlord/LandlordTenants";
import AdminDashboard from "./pages/admin/AdminDashboard";
import TenantVisits from "./pages/tenant/Visits";
import LandlordVisits from "./pages/landlord/VisitRequests";
import Payment from "./pages/Payment";
import Agreement from "./pages/Agreement";
import MoveIn from "./pages/MoveIn";

function NotFound() {
  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-lg">
        <div className="empty-state">
          <p className="text-6xl font-extrabold text-ink mb-3">
            404
          </p>
          <h1 className="text-xl font-bold text-slate-900 mb-2">Page not found</h1>
          <p className="text-sm mb-6">
            This page isn&apos;t available yet. Let&apos;s get you back home.
          </p>
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: "12px",
            background: "#18181b",
            color: "#fff",
            fontWeight: 500,
          },
          success: { iconTheme: { primary: "#34d399", secondary: "#18181b" } },
          error: { iconTheme: { primary: "#fb7185", secondary: "#18181b" } },
        }}
      />
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/profile/edit" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />

        <Route path="/room" element={<Rooms />} />
        <Route path="/room/:id" element={<RoomDetails />} />
        <Route path="/map" element={<Map />} />
        <Route path="/chat" element={<Chat />} />

        <Route path="/tenant/dashboard" element={<ProtectedRoute allowedRoles={["tenant"]}><TenantDashboard /></ProtectedRoute>} />
        <Route path="/tenant/bookings" element={<ProtectedRoute allowedRoles={["tenant"]}><Bookings /></ProtectedRoute>} />
        <Route path="/tenant/visits" element={<ProtectedRoute allowedRoles={["tenant"]}><TenantVisits /></ProtectedRoute>} />
        <Route path="/tenant/favorites" element={<ProtectedRoute allowedRoles={["tenant"]}><Favorites /></ProtectedRoute>} />

        <Route path="/landlord/dashboard" element={<ProtectedRoute allowedRoles={["landlord"]}><LandlordDashboard /></ProtectedRoute>} />
        <Route path="/landlord/add-room" element={<ProtectedRoute allowedRoles={["landlord"]}><AddRoom /></ProtectedRoute>} />
        <Route path="/landlord/my-rooms" element={<ProtectedRoute allowedRoles={["landlord"]}><MyRooms /></ProtectedRoute>} />
        <Route path="/landlord/edit-room/:roomId" element={<ProtectedRoute allowedRoles={["landlord"]}><EditRoom /></ProtectedRoute>} />
        <Route path="/landlord/bookings" element={<ProtectedRoute allowedRoles={["landlord"]}><LandlordBookings /></ProtectedRoute>} />
        <Route path="/landlord/visits" element={<ProtectedRoute allowedRoles={["landlord"]}><LandlordVisits /></ProtectedRoute>} />
        <Route path="/landlord/earnings" element={<ProtectedRoute allowedRoles={["landlord"]}><LandlordEarnings /></ProtectedRoute>} />
        <Route path="/landlord/tenants" element={<ProtectedRoute allowedRoles={["landlord"]}><LandlordTenants /></ProtectedRoute>} />

        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />

        <Route path="/pay/:bookingId" element={<ProtectedRoute allowedRoles={["tenant", "landlord"]}><Payment /></ProtectedRoute>} />
        <Route path="/agreement/:bookingId" element={<ProtectedRoute allowedRoles={["tenant", "landlord"]}><Agreement /></ProtectedRoute>} />
        <Route path="/move-in/:bookingId" element={<ProtectedRoute allowedRoles={["tenant", "landlord"]}><MoveIn /></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
