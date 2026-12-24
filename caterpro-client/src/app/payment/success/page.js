"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const bookingId = searchParams.get("booking_id");

  const [status, setStatus] = useState("verifying");
  const [tx, setTx] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setStatus("error");
      setErrorMsg("Missing payment session identifier.");
      return;
    }

    apiFetch("/api/payments/verify", {
      method: "POST",
      auth: true,
      body: { sessionId },
    })
      .then((res) => {
        setTx(res.data);
        setStatus("success");
      })
      .catch((err) => {
        setErrorMsg(err.message || "Payment verification failed.");
        setStatus("error");
      });
  }, [sessionId]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-16">
      <div className="card-surface w-full p-8 text-center">
        {status === "verifying" && (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-brand-600" />
            <h1 className="mt-4 font-serif text-2xl font-bold text-espresso-900">Verifying Your Payment...</h1>
            <p className="mt-2 text-sm text-espresso-500">Please wait while we confirm your transaction with Stripe.</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-5 font-serif text-3xl font-bold text-espresso-900">Payment Successful!</h1>
            <p className="mt-2 text-sm text-espresso-600">
              Your catering booking has been marked as <strong>Paid</strong>. Thank you for celebrating with CaterPro!
            </p>
            {tx && (
              <div className="mt-6 space-y-2 rounded-2xl bg-espresso-50 p-4 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-espresso-500">Transaction ID</span>
                  <span className="font-mono font-bold text-espresso-900">{tx.transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-espresso-500">Amount Paid</span>
                  <span className="font-bold text-emerald-700">{formatBDT(tx.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-espresso-500">Payment Method</span>
                  <span className="font-semibold text-espresso-900">{tx.paymentMethod}</span>
                </div>
              </div>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href={bookingId ? `/dashboard/customer/bookings/${bookingId}` : "/dashboard/customer/bookings"}
                className="btn-primary"
              >
                View Booking & Leave Review
              </Link>
              <Link href="/dashboard/customer" className="btn-secondary">
                Go to Dashboard
              </Link>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
              <XCircle className="h-9 w-9" />
            </div>
            <h1 className="mt-5 font-serif text-2xl font-bold text-espresso-900">Verification Issue</h1>
            <p className="mt-2 text-sm text-espresso-600">{errorMsg}</p>
            <Link href="/dashboard/customer/bookings" className="btn-primary mt-6">
              Return to My Bookings
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-espresso-500">Verifying payment...</div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
