import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatDate } from "@/lib/utils";
import Link from "next/link";
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  Package,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

async function getStats() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayOrders, monthOrders, totalProducts, totalEmployees, allVariants, recentOrders] =
    await Promise.all([
      prisma.order.findMany({
        where: {
          createdAt: { gte: startOfDay },
          status: { in: ["COMPLETED", "PARTIAL_REFUND"] },
        },
        include: { items: true },
      }),
      prisma.order.findMany({
        where: {
          createdAt: { gte: startOfMonth },
          status: { in: ["COMPLETED", "PARTIAL_REFUND"] },
        },
        include: { items: true },
      }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.employee.count({ where: { isActive: true } }),
      prisma.productVariant.findMany({
        include: { product: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { user: { select: { name: true } } },
      }),
    ]);

  const lowStockVariants = allVariants
    .filter((v) => v.stockQty <= v.lowStockThreshold)
    .sort((a, b) => a.stockQty - b.stockQty)
    .slice(0, 10);

  const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
  const todayCost = todayOrders.reduce(
    (s, o) => s + o.items.reduce((x, i) => x + i.costPrice * i.qty, 0),
    0
  );
  const todayProfit = todayRevenue - todayCost - todayOrders.reduce((s, o) => s + o.discountAmt, 0) * 0;
  const monthRevenue = monthOrders.reduce((s, o) => s + o.total, 0);

  return {
    todayRevenue,
    todayProfit,
    todayCount: todayOrders.length,
    monthRevenue,
    monthCount: monthOrders.length,
    totalProducts,
    totalEmployees,
    lowStockVariants,
    recentOrders,
  };
}

export default async function DashboardPage() {
  const s = await getStats();

  const cards = [
    { label: "Today's Sales", value: formatMoney(s.todayRevenue), icon: DollarSign, color: "text-emerald-600" },
    { label: "Today's Profit", value: formatMoney(s.todayProfit), icon: TrendingUp, color: "text-blue-600" },
    { label: "Today's Orders", value: s.todayCount.toString(), icon: ShoppingCart, color: "text-purple-600" },
    { label: "This Month", value: formatMoney(s.monthRevenue), icon: DollarSign, color: "text-orange-600" },
    { label: "Active Products", value: s.totalProducts.toString(), icon: Package, color: "text-sky-600" },
    { label: "Employees", value: s.totalEmployees.toString(), icon: Users, color: "text-pink-600" },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your shop performance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{c.label}</span>
                <c.icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="mt-2 text-xl font-bold">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {s.lowStockVariants.length === 0 ? (
              <p className="text-sm text-muted-foreground">All stock levels healthy</p>
            ) : (
              <ul className="space-y-2">
                {s.lowStockVariants.map((v) => (
                  <li key={v.id} className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium">{v.product.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {v.sku} — {[v.size, v.color].filter(Boolean).join(" / ")}
                      </div>
                    </div>
                    <Badge variant={v.stockQty === 0 ? "destructive" : "warning"}>
                      {v.stockQty} left
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {s.recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet</p>
            ) : (
              <ul className="space-y-2">
                {s.recentOrders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between text-sm">
                    <div>
                      <Link href={`/orders/${o.id}`} className="font-medium hover:underline">
                        {o.orderNo}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {o.user.name} · {formatDate(o.createdAt)}
                      </div>
                    </div>
                    <div className="font-semibold">{formatMoney(o.total)}</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
