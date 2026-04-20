"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney, formatDate } from "@/lib/utils";
import { ArrowDown, ArrowUp, PackagePlus, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Variant = {
  id: string;
  sku: string;
  size: string | null;
  color: string | null;
  stockQty: number;
  lowStockThreshold: number;
  product: {
    id: string;
    name: string;
    costPrice: number;
    sellingPrice: number;
    category: { name: string };
  };
};

type Log = {
  id: string;
  changeQty: number;
  type: string;
  note: string | null;
  createdAt: string | Date;
  variant: { sku: string; product: { name: string } };
  user: { name: string } | null;
};

export function InventoryClient({
  variants,
  recentLogs,
}: {
  variants: Variant[];
  recentLogs: Log[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [adjust, setAdjust] = useState<{
    variant: Variant;
    type: "IN" | "OUT" | "ADJUSTMENT";
  } | null>(null);

  const filtered = variants.filter(
    (v) =>
      v.product.name.toLowerCase().includes(query.toLowerCase()) ||
      v.sku.toLowerCase().includes(query.toLowerCase())
  );

  const { totalValue, lowCount, outCount } = useMemo(() => {
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const v of variants) {
      totalValue += v.stockQty * v.product.costPrice;
      if (v.stockQty === 0) outCount++;
      else if (v.stockQty <= v.lowStockThreshold) lowCount++;
    }
    return { totalValue, lowCount, outCount };
  }, [variants]);

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
        <p className="text-sm text-muted-foreground">
          Real-time stock levels and history
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Total Stock Items</div>
          <div className="text-xl font-bold">{variants.reduce((s, v) => s + v.stockQty, 0)}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Inventory Value (cost)</div>
          <div className="text-xl font-bold">{formatMoney(totalValue)}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Low Stock</div>
          <div className="text-xl font-bold text-amber-600">{lowCount}</div>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="text-xs text-muted-foreground">Out of Stock</div>
          <div className="text-xl font-bold text-destructive">{outCount}</div>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Stock Levels</TabsTrigger>
          <TabsTrigger value="logs">Stock Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-3">
                <div className="relative max-w-sm flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search product or SKU..."
                    className="pl-9"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Variant</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Low@</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-medium">{v.product.name}</TableCell>
                      <TableCell className="font-mono text-xs">{v.sku}</TableCell>
                      <TableCell>{[v.size, v.color].filter(Boolean).join(" / ") || "-"}</TableCell>
                      <TableCell>{v.product.category.name}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={
                            v.stockQty === 0
                              ? "destructive"
                              : v.stockQty <= v.lowStockThreshold
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {v.stockQty}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-sm">
                        {v.lowStockThreshold}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        {formatMoney(v.stockQty * v.product.costPrice)}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setAdjust({ variant: v, type: "IN" })}
                        >
                          <ArrowUp className="h-3 w-3 text-emerald-600" /> In
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setAdjust({ variant: v, type: "OUT" })}
                        >
                          <ArrowDown className="h-3 w-3 text-destructive" /> Out
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setAdjust({ variant: v, type: "ADJUSTMENT" })}
                        >
                          <PackagePlus className="h-3 w-3" /> Adj
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Product / SKU</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentLogs.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-xs">{formatDate(l.createdAt)}</TableCell>
                      <TableCell>
                        <div className="font-medium">{l.variant.product.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{l.variant.sku}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{l.type}</Badge>
                      </TableCell>
                      <TableCell
                        className={`text-right font-semibold ${l.changeQty > 0 ? "text-emerald-600" : "text-destructive"}`}
                      >
                        {l.changeQty > 0 ? "+" : ""}
                        {l.changeQty}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{l.note || "-"}</TableCell>
                      <TableCell className="text-sm">{l.user?.name || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {adjust && (
        <StockAdjustDialog
          variant={adjust.variant}
          type={adjust.type}
          onClose={() => setAdjust(null)}
          onSaved={() => {
            setAdjust(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function StockAdjustDialog({
  variant,
  type,
  onClose,
  onSaved,
}: {
  variant: Variant;
  type: "IN" | "OUT" | "ADJUSTMENT";
  onClose: () => void;
  onSaved: () => void;
}) {
  const [qty, setQty] = useState<string>("1");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function save() {
    const n = parseInt(qty);
    if (!n || (type !== "ADJUSTMENT" && n <= 0)) {
      toast.error("Enter a valid quantity");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantId: variant.id,
        changeQty: n,
        type,
        note,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.error || "Failed");
      return;
    }
    toast.success("Stock updated");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Stock {type} — {variant.product.name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground">
            SKU: <span className="font-mono">{variant.sku}</span> · Current stock:{" "}
            <span className="font-semibold">{variant.stockQty}</span>
          </div>
          <div className="space-y-2">
            <Label>
              {type === "ADJUSTMENT"
                ? "Change quantity (negative to decrease)"
                : "Quantity"}
            </Label>
            <Input
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label>Note (optional)</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
