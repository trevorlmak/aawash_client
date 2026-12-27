import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import FilterBar from "../components/FilterBar";
import RoomCard from "../components/RoomCard";
import Spinner from "../components/Spinner";

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [allRooms, setAllRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    city: "",
    category: "",
    minPrice: "",
    maxPrice: "",
    amenities: [],
  });

  useEffect(() => {
    const fetchCities = async () => {
      try {
        const res = await fetch(`${API}/public-rooms`);
        if (res.ok) setAllRooms((await res.json()).rooms || []);
      } catch {}
    };
    fetchCities();
  }, []);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const params = new URLSearchParams();
        if (filters.city) params.set("location", filters.city);
        if (filters.category) params.set("category", filters.category);
        if (filters.minPrice) params.set("minPrice", filters.minPrice);
        if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
        if (filters.amenities.length) params.set("amenities", filters.amenities.join(","));

        const res = await fetch(`${API}/public-rooms?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load rooms");
        setRooms(data.rooms || []);
      } catch (err) {
        toast.error(err.message || "Failed to load rooms");
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, [filters]);

  const cities = useMemo(() => {
    const set = new Set();
    allRooms.forEach((r) => {
      const city = r.locationName?.split(",")[0]?.trim();
      if (city) set.add(city);
    });
    return Array.from(set).sort();
  }, [allRooms]);

  const toggleAmenity = (item) => {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(item)
        ? prev.amenities.filter((a) => a !== item)
        : [...prev.amenities, item],
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Available Rooms</h2>
        <FilterBar
          filters={filters}
          setFilters={setFilters}
          toggleAmenity={toggleAmenity}
          cities={cities}
        />
        {loading ? (
          <Spinner />
        ) : rooms.length === 0 ? (
          <p className="text-gray-500 text-center mt-12">No rooms match your filters.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <RoomCard key={room._id} room={room} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
