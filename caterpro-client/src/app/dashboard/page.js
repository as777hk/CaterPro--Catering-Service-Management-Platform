"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/format";
import { DashboardSkeleton } from "@/components/Skeletons";

export default function DashboardRedirectPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else {
      router.replace(getDashboardPath(user.role));
    }
  }, [loading, user, router]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] p-8">
      <div className="mx-auto max-w-6xl">
        <DashboardSkeleton />
      </div>
    </div>
  );
}
