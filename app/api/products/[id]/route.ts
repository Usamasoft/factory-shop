import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const variantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1),
  size: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  stockQty: z.number().int().nonnegative(),
  lowStockThreshold: z.number().int().nonnegative(),
  priceOverride: z.number().nullable().optional(),
});

const productSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  categoryId: z.string(),
  costPrice: z.number().nonnegative(),
  sellingPrice: z.number().nonnegative(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean(),
  variants: z.array(variantSchema),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "STAFF"].includes(session.user.role || ""))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { variants, ...rest } = parsed.data;

  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: rest });

    const existing = await tx.productVariant.findMany({ where: { productId: id } });
    const incomingIds = variants.filter((v) => v.id).map((v) => v.id!);
    const toDelete = existing.filter((e) => !incomingIds.includes(e.id));
    for (const d of toDelete) {
      await tx.productVariant.delete({ where: { id: d.id } });
    }
    for (const v of variants) {
      if (v.id) {
        await tx.productVariant.update({
          where: { id: v.id },
          data: {
            sku: v.sku,
            size: v.size || null,
            color: v.color || null,
            stockQty: v.stockQty,
            lowStockThreshold: v.lowStockThreshold,
            priceOverride: v.priceOverride ?? null,
          },
        });
      } else {
        await tx.productVariant.create({
          data: {
            productId: id,
            sku: v.sku,
            size: v.size || null,
            color: v.color || null,
            stockQty: v.stockQty,
            lowStockThreshold: v.lowStockThreshold,
            priceOverride: v.priceOverride ?? null,
          },
        });
      }
    }
  });

  await logActivity({
    userId: session.user.id,
    action: "UPDATE",
    entity: "Product",
    entityId: id,
    description: `Updated product ${rest.name}`,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  // Soft delete — mark inactive (keep history)
  await prisma.product.update({ where: { id }, data: { isActive: false } });
  await logActivity({
    userId: session.user.id,
    action: "DELETE",
    entity: "Product",
    entityId: id,
    description: `Deactivated product`,
  });
  return NextResponse.json({ ok: true });
}
