"use client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePOS, calcTotals } from "@/store/pos-store";
import { formatMoney, formatDate } from "@/lib/utils";
import { Trash2, Play } from "lucide-react";

export function ResumeDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const held = usePOS((s) => s.held);
  const resume = usePOS((s) => s.resume);
  const drop = usePOS((s) => s.dropHeld);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Held orders ({held.length})</DialogTitle>
        </DialogHeader>
        {held.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground">No held orders</div>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {held.map((h) => {
              const t = calcTotals({
                items: h.items,
                billDiscount: h.billDiscount,
                billDiscountType: h.billDiscountType,
              });
              return (
                <div
                  key={h.id}
                  className="border rounded-md p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{h.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {h.items.length} items · {formatMoney(t.total)} · {formatDate(new Date(h.createdAt))}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      drop(h.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      resume(h.id);
                      onOpenChange(false);
                    }}
                  >
                    <Play className="h-4 w-4" /> Resume
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
