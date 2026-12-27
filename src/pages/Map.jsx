import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Rooms on Map</h2>
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <MapContainer center={[27.7172, 85.324]} zoom={12} className="h-[70vh] w-full">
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
                    <strong>{room.title}</strong>
                    <br />
                    Rs. {room.price} — {room.locationName}
                    <br />
                    <Link to={`/room/${room._id}`} className="text-blue-600 underline">
                      View details
                    </Link>
                  </Popup>
                </Marker>
              ) : null
            )}
          </MapContainer>
        </div>
        {!loading && rooms.length === 0 && (
          <p className="text-gray-500 text-center mt-4">No rooms with locations available.</p>
        )}
      </div>
    </div>
  );
}
