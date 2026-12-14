import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Package,
  Palette,
  CreditCard,
  User,
  MapPin,
  Heart,
  Library,
  Sparkles,
  BadgePercent,
  Star
} from "lucide-react";
import { cn } from "@lib/utils";
import { REVIEWS_ENABLED } from "@lib/reviews";
import { Layout } from "../../components/Layout";

const navItems = [
  { label: "Order History", href: "/account/orders", icon: Package },
  ...(REVIEWS_ENABLED
    ? [{ label: "Reviews", href: "/account/reviews", icon: Star }]
    : []),
  { label: "Addresses", href: "/account/addresses", icon: MapPin },
  { label: "Payment Methods", href: "/account/payment", icon: CreditCard },
  { label: "Favorites", href: "/account/favorites", icon: Heart },
  { label: "Library", href: "/account/library", icon: Library },
  { label: "Creator", href: "/account/creator", icon: Sparkles },
  { label: "Affiliate", href: "/account/affiliate", icon: BadgePercent },
  { label: "My Style", href: "/account/mystyle", icon: Palette },
  { label: "Profile", href: "/account/profile", icon: User },
  { label: "Account Details", href: "/account", icon: User }
];

const AccountPageLayout = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();

  return (
    <Layout>
      <div className="section-container min-h-[calc(100vh-400px)] py-10">
        <h1 className="neon-text-magenta mb-8 font-microtechnic text-2xl sm:text-3xl">
          Account
        </h1>

        <div className="flex flex-col gap-8 md:flex-row">
          {/* Sidebar */}
          <aside className="w-full shrink-0 md:w-56">
            <nav
              aria-label="Account"
              className="glass-panel flex flex-row gap-1 overflow-x-auto p-2 md:flex-col md:overflow-x-visible"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = router.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 whitespace-nowrap rounded-lg border-none px-4 py-2.5 text-left font-body text-sm transition-all",
                      "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60",
                      isActive
                        ? "bg-neon-cyan/10 font-semibold text-neon-cyan"
                        : "bg-transparent text-white/60 hover:bg-white/[0.05] hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Content (Layout already provides the page's <main>) */}
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </Layout>
  );
};
export default AccountPageLayout;
