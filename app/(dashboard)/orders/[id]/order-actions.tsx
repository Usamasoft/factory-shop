"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Printer, RotateCcw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Receipt } from "@/app/(dashboard)/pos/receipt";

type Order = {
  id: string;
  orderNo: string;
  subtotal: number;
  discountAmt: number;
  total: number;
  paymentMethod: string;
  customerName: string | null;
  customerPhone: string | null;
  note: string | null;
  createdAt: Date;
  items: {
    id: string;
    productName: string;
    variantLabel: string | null;
    qty: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  user: { name: string };
};

export function OrderActions({ order, role }: { order: Order; role: string }) {
  const router = useRouter();
  const [showReceipt, setShowReceipt] = useState(false);
  const [showRefund, setShowRefund] = useState(false);

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={() => setShowReceipt(true)}>
        <Printer className="h-4 w-4" /> Receipt
      </Button>
      {role !== "CASHIER" && (
        <Button variant="outline" onClick={() => setShowRefund(true)}>
          <RotateCcw className="h-4 w-4" /> Refund
        </Button>
      )}

      {showReceipt && (
        <Dialog open onOpenChange={(o) => !o && setShowReceipt(false)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Receipt</DialogTitle>
            </DialogHeader>
            <Receipt
              order={{
                ...order,
                createdAt: order.createdAt,
                cashier: order.user.name,
              }}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowReceipt(false)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {showRefund && (
        <RefundDialog
          order={order}
          onClose={() => setShowRefund(false)}
          onDone={() => {
            setShowRefund(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function RefundDialog({
  order,
  onClose,
  onDone,
}: {
  order: Order;
  onClose: () => void;
  onDone: () => void;
}) {
  const [amount, setAmount] = useState(order.total.toString());
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState(order.paymentMethod);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const n = parseFloat(amount);
    if (!n || n <= 0 || n > order.total) {
      toast.error("Invalid amount");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        amount: n,
        reason,
        method,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.error || "Failed");
      return;
    }
    toast.success("Refund recorded (pending admin approval)");
    onDone();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Refund order {order.orderNo}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Refund amount (max {order.total})</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Method</Label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="ONLINE">Online</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit refund
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
