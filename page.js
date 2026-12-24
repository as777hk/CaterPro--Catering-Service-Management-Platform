import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <p className="mt-6 text-sm font-bold uppercase tracking-widest text-red-600">403 Forbidden</p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-espresso-900">Unauthorized Access</h1>
      <p className="mt-3 text-sm text-espresso-600">
        You do not have permission to view this dashboard section. Please sign in with an authorized role.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/" className="btn-primary">Return to Homepage</Link>
        <Link href="/login" className="btn-secondary">Switch Account</Link>
      </div>
    </main>
  );
}
