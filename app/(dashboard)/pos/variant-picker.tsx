"use client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatMoney } from "@/lib/utils";

type Variant = {
  id: string;
  sku: string;
  size: string | null;
  color: string | null;
  stockQty: number;
  lowStockThreshold: number;
  priceOverride: number | null;
};

type Product = {
  id: string;
  name: string;
  sellingPrice: number;
  variants: Variant[];
};

export function VariantPicker({
  product,
  onPick,
  onClose,
}: {
  product: Product;
  onPick: (v: Variant) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pick a variant — {product.name}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {product.variants.map((v) => {
            const price = v.priceOverride ?? product.sellingPrice;
            const label = [v.size, v.color].filter(Boolean).join(" / ") || v.sku;
            return (
              <Button
                key={v.id}
                variant="outline"
                disabled={v.stockQty === 0}
                onClick={() => onPick(v)}
                className="h-auto flex-col py-3"
              >
                <div className="font-medium">{label}</div>
                <div className="text-xs text-muted-foreground">{formatMoney(price)}</div>
                <Badge
                  variant={v.stockQty === 0 ? "destructive" : v.stockQty < 5 ? "warning" : "secondary"}
                  className="mt-1"
                >
                  {v.stockQty} in stock
                </Badge>
              </Button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
