import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { OrdersClient } from "./orders-client";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await auth();
  const where = session?.user?.role === "CASHIER" ? { userId: session.user.id } : {};
  const orders = await prisma.order.findMany({
    where,
    include: {
      user: { select: { name: true } },
      items: true,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return <OrdersClient orders={orders} />;
}
