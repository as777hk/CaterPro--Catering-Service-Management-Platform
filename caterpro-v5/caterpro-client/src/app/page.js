"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  CalendarCheck,
  UtensilsCrossed,
  CreditCard,
  Star,
  Clock,
  Award,
  ChefHat,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import PackageCard from "@/components/PackageCard";
import { PackageCardSkeleton } from "@/components/Skeletons";

const STEPS = [
  {
    num: "01",
    title: "Curate Your Menu",
    desc: "Compare complete course-by-course menus, fixed per-person pricing, and minimum guest counts from verified caterers.",
    icon: UtensilsCrossed,
  },
  {
    num: "02",
    title: "Share Event Details",
    desc: "Choose your date, venue, and guest count. Your exact total is computed transparently upfront on the server.",
    icon: CalendarCheck,
  },
  {
    num: "03",
    title: "Kitchen Confirms & Preps",
    desc: "Track live catering milestones from Confirmed to Preparation and In Progress — with zero advance deposit.",
    icon: Clock,
  },
  {
    num: "04",
    title: "Host & Pay After Completion",
    desc: "Celebrate with peace of mind. Complete your full payment securely via Stripe only after your event finishes.",
    icon: CreditCard,
  },
];

const BENEFITS = [
  { title: "Admin-Verified Caterers", desc: "Every catering kitchen is vetted and authorized by CaterPro administrators before publishing menus.", icon: ShieldCheck },
  { title: "Course-by-Course Clarity", desc: "Inspect every included main course, appetizer, dessert, and beverage before you submit a request.", icon: ChefHat },
  { title: "Fixed Per-Person Pricing", desc: "Zero hidden charges, zero haggling, and server-protected calculations you can trust.", icon: Award },
  { title: "Live Event Milestone Tracker", desc: "Follow preparation and live service progress across Customer, Manager, and Admin dashboards.", icon: CalendarCheck },
  { title: "Pay-After-Service Security", desc: "Stripe-verified online checkout unlocks strictly after your catering manager marks the event Completed.", icon: CreditCard },
  { title: "AI Catering Concierge", desc: "Ask CaterPro Assistant for tailored package picks grounded in real live menu pricing and guest counts.", icon: Sparkles },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    apiFetch("/api/packages/featured?limit=6")
      .then((res) => setFeatured(res.data || []))
      .catch(() => setFeatured([]))
      .finally(() => setLoadingFeatured(false));

    apiFetch("/api/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});

    apiFetch("/api/reviews/public")
      .then((res) => setTestimonials(res.data || []))
      .catch(() => {});
  }, []);

  return (
    <main>
      {/* 1. Editorial Culinary Hospitality Hero */}
      <section className="relative overflow-hidden bg-espresso-900 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url('/images/hero-banquet.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-espresso-900 via-espresso-900/90 to-espresso-900/55" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-500/15 px-4 py-1.5 text-xs font-semibold tracking-wide text-gold-200">
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              Curated Catering Marketplace • Pay Only After Event Completion
            </span>

            <h1 className="mt-6 font-serif text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              Bespoke Catering for Every <span className="italic text-gold-400">Unforgettable Table</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-espresso-200 sm:text-lg">
              From royal Mughlai wedding banquets to executive corporate buffets and live charcoal BBQ gardens — browse
              dish-by-dish fixed packages, track kitchen preparation live, and pay securely only after service ends.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/packages" className="btn-primary px-7 py-3.5 text-base">
                Explore Catering Services
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gold-400/40 bg-white/5 px-7 py-3.5 text-base font-semibold text-gold-100 backdrop-blur-sm transition hover:bg-white/15"
              >
                Become a Catering Partner
              </Link>
            </div>

            <div className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <p className="font-serif text-2xl font-bold text-gold-400">0 BDT</p>
                <p className="text-xs text-espresso-200">Upfront Advance Required</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold-400">100%</p>
                <p className="text-xs text-espresso-200">Fixed Per-Person Clarity</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold-400">Live AI</p>
                <p className="text-xs text-espresso-200">Budget & Menu Concierge</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="hidden lg:col-span-5 lg:block"
          >
            <div className="relative rounded-3xl border border-gold-400/30 bg-white/5 p-3 backdrop-blur-md shadow-2xl">
              <img
                src="/images/hero-feast-card.jpg"
                alt="Curated gourmet catering buffet"
                className="h-[430px] w-full rounded-2xl object-cover"
              />
              <div className="absolute -bottom-5 -left-6 rounded-2xl border border-gold-200 bg-[#FAF7F2] p-4 text-espresso-900 shadow-xl">
                <p className="text-[11px] font-bold uppercase tracking-widest text-brand-600">CaterPro Guarantee</p>
                <p className="mt-0.5 font-serif text-lg font-bold">Pay After Service Completion</p>
                <p className="flex items-center gap-1 text-xs text-espresso-600 mt-0.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-sage-600" /> Stripe-verified checkout after event
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Catering Packages (Dynamic) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-espresso-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="section-eyebrow">Chef-Curated Tasting Packages</span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">
              Featured Catering Packages
            </h2>
          </div>
          <Link href="/packages" className="btn-secondary">
            Explore Full Menu Catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10">
          {loadingFeatured ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <PackageCardSkeleton key={n} />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="card-surface py-14 text-center">
              <p className="font-serif text-xl font-bold text-espresso-900">No Catering Packages Published Yet</p>
              <p className="mt-1 text-sm text-espresso-500">Check back soon as our partner kitchens publish menus.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((pkg, i) => (
                <motion.div
                  key={pkg._id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                >
                  <PackageCard pkg={pkg} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. How CaterPro Works */}
      <section className="border-y border-espresso-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">Seamless Hospitality Workflow</span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">How CaterPro Works</h2>
            <p className="mt-3 text-sm text-espresso-600">
              Four transparent steps from selecting your tasting menu to paying securely after the final course.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-2xl border border-espresso-200 bg-[#FAF7F2] p-6 transition hover:border-gold-400"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-espresso-900 text-gold-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-serif text-3xl font-bold text-gold-400/70">{step.num}</span>
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-bold text-espresso-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-espresso-600">{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Popular Catering Categories */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="section-eyebrow">Tailored By Occasion</span>
          <h2 className="mt-2 font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">
            Popular Catering Categories
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {(categories.length > 0
            ? categories
            : [
                { _id: "wedding", name: "Wedding Catering", description: "Royal banquet feasts & live stations.", iconOrImage: "/images/pkg-wedding-kacchi.jpg" },
                { _id: "corporate", name: "Corporate Catering", description: "Boardroom buffets & summit lunches.", iconOrImage: "/images/pkg-corporate-buffet.jpg" },
                { _id: "birthday", name: "Birthday Party Catering", description: "Festive menus for all ages.", iconOrImage: "/images/pkg-birthday-feast.jpg" },
                { _id: "outdoor", name: "Outdoor Event Catering", description: "Live charcoal BBQ & garden grills.", iconOrImage: "/images/pkg-outdoor-bbq.jpg" },
                { _id: "family", name: "Family Gathering Catering", description: "Warm traditional home-style dawats.", iconOrImage: "/images/pkg-family-dawat.jpg" },
              ]
          ).map((cat) => (
            <Link
              key={cat._id}
              href={`/packages?category=${cat._id}`}
              className="group relative flex h-60 flex-col justify-end overflow-hidden rounded-2xl border border-espresso-200 bg-espresso-900 p-5 text-white shadow-sm"
            >
              {cat.iconOrImage && (
                <img
                  src={cat.iconOrImage}
                  alt={cat.name}
                  className="absolute inset-0 h-full w-full object-cover opacity-65 transition-transform duration-500 group-hover:scale-110"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-espresso-900/95 via-espresso-900/35 to-transparent" />
              <div className="relative">
                <div className="mb-2 h-0.5 w-8 bg-gold-400 transition-all group-hover:w-14" />
                <h3 className="font-serif text-lg font-bold">{cat.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-espresso-200">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Why Choose CaterPro */}
      <section className="border-y border-espresso-200 bg-espresso-50/90 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">The CaterPro Standard</span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">Why Choose CaterPro?</h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="card-surface p-6 transition hover:border-gold-400 hover:shadow-md">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-bold text-espresso-900">{b.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-espresso-600">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Dynamic Testimonials */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="section-eyebrow">Verified Event Reviews</span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-espresso-900 sm:text-4xl">
              Loved by Hosts Across the City
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.slice(0, 3).map((rev) => (
              <div key={rev._id} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <div className="flex gap-1 text-gold-500">
                    {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-espresso-700">&ldquo;{rev.comment}&rdquo;</p>
                </div>
                <div className="mt-6 flex items-center gap-3 border-t border-espresso-100 pt-4">
                  <img
                    src={rev.customerImage || "/images/avatars/default-user.svg"}
                    alt={rev.customerName}
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-gold-200"
                  />
                  <div>
                    <p className="text-sm font-bold text-espresso-900">{rev.customerName}</p>
                    <p className="text-xs text-espresso-500">{rev.eventType || rev.packageName}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. Partner CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-gold-500/30 bg-espresso-900 px-8 py-14 text-white sm:px-14">
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-gold-400">
                For Catering Businesses & Kitchens
              </span>
              <h2 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
                Elevate Your Catering Kitchen on CaterPro
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-espresso-200 sm:text-base">
                Publish signature packages with embedded multi-course menus, manage incoming booking requests, track
                upcoming event milestones, and monitor verified Stripe payouts from one dedicated manager dashboard.
              </p>
            </div>
            <Link href="/register" className="btn-gold shrink-0 px-7 py-3.5 text-base font-bold">
              Join as a Partner
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
