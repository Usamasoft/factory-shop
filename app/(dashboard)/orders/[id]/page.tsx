import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney, formatDate } from "@/lib/utils";
import { ArrowLeft, Printer, RotateCcw } from "lucide-react";
import { OrderActions } from "./order-actions";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) return notFound();
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      items: true,
      payments: true,
      refunds: { include: { approvedBy: { select: { name: true } } } },
    },
  });
  if (!order) return notFound();

  if (session.user.role === "CASHIER" && order.userId !== session.user.id) {
    return notFound();
  }

  const profit =
    order.items.reduce((s, i) => s + (i.unitPrice - i.costPrice) * i.qty, 0) -
    order.discountAmt;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link href="/orders">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" /> Back to orders
          </Button>
        </Link>
        <OrderActions order={order} role={session.user.role || "CASHIER"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>{order.orderNo}</span>
              <Badge
                variant={
                  order.status === "COMPLETED"
                    ? "success"
                    : order.status === "REFUNDED"
                      ? "destructive"
                      : "warning"
                }
              >
                {order.status.replace("_", " ")}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Variant</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Disc</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.productName}</TableCell>
                    <TableCell>{i.variantLabel || "-"}</TableCell>
                    <TableCell className="text-right">{i.qty}</TableCell>
                    <TableCell className="text-right">{formatMoney(i.unitPrice)}</TableCell>
                    <TableCell className="text-right">{formatMoney(i.discountAmt)}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatMoney(i.lineTotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-4 space-y-1 max-w-sm ml-auto">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatMoney(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span>- {formatMoney(order.discountAmt)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg border-t pt-2">
                <span>Total</span>
                <span>{formatMoney(order.total)}</span>
              </div>
              {session.user.role === "ADMIN" && (
                <div className="flex justify-between text-sm text-emerald-600 font-semibold">
                  <span>Profit</span>
                  <span>{formatMoney(profit)}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <div className="text-muted-foreground text-xs">Date</div>
              <div>{formatDate(order.createdAt)}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">Cashier</div>
              <div>{order.user.name}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">Payment</div>
              <Badge variant="outline">{order.paymentMethod}</Badge>
            </div>
            {order.customerName && (
              <div>
                <div className="text-muted-foreground text-xs">Customer</div>
                <div>{order.customerName}</div>
                {order.customerPhone && (
                  <div className="text-xs text-muted-foreground">{order.customerPhone}</div>
                )}
              </div>
            )}
            {order.note && (
              <div>
                <div className="text-muted-foreground text-xs">Note</div>
                <div>{order.note}</div>
              </div>
            )}
            {order.refunds.length > 0 && (
              <div className="border-t pt-3">
                <div className="text-muted-foreground text-xs mb-2">Refunds</div>
                <ul className="space-y-2">
                  {order.refunds.map((r) => (
                    <li key={r.id} className="text-sm border rounded-md p-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{formatMoney(r.amount)}</span>
                        <Badge
                          variant={
                            r.status === "APPROVED"
                              ? "success"
                              : r.status === "REJECTED"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {r.status}
                        </Badge>
                      </div>
                      {r.reason && (
                        <div className="text-xs text-muted-foreground mt-1">{r.reason}</div>
                      )}
                      {r.approvedBy && (
                        <div className="text-xs text-muted-foreground">
                          by {r.approvedBy.name}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
