import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, ShieldCheck, MapPin, Sparkles } from "lucide-react";
import Navbar from "../components/Navbar";
import FeatureSection from "../components/FeatureSection";

export default function Landing() {
  return (
    <div className="min-h-screen bg-ink text-white">
      <Navbar />

      <section className="relative min-h-[88vh] flex items-center justify-center overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80"
          alt="Modern home"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-slate-950/75" />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center py-24"
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-xs font-semibold uppercase tracking-widest text-slate-200 mb-8">
            <Sparkles size={14} /> Find your next home with Aawash
          </span>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.08] tracking-tight mb-6">
            Find Your Perfect Space
          </h1>

          <p className="text-base sm:text-xl text-slate-200 max-w-2xl mx-auto leading-relaxed mb-10">
            Discover modern rooms, cozy flats, and long-term homes — with verified listings,
            map-based discovery, and direct chat with landlords.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/room" className="btn-primary !px-8 !text-base">
              Explore Listings <ArrowRight size={18} />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-white/10 border border-white/25 font-semibold hover:bg-white/20 transition-colors"
            >
              Get Started Free
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left">
            {[
              { icon: Compass, label: "Map-based search", desc: "Explore rooms around you" },
              { icon: ShieldCheck, label: "Direct & secure", desc: "Chat with owners directly" },
              { icon: MapPin, label: "Verified listings", desc: "Rooms, flats & houses" },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="rounded-xl bg-white/10 border border-white/15 p-4">
                <Icon size={20} className="text-blue-300 mb-2" />
                <p className="font-semibold text-sm">{label}</p>
                <p className="text-xs text-slate-300 mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      <FeatureSection />

      <footer className="bg-ink border-t border-white/10 py-8 text-center text-sm text-slate-400">
        <p>© {new Date().getFullYear()} Aawash. Find your perfect space.</p>
      </footer>
    </div>
  );
}
