"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, money } from "@/lib/api";
import { CheckCircle2, AlertCircle, ArrowRight, LoaderCircle } from "lucide-react";

function PaymentSuccessContent() {
  const params = useSearchParams();
  const sessionId = params.get("session_id") || "";
  const [state, setState] = useState<"loading"|"paid"|"error">("loading");
  const [booking, setBooking] = useState<any>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!sessionId) {
        setMessage("The Stripe session reference is missing.");
        setState("error");
        return;
      }
      try {
        const result = await api<any>("/payments/verify", {
          method: "POST",
          body: JSON.stringify({ sessionId }),
        });
        if (!active) return;
        if (!result.verified || result.paymentStatus !== "paid") throw new Error("Stripe has not confirmed this payment.");
        const detail = await api<any>(`/bookings/${result.bookingId}`);
        if (!active) return;
        setBooking(detail.booking);
        setState("paid");
      } catch (error: any) {
        if (!active) return;
        setMessage(error.message || "We could not verify the payment yet. Please check your booking history.");
        setState("error");
      }
    }
    verify();
    return () => { active = false; };
  }, [sessionId]);

  return <div className="container py-24 max-w-2xl text-center">
    {state === "loading" && <><LoaderCircle className="mx-auto animate-spin text-[#C85A17]" size={38}/><p className="eyebrow mt-6">Verifying payment</p><h1 className="display text-4xl mt-3">Confirming your checkout.</h1><p className="muted text-sm mt-4">CaterPro is checking the payment status directly with Stripe.</p></>}
    {state === "paid" && <><CheckCircle2 className="mx-auto text-[#0F766E]" size={46}/><p className="eyebrow mt-6">Payment confirmed</p><h1 className="display text-5xl mt-3">Thank you for gathering with us.</h1><p className="muted leading-7 mt-4">Your payment has been verified and the booking is marked Paid.</p><div className="card p-6 mt-8 text-left"><div className="flex justify-between gap-4"><span className="muted text-sm">Package</span><strong>{booking?.packageName}</strong></div><div className="flex justify-between gap-4 mt-3"><span className="muted text-sm">Booking total</span><strong>{money(booking?.totalAmount||0)}</strong></div><div className="flex justify-between gap-4 mt-3"><span className="muted text-sm">Payment status</span><span className="badge badge-green">Paid</span></div><div className="flex justify-between gap-4 mt-3"><span className="muted text-sm">Booking reference</span><span className="text-xs font-mono">{booking?._id}</span></div></div><Link href={`/dashboard/customer/bookings/${booking?._id}`} className="btn btn-primary mt-7">View booking <ArrowRight size={15}/></Link></>}
    {state === "error" && <><AlertCircle className="mx-auto text-[#C85A17]" size={42}/><p className="eyebrow mt-6">Payment not verified</p><h1 className="display text-4xl mt-3">We could not confirm this payment yet.</h1><p className="muted leading-7 mt-4">{message}</p><p className="muted text-xs mt-3">Do not pay again until you have checked your booking's payment status.</p><Link href="/dashboard/customer/bookings" className="btn btn-light mt-7">Open my bookings</Link></>}
  </div>;
}

export default function PaymentSuccessPage() {
  return <Suspense fallback={<div className="container py-24 text-center muted">Loading payment status…</div>}><PaymentSuccessContent/></Suspense>;
}
