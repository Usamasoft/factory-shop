"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Offer = {
  id: string;
  name: string;
  discountType: string;
  discountValue: number;
  appliesToAll: boolean;
  startsAt: string | Date;
  endsAt: string | Date;
  isActive: boolean;
  products: { product: { id: string; name: string } }[];
};

export function OffersClient({
  offers,
  products,
}: {
  offers: Offer[];
  products: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function remove(id: string) {
    if (!confirm("Delete this offer?")) return;
    const res = await fetch(`/api/offers/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Offer deleted");
      router.refresh();
    }
  }

  async function toggle(id: string, current: boolean) {
    await fetch(`/api/offers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    router.refresh();
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Offers & Discounts</h1>
          <p className="text-sm text-muted-foreground">
            Seasonal sales and product discounts
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New offer
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Applies to</TableHead>
                <TableHead>Starts</TableHead>
                <TableHead>Ends</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{o.name}</TableCell>
                  <TableCell>
                    {o.discountType === "PERCENT"
                      ? `${o.discountValue}%`
                      : `Rs. ${o.discountValue}`}
                  </TableCell>
                  <TableCell>
                    {o.appliesToAll ? (
                      <Badge variant="default">All products</Badge>
                    ) : (
                      <Badge variant="outline">{o.products.length} products</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{formatDate(o.startsAt)}</TableCell>
                  <TableCell className="text-sm">{formatDate(o.endsAt)}</TableCell>
                  <TableCell>
                    <Switch
                      checked={o.isActive}
                      onCheckedChange={() => toggle(o.id, o.isActive)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => remove(o.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {offers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No offers yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {open && (
        <OfferDialog
          products={products}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function OfferDialog({
  products,
  onClose,
  onSaved,
}: {
  products: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState<string>("10");
  const [appliesToAll, setAppliesToAll] = useState(true);
  const [productIds, setProductIds] = useState<string[]>([]);
  const today = new Date().toISOString().slice(0, 10);
  const monthLater = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const [startsAt, setStartsAt] = useState(today);
  const [endsAt, setEndsAt] = useState(monthLater);
  const [loading, setLoading] = useState(false);

  async function save() {
    if (!name.trim()) {
      toast.error("Name required");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        discountType,
        discountValue: parseFloat(discountValue) || 0,
        appliesToAll,
        productIds: appliesToAll ? [] : productIds,
        startsAt,
        endsAt,
        isActive: true,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      toast.error("Failed");
      return;
    }
    toast.success("Offer created");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New offer</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              placeholder="e.g. Summer Sale 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Discount type</Label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as any)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="PERCENT">Percent (%)</option>
                <option value="FIXED">Fixed (Rs)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Value</Label>
              <Input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Starts</Label>
              <Input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Ends</Label>
              <Input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={appliesToAll} onCheckedChange={setAppliesToAll} />
            <Label>Applies to all products</Label>
          </div>
          {!appliesToAll && (
            <div className="space-y-2">
              <Label>Select products</Label>
              <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                {products.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={productIds.includes(p.id)}
                      onChange={(e) => {
                        if (e.target.checked) setProductIds([...productIds, p.id]);
                        else setProductIds(productIds.filter((id) => id !== p.id));
                      }}
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create offer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
