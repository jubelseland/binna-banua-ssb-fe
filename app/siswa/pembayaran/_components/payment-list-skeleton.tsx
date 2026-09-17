"use client";

export function PaymentListSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-40 animate-pulse rounded-[24px] bg-slate-200/70" />
      <div className="space-y-3">
        <div className="h-4 w-40 animate-pulse rounded-md bg-slate-200/80" />
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-2xl border border-slate-100 bg-white"
          />
        ))}
      </div>
    </div>
  );
}
