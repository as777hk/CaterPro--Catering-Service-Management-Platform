"use client";

import Link from "next/link";
import { Users, UtensilsCrossed, ArrowUpRight, Heart } from "lucide-react";
import { formatBDT } from "@/lib/format";
import { useWishlist } from "@/context/WishlistContext";

export default function PackageCard({ pkg }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const saved = isWishlisted(pkg._id);
  const imageUrl = pkg.images?.[0] || "/images/hero-banquet.jpg";

  return (
    <div className="card-surface group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-gold-400 hover:shadow-md">
      <div className="relative h-52 w-full overflow-hidden bg-espresso-100">
        <img
          src={imageUrl}
          alt={pkg.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-espresso-900 shadow-sm backdrop-blur-sm">
          {pkg.category?.name || "Catering"}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(pkg._id);
          }}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition ${
            saved
              ? "bg-brand-600 text-white"
              : "bg-white/95 text-espresso-700 hover:bg-brand-50 hover:text-brand-600"
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 font-serif text-lg font-bold text-espresso-900 transition-colors group-hover:text-brand-600">
          {pkg.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-espresso-600">
          {pkg.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-espresso-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-espresso-50 px-2.5 py-1">
            <Users className="h-3.5 w-3.5 text-brand-600" />
            Min {pkg.minGuests} guests
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-espresso-50 px-2.5 py-1">
            <UtensilsCrossed className="h-3.5 w-3.5 text-brand-600" />
            {pkg.menuItems?.length || 0} dishes
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-espresso-100 pt-4 mt-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-espresso-500">Per Person</p>
            <p className="text-lg font-extrabold text-espresso-900">{formatBDT(pkg.pricePerPerson)}</p>
          </div>
          <Link href={`/packages/${pkg._id}`} className="btn-primary px-4 py-2 text-xs">
            View Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
