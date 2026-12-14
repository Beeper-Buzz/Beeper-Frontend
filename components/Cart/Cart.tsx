import React, { useState, useEffect } from "react";
import { IProducts } from "@spree/storefront-api-v2-sdk/types/interfaces/Product";
import { useRouter } from "next/router";
import Link from "next/link";
import { useMutation, useQueryClient } from "react-query";
import { Minus, Plus, X, Trash2 } from "lucide-react";
import {
  useCart,
  useUnavailableCartLines,
  updateItemQuantity,
  removeItemFromCart
} from "../../hooks/useCart";
import { useProducts } from "../../hooks";
import { Layout } from "../Layout";
import { Loading } from "../Loading";
import { QueryKeys } from "../../hooks/queryKeys";
import { useAuth } from "../../config/auth";
import { UnavailableCartLines } from "./UnavailableCartLines";

export const Cart = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const { user } = useAuth();

  const { data: cartData, isLoading, isError, error } = useCart();
  const { data: productsData } = useProducts(1);
  const unavailableLines = useUnavailableCartLines(cartData);
  const hasUnavailable = unavailableLines.length > 0;

  useEffect(() => {
    if (Array.isArray(cartData?.included)) {
      const lineItems = cartData?.included.filter(
        (item) => item.type === "line_item"
      );
      const initialQuantities: Record<string, number> = {};
      lineItems?.forEach((item: any) => {
        initialQuantities[item.id] = item.attributes.quantity || 1;
      });
      setQuantities(initialQuantities);
    }
  }, [cartData?.included]);

  const removeFromCartMutation = useMutation(
    (itemId: string) => removeItemFromCart(itemId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(QueryKeys.CART);
      },
      onError: (error: any) => {
        console.error("Failed to remove item:", error);
      }
    }
  );

  const updateQuantityMutation = useMutation(
    ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      updateItemQuantity(itemId, quantity),
    {
      onMutate: async ({ itemId, quantity }) => {
        setQuantities((prev) => ({ ...prev, [itemId]: quantity }));
      },
      onSuccess: () => {
        queryClient.invalidateQueries(QueryKeys.CART);
      },
      onError: (error: any, { itemId }) => {
        console.error("Failed to update quantity:", error);
        queryClient.invalidateQueries(QueryKeys.CART);
      }
    }
  );

  const apiUrl = process.env.NEXT_PUBLIC_SPREE_API_URL || "";

  const foundProduct = (variantId: string, productsData: IProducts) => {
    if (!productsData || !Array.isArray(productsData.data)) return null;
    for (const product of productsData.data) {
      if (
        product.relationships?.variants &&
        Array.isArray(product.relationships.variants.data)
      ) {
        const variant = product.relationships.variants.data.find(
          (variant) => variant.id === variantId
        );
        if (variant) return product;
      }
      // Spree omits the master variant from `variants`, so products with no
      // option variants (e.g. the pre-order reservation) are added via their
      // master/default variant — match it too or the lookup misses and the
      // cart row renders with no image.
      const defaultVariant = product.relationships?.default_variant?.data;
      const defaultVariantId = Array.isArray(defaultVariant)
        ? defaultVariant[0]?.id
        : defaultVariant?.id;
      if (defaultVariantId && defaultVariantId === variantId) {
        return product;
      }
    }
    return null;
  };

  const getProductImage = (product: any) => {
    if (!product || !productsData?.included) return null;
    const imgId = product.relationships?.images?.data?.[0]?.id;
    if (!imgId) return null;
    const imgRecord = productsData.included.find(
      (inc: any) => inc.type === "image" && inc.id === imgId
    );
    const imgUrl =
      imgRecord?.attributes?.styles?.[3]?.url ||
      imgRecord?.attributes?.styles?.[2]?.url ||
      imgRecord?.attributes?.styles?.[0]?.url;
    if (!imgUrl) return null;
    return imgUrl.startsWith("http") ? imgUrl : `${apiUrl}${imgUrl}`;
  };

  const handleRemoveItem = (itemId: string) => {
    removeFromCartMutation.mutate(itemId);
  };

  const handleEmptyCart = () => {
    if (window.confirm("Are you sure you want to empty your cart?")) {
      const lineItems =
        cartData?.included?.filter((item) => item.type === "line_item") || [];
      lineItems.forEach((item: any) => {
        removeFromCartMutation.mutate(item.id);
      });
    }
  };

  const handleUpdateItemQuantity = (itemId: string, newQuantity: number) => {
    const quantity = Math.max(0, newQuantity);
    updateQuantityMutation.mutate({ itemId, quantity });
  };

  const renderCartItems = () => {
    // Render straight from the cart payload — the line item carries its own
    // name/price/options. `productsData` is only a best-effort source for the
    // thumbnail, so don't gate the whole cart on it (a slow/failed products
    // fetch used to blank every row, and master-variant items — the pre-order
    // reservation — never resolved a product at all, rendering nameless).
    if (Array.isArray(cartData?.included)) {
      return cartData?.included
        .filter((includedItem) => includedItem.type === "line_item")
        .map((lineItem) => {
          const product = productsData
            ? foundProduct(lineItem.relationships.variant.data.id, productsData)
            : null;

          const lineItemId = lineItem.id;
          const itemName =
            lineItem.attributes?.name || product?.attributes?.name || "item";
          const quantity =
            quantities[lineItemId] || lineItem.attributes.quantity;

          const imageUrl = getProductImage(product);
          const optionsText = lineItem.attributes?.options_text;
          const name =
            lineItem.attributes?.name || product?.attributes?.name || "";
          const displayPrice =
            lineItem.attributes?.display_total ||
            `$${(
              parseFloat(product?.attributes?.price || "0") * quantity
            ).toFixed(2)}`;

          return (
            <div
              key={`cart-item-${lineItemId}`}
              className="glass-panel mb-3 px-4 py-4"
            >
              <div className="flex gap-4">
                {/* Product Image */}
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-deep">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={name || "Product"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="font-micro5-charted text-2xl text-neon-cyan/30"
                    >
                      ?
                    </span>
                  )}
                </div>

                {/* Product Info */}
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <h3 className="font-title text-sm leading-tight text-white">
                      {name}
                    </h3>
                    {optionsText && (
                      <p className="mt-0.5 font-title text-xs text-white/60">
                        {optionsText}
                      </p>
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    {/* Quantity controls: the backend refuses them on a line
                        that can't be bought, so only removing it is offered. */}
                    <div
                      className={`flex items-center gap-1 ${
                        unavailableLines.some((l) => l.id === lineItemId)
                          ? "invisible"
                          : ""
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${itemName}`}
                        onClick={() =>
                          handleUpdateItemQuantity(lineItemId, quantity - 1)
                        }
                        className="glass-panel flex h-7 w-7 items-center justify-center !rounded-md text-white transition-colors hover:text-neon-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span
                        aria-live="polite"
                        aria-atomic="true"
                        className="w-8 text-center font-digital7 text-base text-white"
                      >
                        <span className="sr-only">
                          Quantity of {itemName}:{" "}
                        </span>
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${itemName}`}
                        onClick={() =>
                          handleUpdateItemQuantity(lineItemId, quantity + 1)
                        }
                        className="glass-panel flex h-7 w-7 items-center justify-center !rounded-md text-white transition-colors hover:text-neon-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Price + Remove */}
                    <div className="flex items-center gap-2">
                      <span className="font-ds-digital text-base tracking-wider text-neon-cyan">
                        {displayPrice}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(lineItemId)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border-none bg-transparent text-white/60 transition-colors hover:text-neon-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60"
                        title="Remove item"
                        aria-label={`Remove ${itemName} from cart`}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        });
    }
    return null;
  };

  if (isLoading)
    return (
      <>
        <h1 className="sr-only">Cart</h1>
        <Loading />
      </>
    );
  if (isError)
    return (
      <>
        <h1 className="sr-only">Cart</h1>
        <p role="alert" className="p-8 text-center text-destructive">
          Error: {(error as any).message}
        </p>
      </>
    );

  const {
    item_count = 0,
    display_item_total,
    included_tax_total,
    display_total
  } = cartData?.data?.attributes || {};

  if (item_count === 0 && cartData !== undefined) {
    return (
      <div
        className="flex min-h-[60vh] flex-col items-center justify-center"
        style={{
          background:
            "linear-gradient(180deg, #0A0020 0%, #1a0040 50%, #0A0020 100%)"
        }}
      >
        <h1 className="sr-only">Cart</h1>
        <p className="font-pressstart text-xs leading-relaxed text-white/60">
          Your cart is empty
        </p>
      </div>
    );
  }

  if (cartData !== undefined) {
    return (
      <div
        className="min-h-screen py-12"
        style={{
          background:
            "linear-gradient(180deg, #0A0020 0%, #1a0040 50%, #0A0020 100%)"
        }}
      >
        <div className="section-container">
          <h1 className="neon-text-cyan mb-8 font-microtechnic text-lg">
            Cart
          </h1>

          <div className="mb-6 flex items-center justify-between">
            <span className="font-micro5 text-sm text-white/60">
              {item_count} {item_count > 1 ? "items" : "item"} in your cart
            </span>
            {item_count > 0 && (
              <button
                onClick={handleEmptyCart}
                className="glass-panel flex items-center gap-1.5 !rounded-lg px-3 py-1.5 font-title text-xs text-neon-pink transition-colors hover:text-neon-pink"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Empty Cart
              </button>
            )}
          </div>

          <UnavailableCartLines
            lines={unavailableLines}
            onRemove={handleRemoveItem}
            disabled={removeFromCartMutation.isLoading}
          />

          <div>{renderCartItems()}</div>

          {/* Totals */}
          <div className="glass-panel mt-8 space-y-3 p-6">
            <div className="flex justify-between font-title text-sm">
              <span className="text-white/60">Subtotal:</span>
              <span className="font-ds-digital text-base tracking-wider text-white">
                {display_item_total}
              </span>
            </div>
            <div className="flex justify-between font-title text-sm">
              <span className="text-white/60">Tax:</span>
              <span className="font-ds-digital text-base tracking-wider text-white">
                {included_tax_total}
              </span>
            </div>
            <div className="flex justify-between border-t border-glass-border pt-3 font-title text-lg font-bold">
              <span className="text-white">Total:</span>
              <span className="font-ds-digital text-xl tracking-wider text-neon-cyan">
                {display_total}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => router.push("/checkout")}
                disabled={hasUnavailable}
                className="neon-btn disabled:pointer-events-none disabled:opacity-50"
              >
                Checkout
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => router.push("/checkout")}
                  disabled={hasUnavailable}
                  className="neon-btn disabled:pointer-events-none disabled:opacity-50"
                >
                  Checkout as Guest
                </button>
                <Link href="/login" className="neon-btn no-underline">
                  Login
                </Link>
                <Link href="/signup" className="neon-btn no-underline">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
  return null;
};
