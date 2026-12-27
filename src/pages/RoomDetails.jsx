import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MapPin, Wifi, Car, Bath } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import Spinner from "../components/Spinner";

export default function RoomDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const res = await fetch(`${API}/public-rooms/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Room not found");
        setRoom(data.room);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchRoom();
  }, [id]);

  const handleApply = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to apply for a room");
      navigate("/login");
      return;
    }
    setApplying(true);
    try {
      const res = await fetch(`${API}/tenant/apply-booking/${id}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to apply");
        return;
      }
      toast.success("Booking request sent!");
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto p-6">
        {loading ? (
          <Spinner />
        ) : !room ? (
          <div className="text-center mt-16">
            <p className="text-gray-600 mb-4">Room not found.</p>
            <Link to="/room" className="text-blue-600 hover:underline">
              Back to listings
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow overflow-hidden">
            {room.images?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-1 bg-gray-200">
                {room.images.slice(0, 3).map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={`${room.title} ${index + 1}`}
                    className="w-full h-64 object-cover"
                  />
                ))}
              </div>
            ) : (
              <div className="h-64 bg-gray-200 flex items-center justify-center text-gray-500">
                No images available
              </div>
            )}

            <div className="p-6 space-y-4">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">{room.title}</h2>
                  <p className="text-gray-500 flex items-center gap-1 mt-1">
                    <MapPin size={16} /> {room.locationName}
                    {room.address ? ` — ${room.address}` : ""}
                  </p>
                </div>
                <span className="text-2xl font-bold text-blue-600 whitespace-nowrap">
                  Rs. {room.price}
                </span>
              </div>

              <p className="text-gray-700 whitespace-pre-line">
                {room.description || "No description provided."}
              </p>

              <div className="flex flex-wrap gap-2 text-sm">
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded capitalize">
                  {room.category}
                </span>
                {room.amenities?.map((a) => (
                  <span
                    key={a}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded flex items-center gap-1"
                  >
                    {a === "WiFi" && <Wifi size={14} />}
                    {a === "Parking" && <Car size={14} />}
                    {a === "Attached Bathroom" && <Bath size={14} />}
                    {a}
                  </span>
                ))}
              </div>

              {room.owner && (
                <p className="text-sm text-gray-600">
                  Listed by: <strong>{room.owner.firstName}</strong> ({room.owner.email})
                </p>
              )}

              <div className="pt-4 flex gap-3">
                <button
                  onClick={handleApply}
                  disabled={applying}
                  className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {applying ? "Sending..." : "Apply to Book"}
                </button>
                <Link
                  to="/room"
                  className="px-6 py-3 border rounded text-gray-700 hover:bg-gray-100"
                >
                  Back to Listings
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
