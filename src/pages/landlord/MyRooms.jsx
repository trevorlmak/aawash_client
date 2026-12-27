import React, { useEffect, useState } from "react";
import { Pencil, Trash2, MapPin, PlusSquare, ArrowRight, Send, ShieldCheck, AlertCircle, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";

const VERIFICATION_META = {
  approved: { label: "Verified & live", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: ShieldCheck },
  pending: { label: "Pending review", cls: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200", icon: AlertCircle },
  draft: { label: "Draft", cls: "bg-slate-100 text-slate-600 border-slate-200", icon: Clock },
};

export default function MyRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const fetchRooms = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/my-rooms`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRooms(data.rooms || []);
    } catch {
      toast.error("Failed to load your rooms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const submitForVerification = async (roomId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/rooms/${roomId}/submit-verification`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.message || "Failed to submit");
      toast.success(data.message);
      fetchRooms();
    } catch {
      toast.error("Error submitting property");
    }
  };

  const deleteRoom = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/delete-room/${deleteTarget}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        toast.success("Room deleted");
        setRooms((prev) => prev.filter((r) => r._id !== deleteTarget));
      } else {
        toast.error("Failed to delete room");
      }
    } catch {
      toast.error("Error deleting room");
    } finally {
      setShowModal(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Your properties</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">My Listed Rooms</h2>
            <p className="page-subtitle">Edit, update or remove your listings.</p>
          </div>
          <Link to="/landlord/add-room" className="btn-primary !py-2.5 !text-sm">
            <PlusSquare size={16} /> List Your Property
          </Link>
        </div>

        {loading ? (
          <Spinner />
        ) : rooms.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <PlusSquare size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No listings yet</h3>
            <p className="text-sm mb-5">Publish your first room to start receiving booking requests.</p>
            <Link to="/landlord/add-room" className="btn-primary">
              Create a Listing <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => {
              const vStatus = room.verificationStatus || "approved";
              const vMeta = VERIFICATION_META[vStatus] || VERIFICATION_META.draft;
              const VIcon = vMeta.icon;
              return (
              <div key={room._id} className="card overflow-hidden flex flex-col">
                <div className="relative">
                  <img
                    src={room.images?.[0] || "/no-image.jpg"}
                    alt={room.title}
                    className="w-full h-44 object-cover bg-slate-100"
                  />
                  <span className={`absolute top-3 left-3 badge border shadow-sm ${vMeta.cls}`}>
                    <VIcon size={12} /> {vMeta.label}
                  </span>
                  <span className="absolute top-3 right-3 badge bg-white text-accent shadow-sm">
                    Rs. {room.price?.toLocaleString()}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-slate-900 text-lg truncate">{room.title}</h3>
                  {room.locationName ? (
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-1.5">
                      <MapPin size={14} className="text-accent shrink-0" />
                      <span className="truncate">{room.locationName}{room.address ? `, ${room.address}` : ""}</span>
                    </p>
                  ) : room.location?.coordinates ? (
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-1.5">
                      <MapPin size={14} className="text-accent shrink-0" />
                      {room.location.coordinates[1].toFixed(5)}, {room.location.coordinates[0].toFixed(5)}
                    </p>
                  ) : (
                    <p className="text-sm text-slate-400 italic mt-1.5">No location set</p>
                  )}

                  {vStatus === "rejected" && room.verificationNote && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5 mt-3">
                      Admin note: {room.verificationNote}
                    </p>
                  )}

                  {(vStatus === "draft" || vStatus === "rejected") && (
                    <button
                      onClick={() => submitForVerification(room._id)}
                      className="btn-primary !py-2 !text-sm mt-3 w-full"
                    >
                      <Send size={14} /> Submit for Verification
                    </button>
                  )}

                  <div className="border-t border-slate-100 mt-auto pt-4 flex items-center gap-2">
                    <Link
                      to={`/landlord/edit-room/${room._id}`}
                      className="btn-secondary flex-1 !py-2 !text-sm"
                    >
                      <Pencil size={15} /> Edit
                    </Link>
                    <button
                      onClick={() => {
                        setDeleteTarget(room._id);
                        setShowModal(true);
                      }}
                      className="btn-secondary !py-2 !text-sm !text-rose-600 hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-700"
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-950/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-sm max-w-sm w-full p-6 text-center">
            <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={22} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Delete this room?</h3>
            <p className="text-sm text-slate-500 mb-6">
              This action cannot be undone. The listing and its details will be permanently removed.
            </p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setShowModal(false)} className="btn-secondary flex-1 !py-2.5">
                Cancel
              </button>
              <button onClick={deleteRoom} className="btn-danger flex-1">
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
