import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, XCircle, ArrowRight, Clock, MapPin, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import API from "../../utils/api";
import Navbar from "../../components/Navbar";
import Spinner from "../../components/Spinner";

const badgeStyles = {
  Requested: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Completed: "bg-blue-50 text-accent border-slate-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function TenantVisits() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/visits/my-visits`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setVisits((await res.json()).visits || []);
    } catch {
      toast.error("Failed to load visits");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this visit request?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/visits/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.message || "Failed to cancel");
      toast.success("Visit cancelled");
      load();
    } catch {
      toast.error("Error cancelling visit");
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Property tours</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">My Visits</h2>
            <p className="page-subtitle">Track scheduled physical visits with landlords.</p>
          </div>
          <Link to="/room" className="btn-secondary !py-2 !text-sm">Browse Listings <ArrowRight size={15} /></Link>
        </div>

        {loading ? <Spinner /> : visits.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <CalendarDays size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No visits scheduled</h3>
            <p className="text-sm mb-5">Open any listing to pick a date and time for a physical visit.</p>
            <Link to="/room" className="btn-primary">Find a place <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {visits.map((v) => (
              <div key={v._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={v.room?.images?.[0] || "/no-image.jpg"}
                    alt={v.room?.title}
                    className="h-20 w-24 rounded-xl object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <Link to={`/room/${v.room?._id}`} className="font-bold text-slate-900 hover:text-accent truncate block">
                      {v.room?.title || "Listing"}
                    </Link>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin size={13} /> {v.room?.locationName}
                    </p>
                    <p className="text-sm font-medium text-slate-700 flex items-center gap-1.5 mt-2">
                      <Clock size={14} className="text-accent" />
                      {new Date(v.date).toLocaleDateString("en-GB")} · {v.timeSlot}
                    </p>
                    {v.notes && <p className="text-xs text-slate-500 mt-1">Note: {v.notes}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span className={`badge border ${badgeStyles[v.status] || ""}`}>{v.status}</span>
                  {v.owner?._id && (
                    <Link to={`/chat?user=${v.owner._id}`} className="btn-secondary !py-2 !text-sm">
                      <MessageSquare size={15} /> Message
                    </Link>
                  )}
                  {["Requested", "Approved"].includes(v.status) && (
                    <button onClick={() => cancel(v._id)} className="btn-danger !py-2 !text-sm">
                      <XCircle size={15} /> Cancel
                    </button>
                  )}
                  {v.status === "Completed" && (
                    <Link to={`/room/${v.room?._id}`} className="btn-primary !py-2 !text-sm">
                      Reserve Now
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
