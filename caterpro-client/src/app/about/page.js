import Link from "next/link";
import { ShieldCheck, UtensilsCrossed, Users, Sparkles } from "lucide-react";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-600">About CaterPro</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-espresso-900 sm:text-5xl">
          Reimagining How Celebrations Book Catering
        </h1>
        <p className="mt-5 text-base leading-relaxed text-espresso-600">
          Planning catering for weddings, corporate conferences, birthdays, and family gatherings used to mean endless
          phone calls, opaque quotes, and stressful advance payments. CaterPro brings transparent fixed-price menus,
          verified local kitchens, live preparation tracking, and post-event online payments into one unified platform.
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="card-surface p-6">
          <UtensilsCrossed className="h-7 w-7 text-brand-600" />
          <h3 className="mt-4 font-serif text-xl font-bold text-espresso-900">Dish-Level Clarity</h3>
          <p className="mt-2 text-sm text-espresso-600">
            Every package displays complete menu courses—from appetizers to desserts—with fixed per-person pricing.
          </p>
        </div>
        <div className="card-surface p-6">
          <ShieldCheck className="h-7 w-7 text-brand-600" />
          <h3 className="mt-4 font-serif text-xl font-bold text-espresso-900">Pay After Service</h3>
          <p className="mt-2 text-sm text-espresso-600">
            Customers pay only once their catering manager delivers and completes the event—verified securely via Stripe.
          </p>
        </div>
        <div className="card-surface p-6">
          <Sparkles className="h-7 w-7 text-brand-600" />
          <h3 className="mt-4 font-serif text-xl font-bold text-espresso-900">AI-Assisted Discovery</h3>
          <p className="mt-2 text-sm text-espresso-600">
            CaterPro Assistant matches your guest count, occasion, and budget against live platform menus in seconds.
          </p>
        </div>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-espresso-900 p-8 text-white sm:p-10">
        <div>
          <h2 className="font-serif text-2xl font-bold">Ready to plan your next gathering?</h2>
          <p className="mt-1 text-sm text-espresso-300">Explore packages with instant per-person price transparency.</p>
        </div>
        <Link href="/packages" className="btn-primary">
          Explore Catering Packages
        </Link>
      </div>
    </main>
  );
}
