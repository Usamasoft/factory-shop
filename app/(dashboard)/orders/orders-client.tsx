"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/utils";
import { Eye, Search } from "lucide-react";

type Order = {
  id: string;
  orderNo: string;
  total: number;
  subtotal: number;
  discountAmt: number;
  paymentMethod: string;
  status: string;
  customerName: string | null;
  customerPhone: string | null;
  createdAt: string | Date;
  user: { name: string };
  items: { id: string }[];
};

const statusColors: Record<string, "default" | "success" | "destructive" | "warning" | "secondary"> = {
  COMPLETED: "success",
  HELD: "warning",
  CANCELLED: "destructive",
  REFUNDED: "destructive",
  PARTIAL_REFUND: "warning",
};

export function OrdersClient({ orders }: { orders: Order[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("ALL");

  const filtered = orders.filter(
    (o) =>
      (status === "ALL" || o.status === status) &&
      (o.orderNo.toLowerCase().includes(query.toLowerCase()) ||
        (o.customerName || "").toLowerCase().includes(query.toLowerCase()) ||
        (o.customerPhone || "").includes(query))
  );

  const totalSales = filtered
    .filter((o) => o.status === "COMPLETED" || o.status === "PARTIAL_REFUND")
    .reduce((s, o) => s + o.total, 0);

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
          <p className="text-sm text-muted-foreground">
            {filtered.length} orders · {formatMoney(totalSales)} in sales
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-3 flex-wrap">
            <div className="relative max-w-sm flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by order no, customer..."
                className="pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-1">
              {["ALL", "COMPLETED", "REFUNDED", "PARTIAL_REFUND", "CANCELLED"].map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={status === s ? "default" : "outline"}
                  onClick={() => setStatus(s)}
                >
                  {s === "ALL" ? "All" : s.replace("_", " ")}
                </Button>
              ))}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order No.</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Cashier</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-sm">{o.orderNo}</TableCell>
                  <TableCell className="text-sm">{formatDate(o.createdAt)}</TableCell>
                  <TableCell className="text-sm">{o.user.name}</TableCell>
                  <TableCell className="text-sm">
                    {o.customerName || "-"}
                    {o.customerPhone && (
                      <div className="text-xs text-muted-foreground">{o.customerPhone}</div>
                    )}
                  </TableCell>
                  <TableCell>{o.items.length}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{o.paymentMethod}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusColors[o.status] || "secondary"}>
                      {o.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatMoney(o.total)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/orders/${o.id}`}>
                      <Button variant="ghost" size="icon">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No orders found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
