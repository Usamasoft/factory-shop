import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { RefundsClient } from "./refunds-client";

export const dynamic = "force-dynamic";

export default async function RefundsPage() {
  const session = await auth();
  const refunds = await prisma.refund.findMany({
    include: {
      order: { select: { orderNo: true, total: true, customerName: true } },
      approvedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return <RefundsClient refunds={refunds} role={session?.user?.role || "CASHIER"} />;
}
