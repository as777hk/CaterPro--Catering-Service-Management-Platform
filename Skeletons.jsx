"use client";

export function PackageCardSkeleton() {
  return (
    <div className="card-surface flex h-full flex-col overflow-hidden animate-pulse">
      <div className="h-52 w-full bg-espresso-100" />
      <div className="flex flex-1 flex-col p-5 space-y-3">
        <div className="h-4 w-24 rounded bg-espresso-100" />
        <div className="h-5 w-3/4 rounded bg-espresso-100" />
        <div className="h-4 w-full rounded bg-espresso-100" />
        <div className="h-4 w-2/3 rounded bg-espresso-100" />
        <div className="mt-auto pt-4 flex items-center justify-between border-t border-espresso-100">
          <div className="h-5 w-24 rounded bg-espresso-100" />
          <div className="h-9 w-28 rounded-xl bg-espresso-100" />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 rounded-2xl bg-espresso-100" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-2xl bg-espresso-100" />
        <div className="h-72 rounded-2xl bg-espresso-100" />
      </div>
    </div>
  );
}
