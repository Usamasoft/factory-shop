import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderNo } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const itemSchema = z.object({
  variantId: z.string(),
  qty: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
  costPrice: z.number().nonnegative(),
  discountAmt: z.number().nonnegative().default(0),
  productName: z.string(),
  variantLabel: z.string().nullable().optional(),
});

const bodySchema = z.object({
  items: z.array(itemSchema).min(1),
  billDiscount: z.number().nonnegative().default(0),
  billDiscountType: z.enum(["FIXED", "PERCENT"]).default("FIXED"),
  paymentMethod: z.enum(["CASH", "CARD", "ONLINE"]),
  paymentReference: z.string().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  note: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const searchParams = req.nextUrl.searchParams;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const status = searchParams.get("status");
  const userId = searchParams.get("userId");
  const q = searchParams.get("q");

  const where: any = {};
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }
  if (status) where.status = status;
  if (userId) where.userId = userId;
  if (q) where.orderNo = { contains: q };

  if (session.user.role === "CASHIER") {
    where.userId = session.user.id;
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: { select: { name: true } },
      items: true,
      payments: true,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json(orders);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const variantIds = data.items.map((i) => i.variantId);
      const variants = await tx.productVariant.findMany({ where: { id: { in: variantIds } } });

      for (const item of data.items) {
        const v = variants.find((x) => x.id === item.variantId);
        if (!v) throw new Error(`Variant not found: ${item.variantId}`);
        if (v.stockQty < item.qty) {
          throw new Error(`Insufficient stock for ${item.productName} (${v.sku})`);
        }
      }

      const subtotal = data.items.reduce(
        (s, i) => s + (i.unitPrice * i.qty - i.discountAmt),
        0
      );
      const billDisc =
        data.billDiscountType === "PERCENT"
          ? (subtotal * data.billDiscount) / 100
          : data.billDiscount;
      const discountAmt = Math.max(0, Math.min(billDisc, subtotal));
      const total = Math.max(0, subtotal - discountAmt);

      const orderNo = generateOrderNo();
      const order = await tx.order.create({
        data: {
          orderNo,
          userId: session.user.id,
          subtotal,
          discountAmt,
          total,
          paymentMethod: data.paymentMethod,
          status: "COMPLETED",
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          note: data.note,
          items: {
            create: data.items.map((i) => ({
              variantId: i.variantId,
              productName: i.productName,
              variantLabel: i.variantLabel || null,
              qty: i.qty,
              unitPrice: i.unitPrice,
              costPrice: i.costPrice,
              discountAmt: i.discountAmt,
              lineTotal: i.unitPrice * i.qty - i.discountAmt,
            })),
          },
          payments: {
            create: {
              method: data.paymentMethod,
              amount: total,
              status: "PAID",
              reference: data.paymentReference,
            },
          },
        },
        include: { items: true },
      });

      for (const item of data.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQty: { decrement: item.qty } },
        });
        await tx.stockLog.create({
          data: {
            variantId: item.variantId,
            changeQty: -item.qty,
            type: "SALE",
            note: `Sale ${orderNo}`,
            userId: session.user.id,
          },
        });
      }

      return order;
    });

    await logActivity({
      userId: session.user.id,
      action: "SALE",
      entity: "Order",
      entityId: result.id,
      description: `Order ${result.orderNo} — ${result.total}`,
    });

    return NextResponse.json({
      id: result.id,
      orderNo: result.orderNo,
      subtotal: result.subtotal,
      discountAmt: result.discountAmt,
      total: result.total,
      paymentMethod: result.paymentMethod,
      customerName: result.customerName,
      customerPhone: result.customerPhone,
      note: result.note,
      createdAt: result.createdAt,
      cashier: session.user.name,
      items: result.items.map((i) => ({
        productName: i.productName,
        variantLabel: i.variantLabel,
        qty: i.qty,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Order failed" }, { status: 400 });
  }
}
