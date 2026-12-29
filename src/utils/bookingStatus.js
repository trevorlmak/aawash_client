export const ACTIVE_BOOKING_STATUSES = ["Applied", "Approved", "Confirmed", "Paid"];

export const isActiveBooking = (bookingOrStatus) => {
  if (bookingOrStatus && typeof bookingOrStatus === "object") {
    if (bookingOrStatus.moveOut?.endedAt) return false;
    return ACTIVE_BOOKING_STATUSES.includes(bookingOrStatus.status);
  }
  return ACTIVE_BOOKING_STATUSES.includes(bookingOrStatus);
};

export const STATUS_META = {
  Applied: {
    label: "Pending approval",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  Approved: {
    label: "Approved",
    badge: "bg-blue-50 text-accent border-slate-200",
  },
  Confirmed: {
    label: "Confirmed",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  Paid: {
    label: "Paid & booked",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  Rejected: {
    label: "Rejected",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
  },
  Cancelled: {
    label: "Cancelled",
    badge: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const statusBadge = (status, closeReason) => {
  if (status === "Cancelled" && closeReason === "room_booked") {
    return "bg-slate-100 text-slate-600 border-slate-200";
  }
  return STATUS_META[status]?.badge || "bg-slate-100 text-slate-700 border-slate-200";
};

export const statusLabel = (status, closeReason) => {
  if (status === "Cancelled" && closeReason === "room_booked") return "Closed";
  return STATUS_META[status]?.label || status;
};
