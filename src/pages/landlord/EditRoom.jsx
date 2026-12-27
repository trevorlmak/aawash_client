import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";

export default function EditRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [roomData, setRoomData] = useState({
    title: "",
    description: "",
    price: "",
    deposit: "",
    category: "",
    bedrooms: "1",
    furnished: "unfurnished",
    houseRules: "",
    videoUrl: "",
    tour360Url: "",
    locationName: "",
    address: "",
    amenities: [],
    isAvailable: true,
  });
  const [verificationStatus, setVerificationStatus] = useState("");
  const [verificationNote, setVerificationNote] = useState("");

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/landlord/my-rooms`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        const room = (data.rooms || []).find((r) => r._id === roomId);
        if (room) {
          setRoomData({
            title: room.title || "",
            description: room.description || "",
            price: room.price || "",
            deposit: room.deposit || "",
            category: room.category || "",
            bedrooms: room.bedrooms || 1,
            furnished: room.furnished || "unfurnished",
            houseRules: room.houseRules || "",
            videoUrl: room.videoUrl || "",
            tour360Url: room.tour360Url || "",
            locationName: room.locationName || "",
            address: room.address || "",
            amenities: room.amenities || [],
            isAvailable: room.isAvailable !== false,
          });
          setVerificationStatus(room.verificationStatus || "");
          setVerificationNote(room.verificationNote || "");
        }
      } catch {
        toast.error("Failed to fetch room data");
      }
    };

    fetchRoom();
  }, [roomId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setRoomData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleAmenity = (amenity) => {
    setRoomData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/edit-room/${roomId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(roomData),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success("Room updated successfully");
        navigate("/landlord/my-rooms");
      } else {
        toast.error(data.message || "Failed to update room");
      }
    } catch {
      toast.error("Error updating room");
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-2xl">
        <button
          type="button"
          onClick={() => navigate("/landlord/my-rooms")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-accent mb-6"
        >
          <ArrowLeft size={16} /> Back to My Rooms
        </button>

        <span className="eyebrow">Edit listing</span>
        <h2 className="page-title mb-2">Edit Room</h2>
        <p className="page-subtitle mb-6">Update your listing details below.</p>

        {verificationStatus === "rejected" && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <p className="font-bold">Admin verification declined</p>
            <p className="text-xs mt-1">{verificationNote || "Update your property details and resubmit from My Rooms."}</p>
          </div>
        )}

        <div className="card p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Room Title</label>
              <input name="title" value={roomData.title} onChange={handleChange} placeholder="Room Title" className="input" required />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea name="description" value={roomData.description} onChange={handleChange} placeholder="Description" rows={4} className="input" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Monthly Price (Rs.)</label>
                <input type="number" name="price" value={roomData.price} onChange={handleChange} placeholder="Price" className="input" required />
              </div>
              <div>
                <label className="label">Category</label>
                <select name="category" value={roomData.category} onChange={handleChange} className="input" required>
                  <option value="">Select Category</option>
                  <option value="room">Room</option>
                  <option value="flat">Flat</option>
                  <option value="apartment">Apartment</option>
                  <option value="house">House</option>
                </select>
              </div>
              <div>
                <label className="label">Bedrooms</label>
                <input type="number" min="1" name="bedrooms" value={roomData.bedrooms} onChange={handleChange} className="input" required />
              </div>
              <div>
                <label className="label">Security Deposit (Rs.)</label>
                <input type="number" min="0" name="deposit" value={roomData.deposit} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="label">Furnishing</label>
                <select name="furnished" value={roomData.furnished} onChange={handleChange} className="input">
                  <option value="unfurnished">Unfurnished</option>
                  <option value="semi-furnished">Semi-furnished</option>
                  <option value="furnished">Furnished</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">House Rules</label>
              <textarea name="houseRules" rows={3} value={roomData.houseRules} onChange={handleChange} className="input" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Video Walkthrough URL</label>
                <input name="videoUrl" type="url" value={roomData.videoUrl} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="label">360° Virtual Tour URL</label>
                <input name="tour360Url" type="url" value={roomData.tour360Url} onChange={handleChange} className="input" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">City / Location</label>
                <input name="locationName" value={roomData.locationName} onChange={handleChange} placeholder="Location Name" className="input" required />
              </div>
              <div>
                <label className="label">Full Address</label>
                <input name="address" value={roomData.address} onChange={handleChange} placeholder="Street, neighborhood..." className="input" />
              </div>
            </div>
            <div>
              <label className="label">Amenities</label>
              <div className="flex flex-wrap gap-2">
                {["WiFi", "Parking", "Attached Bathroom", "AC", "TV", "Laundry"].map((a) => {
                  const checked = roomData.amenities.includes(a);
                  return (
                    <button
                      type="button"
                      key={a}
                      onClick={() => toggleAmenity(a)}
                      className={`badge !px-4 !py-2 border transition ${
                        checked
                          ? "bg-ink text-white border-transparent"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={roomData.isAvailable}
                onChange={(e) => setRoomData((prev) => ({ ...prev, isAvailable: e.target.checked }))}
                className="accent-ink h-4 w-4"
              />
              Available for tenants to book
            </label>
            <div className="flex gap-3 pt-2">
              <button type="submit" className="btn-primary">
                <Save size={16} /> Save Changes
              </button>
              <button type="button" onClick={() => navigate("/landlord/my-rooms")} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
