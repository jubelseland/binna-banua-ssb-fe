"use client";

import { useState } from "react";
import { Shirt } from "lucide-react";
import { useMarketplaceProductImage } from "@/lib/api/marketplace/use-marketplace";
import { cn } from "@/lib/utils";

function ProductImageFallback({
  className,
  labeled,
  pulsing,
}: {
  className?: string;
  labeled?: boolean;
  pulsing?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[linear-gradient(180deg,#eef2ff_0%,#f4f2ff_100%)]",
        pulsing && "animate-pulse",
        className,
      )}
      role="img"
      aria-label="Foto produk tidak tersedia"
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-white/80 text-[#4f46e5]/70",
          labeled ? "h-12 w-12" : "h-8 w-8",
        )}
      >
        <Shirt className={labeled ? "h-6 w-6" : "h-4 w-4"} strokeWidth={1.8} />
      </div>
      {labeled && (
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
          Tanpa foto
        </span>
      )}
    </div>
  );
}

export function ProductImage({
  path,
  alt,
  className,
  labeled = false,
}: {
  path?: string | null;
  alt: string;
  className?: string;
  labeled?: boolean;
}) {
  const { data: src, isLoading } = useMarketplaceProductImage(path?.trim() || null);
  const [broken, setBroken] = useState(false);
  const showFallback = !path?.trim() || broken || (!isLoading && !src);

  if (showFallback) {
    return (
      <ProductImageFallback
        className={className}
        labeled={labeled}
        pulsing={Boolean(path?.trim()) && isLoading}
      />
    );
  }

  if (isLoading || !src) {
    return <ProductImageFallback className={className} labeled={labeled} pulsing />;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setBroken(true)}
    />
  );
}
