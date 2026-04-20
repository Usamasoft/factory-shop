"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Receipt,
  RotateCcw,
  Tag,
  Users,
  BarChart3,
  Settings,
  Store,
  History,
  Wallet,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["ADMIN", "STAFF", "CASHIER"] },
  { href: "/pos", label: "POS / Billing", icon: ShoppingCart, roles: ["ADMIN", "STAFF", "CASHIER"] },
  { href: "/products", label: "Products", icon: Package, roles: ["ADMIN", "STAFF"] },
  { href: "/inventory", label: "Inventory", icon: Boxes, roles: ["ADMIN", "STAFF"] },
  { href: "/orders", label: "Orders", icon: Receipt, roles: ["ADMIN", "STAFF", "CASHIER"] },
  { href: "/refunds", label: "Refunds", icon: RotateCcw, roles: ["ADMIN", "STAFF"] },
  { href: "/offers", label: "Offers", icon: Tag, roles: ["ADMIN", "STAFF"] },
  { href: "/labour", label: "Labour", icon: Users, roles: ["ADMIN"] },
  { href: "/expenses", label: "Expenses", icon: Wallet, roles: ["ADMIN"] },
  { href: "/reports", label: "Reports", icon: BarChart3, roles: ["ADMIN"] },
  { href: "/activity", label: "Activity Log", icon: History, roles: ["ADMIN"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["ADMIN"] },
];

export function Sidebar({ role }: { role: string }) {
  const pathname = usePathname();
  const shopName = process.env.NEXT_PUBLIC_SHOP_NAME || "A Factory Shop";

  return (
    <aside className="hidden md:flex md:w-60 md:flex-col border-r bg-card">
      <div className="flex h-16 items-center gap-2 border-b px-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
          <Store className="h-5 w-5 text-primary" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold leading-tight">{shopName}</span>
          <span className="text-xs text-muted-foreground">POS System</span>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {navItems
          .filter((i) => i.roles.includes(role))
          .map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
      </nav>
    </aside>
  );
}
