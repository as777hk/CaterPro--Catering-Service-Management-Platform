"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, money } from "@/lib/api";
import { ArrowLeft, CheckCircle2, Clock3, Wallet, Star, Send } from "lucide-react";
import { toast } from "sonner";

export default function BookingDetails() {
  const { id, role } = useParams<{ id: string; role: string }>();
  const [booking, setBooking] = useState<any>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    api<any>(`/bookings/${id}`)
      .then((result) => setBooking(result.booking))
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
  }, [id]);

  if (busy) return <div className="container py-20"><div className="skeleton h-8 w-56"/><div className="skeleton h-56 mt-6"/></div>;
  if (error || !booking) return <div className="container py-20"><h1 className="display text-4xl">Booking unavailable</h1><p className="muted mt-3">{error}</p><Link href={`/dashboard/${role || "customer"}/bookings`} className="btn btn-light mt-5">Back to bookings</Link></div>;

  const stages = ["confirmed", "preparation", "in_progress", "completed"];
  const current = stages.indexOf(booking.bookingStatus || booking.eventStatus || "");

  async function pay() {
    try {
      const result = await api<any>(`/payments/${id}/checkout`, { method: "POST" });
      if (result.checkoutUrl) window.location.href = result.checkoutUrl;
    } catch (e: any) {
      setError(e.message);
      toast.error(e.message || "Unable to open Stripe Checkout.");
    }
  }

  async function cancel() {
    try {
      await api(`/bookings/${id}/cancel`, { method: "PATCH" });
      setBooking({ ...booking, bookingStatus: "cancelled" });
      toast.success("Booking request cancelled.");
    } catch (e: any) {
      setError(e.message);
      toast.error(e.message);
    }
  }

  async function submitReview(event: React.FormEvent) {
    event.preventDefault();
    setReviewBusy(true);
    try {
      await api("/reviews", { method: "POST", body: JSON.stringify({ bookingId: id, rating, comment }) });
      setReviewSubmitted(true);
      toast.success("Thank you for sharing your feedback.");
    } catch (e: any) {
      toast.error(e.message || "Could not submit your review.");
    } finally {
      setReviewBusy(false);
    }
  }

  return <div className="container py-12">
    <Link href={`/dashboard/${role || "customer"}/bookings`} className="text-sm muted flex gap-2 items-center"><ArrowLeft size={15}/> My bookings</Link>
    <div className="grid lg:grid-cols-[1fr_340px] gap-8 mt-7">
      <div>
        <p className="eyebrow">Booking details</p>
        <h1 className="display text-4xl mt-2">{booking.packageName}</h1>
        <p className="muted text-sm mt-3">Event date: {new Date(booking.eventDate).toLocaleString()} · {booking.guestCount} guests</p>
        <div className="card p-6 mt-7">
          <h2 className="font-semibold text-lg">Event progress</h2>
          <div className="mt-6 grid gap-4">
            {["Confirmed", "Preparation", "In progress", "Completed"].map((stage, index) => <div key={stage} className="flex items-center gap-3">
              <span className={`w-9 h-9 rounded-full grid place-items-center ${index <= current ? "bg-[#0F766E] text-white" : "bg-[#F1F0EE] text-[#786E68]"}`}>
                {index < current ? <CheckCircle2 size={17}/> : <Clock3 size={17}/>}
              </span>
              <div><p className="font-semibold text-sm">{stage}</p><p className="text-xs muted">{index <= current ? "Stage reached" : "Upcoming"}</p></div>
            </div>)}
          </div>
        </div>
        <div className="card p-6 mt-6">
          <h2 className="font-semibold">Event information</h2>
          <dl className="grid gap-3 text-sm mt-4">
            <div className="flex justify-between gap-4"><dt className="muted">Event type</dt><dd>{booking.eventType}</dd></div>
            <div className="flex justify-between gap-4"><dt className="muted">Location</dt><dd>{booking.location}</dd></div>
            <div className="flex justify-between gap-4"><dt className="muted">Guests</dt><dd>{booking.guestCount}</dd></div>
            <div className="flex justify-between gap-4"><dt className="muted">Special requirements</dt><dd className="max-w-[60%] text-right">{booking.specialInstructions || "None"}</dd></div>
          </dl>
        </div>
        <div className="card p-6 mt-6">
          <h2 className="font-semibold">Included menu</h2>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {(booking.packageSnapshot?.menuItems || []).map((item: any) => <div key={item._id || item.name} className="rounded-xl bg-[#F7F0E9] p-3 flex gap-3">
              {item.image && <img src={item.image} alt={item.name} className="h-16 w-16 rounded-lg object-cover"/>}
              <div><p className="text-sm font-semibold">{item.name}</p><p className="text-xs muted mt-1">{item.foodCategory} · {item.shortDescription || item.description}</p></div>
            </div>)}
          </div>
        </div>
        {role === "customer" && booking.bookingStatus === "completed" && booking.paymentStatus === "paid" && <div className="card p-6 mt-6">
          <p className="eyebrow">Your experience</p>
          <h2 className="display text-3xl mt-2">Leave a review</h2>
          {reviewSubmitted ? <p className="text-sm text-[#0F766E] mt-4">Your review has been submitted. Thank you!</p> : <form onSubmit={submitReview} className="mt-5 grid gap-4">
            <div><p className="text-xs font-bold mb-2">Your rating</p><div className="flex gap-2">{[1,2,3,4,5].map(value=><button key={value} type="button" onClick={()=>setRating(value)} aria-label={`Rate ${value} stars`}><Star size={25} className={value<=rating?"fill-[#C85A17] text-[#C85A17]":"text-[#D6D3D1]"}/></button>)}</div></div>
            <label className="text-xs font-bold">Tell us about the event<textarea className="field mt-2" rows={4} minLength={10} maxLength={1200} value={comment} onChange={e=>setComment(e.target.value)} placeholder="What did you enjoy about the catering experience?" required/></label>
            <button disabled={reviewBusy} className="btn btn-primary w-fit"><Send size={15}/>{reviewBusy?"Submitting…":"Submit review"}</button>
          </form>}
        </div>}
      </div>
      <aside className="card p-6 h-fit">
        <p className="eyebrow">Booking total</p>
        <p className="text-3xl font-semibold mt-2">{money(booking.totalAmount)}</p>
        <p className="text-xs muted mt-1">{money(booking.pricePerPerson)} × {booking.guestCount} guests</p>
        <div className="border-t border-[#E7E5E4] my-5"/>
        <div className="flex justify-between text-sm"><span className="muted">Booking status</span><span className="badge">{booking.bookingStatus}</span></div>
        <div className="flex justify-between text-sm mt-3"><span className="muted">Payment status</span><span className="badge">{booking.paymentStatus}</span></div>
        {role !== "manager" && booking.bookingStatus === "completed" && booking.paymentStatus !== "paid" && <button onClick={pay} className="btn btn-primary w-full mt-6"><Wallet size={16}/> Pay full amount with Stripe</button>}
        {role === "customer" && booking.bookingStatus === "pending" && <button onClick={() => { if (window.confirm("Cancel this pending booking request?")) cancel(); }} className="btn btn-light w-full mt-3">Cancel request</button>}
        <p className="text-[11px] muted mt-4">The full payment becomes available only after the catering manager marks the booking Completed.</p>
      </aside>
    </div>
  </div>;
}
