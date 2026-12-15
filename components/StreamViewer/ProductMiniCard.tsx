import React, { useId } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQueryClient } from "react-query";
import { addItemToCart } from "@hooks/useCart";
import { QueryKeys } from "@hooks/queryKeys";
import { cn } from "@lib/utils";

interface ProductMiniCardProps {
  product: any;
  variant?: "default" | "compact";
}

export const ProductMiniCard: React.FC<ProductMiniCardProps> = ({
  product,
  variant = "default"
}) => {
  const queryClient = useQueryClient();
  const nameId = useId();

  const addToCart = useMutation(addItemToCart, {
    onSuccess: () => {
      queryClient.invalidateQueries(QueryKeys.CART);
    }
  });

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    const variantId = product.relationships?.default_variant?.data?.id;
    if (variantId) {
      addToCart.mutate({ variant_id: variantId, quantity: 1 });
    }
  };

  const imageUrl = product.attributes.images?.[0]?.url;

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60";

  // The product name is the card's link; its ::after covers the card so the whole card stays
  // clickable, and the add button sits above it.
  // ── Compact variant: vertical card for mobile horizontal scroll ──
  if (variant === "compact") {
    return (
      <div className="group relative flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03] transition-all active:scale-[0.97]">
        {/* Image */}
        <div className="relative aspect-square w-full overflow-hidden bg-white/[0.04]">
          {imageUrl && (
            <Image
              src={`${process.env.NEXT_PUBLIC_SPREE_API_URL}${imageUrl}`}
              alt=""
              fill
              className="object-cover transition-transform duration-500 ease-expo-out group-hover:scale-105"
            />
          )}
          {/* Quick add overlay */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={addToCart.isLoading}
            aria-describedby={nameId}
            className={cn(
              "absolute inset-x-0 bottom-0 z-[1] flex items-center justify-center bg-neon-cyan/90 py-1.5 font-mono-semibold text-[9px] uppercase tracking-widest text-black opacity-0 backdrop-blur-sm transition-all group-focus-within:opacity-100 group-hover:opacity-100 active:bg-neon-cyan disabled:opacity-50",
              focusRing
            )}
          >
            {addToCart.isLoading ? "..." : "+ Add"}
          </button>
        </div>

        {/* Info */}
        <div className="flex flex-col gap-0.5 p-2.5">
          <h3
            id={nameId}
            className="m-0 line-clamp-1 font-body text-[11px] leading-tight text-white/70"
          >
            <Link
              href={`/${product.attributes.slug}`}
              className={cn(
                "text-white/70 no-underline after:absolute after:inset-0 after:rounded-xl",
                "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-neon-cyan/60"
              )}
            >
              {product.attributes.name}
            </Link>
          </h3>
          <span className="font-mono-bold text-[13px] text-neon-cyan">
            ${product.attributes.price}
          </span>
        </div>
      </div>
    );
  }

  // ── Default variant: horizontal row card ──
  return (
    <div className="group relative flex gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 transition-all hover:border-white/[0.12] hover:bg-white/[0.05] active:scale-[0.98]">
      {/* Thumbnail */}
      <div className="relative h-[72px] w-[72px] flex-shrink-0 overflow-hidden rounded-lg bg-white/[0.04]">
        {imageUrl && (
          <Image
            src={`${process.env.NEXT_PUBLIC_SPREE_API_URL}${imageUrl}`}
            alt=""
            fill
            className="object-cover transition-transform duration-500 ease-expo-out group-hover:scale-105"
          />
        )}
      </div>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <h3
          id={nameId}
          className="m-0 line-clamp-2 font-body text-[13px] leading-tight text-white/80"
        >
          <Link
            href={`/${product.attributes.slug}`}
            className="text-white/80 no-underline after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-neon-cyan/60"
          >
            {product.attributes.name}
          </Link>
        </h3>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-bold text-[14px] text-neon-cyan">
            ${product.attributes.price}
          </span>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={addToCart.isLoading}
            aria-describedby={nameId}
            className={cn(
              "relative z-[1] rounded-full px-3 py-1 font-mono-semibold text-[10px] uppercase tracking-wider transition-all active:scale-90",
              addToCart.isLoading
                ? "bg-white/10 text-white/30"
                : "bg-neon-cyan/15 text-neon-cyan hover:bg-neon-cyan/25",
              focusRing
            )}
          >
            {addToCart.isLoading ? "Adding..." : "+ Cart"}
          </button>
        </div>
      </div>
    </div>
  );
};
