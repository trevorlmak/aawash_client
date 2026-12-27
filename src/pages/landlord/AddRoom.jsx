import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../utils/api";
import { UploadCloud, CheckSquare, MapPin, XCircle, ArrowLeft } from "lucide-react";
import Navbar from "../../components/Navbar";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png",
});

function LocationSelector({ onSelectLocation }) {
  const [markerPos, setMarkerPos] = useState(null);

  useMapEvents({
    click: async (e) => {
      const { lat, lng } = e.latlng;
      setMarkerPos([lat, lng]);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
        );
        const data = await res.json();
        const city =
          data?.address?.city ||
          data?.address?.town ||
          data?.address?.village ||
          data?.address?.state ||
          "Unknown";
        const address = data?.display_name || "Unknown";
        onSelectLocation({
          geo: { type: "Point", coordinates: [lng, lat] },
          city,
          address,
        });
      } catch {
        onSelectLocation({
          geo: { type: "Point", coordinates: [lng, lat] },
          city: "Unknown",
          address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        });
      }
    },
  });

  return markerPos ? <Marker position={markerPos} /> : null;
}

export default function AddRoom() {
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
    amenities: [],
  });
  const [cities, setCities] = useState([]);
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState(null);
  const [images, setImages] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCities = async () => {
      try {
        const res = await fetch("/nepali-cities.json");
        const data = await res.json();
        setCities(data);
      } catch (err) {
        console.error("Failed to load cities:", err);
      }
    };
    fetchCities();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "price" && parseInt(value) < 0) {
      toast.error("Price cannot be negative");
      return;
    }
    setRoomData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAmenityChange = (e) => {
    const amenity = e.target.value;
    setRoomData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 5) {
      toast.error("You can upload a maximum of 5 images.");
      return;
    }
    setImages((prev) => [...prev, ...files]);
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const submitProperty = async (submitForVerification) => {
    if (!location || !city || !address) {
      toast.error("Please select a location from the map and city/address.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("location", JSON.stringify(location.geo));
      formData.append("locationName", city);
      formData.append("address", address);
      formData.append("submitForVerification", submitForVerification ? "true" : "false");

      Object.entries(roomData).forEach(([key, val]) => {
        if (Array.isArray(val)) {
          val.forEach((item) => formData.append(key, item));
        } else {
          formData.append(key, val);
        }
      });
      images.forEach((img) => formData.append("images", img));
      if (videoFile) formData.append("video", videoFile);

      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/landlord/add-room`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Property saved!");
        navigate("/landlord/my-rooms");
      } else {
        toast.error(data.message || "Error adding room");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error submitting form");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitProperty(true);
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-3xl">
        <button
          type="button"
          onClick={() => navigate("/landlord/my-rooms")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-accent mb-6"
        >
          <ArrowLeft size={16} /> Back to My Rooms
        </button>

        <span className="eyebrow">New listing</span>
        <h2 className="page-title mb-2">Add New Room</h2>
        <p className="page-subtitle mb-8">Fill in the details to publish your property on Aawash.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="card p-6 sm:p-8 space-y-5">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">Listing Details</h3>
            <div>
              <label className="label">Title</label>
              <input name="title" placeholder="e.g. Sunny 1BHK near Lazimpat" onChange={handleChange} className="input" required />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea name="description" placeholder="Describe the space, nearby amenities, rules..." rows={4} onChange={handleChange} className="input" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Monthly Price (Rs.)</label>
                <input name="price" type="number" placeholder="15000" onChange={handleChange} className="input" required />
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
                <input name="bedrooms" type="number" min="1" value={roomData.bedrooms} onChange={handleChange} className="input" required />
              </div>
              <div>
                <label className="label">Security Deposit (Rs.)</label>
                <input name="deposit" type="number" min="0" placeholder="0" value={roomData.deposit} onChange={handleChange} className="input" />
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
              <textarea name="houseRules" rows={3} placeholder="e.g. No smoking, quiet hours after 10 PM, no subletting..." value={roomData.houseRules} onChange={handleChange} className="input" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Video Walkthrough URL <span className="text-slate-400 font-normal">(optional)</span></label>
                <input name="videoUrl" type="url" placeholder="https://youtube.com/watch?v=..." value={roomData.videoUrl} onChange={handleChange} className="input" />
              </div>
              <div>
                <label className="label">360° Virtual Tour URL <span className="text-slate-400 font-normal">(optional)</span></label>
                <input name="tour360Url" type="url" placeholder="https://..." value={roomData.tour360Url} onChange={handleChange} className="input" />
              </div>
            </div>
            <div>
              <label className="label">Upload Property Video <span className="text-slate-400 font-normal">(optional, overrides video URL)</span></label>
              <label className="flex items-center justify-between gap-3 border-2 border-dashed border-slate-200 rounded-xl px-4 py-3 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UploadCloud size={20} className="text-accent shrink-0" />
                  <span className="text-sm text-slate-700 font-medium truncate">
                    {videoFile ? videoFile.name : "Choose MP4, WebM, or MOV video (max 50MB)"}
                  </span>
                </div>
                {videoFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setVideoFile(null);
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline shrink-0"
                  >
                    Remove
                  </button>
                )}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="card p-6 sm:p-8 space-y-5">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <MapPin size={18} className="text-accent" /> Location
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">City</label>
                <select value={city} onChange={(e) => setCity(e.target.value)} className="input" required>
                  <option value="">Select City</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Full Address</label>
                <input
                  name="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, neighborhood..."
                  className="input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Click the map to pin your property</label>
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <MapContainer center={[27.7172, 85.324]} zoom={13} scrollWheelZoom className="h-60 w-full">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
                  <LocationSelector
                    onSelectLocation={({ geo, city: detectedCity, address }) => {
                      setLocation({ geo });
                      if (cities.includes(detectedCity)) setCity(detectedCity);
                      setAddress(address);
                    }}
                  />
                </MapContainer>
              </div>
              {location && (
                <p className="text-sm text-emerald-600 font-medium mt-2 flex items-center gap-1.5">
                  <MapPin size={14} />
                  Coordinates: {location.geo.coordinates[1].toFixed(5)}, {location.geo.coordinates[0].toFixed(5)}
                </p>
              )}
            </div>
          </div>

          <div className="card p-6 sm:p-8 space-y-5">
            <h3 className="font-bold text-slate-900">Amenities & Photos</h3>
            <div>
              <label className="label">Amenities</label>
              <div className="flex flex-wrap gap-2">
                {["WiFi", "Parking", "Attached Bathroom", "AC", "TV", "Laundry"].map((a) => {
                  const checked = roomData.amenities.includes(a);
                  return (
                    <label
                      key={a}
                      className={`badge !px-4 !py-2 cursor-pointer border transition ${
                        checked
                          ? "bg-ink text-white border-transparent"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        value={a}
                        checked={checked}
                        onChange={handleAmenityChange}
                        className="sr-only"
                      />
                      {a}
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="label">Upload Images (Max 5)</label>
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition">
                <UploadCloud size={26} className="text-accent" />
                <span className="text-sm font-semibold text-slate-700">Click to choose photos</span>
                <span className="text-xs text-slate-400">JPG, PNG · up to 5 images</span>
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
              {images.length > 0 && (
                <div className="flex flex-wrap gap-3 mt-4">
                  {images.map((img, i) => (
                    <div key={i} className="relative w-24 h-24">
                      <img src={URL.createObjectURL(img)} alt={`preview-${i}`} className="w-full h-full object-cover rounded-xl border border-slate-200" />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="absolute -top-2 -right-2 bg-rose-600 rounded-full p-1 text-white shadow"
                      >
                        <XCircle size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
              <CheckSquare size={18} /> {submitting ? "Submitting..." : "Submit for Admin Verification"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitProperty(false)}
              className="btn-secondary w-full sm:w-auto"
            >
              Save as Draft
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
