"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PackageExplorer from "@/components/PackageExplorer";

function PackagesContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Curated Catering Catalog</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">
          All Catering Packages
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-espresso-600">
          Search, filter by event category or per-person budget, and inspect full dish lists before requesting a booking.
        </p>
      </div>
      <PackageExplorer initialCategory={initialCategory} />
    </main>
  );
}

export default function AllPackagesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-12 text-sm text-espresso-500">Loading packages...</div>}>
      <PackagesContent />
    </Suspense>
  );
}
