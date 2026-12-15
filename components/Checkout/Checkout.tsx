import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useMutation, useQueryClient } from "react-query";
// The /pure entry doesn't inject Stripe.js on import, only when loadStripe() runs, so pages
// that never show checkout (e.g. the review link page, whose URL holds a token) don't load it.
import { loadStripe } from "@stripe/stripe-js/pure";
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from "@stripe/react-stripe-js";
import { Layout } from "../Layout";
import { Loading } from "../Loading";
import {
  useCart,
  useUnavailableCartLines,
  removeItemFromCart
} from "../../hooks/useCart";
import { QueryKeys } from "../../hooks/queryKeys";
import { UnavailableCartLines } from "../Cart/UnavailableCartLines";
import {
  LINE_NOT_BUYABLE_MESSAGE,
  checkoutErrorMessage
} from "../../lib/cartAvailability";
import { useProducts } from "../../hooks";
import { useAuth } from "../../config/auth";
import {
  useUpdateCheckout,
  useAdvanceCheckout,
  useCompleteCheckout,
  useEstimateShipping,
  useApplyCoupon,
  useRemoveCoupon,
  getShippingMethods,
  getPaymentMethods
} from "../../hooks/useCheckout";
import { IProducts } from "@spree/storefront-api-v2-sdk/types/interfaces/Product";
import { useCartDigitalSlugs } from "../../hooks/useMarketplace";
import {
  cartHasDigital,
  cartNeedsDelivery,
  DIGITAL_ACCOUNT_MESSAGE,
  isDigitalRequiresAccountError,
  loginRedirectFor
} from "../../lib/digitalCheckout";

let stripePromise: ReturnType<typeof loadStripe> | null = null;
const getStripe = () => {
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  if (!key) return null;
  return (stripePromise ??= loadStripe(key));
};

const inputClass =
  "w-full rounded-lg border border-glass-border bg-surface-deep px-4 py-3 font-title text-sm text-white transition-colors placeholder:text-white/30 neon-focus";

const labelClass =
  "mb-1.5 block font-title text-xs font-semibold uppercase tracking-wider text-white/50";

