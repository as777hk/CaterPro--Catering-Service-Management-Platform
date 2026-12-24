"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2, ArrowUpRight, Users, UtensilsCrossed } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { useWishlist } from "@/context/WishlistContext";
import { toast } from "sonner";

export default function CustomerWishlistPage() {
  const { refreshWishlistIds } = useWishlist();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiFetch("/api/wishlist", { auth: true })
      .then((res) => setItems(res.data || []))
      .catch(() => toast.error("Failed to load wishlist."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const removeItem = async (pkgId) => {
    try {
      await apiFetch(`/api/wishlist/${pkgId}`, { method: "DELETE", auth: true });
      setItems((prev) => prev.filter((p) => p._id !== pkgId));
      refreshWishlistIds();
      toast.success("Removed from your wishlist.");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRole="customer"
      title="My Saved Wishlist"
      subtitle="Compare your favorite catering packages and book whenever your event date is set."
    >
      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-espresso-500">Loading saved packages...</div>
      ) : items.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-bold text-espresso-900">Your Wishlist is Empty</h2>
          <p className="mt-1 max-w-md text-sm text-espresso-600">
            Tap the heart icon on any catering package to save it here for quick comparison later.
          </p>
          <Link href="/dashboard/customer/packages" className="btn-primary mt-6">
            Explore Catering Packages
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((pkg) => (
            <div key={pkg._id} className="card-surface flex flex-col overflow-hidden">
              <div className="relative h-48 bg-espresso-100">
                <img
                  src={pkg.images?.[0] || "/images/hero-banquet.jpg"}
                  alt={pkg.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-espresso-900">
                  {pkg.category?.name || "Catering"}
                </span>
                <button
                  onClick={() => removeItem(pkg._id)}
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-red-600 shadow-sm hover:bg-red-50"
                  title="Remove from Wishlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-lg font-bold text-espresso-900">{pkg.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-espresso-600">{pkg.description}</p>
                <div className="mt-3 flex gap-3 text-xs text-espresso-600">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-brand-600" /> Min {pkg.minGuests}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-brand-600" /> {pkg.menuItems?.length || 0} dishes
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-espresso-100 pt-4 mt-4">
                  <span className="text-base font-extrabold text-espresso-900">
                    {formatBDT(pkg.pricePerPerson)} <span className="text-xs font-normal text-espresso-500">/ person</span>
                  </span>
                  <Link href={`/packages/${pkg._id}`} className="btn-primary px-3.5 py-2 text-xs">
                    Book Now <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
