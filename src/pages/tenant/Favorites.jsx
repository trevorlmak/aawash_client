import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import RoomCard from "../../components/RoomCard";
import Spinner from "../../components/Spinner";
import useMyBookings from "../../hooks/useMyBookings";
import { isActiveBooking } from "../../utils/bookingStatus";

export default function Favorites() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const { bookings: myBookings } = useMyBookings();

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/favorites`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load wishlist");
      setRooms(data.rooms || []);
    } catch (err) {
      toast.error(err.message || "Failed to load wishlist");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onUpdated = (e) => {
      if (Array.isArray(e.detail)) {
        const idSet = new Set(e.detail.map(String));
        setRooms((prev) => prev.filter((r) => idSet.has(String(r._id))));
      } else {
        load();
      }
    };
    window.addEventListener("favoritesUpdated", onUpdated);
    return () => window.removeEventListener("favoritesUpdated", onUpdated);
  }, [load]);

  const bookingByRoom = new Map();
  myBookings.forEach((b) => {
    if (!isActiveBooking(b)) return;
    const roomId = b.room?._id || b.room;
    if (roomId && !bookingByRoom.has(String(roomId))) bookingByRoom.set(String(roomId), b);
  });

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Saved listings</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">My Wishlist</h2>
            <p className="page-subtitle">Keep track of rooms you love and compare them anytime.</p>
          </div>
          {!loading && (
            <span className="badge bg-rose-50 text-rose-700 !px-3 !py-1.5">
              <Heart size={14} className="fill-rose-500 text-rose-500" /> {rooms.length} saved
            </span>
          )}
        </div>

        {loading ? (
          <Spinner />
        ) : rooms.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Heart size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No saved rooms yet</h3>
            <p className="text-sm mb-5">Tap the heart icon on any listing to save it here.</p>
            <Link to="/room" className="btn-primary">
              Browse Listings <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <RoomCard
                key={room._id}
                room={room}
                booking={bookingByRoom.get(String(room._id))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
