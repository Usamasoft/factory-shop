import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const schema = z.object({
  type: z.enum(["SALARY", "PURCHASE", "RENT", "UTILITY", "OTHER"]),
  amount: z.number().positive(),
  note: z.string().optional().nullable(),
  date: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  const where: any = {};
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to);
  }
  const expenses = await prisma.expense.findMany({
    where,
    include: { user: { select: { name: true } } },
    orderBy: { date: "desc" },
    take: 200,
  });
  return NextResponse.json(expenses);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const e = await prisma.expense.create({
    data: {
      type: parsed.data.type,
      amount: parsed.data.amount,
      note: parsed.data.note,
      date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
      userId: session.user.id,
    },
  });
  await logActivity({
    userId: session.user.id,
    action: "CREATE",
    entity: "Expense",
    entityId: e.id,
    description: `${e.type} - ${e.amount}`,
  });
  return NextResponse.json(e);
}
