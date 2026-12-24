import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
        <UtensilsCrossed className="h-8 w-8" />
      </div>
      <p className="mt-6 text-sm font-bold uppercase tracking-widest text-brand-600">404 Error</p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-espresso-900">Page Not Found</h1>
      <p className="mt-3 text-sm text-espresso-600">
        The page or catering package you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/" className="btn-primary">Return Home</Link>
        <Link href="/packages" className="btn-secondary">Browse Packages</Link>
      </div>
    </main>
  );
}
