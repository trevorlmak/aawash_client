import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import API from "../utils/api";

export default function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setFavoriteIds([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/favorites/ids`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFavoriteIds((data.ids || []).map(String));
      }
    } catch {
      // ignore silently on unauthenticated / transient errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUpdated = (e) => {
      if (Array.isArray(e.detail)) setFavoriteIds(e.detail.map(String));
      else refresh();
    };
    window.addEventListener("favoritesUpdated", onUpdated);
    return () => window.removeEventListener("favoritesUpdated", onUpdated);
  }, [refresh]);

  const isFavorite = useCallback(
    (roomId) => Boolean(roomId && favoriteIds.includes(String(roomId))),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(async (roomId, onUnauth) => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to save listings");
      if (typeof onUnauth === "function") onUnauth();
      return false;
    }
    const id = String(roomId);
    const saved = favoriteIds.includes(id);
    try {
      const res = await fetch(`${API}/favorites/${id}`, {
        method: saved ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        if (res.status === 404 && !data.message) {
          toast.error("Wishlist endpoint not found — please restart the backend server.");
        } else {
          toast.error(data.message || "Could not update wishlist");
        }
        return false;
      }
      const next = (data.ids || []).map(String);
      setFavoriteIds(next);
      window.dispatchEvent(new CustomEvent("favoritesUpdated", { detail: next }));
      toast.success(saved ? "Removed from wishlist" : "Saved to wishlist");
      return true;
    } catch {
      toast.error("Unable to connect to server");
      return false;
    }
  }, [favoriteIds]);

  return { favoriteIds, loading, isFavorite, toggleFavorite, refresh };
}
