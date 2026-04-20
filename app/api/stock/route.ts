import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const schema = z.object({
  variantId: z.string(),
  changeQty: z.number().int(),
  type: z.enum(["IN", "OUT", "ADJUSTMENT"]),
  note: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const variantId = req.nextUrl.searchParams.get("variantId");
  const logs = await prisma.stockLog.findMany({
    where: variantId ? { variantId } : undefined,
    include: {
      variant: { include: { product: true } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "STAFF"].includes(session.user.role || ""))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { variantId, changeQty, type, note } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const v = await tx.productVariant.findUnique({ where: { id: variantId } });
    if (!v) throw new Error("Variant not found");
    const delta = type === "OUT" ? -Math.abs(changeQty) : type === "IN" ? Math.abs(changeQty) : changeQty;
    const newQty = v.stockQty + delta;
    if (newQty < 0) throw new Error("Stock cannot go negative");
    await tx.productVariant.update({
      where: { id: variantId },
      data: { stockQty: newQty },
    });
    const log = await tx.stockLog.create({
      data: {
        variantId,
        changeQty: delta,
        type,
        note,
        userId: session.user.id,
      },
    });
    return log;
  }).catch((e) => ({ error: e.message }));

  if ("error" in result) return NextResponse.json(result, { status: 400 });

  await logActivity({
    userId: session.user.id,
    action: type,
    entity: "Stock",
    entityId: variantId,
    description: note || `Stock ${type}`,
  });

  return NextResponse.json(result);
}
