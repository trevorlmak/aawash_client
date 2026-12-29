import React, { useEffect, useMemo, useState } from "react";
import { BedDouble, SearchX } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";
import FilterBar, { DEFAULT_FILTERS } from "../components/FilterBar";
import RoomCard from "../components/RoomCard";
import Spinner from "../components/Spinner";
import useMyBookings from "../hooks/useMyBookings";
import { isActiveBooking } from "../utils/bookingStatus";

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [allRooms, setAllRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { bookings: myBookings } = useMyBookings();
  const bookingByRoom = useMemo(() => {
    const map = new Map();
    myBookings.forEach((b) => {
      if (!isActiveBooking(b)) return;
      const roomId = b.room?._id || b.room;
      if (roomId && !map.has(roomId.toString())) map.set(roomId.toString(), b);
    });
    return map;
  }, [myBookings]);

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
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (filters.city) params.set("location", filters.city);
        if (filters.q) params.set("q", filters.q);
        if (filters.category) params.set("category", filters.category);
        if (filters.minPrice) params.set("minPrice", filters.minPrice);
        if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
        if (filters.bedrooms) params.set("bedrooms", filters.bedrooms);
        if (filters.furnished) params.set("furnished", filters.furnished);
        if (filters.sort) params.set("sort", filters.sort);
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
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Discover</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">Available Rooms</h2>
            <p className="page-subtitle">Find a space that feels like home.</p>
          </div>
          {!loading && (
            <span className="badge bg-blue-50 text-accent !px-3 !py-1.5">
              <BedDouble size={14} /> {rooms.length} {rooms.length === 1 ? "listing" : "listings"}
            </span>
          )}
        </div>

        <FilterBar
          filters={filters}
          setFilters={setFilters}
          toggleAmenity={toggleAmenity}
          cities={cities}
        />

        {loading ? (
          <Spinner />
        ) : rooms.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <SearchX size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No rooms match your filters</h3>
            <p className="text-sm">Try adjusting your city, price range or amenities.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <RoomCard key={room._id} room={room} booking={bookingByRoom.get(room._id.toString())} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
