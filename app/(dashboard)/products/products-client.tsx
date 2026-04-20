"use client";
import { useState } from "react";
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
import { formatMoney } from "@/lib/utils";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ProductDialog } from "./product-dialog";
import { toast } from "sonner";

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
  description: string | null;
  categoryId: string;
  costPrice: number;
  sellingPrice: number;
  imageUrl: string | null;
  isActive: boolean;
  variants: Variant[];
  category: { name: string };
};
type Category = { id: string; name: string; slug: string; parentId: string | null };

export function ProductsClient({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [openNew, setOpenNew] = useState(false);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.variants.some((v) => v.sku.toLowerCase().includes(query.toLowerCase()))
  );

  async function remove(id: string) {
    if (!confirm("Deactivate this product?")) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Product deactivated");
      router.refresh();
    } else {
      const err = await res.json();
      toast.error(err.error || "Failed to delete");
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">{products.length} products</p>
        </div>
        <Button onClick={() => setOpenNew(true)}>
          <Plus className="h-4 w-4" /> Add product
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between gap-3">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or SKU..."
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
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Variants</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => {
                const stock = p.variants.reduce((s, v) => s + v.stockQty, 0);
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="font-medium">{p.name}</div>
                      {p.description && (
                        <div className="text-xs text-muted-foreground truncate max-w-xs">
                          {p.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{p.category.name}</TableCell>
                    <TableCell>{p.variants.length}</TableCell>
                    <TableCell className="text-right">{formatMoney(p.costPrice)}</TableCell>
                    <TableCell className="text-right">{formatMoney(p.sellingPrice)}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={stock === 0 ? "destructive" : stock < 10 ? "warning" : "secondary"}>
                        {stock}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.isActive ? "success" : "outline"}>
                        {p.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button variant="ghost" size="icon" onClick={() => setEditing(p)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => remove(p.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No products found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {openNew && (
        <ProductDialog
          open
          onOpenChange={setOpenNew}
          categories={categories}
          onSaved={() => router.refresh()}
        />
      )}
      {editing && (
        <ProductDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          categories={categories}
          product={editing}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
