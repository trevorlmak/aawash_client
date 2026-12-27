import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Check, X, Clock, MapPin, MessageSquare } from "lucide-react";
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

export default function LandlordVisits() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/visits/landlord`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setVisits((await res.json()).visits || []);
    } catch {
      toast.error("Failed to load visit requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = async (id, status) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API}/visits/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.message || "Failed to update visit");
      toast.success(`Visit ${status.toLowerCase()}`);
      load();
    } catch {
      toast.error("Error updating visit");
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container">
        <span className="eyebrow">Property tours</span>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="page-title">Visit Requests</h2>
            <p className="page-subtitle">Approve, decline or complete tenant visits.</p>
          </div>
          {!loading && (
            <span className="badge bg-blue-50 text-accent !px-3 !py-1.5">
              <CalendarDays size={14} /> {visits.length} requests
            </span>
          )}
        </div>

        {loading ? <Spinner /> : visits.length === 0 ? (
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <CalendarDays size={26} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No visit requests yet</h3>
            <p className="text-sm">When tenants request a tour of your properties, they'll appear here.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {visits.map((v) => (
              <div key={v._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-accent flex items-center justify-center font-bold shrink-0">
                      {v.tenant?.firstName?.[0] || "?"}{v.tenant?.lastName?.[0] || ""}
                    </div>
                    <div className="min-w-0">
                      <Link to={`/room/${v.room?._id}`} className="font-bold text-slate-900 hover:text-accent truncate block">
                        {v.room?.title || "Listing"}
                      </Link>
                      <p className="text-sm text-slate-600">
                        Tenant: <span className="font-semibold">{v.tenant?.firstName} {v.tenant?.lastName}</span>
                        {v.tenant?.phone ? ` · ${v.tenant.phone}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1"><Clock size={13} className="text-accent" /> {new Date(v.date).toLocaleDateString("en-GB")} · {v.timeSlot}</span>
                    <span className="inline-flex items-center gap-1"><MapPin size={13} className="text-accent" /> {v.room?.locationName}</span>
                  </div>
                  {v.notes && <p className="text-xs text-slate-500 mt-2">Tenant note: {v.notes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span className={`badge border ${badgeStyles[v.status] || ""}`}>{v.status}</span>
                  {v.tenant?._id && (
                    <Link to={`/chat?user=${v.tenant._id}`} className="btn-secondary !py-2 !text-sm">
                      <MessageSquare size={15} /> Message
                    </Link>
                  )}
                  {v.status === "Requested" && (
                    <div className="flex gap-2">
                      <button onClick={() => update(v._id, "Approved")} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
                        <Check size={15} /> Approve
                      </button>
                      <button onClick={() => update(v._id, "Rejected")} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700">
                        <X size={15} /> Reject
                      </button>
                    </div>
                  )}
                  {v.status === "Approved" && (
                    <button onClick={() => update(v._id, "Completed")} className="btn-primary !py-2 !text-sm">
                      Mark Completed
                    </button>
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
