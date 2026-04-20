import { prisma } from "@/lib/prisma";
import { OffersClient } from "./offers-client";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const [offers, products] = await Promise.all([
    prisma.offer.findMany({
      include: { products: { include: { product: { select: { id: true, name: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return <OffersClient offers={offers} products={products} />;
}
