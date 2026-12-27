import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load profile");
        setUser(data);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-xl mx-auto p-6 py-12">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">My Profile</h2>
        <div className="bg-white p-6 rounded-lg shadow space-y-4">
          {loading ? (
            <p className="text-gray-500">Loading...</p>
          ) : !user ? (
            <p className="text-gray-600">
              Please <Link to="/login" className="text-blue-600 underline">log in</Link> to view your profile.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <img
                  src={user.profilePicture || "/avatar.png"}
                  alt="profile"
                  className="h-20 w-20 rounded-full object-cover border"
                />
                <div>
                  <h3 className="text-xl font-semibold">
                    {user.firstName} {user.lastName}
                  </h3>
                  <p className="text-sm text-gray-500 capitalize">{user.role}</p>
                </div>
              </div>
              <div className="border-t pt-4 space-y-2 text-sm">
                <p>
                  <span className="font-medium">Email:</span> {user.email}
                </p>
                {user.phone && (
                  <p>
                    <span className="font-medium">Phone:</span> {user.phone}
                  </p>
                )}
                <p>
                  <span className="font-medium">Verified:</span>{" "}
                  {user.isVerified ? "Yes" : "No"}
                </p>
              </div>
              <Link
                to="/profile/edit"
                className="inline-block mt-2 bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700"
              >
                Edit Profile
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
