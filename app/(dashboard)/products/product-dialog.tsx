"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Trash2, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Variant = {
  id?: string;
  sku: string;
  size: string;
  color: string;
  stockQty: number;
  lowStockThreshold: number;
  priceOverride: string;
};

type Category = { id: string; name: string; parentId: string | null };

type Product = {
  id: string;
  name: string;
  description: string | null;
  categoryId: string;
  costPrice: number;
  sellingPrice: number;
  imageUrl: string | null;
  isActive: boolean;
  variants: {
    id: string;
    sku: string;
    size: string | null;
    color: string | null;
    stockQty: number;
    lowStockThreshold: number;
    priceOverride: number | null;
  }[];
};

export function ProductDialog({
  open,
  onOpenChange,
  categories,
  product,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  categories: Category[];
  product?: Product;
  onSaved: () => void;
}) {
  const isEdit = !!product;
  const [name, setName] = useState(product?.name || "");
  const [description, setDescription] = useState(product?.description || "");
  const [categoryId, setCategoryId] = useState(product?.categoryId || categories[0]?.id || "");
  const [costPrice, setCostPrice] = useState<string>((product?.costPrice ?? 0).toString());
  const [sellingPrice, setSellingPrice] = useState<string>((product?.sellingPrice ?? 0).toString());
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || "");
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [variants, setVariants] = useState<Variant[]>(
    product?.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size || "",
      color: v.color || "",
      stockQty: v.stockQty,
      lowStockThreshold: v.lowStockThreshold,
      priceOverride: v.priceOverride?.toString() || "",
    })) || [
      { sku: "", size: "", color: "", stockQty: 0, lowStockThreshold: 5, priceOverride: "" },
    ]
  );
  const [saving, setSaving] = useState(false);

  function addVariantRow() {
    setVariants([
      ...variants,
      { sku: "", size: "", color: "", stockQty: 0, lowStockThreshold: 5, priceOverride: "" },
    ]);
  }

  function updateVariant(idx: number, patch: Partial<Variant>) {
    setVariants(variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  }

  function removeVariant(idx: number) {
    setVariants(variants.filter((_, i) => i !== idx));
  }

  async function save() {
    if (!name.trim() || !categoryId) {
      toast.error("Name and category required");
      return;
    }
    if (variants.length === 0 || variants.some((v) => !v.sku.trim())) {
      toast.error("All variants need a SKU");
      return;
    }
    setSaving(true);
    const payload = {
      name,
      description: description || null,
      categoryId,
      costPrice: parseFloat(costPrice) || 0,
      sellingPrice: parseFloat(sellingPrice) || 0,
      imageUrl: imageUrl || null,
      isActive,
      variants: variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size || null,
        color: v.color || null,
        stockQty: Number(v.stockQty) || 0,
        lowStockThreshold: Number(v.lowStockThreshold) || 0,
        priceOverride: v.priceOverride ? parseFloat(v.priceOverride) : null,
      })),
    };
    const res = await fetch(isEdit ? `/api/products/${product!.id}` : "/api/products", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error?.formErrors?.[0] || "Failed to save");
      return;
    }
    toast.success(isEdit ? "Product updated" : "Product created");
    onSaved();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit product" : "New product"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parentId ? "— " : ""}
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Cost Price (Rs)</Label>
              <Input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Selling Price (Rs)</Label>
              <Input
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Image URL</Label>
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={isActive} onCheckedChange={setIsActive} />
            <Label>Active (visible in POS)</Label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-base">Variants</Label>
              <Button variant="outline" size="sm" onClick={addVariantRow}>
                <Plus className="h-4 w-4" /> Add variant
              </Button>
            </div>
            <div className="space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1.5fr_1fr_1fr_0.8fr_0.8fr_0.8fr_auto] gap-2 items-center"
                >
                  <Input
                    placeholder="SKU"
                    value={v.sku}
                    onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                  />
                  <Input
                    placeholder="Size"
                    value={v.size}
                    onChange={(e) => updateVariant(idx, { size: e.target.value })}
                  />
                  <Input
                    placeholder="Color"
                    value={v.color}
                    onChange={(e) => updateVariant(idx, { color: e.target.value })}
                  />
                  <Input
                    type="number"
                    placeholder="Stock"
                    value={v.stockQty}
                    onChange={(e) =>
                      updateVariant(idx, { stockQty: parseInt(e.target.value) || 0 })
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Low@"
                    value={v.lowStockThreshold}
                    onChange={(e) =>
                      updateVariant(idx, {
                        lowStockThreshold: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                  <Input
                    type="number"
                    placeholder="Price override"
                    value={v.priceOverride}
                    onChange={(e) => updateVariant(idx, { priceOverride: e.target.value })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeVariant(idx)}
                    disabled={variants.length === 1}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
