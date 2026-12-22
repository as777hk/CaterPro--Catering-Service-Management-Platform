"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ChefHat, Users, MapPin } from "lucide-react";
import { api, money } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

export default function PackageDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [eventType, setEventType] = useState("Wedding");
  const [location, setLocation] = useState("");
  const [guests, setGuests] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { data: session } = authClient.useSession();

  useEffect(() => {
    let active = true;
    Promise.all([
      api<any>(`/packages/${id}`),
      api<{ items: any[] }>(`/reviews/package/${id}`).catch(() => ({ items: [] })),
    ]).then(([packageResult, reviewResult]) => {
      if (!active) return;
      setItem(packageResult.item);
      setReviews(reviewResult.items || []);
    }).catch((error: any) => {
      if (active) setMessage(error.message || "Package not found.");
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  async function book(event: React.FormEvent) {
    event.preventDefault();
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await api("/bookings", {
        method: "POST",
        body: JSON.stringify({
          packageId: id,
          eventDate: date,
          eventType,
          location,
          guestCount: Number(guests),
          specialInstructions: notes,
        }),
      });
      toast.success("Booking request sent.");
      router.push("/dashboard/customer/bookings");
      router.refresh();
    } catch (error: any) {
      setMessage(error.message || "Could not submit the booking request.");
      toast.error(error.message || "Could not submit the booking request.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="container py-16"><div className="skeleton h-8 w-40"/><div className="grid lg:grid-cols-2 gap-8 mt-8"><div className="skeleton h-96"/><div className="skeleton h-96"/></div></div>;
  if (!item) return <div className="container py-24"><h1 className="display text-4xl">Package unavailable</h1><p className="muted mt-3">{message || "This catering package may have been unpublished."}</p><Link href="/packages" className="btn btn-light mt-5">Back to packages</Link></div>;

  const gallery = item.images?.length ? item.images : [item.image || "https://images.unsplash.com/photo-1555244162-803834f70033?w=1200&q=85"];
  const manager = item.managerProfile || {};

  return <div className="container py-12">
    <Link href="/packages" className="text-sm muted flex gap-2 items-center mb-7"><ArrowLeft size={15}/> All packages</Link>
    <div className="grid lg:grid-cols-[1.15fr_.85fr] gap-10 items-start">
      <div>
        <img src={gallery[0]} alt={item.name} className="w-full h-[390px] object-cover rounded-3xl"/>
        {gallery.length > 1 && <div className="grid grid-cols-4 gap-3 mt-3">{gallery.slice(1,5).map((src: string, index: number) => <img key={src+index} src={src} alt={`${item.name} view ${index+2}`} className="h-20 w-full object-cover rounded-xl"/>)}</div>}
        <div className="mt-7">
          <p className="eyebrow">{item.categoryName || "Catering package"}</p>
          <h1 className="display text-4xl md:text-5xl mt-2">{item.name}</h1>
          <p className="muted leading-7 mt-4">{item.description}</p>
          <div className="flex flex-wrap gap-5 text-sm muted mt-5">
            <span className="flex gap-2"><Users size={16}/> Minimum {item.minGuests} guests</span>
            <span className="flex gap-2"><ChefHat size={16}/> {item.managerName || "Catering partner"}</span>
            {manager.address && <span className="flex gap-2"><MapPin size={16}/> {manager.address}</span>}
          </div>
        </div>

        <div className="mt-10">
          <h2 className="font-semibold text-xl">Included menu</h2>
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            {(item.menuItems || []).map((menu: any) => <div className="card p-4 flex gap-3" key={menu._id || menu.name}>
              <img src={menu.image || "https://images.unsplash.com/photo-1547592180-85f173990554?w=200&q=80"} className="w-20 h-20 rounded-xl object-cover" alt={menu.name}/>
              <div><p className="font-semibold">{menu.name}</p><p className="text-xs text-[#0F766E] mt-1">{menu.foodCategory}</p><p className="text-xs muted mt-1">{menu.shortDescription || menu.description}</p></div>
            </div>)}
          </div>
        </div>

        {manager.businessName && <div className="card p-5 mt-8 flex gap-4 items-center">
          <img src={manager.businessImage || item.managerImage || "https://images.unsplash.com/photo-1555244162-803834f70033?w=300&q=80"} alt={manager.businessName} className="h-20 w-20 rounded-xl object-cover"/>
          <div><p className="eyebrow">Catering partner</p><h3 className="font-semibold text-lg mt-1">{manager.businessName}</h3><p className="muted text-xs mt-1">{manager.description || "A professional CaterPro catering partner."}</p><p className="muted text-xs mt-1">{manager.contactNumber || ""}</p></div>
        </div>}

        <div className="card p-6 mt-8">
          <div className="flex items-center justify-between gap-3"><div><p className="eyebrow">Customer feedback</p><h2 className="font-semibold text-xl mt-1">Reviews from real events</h2></div><span className="badge badge-green">{reviews.length} reviews</span></div>
          {reviews.length ? <div className="grid md:grid-cols-2 gap-4 mt-5">{reviews.map((review: any) => <article key={review._id} className="rounded-xl bg-[#F7F0E9] p-4">
            <div className="flex items-center gap-3"><img src={review.customerImage || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80"} alt={review.customerName} className="h-9 w-9 rounded-full object-cover"/><div><p className="text-sm font-bold">{review.customerName}</p><p className="text-xs muted">{review.eventType || "CaterPro event"}</p></div><span className="ml-auto text-[#C85A17] text-xs">{"★".repeat(review.rating)}{"☆".repeat(5-review.rating)}</span></div>
            <p className="text-sm leading-6 mt-4">{review.comment}</p>
          </article>)}</div> : <p className="muted text-sm mt-4">No public reviews yet. Customers can review after their completed booking has been paid.</p>}
        </div>
      </div>

      <aside className="card p-6 sticky top-24">
        <p className="eyebrow">Package investment</p>
        <p className="text-3xl font-semibold mt-2">{money(item.pricePerPerson)}<span className="text-sm muted font-normal"> / person</span></p>
        <p className="muted text-xs mt-2">The final total is calculated securely from the package price and confirmed guest count.</p>
        <div className="border-t border-[#E7E5E4] my-6"/>
        <h2 className="font-semibold text-lg">Request this package</h2>
        <form className="grid gap-3 mt-4" onSubmit={book}>
          <label className="text-xs font-semibold">Event type<select className="field mt-1" value={eventType} onChange={event => setEventType(event.target.value)}>{["Wedding","Birthday","Corporate","Family gathering","Outdoor event","Other"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="text-xs font-semibold">Event date<input className="field mt-1" type="date" min={new Date().toISOString().slice(0,10)} value={date} onChange={event => setDate(event.target.value)} required/></label>
          <label className="text-xs font-semibold">Event location<input className="field mt-1" value={location} onChange={event => setLocation(event.target.value)} placeholder="Venue / address" required/></label>
          <label className="text-xs font-semibold">Guest count<input className="field mt-1" type="number" min={item.minGuests} value={guests} onChange={event => setGuests(event.target.value)} placeholder={String(item.minGuests)} required/></label>
          <label className="text-xs font-semibold">Special requirements<textarea className="field mt-1" rows={3} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Dietary needs, timing, setup…"/></label>
          <button disabled={busy} className="btn btn-primary w-full disabled:opacity-50">{busy ? "Sending request…" : "Submit booking request"}</button>
        </form>
        {message && <p className="text-xs mt-4 text-[#C85A17]">{message}</p>}
        <p className="text-[11px] muted mt-4 flex gap-2"><CalendarDays size={14}/> Payment is due only after the catering service is completed.</p>
      </aside>
    </div>
  </div>;
}
