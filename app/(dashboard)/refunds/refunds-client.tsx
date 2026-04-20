"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/utils";
import { Check, X, Eye } from "lucide-react";
import { toast } from "sonner";

type Refund = {
  id: string;
  amount: number;
  method: string;
  status: string;
  reason: string | null;
  createdAt: string | Date;
  order: { orderNo: string; total: number; customerName: string | null };
  approvedBy: { name: string } | null;
};

export function RefundsClient({ refunds, role }: { refunds: Refund[]; role: string }) {
  const router = useRouter();

  async function act(id: string, action: "APPROVE" | "REJECT") {
    if (!confirm(`${action} this refund?`)) return;
    const res = await fetch(`/api/refunds/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      toast.success(`Refund ${action.toLowerCase()}ed`);
      router.refresh();
    } else {
      toast.error("Failed");
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Refunds</h1>
        <p className="text-sm text-muted-foreground">
          {refunds.length} refund records
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Approved By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {refunds.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">{formatDate(r.createdAt)}</TableCell>
                  <TableCell className="font-mono text-sm">{r.order.orderNo}</TableCell>
                  <TableCell>{r.order.customerName || "-"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                    {r.reason || "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.method}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatMoney(r.amount)}</TableCell>
                  <TableCell>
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
                  </TableCell>
                  <TableCell className="text-sm">{r.approvedBy?.name || "-"}</TableCell>
                  <TableCell className="text-right space-x-1">
                    {role === "ADMIN" && r.status === "PENDING" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => act(r.id, "APPROVE")}>
                          <Check className="h-3 w-3 text-emerald-600" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => act(r.id, "REJECT")}>
                          <X className="h-3 w-3 text-destructive" /> Reject
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {refunds.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No refunds yet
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
