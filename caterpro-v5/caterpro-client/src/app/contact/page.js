"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }
    toast.success("Message received! Our CaterPro support team will get back to you within 24 hours.");
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Get In Touch</p>
          <h1 className="font-serif text-4xl font-bold text-espresso-900">We&apos;re Here to Help Your Event Shine</h1>
          <p className="text-sm leading-relaxed text-espresso-600">
            Have questions about partner onboarding, large corporate bookings, or payment verification? Reach out to our
            Dhaka operations team anytime.
          </p>

          <div className="space-y-4 pt-2">
            <div className="card-surface flex items-center gap-4 p-4">
              <MapPin className="h-5 w-5 text-brand-600" />
              <div>
                <p className="text-xs font-bold text-espresso-900">Head Office</p>
                <p className="text-xs text-espresso-600">House 24, Road 11, Banani, Dhaka 1213</p>
              </div>
            </div>
            <div className="card-surface flex items-center gap-4 p-4">
              <Phone className="h-5 w-5 text-brand-600" />
              <div>
                <p className="text-xs font-bold text-espresso-900">Phone Support</p>
                <p className="text-xs text-espresso-600">+880 1711-009988 (9 AM – 9 PM BST)</p>
              </div>
            </div>
            <div className="card-surface flex items-center gap-4 p-4">
              <Mail className="h-5 w-5 text-brand-600" />
              <div>
                <p className="text-xs font-bold text-espresso-900">Email</p>
                <p className="text-xs text-espresso-600">hello@caterpro.com</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 sm:p-8 lg:col-span-7">
          <h2 className="font-serif text-2xl font-bold text-espresso-900">Send Us a Message</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Your Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
                placeholder="Md. Samiun Islam"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
                placeholder="you@example.com"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Subject</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="input-field"
              placeholder="Partner onboarding / Event inquiry"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Message *</label>
            <textarea
              rows={5}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="input-field"
              placeholder="Tell us how we can assist you..."
            />
          </div>
          <button type="submit" className="btn-primary w-full py-3">
            <Send className="h-4 w-4" />
            Send Message
          </button>
        </form>
      </div>
    </main>
  );
}
