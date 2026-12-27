import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Save } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import AuthLayout from "../components/AuthLayout";

export default function EditProfile() {
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setForm({
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          phone: data.phone || "",
        });
      } catch {
        toast.error("Failed to load profile");
      }
    };
    fetchProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const body = new FormData();
      body.append("firstName", form.firstName);
      body.append("lastName", form.lastName);
      body.append("phone", form.phone);
      if (file) body.append("profilePicture", file);

      const res = await fetch(`${API}/auth/update-profile`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: `Server error (${res.status})` };
      }
      if (!res.ok) {
        toast.error(data.message || "Failed to update profile");
        return;
      }
      toast.success("Profile updated successfully!");
      navigate("/profile");
    } catch {
      toast.error("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout caption="Keep your profile up to date so landlords and tenants can reach you.">
      <div className="auth-container w-full max-w-lg">
        <span className="eyebrow">Account settings</span>
        <h2 className="page-title mb-2">Edit Profile</h2>
        <p className="page-subtitle mb-8">Update your name and profile picture.</p>

        <div className="card p-7 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">First name</label>
                <input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Last name</label>
                <input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Phone number <span className="text-slate-400 font-normal">(contact info)</span></label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+977 98XXXXXXXX"
                className="input"
              />
            </div>

            <div>
              <label className="label">Profile picture</label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-5 cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition">
                <Camera size={20} className="text-accent" />
                <span className="text-sm text-slate-600 font-medium">
                  {file ? file.name : "Click to choose an image"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-primary flex-1">
                <Save size={16} /> {loading ? "Saving..." : "Save Changes"}
              </button>
              <Link to="/profile" className="btn-secondary">Cancel</Link>
            </div>
          </form>
        </div>
      </div>
    </AuthLayout>
  );
}
