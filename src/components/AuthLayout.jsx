import React from "react";
import Navbar from "./Navbar";
import HeroScene from "./HeroScene";

export default function AuthLayout({ children, caption }) {
  return (
    <div className="page-shell flex flex-col">
      <Navbar />
      <div className="flex-1 grid md:grid-cols-2 min-h-[calc(100vh-4rem)]">
        <div className="flex items-center justify-center px-4 py-10 sm:py-14">
          {children}
        </div>
        <div className="hidden md:flex flex-col bg-ink text-white relative overflow-hidden">
          <div className="flex-1 min-h-[420px]">
            <HeroScene tone="dark" />
          </div>
          <div className="p-10 border-t border-white/10">
            <p className="text-lg font-semibold">Aawash</p>
            <p className="text-sm text-slate-400 mt-1">
              {caption || "Find your next place to live — directly from owners."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
