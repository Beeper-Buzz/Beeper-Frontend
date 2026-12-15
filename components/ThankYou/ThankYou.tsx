import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Smartphone } from "lucide-react";
import { Layout } from "../Layout";
import { useOrder } from "../../hooks";
import { useCartDigitalSlugs } from "../../hooks/useMarketplace";
import { useAuth } from "../../config/auth";
import { Button, buttonVariants } from "@components/ui";
import { cn } from "@lib/utils";
import { isFromApp, orderOpenInBeeperHref } from "@lib/fromApp";

export const ThankYou = () => {
  const router = useRouter();
  const { order: orderNumber, token: orderToken } = router.query;
  const { user } = useAuth();
  const { data: orderData, isLoading } = useOrder(
    orderNumber as string,
    orderToken as string
  );

  useEffect(() => {
    if (orderNumber) {
      console.log("Order completed:", orderNumber);
    }
  }, [orderNumber]);

  // Arrived from the app (?from=app earlier this session): offer the way back
  // into its Library. Read after mount; sessionStorage has no server value.
  const [fromApp, setFromApp] = useState(false);
  useEffect(() => setFromApp(isFromApp()), []);
  // Looks the lines' products up only for app visitors.
  const digitalSlugs = useCartDigitalSlugs(fromApp ? orderData : null);
  const openInBeeper = orderOpenInBeeperHref(orderData, digitalSlugs, fromApp);

  const order = orderData?.data;

  return (
    <Layout>
      <div className="mx-auto mt-20 max-w-[800px] px-5 py-10 text-center">
        <div aria-hidden="true" className="mb-5 text-[80px] text-green-DEFAULT">
          ✓
        </div>
        <h1 className="mb-5 font-microtechnic text-title-lg">
          Thank You for Your Order!
        </h1>
        <p className="mb-8 font-body text-body-lg text-gray-DEFAULT">
          Your order has been successfully placed and is being processed.
        </p>

        {orderNumber && (
          <div className="my-8 rounded-lg bg-muted p-5">
            <div className="mb-2 text-sm uppercase tracking-widest text-white/50">
              Order Number
            </div>
            <div className="font-mono text-2xl font-bold">{orderNumber}</div>
          </div>
        )}

        {!isLoading && order && (
          <div className="my-8 rounded-lg glass-panel p-8 text-left shadow-md">
            <h2 className="mb-4 font-title text-title-sm">Order Summary</h2>
            <p className="mb-2.5 font-body leading-relaxed text-white">
              <strong>Email:</strong> {order.attributes.email}
            </p>
            <p className="mb-2.5 font-body leading-relaxed text-white">
              <strong>Total:</strong> {order.attributes.display_total}
            </p>
            <p className="mb-2.5 font-body leading-relaxed text-white">
              <strong>Items:</strong> {order.attributes.item_count}
            </p>
          </div>
        )}

        <div className="my-8 rounded-lg glass-panel p-8 text-left shadow-md">
          <h2 className="mb-4 font-title text-title-sm">What happens next?</h2>
          <p className="mb-2.5 font-body leading-relaxed text-white">
            You&apos;ll receive an email confirmation shortly with your order
            details and tracking information.
          </p>
          <p className="mb-2.5 font-body leading-relaxed text-white">
            We&apos;ll notify you when your order ships, typically within 1-2
            business days.
          </p>
          <p className="mb-2.5 font-body leading-relaxed text-white">
            Track your shipment using the tracking number in your confirmation
            email.
          </p>
        </div>

        <div className="my-8 rounded-lg glass-panel p-8 text-left shadow-md">
          <h2 className="mb-4 font-title text-title-sm">Need Help?</h2>
          <p className="mb-2.5 font-body leading-relaxed text-white">
            If you have any questions about your order, please don&apos;t
            hesitate to contact our customer support team.
          </p>
          <p className="mb-2.5 font-body leading-relaxed text-white">
            Email:{" "}
            {process.env.NEXT_PUBLIC_COMPANY_EMAIL || "hello@instinct.is"}
          </p>
          <p className="mb-2.5 font-body leading-relaxed text-white">
            Phone: {process.env.NEXT_PUBLIC_COMPANY_PHONE || "1-800-000-0000"}
          </p>
        </div>

        <div className="mt-10 flex justify-center gap-5 max-sm:flex-col max-sm:items-stretch">
          {openInBeeper && (
            <a
              href={openInBeeper}
              className={cn(
                buttonVariants(),
                "border border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan no-underline hover:bg-neon-cyan/25"
              )}
            >
              <Smartphone aria-hidden />
              Open in Beeper
            </a>
          )}
          <Button asChild>
            <Link href="/">Continue Shopping</Link>
          </Button>
          {user ? (
            <Button variant="outline" asChild>
              <Link href="/account/orders">View Order History</Link>
            </Button>
          ) : (
            <Button variant="outline" asChild>
              <Link href={`/account/orders/${orderNumber}`}>
                View Order Details
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Layout>
  );
};
