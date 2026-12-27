import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Landing from "./pages/Landing";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Rooms from "./pages/Rooms";
import RoomDetails from "./pages/RoomDetails";
import Map from "./pages/Map";
import Chat from "./pages/Chat";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import TenantDashboard from "./pages/tenant/TenantDashboard";
import Bookings from "./pages/tenant/Bookings";
import LandlordDashboard from "./pages/landlord/LandlordDashboard";
import AddRoom from "./pages/landlord/AddRoom";
import EditRoom from "./pages/landlord/EditRoom";
import MyRooms from "./pages/landlord/MyRooms";
import LandlordBookings from "./pages/landlord/LandlordBookings";

function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-xl mx-auto p-10 text-center">
        <h1 className="text-4xl font-bold mb-3">404</h1>
        <p className="text-gray-600 mb-6">
          This page isn&apos;t available yet.
        </p>
        <Link
          to="/"
          className="inline-block px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/edit" element={<EditProfile />} />

        <Route path="/room" element={<Rooms />} />
        <Route path="/room/:id" element={<RoomDetails />} />
        <Route path="/map" element={<Map />} />
        <Route path="/chat" element={<Chat />} />

        <Route path="/tenant/dashboard" element={<TenantDashboard />} />
        <Route path="/tenant/bookings" element={<Bookings />} />

        <Route path="/landlord/dashboard" element={<LandlordDashboard />} />
        <Route path="/landlord/add-room" element={<AddRoom />} />
        <Route path="/landlord/my-rooms" element={<MyRooms />} />
        <Route path="/landlord/edit-room/:roomId" element={<EditRoom />} />
        <Route path="/landlord/bookings" element={<LandlordBookings />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
