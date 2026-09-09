"use client";

import { useEffect, useMemo, useState } from "react";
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
  path?: string | string[] | null;
  alt: string;
  className?: string;
  labeled?: boolean;
}) {
  const candidateKey = Array.isArray(path) ? path.filter(Boolean).join("|") : (path ?? "");
  const candidates = useMemo(() => {
    const list = Array.isArray(path) ? path : [path];
    return [...new Set(list.map((item) => item?.trim()).filter((item): item is string => Boolean(item)))];
  }, [candidateKey]);
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState(false);
  const current = candidates[index] ?? null;
  const { data: src, isLoading } = useMarketplaceProductImage(current);
  const failed = broken || (!isLoading && !src);
  const hasMore = index < candidates.length - 1;

  useEffect(() => {
    setIndex(0);
    setBroken(false);
  }, [candidateKey]);

  useEffect(() => {
    if (!failed || !hasMore) return;
    setBroken(false);
    setIndex((value) => value + 1);
  }, [failed, hasMore]);

  if (!current || (failed && !hasMore)) {
    return <ProductImageFallback className={className} labeled={labeled} />;
  }

  if (isLoading || !src || failed) {
    return <ProductImageFallback className={className} labeled={false} pulsing />;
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