const CheckoutForm = () => {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const { user } = useAuth();
  const { data: cartData, isLoading: cartLoading } = useCart();
  const { data: productsData } = useProducts(1);
  const unavailableLines = useUnavailableCartLines(cartData);
  const hasUnavailable = unavailableLines.length > 0;
  // Digital lines: an all-digital cart skips delivery (no shipping address,
  // rate or cost), and a guest must sign in before buying any of them.
  const digitalSlugs = useCartDigitalSlugs(cartData);
  const needsDelivery = cartNeedsDelivery(cartData, digitalSlugs);
  const guestNeedsAccount = !user && cartHasDigital(cartData, digitalSlugs);
  const queryClient = useQueryClient();
  const removeLineMutation = useMutation(
    (itemId: string) => removeItemFromCart(itemId),
    {
      onSuccess: (cart) => {
        setError("");
        queryClient.invalidateQueries(QueryKeys.CART);
        // Nothing left to check out; the cart page says so.
        if (!cart?.data?.attributes?.item_count) router.push("/cart");
      },
      onError: () => setError("Couldn't remove that item. Please try again.")
    }
  );

  const updateCheckoutMutation = useUpdateCheckout();
  const advanceCheckoutMutation = useAdvanceCheckout();
  const completeCheckoutMutation = useCompleteCheckout();
  const estimateShippingMutation = useEstimateShipping();
  const applyCouponMutation = useApplyCoupon();
  const removeCouponMutation = useRemoveCoupon();

  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    zipcode: "",
    country: "US",
    phone: "",
    sameAsShipping: true,
    billFirstName: "",
    billLastName: "",
    billAddress1: "",
    billAddress2: "",
    billCity: "",
    billState: "",
    billZipcode: "",
    billCountry: "US",
    billPhone: ""
  });

  const [couponCode, setCouponCode] = useState("");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [estimatedShipping, setEstimatedShipping] = useState<any>(null);
  const [selectedShippingRate, setSelectedShippingRate] = useState<any>(null);
  const [paymentMethods, setPaymentMethods] = useState<any>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<any>(null);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, sameAsShipping: e.target.checked }));
  };

  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const response = await getPaymentMethods();
        setPaymentMethods(response);
        if (response?.data?.[0]) {
          setSelectedPaymentMethod(response.data[0]);
        }
      } catch (err) {
        console.error("Failed to fetch payment methods:", err);
      }
    };
    fetchPaymentMethods();
  }, []);

  useEffect(() => {
    if (
      needsDelivery &&
      formData.country &&
      formData.state &&
      formData.city &&
      formData.zipcode
    ) {
      const timer = setTimeout(() => {
        estimateShippingMutation.mutate(
          {
            country_iso: formData.country,
            state_name: formData.state,
            city: formData.city,
            zipcode: formData.zipcode
          },
          {
            onSuccess: (data) => {
              setEstimatedShipping(data);
              if (data?.data?.[0]) {
                setSelectedShippingRate(data.data[0]);
              }
            }
          }
        );
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [
    needsDelivery,
    formData.country,
    formData.state,
    formData.city,
    formData.zipcode
  ]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      await applyCouponMutation.mutateAsync(couponCode);
      setCouponCode("");
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to apply coupon");
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await removeCouponMutation.mutateAsync(undefined);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to remove coupon");
    }
  };

  const handleRecalculateShipping = async () => {
    if (
      !formData.country ||
      !formData.state ||
      !formData.city ||
      !formData.zipcode
    ) {
      setError("Please fill in the complete shipping address first");
      return;
    }
    try {
      const data = await estimateShippingMutation.mutateAsync({
        country_iso: formData.country,
        state_name: formData.state,
        city: formData.city,
        zipcode: formData.zipcode
      });
      setEstimatedShipping(data);
      setSelectedShippingRate(null);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to calculate shipping");
    }
  };

  const foundProduct = (productId: string, productsData: IProducts) => {
    if (!productsData || !Array.isArray(productsData.data)) return null;
    for (const product of productsData.data) {
      if (
        product.relationships?.variants &&
        Array.isArray(product.relationships.variants.data)
      ) {
        const variant = product.relationships.variants.data.find(
          (variant) => variant.id === productId
        );
        if (variant) return product;
      }
      // Spree omits the master variant from `variants`, so products with no
      // option variants (e.g. the pre-order reservation) are added via their
      // master/default variant — match it too or the lookup misses.
      const defaultVariant = product.relationships?.default_variant?.data;
      const defaultVariantId = Array.isArray(defaultVariant)
        ? defaultVariant[0]?.id
        : defaultVariant?.id;
      if (defaultVariantId && defaultVariantId === productId) {
        return product;
      }
    }
    return null;
  };

  const renderCartItems = () => {
    // The line item carries its own name; `productsData` only enriches the
    // thumbnail. Don't gate on it, or master-variant items (the pre-order
    // reservation) render nameless in the order summary.
    if (!Array.isArray(cartData?.included)) return null;

    return cartData?.included
      .filter((item) => item.type === "line_item")
      .map((lineItem: any) => {
        const product = productsData
          ? foundProduct(lineItem.relationships.variant.data.id, productsData)
          : null;
        const name =
          lineItem.attributes?.name || product?.attributes?.name || "";

        const variant = cartData?.included?.find(
          (item: any) =>
            item.type === "variant" &&
            item.id === lineItem.relationships.variant.data.id
        );
        const imageId = variant?.relationships?.images?.data?.[0]?.id;
        const image = cartData?.included?.find(
          (item: any) => item.type === "image" && item.id === imageId
        );
        const imageUrl = image?.attributes?.styles?.[5]?.url
          ? `${process.env.NEXT_PUBLIC_SPREE_API_URL}${image.attributes.styles[5].url}`
          : null;

        return (
          <div
            key={lineItem.id}
            className="flex items-center gap-3 border-b border-glass-border py-3"
          >
            {imageUrl && (
              <img
                src={imageUrl}
                alt=""
                className="h-14 w-14 rounded-md bg-surface-deep object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-title text-sm font-medium text-white">
                {name}
              </p>
              <p className="font-micro5 text-xs text-white/40">
                Qty: {lineItem.attributes.quantity}
              </p>
            </div>
            <span className="font-ds-digital text-base tracking-wider text-neon-cyan">
              {lineItem.attributes.price}
            </span>
          </div>
        );
      });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasUnavailable) return;
    if (guestNeedsAccount) {
      router.push(loginRedirectFor("/checkout"));
      return;
    }
    setProcessing(true);
    setError("");

    const shipAddress = {
      firstname: formData.firstName,
      lastname: formData.lastName,
      address1: formData.address1,
      address2: formData.address2,
      city: formData.city,
      phone: formData.phone,
      zipcode: formData.zipcode,
      state_name: formData.state,
      country_iso: formData.country
    };
    const billAddress =
      needsDelivery && formData.sameAsShipping
        ? shipAddress
        : {
            firstname: formData.billFirstName,
            lastname: formData.billLastName,
            address1: formData.billAddress1,
            address2: formData.billAddress2,
            city: formData.billCity,
            phone: formData.billPhone,
            zipcode: formData.billZipcode,
            state_name: formData.billState,
            country_iso: formData.billCountry
          };

    try {
      await updateCheckoutMutation.mutateAsync({
        order: needsDelivery
          ? {
              email: formData.email,
              ship_address_attributes: shipAddress,
              bill_address_attributes: billAddress
            }
          : { email: formData.email, bill_address_attributes: billAddress }
      });

      await advanceCheckoutMutation.mutateAsync();

      // A digital-only order has no delivery step: no shipment to rate.
      const shippingMethodsResponse = needsDelivery
        ? await getShippingMethods()
        : null;
      const firstShipment = shippingMethodsResponse?.data?.[0];
      const shippingRates = shippingMethodsResponse?.included?.filter(
        (item: any) => item.type === "shipping_rate"
      );
      const firstShippingRate = shippingRates?.[0];

      if (firstShipment && firstShippingRate) {
        await updateCheckoutMutation.mutateAsync({
          order: {
            shipments_attributes: [
              {
                id: firstShipment.id,
                selected_shipping_rate_id: firstShippingRate.id
              }
            ]
          }
        });
        await advanceCheckoutMutation.mutateAsync();
      }

      if (selectedPaymentMethod && stripe && elements) {
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) throw new Error("Card element not found");

        const { token, error } = await stripe.createToken(cardElement, {
          name: `${billAddress.firstname} ${billAddress.lastname}`,
          address_line1: billAddress.address1,
          address_line2: billAddress.address2,
          address_city: billAddress.city,
          address_state: billAddress.state_name,
          address_zip: billAddress.zipcode,
          address_country: billAddress.country_iso
        });

        if (error) throw new Error(error.message);

        await updateCheckoutMutation.mutateAsync({
          order: {
            payments_attributes: [
              {
                payment_method_id: selectedPaymentMethod.id,
                source_attributes: {
                  gateway_payment_profile_id: token.id,
                  cc_type: token.card?.brand,
                  last_digits: token.card?.last4,
                  month: token.card?.exp_month?.toString(),
                  year: token.card?.exp_year?.toString(),
                  name: token.card?.name ?? undefined
                }
              }
            ]
          }
        });

        await advanceCheckoutMutation.mutateAsync();
      }

      const completedOrder = await completeCheckoutMutation.mutateAsync();
      const storage = (await import("../../config/storage")).default;
      const guestToken = await storage.getGuestOrderToken();
      const orderNumber = completedOrder.data.attributes.number;
      if (guestToken) {
        router.push(`/thank-you?order=${orderNumber}&token=${guestToken}`);
      } else {
        router.push(`/thank-you?order=${orderNumber}`);
      }
    } catch (err: any) {
      console.error("Checkout error:", err);
      setProcessing(false);
      if (isDigitalRequiresAccountError(err)) {
        // The backend refused a guest order holding digital items.
        setError(DIGITAL_ACCOUNT_MESSAGE);
        router.push(loginRedirectFor("/checkout"));
        return;
      }
      setError(checkoutErrorMessage(err));
    }
  };

  if (cartLoading) {
    return (
      <Layout>
        <Loading />
      </Layout>
    );
  }

  const {
    item_count = 0,
    display_item_total,
    included_tax_total,
    display_ship_total,
    display_total,
    promo_total
  } = cartData?.data?.attributes || {};

  const shippingCost =
    selectedShippingRate?.attributes?.display_cost ||
    display_ship_total ||
    "$0.00";

  return (
    <Layout>
      <div
        className="min-h-screen py-12"
        style={{
          background:
            "linear-gradient(180deg, #0A0020 0%, #1a0040 50%, #0A0020 100%)"
        }}
      >
        <div className="section-container">
          <h1 className="neon-text-cyan mb-2 font-microtechnic text-sm md:text-base">
            Checkout
          </h1>

          {guestNeedsAccount ? (
            <div
              role="status"
              className="glass-panel mb-8 border-neon-magenta/40 px-4 py-3 font-title text-sm text-white/80"
            >
              {DIGITAL_ACCOUNT_MESSAGE}{" "}
              <Link
                href={loginRedirectFor("/checkout")}
                className="font-semibold text-neon-cyan underline transition-colors hover:text-neon-cyan/80"
              >
                Sign in or create an account
              </Link>{" "}
              and you&apos;ll come straight back here.
            </div>
          ) : (
            !user && (
              <p className="mb-8 font-title text-sm text-white/50">
                Already have an account?{" "}
                <Link
                  href="/login?redirect=/checkout"
                  className="font-semibold text-neon-cyan underline transition-colors hover:text-neon-cyan/80"
                >
                  Login
                </Link>{" "}
                to checkout faster.
              </p>
            )
          )}

          <UnavailableCartLines
            lines={unavailableLines}
            onRemove={(id) => removeLineMutation.mutate(id)}
            disabled={removeLineMutation.isLoading}
          />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
            {/* Checkout Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Contact */}
              <section className="glass-panel p-6">
                <h2 className="mb-4 font-pressstart text-[10px] text-neon-cyan">
                  Contact Information
                </h2>
                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    autoComplete="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
              </section>

              {/* Payment Method */}
              <section className="glass-panel p-6">
                <h2
                  id="payment-method-heading"
                  className="mb-4 font-pressstart text-[10px] text-neon-cyan"
                >
                  Payment Method
                </h2>
                {paymentMethods?.data?.length > 0 ? (
                  <div
                    role="radiogroup"
                    aria-labelledby="payment-method-heading"
                    className="space-y-2"
                  >
                    {paymentMethods.data.map((method: any) => (
                      <label
                        key={method.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-glass-border p-3 transition-colors hover:bg-white/5"
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.id}
                          checked={selectedPaymentMethod?.id === method.id}
                          onChange={() => setSelectedPaymentMethod(method)}
                          className="accent-neon-cyan"
                        />
                        <span className="font-title text-sm text-white">
                          {method.attributes.name}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="font-title text-sm text-white/40">
                    Loading payment methods...
                  </p>
                )}
              </section>

              {/* Card Details */}
              <section className="glass-panel p-6">
                <h2 className="mb-4 font-pressstart text-[10px] text-neon-cyan">
                  Card Details
                </h2>
                <div>
                  {/* Stripe focuses the card field when its label is clicked. */}
                  <label htmlFor="card-element" className={labelClass}>
                    Card Information *
                  </label>
                  <div className="rounded-lg border border-glass-border bg-surface-deep p-3">
                    <CardElement
                      id="card-element"
                      options={{
                        style: {
                          base: {
                            fontSize: "16px",
                            color: "#ffffff",
                            "::placeholder": { color: "rgba(255,255,255,0.3)" },
                            iconColor: "#00FFFF"
                          },
                          invalid: { color: "#FF1493" }
                        }
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* Shipping Address (not for a digital-only order) */}
              {needsDelivery && (
                <section className="glass-panel space-y-4 p-6">
                  <h2 className="font-pressstart text-[10px] text-neon-cyan">
                    Shipping Address
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="firstName" className={labelClass}>
                        First Name *
                      </label>
                      <input
                        type="text"
                        id="firstName"
                        autoComplete="shipping given-name"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="lastName" className={labelClass}>
                        Last Name *
                      </label>
                      <input
                        type="text"
                        id="lastName"
                        autoComplete="shipping family-name"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="address1" className={labelClass}>
                      Address *
                    </label>
                    <input
                      type="text"
                      id="address1"
                      autoComplete="shipping address-line1"
                      name="address1"
                      value={formData.address1}
                      onChange={handleInputChange}
                      required
                      placeholder="Street address"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="address2" className={labelClass}>
                      Apartment, suite, etc. (optional)
                    </label>
                    <input
                      type="text"
                      id="address2"
                      autoComplete="shipping address-line2"
                      name="address2"
                      value={formData.address2}
                      onChange={handleInputChange}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="city" className={labelClass}>
                        City *
                      </label>
                      <input
                        type="text"
                        id="city"
                        autoComplete="shipping address-level2"
                        name="city"
                        value={formData.city}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="state" className={labelClass}>
                        State *
                      </label>
                      <input
                        type="text"
                        id="state"
                        autoComplete="shipping address-level1"
                        name="state"
                        value={formData.state}
                        onChange={handleInputChange}
                        required
                        placeholder="CA"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="zipcode" className={labelClass}>
                        ZIP Code *
                      </label>
                      <input
                        type="text"
                        id="zipcode"
                        autoComplete="shipping postal-code"
                        name="zipcode"
                        value={formData.zipcode}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="country" className={labelClass}>
                        Country *
                      </label>
                      <select
                        id="country"
                        autoComplete="shipping country"
                        name="country"
                        value={formData.country}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      >
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      autoComplete="shipping tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                      className={inputClass}
                    />
                  </div>
                </section>
              )}

              {/* Shipping Rates */}
              {needsDelivery &&
                estimatedShipping?.data &&
                estimatedShipping.data.length > 0 && (
                  <section className="glass-panel p-6">
                    <h2
                      id="shipping-method-heading"
                      className="mb-4 font-pressstart text-[10px] text-neon-cyan"
                    >
                      Shipping Method
                    </h2>
                    <div
                      role="radiogroup"
                      aria-labelledby="shipping-method-heading"
                      className="space-y-2"
                    >
                      {estimatedShipping.data.map((rate: any) => (
                        <label
                          key={rate.attributes.shipping_method_id}
                          className="flex cursor-pointer items-center gap-2 rounded-lg border border-glass-border p-3 transition-colors hover:bg-white/5"
                        >
                          <input
                            type="radio"
                            name="shippingRate"
                            value={rate.attributes.shipping_method_id}
                            checked={
                              selectedShippingRate?.attributes
                                ?.shipping_method_id ===
                              rate.attributes.shipping_method_id
                            }
                            onChange={() => setSelectedShippingRate(rate)}
                            className="accent-neon-cyan"
                          />
                          <span className="font-title text-sm text-white">
                            {rate.attributes.name} -{" "}
                            {rate.attributes.display_cost}
                          </span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleRecalculateShipping}
                      disabled={estimateShippingMutation.isLoading}
                      className="neon-btn mt-3 !px-4 !py-2 !text-xs"
                    >
                      {estimateShippingMutation.isLoading
                        ? "Calculating..."
                        : "Recalculate Shipping"}
                    </button>
                  </section>
                )}

              {/* Billing Address */}
              <section className="glass-panel space-y-4 p-6">
                <h2 className="font-pressstart text-[10px] text-neon-cyan">
                  Billing Address
                </h2>
                {needsDelivery ? (
                  <label className="flex cursor-pointer items-center gap-2 font-title text-sm text-white">
                    <input
                      type="checkbox"
                      checked={formData.sameAsShipping}
                      onChange={handleCheckboxChange}
                      className="h-4 w-4 rounded accent-neon-cyan"
                    />
                    Same as shipping address
                  </label>
                ) : (
                  <p className="font-title text-xs text-white/50">
                    Everything in this order is a digital download, so
                    there&apos;s nothing to ship. Your card&apos;s billing
                    address is all we need.
                  </p>
                )}
                {(!needsDelivery || !formData.sameAsShipping) && (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="billFirstName" className={labelClass}>
                          First Name *
                        </label>
                        <input
                          type="text"
                          id="billFirstName"
                          autoComplete="billing given-name"
                          name="billFirstName"
                          value={formData.billFirstName}
                          onChange={handleInputChange}
                          required
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="billLastName" className={labelClass}>
                          Last Name *
                        </label>
                        <input
                          type="text"
                          id="billLastName"
                          autoComplete="billing family-name"
                          name="billLastName"
                          value={formData.billLastName}
                          onChange={handleInputChange}
                          required
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="billAddress1" className={labelClass}>
                        Address *
                      </label>
                      <input
                        type="text"
                        id="billAddress1"
                        autoComplete="billing address-line1"
                        name="billAddress1"
                        value={formData.billAddress1}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="billAddress2" className={labelClass}>
                        Apartment, suite, etc. (optional)
                      </label>
                      <input
                        type="text"
                        id="billAddress2"
                        autoComplete="billing address-line2"
                        name="billAddress2"
                        value={formData.billAddress2}
                        onChange={handleInputChange}
                        className={inputClass}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="billCity" className={labelClass}>
                          City *
                        </label>
                        <input
                          type="text"
                          id="billCity"
                          autoComplete="billing address-level2"
                          name="billCity"
                          value={formData.billCity}
                          onChange={handleInputChange}
                          required
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="billState" className={labelClass}>
                          State *
                        </label>
                        <input
                          type="text"
                          id="billState"
                          autoComplete="billing address-level1"
                          name="billState"
                          value={formData.billState}
                          onChange={handleInputChange}
                          required
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="billZipcode" className={labelClass}>
                          ZIP Code *
                        </label>
                        <input
                          type="text"
                          id="billZipcode"
                          autoComplete="billing postal-code"
                          name="billZipcode"
                          value={formData.billZipcode}
                          onChange={handleInputChange}
                          required
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="billCountry" className={labelClass}>
                          Country *
                        </label>
                        <select
                          id="billCountry"
                          autoComplete="billing country"
                          name="billCountry"
                          value={formData.billCountry}
                          onChange={handleInputChange}
                          required
                          className={inputClass}
                        >
                          <option value="US">United States</option>
                          <option value="CA">Canada</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="billPhone" className={labelClass}>
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        id="billPhone"
                        autoComplete="billing tel"
                        name="billPhone"
                        value={formData.billPhone}
                        onChange={handleInputChange}
                        required
                        className={inputClass}
                      />
                    </div>
                  </>
                )}
              </section>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="glass-panel border-neon-pink/30 px-4 py-3 font-title text-sm text-neon-pink"
                  style={{ borderColor: "rgba(255, 20, 147, 0.3)" }}
                >
                  {error}
                  {error === LINE_NOT_BUYABLE_MESSAGE && (
                    <>
                      {" "}
                      <Link href="/cart" className="underline">
                        Go to cart
                      </Link>
                    </>
                  )}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={processing || hasUnavailable}
                className="neon-btn w-full !py-4 !text-base disabled:pointer-events-none disabled:opacity-50"
              >
                {processing
                  ? "Processing..."
                  : guestNeedsAccount
                  ? "Sign in to place order"
                  : "Place Order"}
              </button>
            </form>

            {/* Order Summary */}
            <div className="lg:sticky lg:top-24">
              <div className="glass-panel p-6">
                <h2 className="mb-4 font-pressstart text-[10px] text-neon-cyan">
                  Order Summary ({item_count} items)
                </h2>

                <div>{renderCartItems()}</div>

                {/* Coupon */}
                <div className="mt-5 border-t border-glass-border pt-4">
                  <label htmlFor="coupon" className={labelClass}>
                    Coupon Code
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="coupon"
                      autoComplete="off"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Enter code"
                      className={`${inputClass} flex-1`}
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={
                        !couponCode.trim() || applyCouponMutation.isLoading
                      }
                      className="neon-btn !px-4 !py-2 !text-xs disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </div>
                  {promo_total && (
                    <div className="mt-2 flex items-center gap-2 font-title text-xs text-neon-lime">
                      Coupon applied! Discount: {promo_total}
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="border-none bg-transparent text-xs text-neon-pink underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Totals */}
                <div className="mt-5 space-y-2 border-t border-glass-border pt-4">
                  <div className="flex justify-between font-title text-sm">
                    <span className="text-white/50">Subtotal:</span>
                    <span className="font-ds-digital text-base tracking-wider text-white">
                      {display_item_total}
                    </span>
                  </div>
                  {needsDelivery && (
                    <div className="flex justify-between font-title text-sm">
                      <span className="text-white/50">Shipping:</span>
                      <span className="font-ds-digital text-base tracking-wider text-white">
                        {estimateShippingMutation.isLoading
                          ? "Calculating..."
                          : shippingCost}
                      </span>
                    </div>
                  )}
                  {promo_total && (
                    <div className="flex justify-between font-title text-sm">
                      <span className="text-white/50">Discount:</span>
                      <span className="font-ds-digital text-base tracking-wider text-neon-lime">
                        {promo_total}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-title text-sm">
                    <span className="text-white/50">Tax:</span>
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
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export const Checkout = () => {
  return (
    <Elements stripe={getStripe()}>
      <CheckoutForm />
    </Elements>
  );
};
