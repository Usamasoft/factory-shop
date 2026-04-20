import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  note: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const refund = await prisma.refund.findUnique({ where: { id }, include: { order: true } });
  if (!refund) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (refund.status !== "PENDING") return NextResponse.json({ error: "Already processed" }, { status: 400 });

  if (parsed.data.action === "APPROVE") {
    await prisma.refund.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedById: session.user.id,
        note: parsed.data.note,
      },
    });
    const allApproved = await prisma.refund.findMany({
      where: { orderId: refund.orderId, status: "APPROVED" },
    });
    const totalApproved = allApproved.reduce((s, r) => s + r.amount, 0);
    const newStatus = totalApproved >= refund.order.total ? "REFUNDED" : "PARTIAL_REFUND";
    await prisma.order.update({
      where: { id: refund.orderId },
      data: { status: newStatus },
    });
  } else {
    await prisma.refund.update({
      where: { id },
      data: {
        status: "REJECTED",
        approvedById: session.user.id,
        note: parsed.data.note,
      },
    });
  }

  await logActivity({
    userId: session.user.id,
    action: parsed.data.action === "APPROVE" ? "APPROVE_REFUND" : "REJECT_REFUND",
    entity: "Refund",
    entityId: id,
    description: parsed.data.note,
  });

  return NextResponse.json({ ok: true });
}
