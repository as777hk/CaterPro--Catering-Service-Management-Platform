"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";

function CancelContent() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("booking_id");

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-16">
      <div className="card-surface w-full p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <AlertCircle className="h-9 w-9" />
        </div>
        <h1 className="mt-5 font-serif text-3xl font-bold text-espresso-900">Payment Cancelled</h1>
        <p className="mt-2 text-sm text-espresso-600">
          No charges were made. Your completed booking remains marked as Awaiting Payment and you can complete checkout
          anytime.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={bookingId ? `/dashboard/customer/bookings/${bookingId}` : "/dashboard/customer/bookings"}
            className="btn-primary"
          >
            Retry Payment
          </Link>
          <Link href="/dashboard/customer" className="btn-secondary">
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={null}>
      <CancelContent />
    </Suspense>
  );
}
