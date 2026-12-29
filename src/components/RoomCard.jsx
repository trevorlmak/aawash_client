import React from "react";
import { motion } from "framer-motion";
import { MapPin, Wifi, Car, Bath, ArrowUpRight, BedDouble, BadgeCheck, Sofa, Heart } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";
import { isActiveBooking, statusBadge, statusLabel } from "../utils/bookingStatus";
import useFavorites from "../hooks/useFavorites";

const amenityIcons = { WiFi: Wifi, Parking: Car, "Attached Bathroom": Bath };

export default function RoomCard({ room, booking }) {
  const navigate = useNavigate();
  const activeBooking = booking && isActiveBooking(booking) ? booking : null;
  const { isFavorite, toggleFavorite } = useFavorites();
  const saved = isFavorite(room._id);
  const role = localStorage.getItem("role");
  const showHeart = !role || role === "tenant";

  return (
    <motion.div
      whileHover={{ y: -5 }}
      onClick={() => navigate(`/room/${room._id}`)}
      className="group card overflow-hidden cursor-pointer hover:border-slate-400"
    >
      <div className="relative">
        <Swiper pagination={{ clickable: true }} modules={[Pagination]} className="w-full h-52">
          {room.images?.length > 0 ? (
            room.images.map((img, index) => (
              <SwiperSlide key={index}>
                <img
                  src={img}
                  alt={`room-${index}`}
                  className="w-full h-52 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </SwiperSlide>
            ))
          ) : (
            <SwiperSlide>
              <div className="w-full h-52 bg-slate-100 flex items-center justify-center text-slate-400 font-semibold">
                No image
              </div>
            </SwiperSlide>
          )}
        </Swiper>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="badge bg-white text-accent capitalize shadow-sm">
            {room.category || "Room"}
          </span>
          {room.owner?.isVerified && (
            <span className="badge bg-white text-emerald-700 shadow-sm" title="Verified owner">
              <BadgeCheck size={13} /> Verified
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 z-10">
          {showHeart && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(room._id, () => navigate("/login"));
              }}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              title={saved ? "Remove from wishlist" : "Save to wishlist"}
              className="h-8 w-8 rounded-full bg-white/95 shadow-sm flex items-center justify-center hover:scale-105 transition"
            >
              <Heart size={15} className={saved ? "fill-rose-500 text-rose-500" : "text-slate-600"} />
            </button>
          )}
          <span className="badge bg-ink text-white shadow-sm">
            Rs. {room.price?.toLocaleString()}
          </span>
          <span className={`badge shadow-sm ${room.isAvailable && !room.isPaused ? "bg-emerald-600 text-white" : "bg-slate-700 text-white"}`}>
            {!room.isAvailable ? "Booked" : room.isPaused ? "Paused" : "Available"}
          </span>
        </div>
      </div>

      <div className="p-5 space-y-3">
        <h2 className="text-lg font-bold text-slate-900 group-hover:text-accent transition-colors truncate">
          {room.title}
        </h2>
        <div className="text-sm text-slate-500 flex items-center gap-1.5">
          <MapPin size={15} className="text-accent shrink-0" />
          <span className="truncate">{room.locationName || "Unknown location"}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1">
            <BedDouble size={14} className="text-accent" /> {room.bedrooms || 1} bedroom{(room.bedrooms || 1) > 1 ? "s" : ""}
          </span>
          <span className="inline-flex items-center gap-1 capitalize">
            <Sofa size={14} className="text-accent" /> {room.furnished || "unfurnished"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(room.amenities || []).map((a) => {
            const Icon = amenityIcons[a];
            return (
              <span key={a} className="badge bg-slate-100 text-slate-600">
                {Icon && <Icon size={12} />} {a}
              </span>
            );
          })}
        </div>
        {activeBooking ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 flex items-center justify-between gap-2"
          >
            <span className={`badge border ${statusBadge(activeBooking.status, activeBooking.closeReason)}`}>
              {statusLabel(activeBooking.status, activeBooking.closeReason)}
            </span>
            <Link
              to="/tenant/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              View booking <ArrowUpRight size={14} />
            </Link>
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/room/${room._id}`);
            }}
            className="w-full mt-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-50 text-accent text-sm font-semibold group-hover:bg-ink group-hover:text-white transition-all"
          >
            View Details <ArrowUpRight size={16} />
          </button>
        )}
      </div>
    </motion.div>
  );
}
