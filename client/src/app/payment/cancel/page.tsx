import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
export default function PaymentCancelPage() {
  return <div className="container py-24 max-w-2xl text-center">
    <RotateCcw className="mx-auto text-[#C85A17]" size={42}/>
    <p className="eyebrow mt-6">Checkout cancelled</p>
    <h1 className="display text-5xl mt-3">Your booking is still here.</h1>
    <p className="muted leading-7 mt-4">Stripe Checkout was cancelled or closed before payment completed. Your booking is not marked Paid. Return to your booking page to check the current payment status.</p>
    <Link href="/dashboard/customer/bookings" className="btn btn-primary mt-7"><ArrowLeft size={15}/> Back to my bookings</Link>
  </div>;
}
