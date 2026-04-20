import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.number().positive(),
  appliesToAll: z.boolean().default(false),
  startsAt: z.string(),
  endsAt: z.string(),
  isActive: z.boolean().default(true),
  productIds: z.array(z.string()).default([]),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const offers = await prisma.offer.findMany({
    include: { products: { include: { product: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(offers);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "STAFF"].includes(session.user.role || ""))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const offer = await prisma.offer.create({
    data: {
      name: parsed.data.name,
      discountType: parsed.data.discountType,
      discountValue: parsed.data.discountValue,
      appliesToAll: parsed.data.appliesToAll,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
      isActive: parsed.data.isActive,
      products: parsed.data.appliesToAll
        ? undefined
        : {
            create: parsed.data.productIds.map((pid) => ({ productId: pid })),
          },
    },
  });

  await logActivity({
    userId: session.user.id,
    action: "CREATE",
    entity: "Offer",
    entityId: offer.id,
    description: `Created offer ${offer.name}`,
  });

  return NextResponse.json(offer);
}
