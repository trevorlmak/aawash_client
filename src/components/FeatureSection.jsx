import { Bed, ShieldCheck, MapPin, Gauge } from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  {
    icon: Bed,
    title: "Room, Flat & Home Listings",
    desc: "Browse verified long-term rental options that match your lifestyle.",
    to: "/room",
  },
  {
    icon: ShieldCheck,
    title: "Secure Chat & Booking",
    desc: "Message landlords securely. Book directly, no middleman.",
    to: "/chat",
  },
  {
    icon: MapPin,
    title: "Location-Based Discovery",
    desc: "Find rooms near you using map-based search & filters.",
    to: "/map",
  },
  {
    icon: Gauge,
    title: "Landlord Dashboard",
    desc: "Manage listings, bookings & track responses with ease.",
    to: "/register",
  },
];

export default function FeatureSection() {
  return (
    <section className="py-20 bg-ink text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="eyebrow !text-blue-300">Why Aawash</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Everything you need to find a place to call home
          </h2>
          <p className="text-slate-400 mt-3">
            A simpler, more transparent way to rent — built for tenants and landlords.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, desc, to }) => (
            <Link
              key={title}
              to={to}
              className="group rounded-xl bg-white/5 border border-white/10 p-6 hover:bg-white/10 hover:border-white/25 transition-colors"
            >
              <div className="h-11 w-11 rounded-lg bg-white text-ink flex items-center justify-center mb-5">
                <Icon size={20} />
              </div>
              <h3 className="text-base font-bold mb-2">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
