import { prisma } from "@/lib/prisma";
import { InventoryClient } from "./inventory-client";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const [variants, recentLogs] = await Promise.all([
    prisma.productVariant.findMany({
      include: { product: { include: { category: true } } },
      orderBy: { stockQty: "asc" },
    }),
    prisma.stockLog.findMany({
      include: {
        variant: { include: { product: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  return <InventoryClient variants={variants} recentLogs={recentLogs} />;
}
