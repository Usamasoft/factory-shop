import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const variantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1),
  size: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  stockQty: z.number().int().nonnegative().default(0),
  lowStockThreshold: z.number().int().nonnegative().default(5),
  priceOverride: z.number().nullable().optional(),
});

const productSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  categoryId: z.string(),
  costPrice: z.number().nonnegative(),
  sellingPrice: z.number().nonnegative(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  variants: z.array(variantSchema).default([]),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const products = await prisma.product.findMany({
    include: { variants: true, category: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "STAFF"].includes(session.user.role || ""))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { variants, ...rest } = parsed.data;
  const product = await prisma.product.create({
    data: {
      ...rest,
      variants: {
        create: variants.map((v) => ({
          sku: v.sku,
          size: v.size || null,
          color: v.color || null,
          stockQty: v.stockQty,
          lowStockThreshold: v.lowStockThreshold,
          priceOverride: v.priceOverride ?? null,
        })),
      },
    },
    include: { variants: true },
  });

  await logActivity({
    userId: session.user.id,
    action: "CREATE",
    entity: "Product",
    entityId: product.id,
    description: `Created product ${product.name}`,
  });

  return NextResponse.json(product);
}
