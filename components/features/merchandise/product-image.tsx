"use client";

import { useEffect, useMemo, useState } from "react";
import { Shirt } from "lucide-react";
import { useMarketplaceProductImage } from "@/lib/api/marketplace/use-marketplace";
import { ImageSkeleton } from "@/components/ui/image-skeleton";
import { cn } from "@/lib/utils";

function ProductImageFallback({
  className,
  labeled,
}: {
  className?: string;
  labeled?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[linear-gradient(180deg,#eef2ff_0%,#f4f2ff_100%)]",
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
  const [ready, setReady] = useState(false);
  const current = candidates[index] ?? null;
  const { data: src, isPending } = useMarketplaceProductImage(current);
  const failed = broken || (!isPending && !src);
  const hasMore = index < candidates.length - 1;

  useEffect(() => {
    setIndex(0);
    setBroken(false);
    setReady(false);
  }, [candidateKey]);

  useEffect(() => {
    setReady(false);
  }, [current]);

  useEffect(() => {
    if (!failed || !hasMore) return;
    setBroken(false);
    setReady(false);
    setIndex((value) => value + 1);
  }, [failed, hasMore]);

  if (!current || (failed && !hasMore)) {
    return <ProductImageFallback className={className} labeled={labeled} />;
  }

  const waiting = !src || !ready;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {waiting ? <ImageSkeleton className="absolute inset-0" /> : null}
      {src ? (
        <img
          key={current}
          src={src}
          alt={alt}
          decoding="async"
          className={cn(className, ready ? "opacity-100" : "opacity-0")}
          onLoad={() => setReady(true)}
          onError={() => setBroken(true)}
        />
      ) : null}
    </div>
  );
}
