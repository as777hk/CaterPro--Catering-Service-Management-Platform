"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  UtensilsCrossed,
  MapPin,
  Phone,
  Calendar,
  ArrowLeft,
  CheckCircle2,
  Star,
  Info,
  Store,
  Heart,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { toast } from "sonner";

export default function PackageDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    eventType: "",
    eventDate: "",
    location: "",
    guestCount: "",
    specialInstructions: "",
  });

  useEffect(() => {
    apiFetch(`/api/packages/${id}`)
      .then((res) => {
        setPkg(res.data);
        setForm((f) => ({
          ...f,
          eventType: res.data?.category?.name?.replace(" Catering", "") || "Event",
          guestCount: String(res.data?.minGuests || 50),
        }));
      })
      .catch(() => setPkg(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-3xl bg-espresso-100" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-bold text-espresso-900">Package Not Found</h1>
        <p className="mt-2 text-sm text-espresso-600">This catering package may have been removed or is unavailable.</p>
        <Link href="/packages" className="btn-primary mt-6">
          Browse All Packages
        </Link>
      </div>
    );
  }

  const images =
    pkg.images?.length > 0
      ? pkg.images
      : ["/images/pkg-wedding-kacchi.jpg"];

  const guestNum = Number(form.guestCount) || 0;
  const estimatedTotal = guestNum * Number(pkg.pricePerPerson || 0);
  const todayStr = new Date().toISOString().split("T")[0];

  const groupedMenus = (pkg.menuItems || []).reduce((acc, item) => {
    const cat = item.foodCategory || "Main Course";
    acc[cat] = acc[cat] || [];
    acc[cat].push(item);
    return acc;
  }, {});

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info("Please log in as a customer to request a booking.");
      router.push(`/login?redirect=/packages/${id}`);
      return;
    }
    if (user.role !== "customer") {
      toast.error("Only Customer accounts can submit booking requests.");
      return;
    }
    if (guestNum < pkg.minGuests) {
      toast.error(`Minimum guest requirement for this package is ${pkg.minGuests} guests.`);
      return;
    }
    if (!form.eventDate || form.eventDate < todayStr) {
      toast.error("Please select today or a future date for your event.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/bookings", {
        method: "POST",
        auth: true,
        body: {
          packageId: pkg._id,
          eventType: form.eventType,
          eventDate: form.eventDate,
          location: form.location,
          guestCount: guestNum,
          specialInstructions: form.specialInstructions,
        },
      });
      toast.success(res.message || "Booking request submitted!");
      router.push(`/dashboard/customer/bookings/${res.data._id}`);
    } catch (err) {
      toast.error(err.message || "Could not submit booking request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/packages"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-espresso-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Packages
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Content: Gallery + Info + Menu Items */}
        <div className="space-y-8 lg:col-span-8">
          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-3xl border border-espresso-200 bg-espresso-100">
              <img
                src={images[activeImage]}
                alt={pkg.name}
                className="h-[360px] w-full object-cover sm:h-[430px]"
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 ${
                      activeImage === i ? "border-brand-600" : "border-transparent opacity-70"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Package Overview */}
          <div className="card-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                {pkg.category?.name || "Catering"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-espresso-600">
                <Users className="h-4 w-4 text-brand-600" /> Min {pkg.minGuests} Guests
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-espresso-600">
                <UtensilsCrossed className="h-4 w-4 text-brand-600" /> {pkg.menuItems?.length || 0} Menu Items
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
              <h1 className="font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">{pkg.name}</h1>
              <button
                type="button"
                onClick={() => toggleWishlist(pkg._id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                  isWishlisted(pkg._id)
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-espresso-200 bg-white text-espresso-800 hover:border-brand-300 hover:bg-brand-50"
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted(pkg._id) ? "fill-current" : ""}`} />
                {isWishlisted(pkg._id) ? "Saved in Wishlist" : "Save to Wishlist"}
              </button>
            </div>
            <p className="mt-4 leading-relaxed text-espresso-700">{pkg.description}</p>

            {pkg.additionalInfo && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-200/70 bg-brand-50/60 p-4 text-sm text-espresso-800">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <div>
                  <p className="font-bold text-espresso-900">Additional Package Information</p>
                  <p className="mt-1 text-espresso-700">{pkg.additionalInfo}</p>
                </div>
              </div>
            )}
          </div>

          {/* Included Menu Items */}
          <div className="card-surface p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-bold text-espresso-900">Included Menu Items</h2>
            <p className="mt-1 text-sm text-espresso-500">
              Every dish listed below is included in the fixed per-person package rate.
            </p>

            <div className="mt-6 space-y-6">
              {Object.entries(groupedMenus).map(([foodCat, items]) => (
                <div key={foodCat}>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-600">{foodCat}</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {items.map((item) => (
                      <div
                        key={item._id || item.name}
                        className="flex gap-3.5 rounded-2xl border border-espresso-200/80 bg-[#FDFBF7] p-3.5"
                      >
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-16 w-16 shrink-0 rounded-xl object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <h4 className="font-semibold text-espresso-900">{item.name}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-espresso-600">{item.shortDescription}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Catering Partner Info */}
          {pkg.manager && (
            <div className="card-surface p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                  <Store className="h-7 w-7" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Catering Partner</p>
                  <h3 className="font-serif text-xl font-bold text-espresso-900">
                    {pkg.manager.businessProfile?.businessName || pkg.manager.name}
                  </h3>
                  <p className="text-sm text-espresso-600">
                    {pkg.manager.businessProfile?.description || "Verified catering service partner on CaterPro."}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-2 text-xs text-espresso-600">
                    {pkg.manager.businessProfile?.address && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-brand-600" />
                        {pkg.manager.businessProfile.address}
                      </span>
                    )}
                    {pkg.manager.businessProfile?.contactNumber && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-brand-600" />
                        {pkg.manager.businessProfile.contactNumber}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Package Reviews */}
          {pkg.reviews?.length > 0 && (
            <div className="card-surface p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-bold text-espresso-900">Customer Reviews</h2>
              <div className="mt-5 space-y-4">
                {pkg.reviews.map((rev) => (
                  <div key={rev._id} className="rounded-xl border border-espresso-100 bg-[#FDFBF7] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-espresso-900">{rev.customerName}</p>
                      <div className="flex gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-espresso-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Booking Form */}
        <div className="lg:col-span-4">
          <div className="card-surface sticky top-24 p-6">
            <div className="flex items-baseline justify-between border-b border-espresso-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-espresso-500">Fixed Package Price</p>
                <p className="mt-0.5 font-serif text-3xl font-extrabold text-espresso-900">
                  {formatBDT(pkg.pricePerPerson)}
                </p>
              </div>
              <span className="text-xs font-semibold text-espresso-500">per person</span>
            </div>

            <form onSubmit={handleBookSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso-700">Event Type *</label>
                <input
                  type="text"
                  required
                  value={form.eventType}
                  onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                  placeholder="e.g., Wedding Reception, Birthday Party"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso-700">Event Date *</label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-espresso-400" />
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso-700">Event Venue / Location *</label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Hall name, road & area"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso-700">
                  Expected Guests * (Min {pkg.minGuests})
                </label>
                <input
                  type="number"
                  required
                  min={pkg.minGuests}
                  step="1"
                  value={form.guestCount}
                  onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso-700">Special Requirements</label>
                <textarea
                  rows={3}
                  value={form.specialInstructions}
                  onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })}
                  placeholder="Dietary preferences, serving time, allergy notes..."
                  className="input-field"
                />
              </div>

              {/* Transparent Price Breakdown */}
              <div className="rounded-xl bg-espresso-50 p-4 text-sm">
                <div className="flex justify-between text-espresso-600">
                  <span>
                    {formatBDT(pkg.pricePerPerson)} × {guestNum} guests
                  </span>
                  <span className="font-semibold text-espresso-900">{formatBDT(estimatedTotal)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-espresso-200 pt-2 font-bold text-espresso-900">
                  <span>Total (Pay After Event)</span>
                  <span className="text-brand-600">{formatBDT(estimatedTotal)}</span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? "Submitting Request..." : "Book This Package"}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-espresso-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-sage-600" />
                No upfront payment required. Pay only after event completion.
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
