import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const schema = z.object({
  orderId: z.string(),
  amount: z.number().positive(),
  reason: z.string().optional(),
  method: z.enum(["CASH", "CARD", "ONLINE"]),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const refunds = await prisma.refund.findMany({
    include: {
      order: { select: { orderNo: true, total: true, customerName: true } },
      approvedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json(refunds);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "STAFF"].includes(session.user.role || ""))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    include: { refunds: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const totalRefunded = order.refunds
    .filter((r) => r.status === "APPROVED")
    .reduce((s, r) => s + r.amount, 0);
  if (totalRefunded + parsed.data.amount > order.total) {
    return NextResponse.json({ error: "Exceeds order total" }, { status: 400 });
  }

  const refund = await prisma.refund.create({
    data: {
      orderId: parsed.data.orderId,
      amount: parsed.data.amount,
      reason: parsed.data.reason,
      method: parsed.data.method,
      status: session.user.role === "ADMIN" ? "APPROVED" : "PENDING",
      approvedById: session.user.role === "ADMIN" ? session.user.id : null,
    },
  });

  if (refund.status === "APPROVED") {
    const totalApproved = (
      await prisma.refund.findMany({
        where: { orderId: refund.orderId, status: "APPROVED" },
      })
    ).reduce((s, r) => s + r.amount, 0);
    const newStatus = totalApproved >= order.total ? "REFUNDED" : "PARTIAL_REFUND";
    await prisma.order.update({
      where: { id: refund.orderId },
      data: { status: newStatus },
    });
  }

  await logActivity({
    userId: session.user.id,
    action: "REFUND",
    entity: "Refund",
    entityId: refund.id,
    description: `Refund ${refund.amount} on order ${order.orderNo} (${refund.status})`,
  });

  return NextResponse.json(refund);
}
