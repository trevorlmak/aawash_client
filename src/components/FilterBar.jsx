import React from "react";
import { SlidersHorizontal } from "lucide-react";

const amenitiesOptions = ["WiFi", "Parking", "Attached Bathroom", "AC", "TV", "Laundry"];
const categoryOptions = ["room", "flat", "apartment", "house"];
const furnishedOptions = ["furnished", "semi-furnished", "unfurnished"];

export const DEFAULT_FILTERS = {
  city: "",
  q: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  bedrooms: "",
  furnished: "",
  sort: "newest",
  amenities: [],
};

export default function FilterBar({ filters, setFilters, toggleAmenity, cities }) {
  const update = (key, value) => setFilters({ ...filters, [key]: value });

  return (
    <div className="card p-5 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-slate-800">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-accent" />
          <h3 className="font-bold">Filters</h3>
        </div>
        <select
          className="input !w-auto !py-2 !text-sm"
          value={filters.sort}
          onChange={(e) => update("sort", e.target.value)}
          aria-label="Sort listings"
        >
          <option value="newest">Sort: Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="bedrooms_desc">Bedrooms: Most First</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          className="input"
          value={filters.city}
          onChange={(e) => update("city", e.target.value)}
        >
          <option value="">All Cities</option>
          {cities.map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Area, address or keyword"
          className="input"
          value={filters.q}
          onChange={(e) => update("q", e.target.value)}
        />

        <select
          className="input"
          value={filters.category}
          onChange={(e) => update("category", e.target.value)}
        >
          <option value="">All Property Types</option>
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>

        <select
          className="input"
          value={filters.furnished}
          onChange={(e) => update("furnished", e.target.value)}
        >
          <option value="">Furnishing: Any</option>
          {furnishedOptions.map((f) => (
            <option key={f} value={f}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </option>
          ))}
        </select>

        <input
          type="number"
          placeholder="Min Budget (Rs.)"
          className="input"
          value={filters.minPrice}
          onChange={(e) => update("minPrice", e.target.value)}
        />
        <input
          type="number"
          placeholder="Max Budget (Rs.)"
          className="input"
          value={filters.maxPrice}
          onChange={(e) => update("maxPrice", e.target.value)}
        />
        <select
          className="input"
          value={filters.bedrooms}
          onChange={(e) => update("bedrooms", e.target.value)}
        >
          <option value="">Any Bedrooms</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n}+ Bedroom{n > 1 ? "s" : ""}</option>
          ))}
        </select>
        <button
          onClick={() => setFilters(DEFAULT_FILTERS)}
          className="btn-secondary !py-3 !text-sm"
        >
          Reset Filters
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-4">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">Amenities</span>
        {amenitiesOptions.map((item) => (
          <button
            key={item}
            onClick={() => toggleAmenity(item)}
            className={`badge !px-3 !py-1.5 border transition-all ${
              filters.amenities.includes(item)
                ? "bg-ink text-white border-transparent shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
