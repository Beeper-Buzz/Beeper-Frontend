import React from "react";
import Link from "next/link";
import { useRecentlyViewed } from "@hooks/useRecentlyViewed";
import { useProducts } from "@hooks/useProducts";
import { visibleRecentProducts } from "@lib/productVisibility";

interface RecentlyViewedProps {
  excludeSlug?: string;
  title?: string;
}

export const RecentlyViewed: React.FC<RecentlyViewedProps> = ({
  excludeSlug,
  title = "Recently Viewed"
}) => {
  const { products: recent } = useRecentlyViewed(excludeSlug);
  const { data: listing, isLoading } = useProducts(1);

  if (isLoading) return null;
  // Drop entries for products hidden since they were viewed.
  const products = visibleRecentProducts(recent, listing);
  if (products.length === 0) return null;

  return (
    <section className="w-full pb-5">
      <h2 className="font-microtechnic text-xl text-white">{title}</h2>
      <div className="mt-4 flex gap-4 overflow-x-auto pb-4 scrollbar-hide md:grid md:grid-cols-4 md:overflow-visible lg:grid-cols-6">
        {products.map((product) => (
          <Link
            key={product.slug}
            href={`/${product.slug}`}
            className="block w-36 flex-shrink-0 rounded-lg no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60 md:w-auto"
          >
            <div className="aspect-[3/4] overflow-hidden rounded-lg bg-surface-deep">
              {product.imgSrc ? (
                // The name below is the link's text: empty alt so it is not read twice.
                <img
                  src={product.imgSrc}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  aria-hidden="true"
                >
                  <span className="font-pressstart text-[10px] text-neon-cyan/20">
                    {product.name?.[0] || "?"}
                  </span>
                </div>
              )}
            </div>
            <h3 className="mt-2 truncate font-title text-sm text-white">
              {product.name}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default RecentlyViewed;
