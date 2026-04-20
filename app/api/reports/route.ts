import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const from = sp.get("from") ? new Date(sp.get("from")!) : new Date(Date.now() - 30 * 86400000);
  const to = sp.get("to") ? new Date(sp.get("to")!) : new Date();
  const group = sp.get("group") || "day";

  const orders = await prisma.order.findMany({
    where: {
      createdAt: { gte: from, lte: to },
      status: { in: ["COMPLETED", "PARTIAL_REFUND"] },
    },
    include: { items: true },
  });

  const refunds = await prisma.refund.findMany({
    where: { createdAt: { gte: from, lte: to }, status: "APPROVED" },
  });

  const expenses = await prisma.expense.findMany({
    where: { date: { gte: from, lte: to } },
  });

  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const cogs = orders.reduce(
    (s, o) => s + o.items.reduce((x, i) => x + i.costPrice * i.qty, 0),
    0
  );
  const discountTotal = orders.reduce((s, o) => s + o.discountAmt, 0);
  const refundTotal = refunds.reduce((s, r) => s + r.amount, 0);
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);

  const grossProfit = revenue - cogs;
  const netProfit = grossProfit - expenseTotal - refundTotal;
  const profitPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  const bucket = (d: Date) => {
    if (group === "month") return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
    if (group === "year") return `${d.getFullYear()}`;
    return d.toISOString().slice(0, 10);
  };

  const series: Record<string, { revenue: number; profit: number; orders: number }> = {};
  for (const o of orders) {
    const key = bucket(o.createdAt);
    if (!series[key]) series[key] = { revenue: 0, profit: 0, orders: 0 };
    series[key].revenue += o.total;
    series[key].profit +=
      o.items.reduce((x, i) => x + (i.unitPrice - i.costPrice) * i.qty, 0) - o.discountAmt;
    series[key].orders += 1;
  }
  const timeline = Object.entries(series)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));

  const paymentBreakdown: Record<string, number> = {};
  for (const o of orders) {
    paymentBreakdown[o.paymentMethod] = (paymentBreakdown[o.paymentMethod] || 0) + o.total;
  }

  const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};
  for (const o of orders) {
    for (const i of o.items) {
      if (!productSales[i.productName]) {
        productSales[i.productName] = { name: i.productName, qty: 0, revenue: 0 };
      }
      productSales[i.productName].qty += i.qty;
      productSales[i.productName].revenue += i.lineTotal;
    }
  }
  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  return NextResponse.json({
    from,
    to,
    summary: {
      revenue,
      cogs,
      grossProfit,
      discountTotal,
      refundTotal,
      expenseTotal,
      netProfit,
      profitPct,
      orderCount: orders.length,
    },
    timeline,
    paymentBreakdown,
    topProducts,
    orders: orders.slice(0, 100).map((o) => ({
      id: o.id,
      orderNo: o.orderNo,
      createdAt: o.createdAt,
      total: o.total,
      paymentMethod: o.paymentMethod,
    })),
  });
}
