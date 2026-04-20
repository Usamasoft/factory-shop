import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const e = await prisma.employee.update({
    where: { id },
    data: {
      name: body.name,
      role: body.role,
      phone: body.phone,
      salary: body.salary,
      isActive: body.isActive,
      note: body.note,
    },
  });
  return NextResponse.json(e);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  await prisma.employee.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
