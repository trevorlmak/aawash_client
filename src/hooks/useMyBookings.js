import { useCallback, useEffect, useState } from "react";
import API from "../utils/api";

/** Loads the current tenant's bookings so listings can reflect active applications. */
export default function useMyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token || role !== "tenant") {
      setBookings([]);
      return [];
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/tenant/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setBookings([]);
        return [];
      }
      const data = await res.json();
      const list = data.bookings || [];
      setBookings(list);
      return list;
    } catch {
      setBookings([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { bookings, loading, refresh };
}
