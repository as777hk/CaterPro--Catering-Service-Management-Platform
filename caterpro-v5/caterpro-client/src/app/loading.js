import { Loader2 } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center gap-3 px-4">
      <Loader2 className="h-9 w-9 animate-spin text-brand-600" />
      <p className="text-sm font-medium text-espresso-600">Loading CaterPro...</p>
    </div>
  );
}
