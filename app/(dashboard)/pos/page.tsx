import { prisma } from "@/lib/prisma";
import { POSClient } from "./pos-client";

export const dynamic = "force-dynamic";

export default async function POSPage() {
  const [categories, products, activeOffers] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        variants: { orderBy: { sku: "asc" } },
        category: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.offer.findMany({
      where: { isActive: true, startsAt: { lte: new Date() }, endsAt: { gte: new Date() } },
      include: { products: true },
    }),
  ]);

  return <POSClient categories={categories} products={products} activeOffers={activeOffers} />;
}
