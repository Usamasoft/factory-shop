"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { usePOS, calcTotals } from "@/store/pos-store";
import { formatMoney } from "@/lib/utils";
import { Banknote, CreditCard, Smartphone, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Receipt } from "./receipt";

type Method = "CASH" | "CARD" | "ONLINE";

export function PaymentDialog({
  open,
  onOpenChange,
  total,
  onComplete,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  total: number;
  onComplete: () => void;
}) {
  const {
    items,
    billDiscount,
    billDiscountType,
    customerName,
    customerPhone,
    note,
    setNote,
    clear,
  } = usePOS();
  const [method, setMethod] = useState<Method>("CASH");
  const [cashGiven, setCashGiven] = useState<string>("");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState<any>(null);

  const cashGivenNum = parseFloat(cashGiven) || 0;
  const change = method === "CASH" ? Math.max(0, cashGivenNum - total) : 0;
  const t = calcTotals({ items, billDiscount, billDiscountType });

  async function complete() {
    if (items.length === 0) return;
    if (method === "CASH" && cashGivenNum > 0 && cashGivenNum < total) {
      toast.error("Insufficient cash");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            variantId: i.variantId,
            qty: i.qty,
            unitPrice: i.unitPrice,
            costPrice: i.costPrice,
            discountAmt: i.discountAmt,
            productName: i.productName,
            variantLabel: i.variantLabel,
          })),
          billDiscount,
          billDiscountType,
          paymentMethod: method,
          paymentReference: reference,
          customerName,
          customerPhone,
          note,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Order failed");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setCompleted({ ...data, change, cashGiven: cashGivenNum });
      toast.success(`Order ${data.orderNo} completed`);
    } catch (e) {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  function finishAndClear() {
    clear();
    setCompleted(null);
    setCashGiven("");
    setReference("");
    onOpenChange(false);
    onComplete();
  }

  function printReceipt() {
    window.print();
  }

  if (completed) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && finishAndClear()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Order completed</DialogTitle>
          </DialogHeader>
          <Receipt order={completed} />
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={printReceipt}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button onClick={finishAndClear}>New bill</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-muted p-4 text-center">
            <div className="text-xs text-muted-foreground">Total to pay</div>
            <div className="text-3xl font-bold">{formatMoney(total)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Subtotal {formatMoney(t.subtotal)} · Discount {formatMoney(t.discountAmt)}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Button
              variant={method === "CASH" ? "default" : "outline"}
              onClick={() => setMethod("CASH")}
              className="h-16 flex-col"
            >
              <Banknote className="h-5 w-5" />
              Cash
            </Button>
            <Button
              variant={method === "CARD" ? "default" : "outline"}
              onClick={() => setMethod("CARD")}
              className="h-16 flex-col"
            >
              <CreditCard className="h-5 w-5" />
              Card
            </Button>
            <Button
              variant={method === "ONLINE" ? "default" : "outline"}
              onClick={() => setMethod("ONLINE")}
              className="h-16 flex-col"
            >
              <Smartphone className="h-5 w-5" />
              Online
            </Button>
          </div>

          {method === "CASH" && (
            <div className="space-y-2">
              <Label>Cash received</Label>
              <Input
                type="number"
                value={cashGiven}
                onChange={(e) => setCashGiven(e.target.value)}
                placeholder="Enter amount"
                className="text-lg h-12"
                autoFocus
              />
              {cashGivenNum >= total && (
                <div className="rounded-md bg-emerald-500/10 p-3 text-center">
                  <div className="text-xs text-muted-foreground">Change</div>
                  <div className="text-xl font-bold text-emerald-600">{formatMoney(change)}</div>
                </div>
              )}
            </div>
          )}

          {method !== "CASH" && (
            <div className="space-y-2">
              <Label>Reference / transaction ID (optional)</Label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          )}

          <div className="space-y-2">
            <Label>Note (optional)</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={complete} disabled={loading} size="lg">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Complete Sale
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
