import { prisma } from "@/lib/prisma";
import { ExpensesClient } from "./expenses-client";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const expenses = await prisma.expense.findMany({
    include: { user: { select: { name: true } } },
    orderBy: { date: "desc" },
    take: 200,
  });
  return <ExpensesClient expenses={expenses} />;
}
