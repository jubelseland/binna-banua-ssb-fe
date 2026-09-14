"use client";

import { useState } from "react";
import Image from "next/image";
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

function isRemoteSrc(src: string) {
  return (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  );
}

function ProductImageFrame({
  candidates,
  alt,
  className,
  labeled,
}: {
  candidates: string[];
  alt: string;
  className?: string;
  labeled?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [dead, setDead] = useState(false);
  const current = candidates[index] ?? null;
  const { data: src, isPending } = useMarketplaceProductImage(current);
  const ready = Boolean(src) && loadedSrc === src;
  const last = index >= candidates.length - 1;

  if (!current || dead || (!src && !isPending && last)) {
    return <ProductImageFallback className={className} labeled={labeled} />;
  }

  const waiting = !src || !ready;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {waiting ? <ImageSkeleton className="pointer-events-none absolute inset-0 z-1" /> : null}
      {src ? (
        <Image
          key={src}
          src={src}
          alt={alt}
          fill
          unoptimized={isRemoteSrc(src)}
          sizes="(max-width: 428px) 100vw, 420px"
          className={cn("object-cover", className, ready ? "opacity-100" : "opacity-0")}
          onLoad={() => setLoadedSrc(src)}
          onError={() => {
            if (!last) {
              setIndex((value) => value + 1);
              return;
            }
            setDead(true);
          }}
        />
      ) : null}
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
  const candidates = [
    ...new Set(
      (Array.isArray(path) ? path : [path])
        .map((item) => item?.trim())
        .filter((item): item is string => Boolean(item)),
    ),
  ];

  if (candidates.length === 0) {
    return <ProductImageFallback className={className} labeled={labeled} />;
  }

  return (
    <ProductImageFrame
      key={candidates.join("|")}
      candidates={candidates}
      alt={alt}
      className={className}
      labeled={labeled}
    />
  );
}
