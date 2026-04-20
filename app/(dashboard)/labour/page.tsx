import { prisma } from "@/lib/prisma";
import { LabourClient } from "./labour-client";

export const dynamic = "force-dynamic";

export default async function LabourPage() {
  const employees = await prisma.employee.findMany({ orderBy: { isActive: "desc" } });
  return <LabourClient employees={employees} />;
}
