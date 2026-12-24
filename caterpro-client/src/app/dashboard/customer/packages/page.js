"use client";

import DashboardShell from "@/components/DashboardShell";
import PackageExplorer from "@/components/PackageExplorer";

export default function CustomerExplorePackagesPage() {
  return (
    <DashboardShell
      allowedRole="customer"
      title="Explore Catering Packages"
      subtitle="Search, compare menus, and book your next event."
    >
      <PackageExplorer compact />
    </DashboardShell>
  );
}
