"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, LayoutGrid, SlidersHorizontal } from "lucide-react";

export function StudioNavbar() {
  const pathname = usePathname();
  const isSettings = pathname?.startsWith("/settings");

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-[64px] max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3 group">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 border border-orange-200 text-[#f97316] transition-transform group-hover:scale-105">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-extrabold tracking-tight text-[#0f172a]">
                BagPacker Template Studio
              </span>
              <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ea580c] border border-orange-200">
                System 2
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">
              Firestore Travel Guide Formatter &amp; Live HTML/CSS/JS Compiler
            </p>
          </div>
        </Link>

        <nav className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Link
            href="/"
            className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-initial ${
              !isSettings
                ? "bg-orange-50 text-[#ea580c] border border-orange-200"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0f172a]"
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span>Guides Library</span>
          </Link>

          <Link
            href="/settings"
            className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-initial ${
              isSettings
                ? "bg-[#f97316] text-white shadow-sm"
                : "border border-slate-200 bg-white text-[#0f172a] hover:border-orange-300 hover:bg-orange-50/50"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>Global Fixed &amp; Brand Settings</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
