import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, ArrowUpRight } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png",
});

export default function Map() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await fetch(`${API}/map-rooms`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load map");
        setRooms(data.rooms || []);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Explore</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">Rooms on Map</h2>
            <p className="page-subtitle">See available rentals and click a pin for details.</p>
          </div>
          <span className="badge bg-blue-50 text-accent !px-3 !py-1.5">
            <MapPin size={14} /> {rooms.length} locations
          </span>
        </div>

        <div className="card overflow-hidden">
          <MapContainer center={[27.7172, 85.324]} zoom={12} className="h-[65vh] w-full">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap contributors"
            />
            {rooms.map((room) =>
              room.location?.coordinates ? (
                <Marker
                  key={room._id}
                  position={[room.location.coordinates[1], room.location.coordinates[0]]}
                >
                  <Popup>
                    <div className="text-slate-800 min-w-[150px]">
                      <p className="font-bold">{room.title}</p>
                      <p className="text-accent font-semibold">Rs. {room.price}</p>
                      <p className="text-xs text-slate-500 mb-2">{room.locationName}</p>
                      <Link to={`/room/${room._id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                        View details <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ) : null
            )}
          </MapContainer>
        </div>

        {!loading && rooms.length === 0 && (
          <div className="empty-state mt-6">No rooms with locations available yet.</div>
        )}
      </div>
    </div>
  );
}
