import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StudioNavbar } from "@/components/StudioNavbar";

export default function NotFound() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc]">
      <StudioNavbar />
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-extrabold text-[#0f172a]">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you are looking for does not exist in BagPacker Template Studio.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2.5 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Guides Library
        </Link>
      </main>
    </div>
  );
}
