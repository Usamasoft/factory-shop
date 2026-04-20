import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  phone: z.string().optional().nullable(),
  salary: z.number().nonnegative().default(0),
  joinDate: z.string().optional(),
  isActive: z.boolean().default(true),
  note: z.string().optional().nullable(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const emps = await prisma.employee.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(emps);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const e = await prisma.employee.create({
    data: {
      ...parsed.data,
      joinDate: parsed.data.joinDate ? new Date(parsed.data.joinDate) : new Date(),
    },
  });
  await logActivity({
    userId: session.user.id,
    action: "CREATE",
    entity: "Employee",
    entityId: e.id,
    description: `Added employee ${e.name}`,
  });
  return NextResponse.json(e);
}
