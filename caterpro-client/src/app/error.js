"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({ error, reset }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <p className="mt-6 text-sm font-bold uppercase tracking-widest text-red-600">Something Went Wrong</p>
      <h1 className="mt-2 font-serif text-3xl font-bold text-espresso-900">Unexpected Application Error</h1>
      <p className="mt-3 text-sm text-espresso-600">
        {error?.message || "We encountered an unexpected server or network error. Please try again."}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button onClick={() => reset()} className="btn-primary">
          <RotateCcw className="h-4 w-4" /> Try Again
        </button>
        <Link href="/" className="btn-secondary">
          Return to Homepage
        </Link>
      </div>
    </main>
  );
}
