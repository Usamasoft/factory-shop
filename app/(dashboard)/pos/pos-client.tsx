"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePOS, calcTotals, type CartItem } from "@/store/pos-store";
import { formatMoney } from "@/lib/utils";
import { PaymentDialog } from "./payment-dialog";
import { HoldDialog } from "./hold-dialog";
import { ResumeDialog } from "./resume-dialog";
import { VariantPicker } from "./variant-picker";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Pause,
  Play,
  RefreshCw,
  CreditCard,
  Percent,
  ShoppingCart,
  X,
} from "lucide-react";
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

type ProductWithVariants = {
  id: string;
  name: string;
  description: string | null;
  categoryId: string;
  costPrice: number;
  sellingPrice: number;
  imageUrl: string | null;
  variants: Variant[];
  category: { name: string; slug: string };
};

type Category = { id: string; name: string; slug: string; parentId: string | null };

type ActiveOffer = {
  id: string;
  name: string;
  discountType: string;
  discountValue: number;
  appliesToAll: boolean;
  products: { productId: string }[];
};

export function POSClient({
  categories,
  products,
  activeOffers,
}: {
  categories: Category[];
  products: ProductWithVariants[];
  activeOffers: ActiveOffer[];
}) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState<string | "all">("all");
  const [query, setQuery] = useState("");
  const [pickingProduct, setPickingProduct] = useState<ProductWithVariants | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [holdOpen, setHoldOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const {
    items,
    billDiscount,
    billDiscountType,
    customerName,
    customerPhone,
    held,
    addItem,
    updateQty,
    updateItemDiscount,
    removeItem,
    clear,
    setBillDiscount,
    setBillDiscountType,
    setCustomer,
  } = usePOS();

  const { subtotal, discountAmt, total } = calcTotals({ items, billDiscount, billDiscountType });

  const filteredProducts = useMemo(() => {
    let p = products;
    if (categoryId !== "all") p = p.filter((x) => x.categoryId === categoryId);
    if (query.trim()) {
      const q = query.toLowerCase();
      p = p.filter(
        (x) =>
          x.name.toLowerCase().includes(q) ||
          x.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    }
    return p;
  }, [products, categoryId, query]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target && (e.target as HTMLElement).tagName === "INPUT") return;
      if (e.target && (e.target as HTMLElement).tagName === "TEXTAREA") return;
      if (e.key === "F1") {
        e.preventDefault();
        clear();
        toast.info("New bill");
      } else if (e.key === "F2") {
        e.preventDefault();
        if (items.length) setHoldOpen(true);
      } else if (e.key === "F3") {
        e.preventDefault();
        if (held.length) setResumeOpen(true);
      } else if (e.key === "F5") {
        e.preventDefault();
        const val = prompt("Bill discount (number):");
        if (val !== null) setBillDiscount(parseFloat(val) || 0);
      } else if (e.key === "F8") {
        e.preventDefault();
        if (items.length) setPayOpen(true);
      } else if (e.key === "/" && !payOpen) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [items, held, clear, setBillDiscount, payOpen]);

  function addProductToCart(p: ProductWithVariants) {
    const in_stock = p.variants.filter((v) => v.stockQty > 0);
    if (in_stock.length === 0) {
      toast.error("Out of stock");
      return;
    }
    if (in_stock.length === 1) {
      addVariant(p, in_stock[0]);
    } else {
      setPickingProduct(p);
    }
  }

  function addVariant(p: ProductWithVariants, v: Variant) {
    const price = v.priceOverride ?? p.sellingPrice;
    addItem({
      variantId: v.id,
      productId: p.id,
      productName: p.name,
      variantLabel: [v.size, v.color].filter(Boolean).join(" / "),
      unitPrice: price,
      costPrice: p.costPrice,
      stockQty: v.stockQty,
    });
    toast.success(`Added ${p.name}`);
  }

  const topCategories = categories.filter((c) => !c.parentId);

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      <div className="flex-1 flex flex-col min-h-0">
        <div className="p-3 border-b bg-background flex gap-2 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchRef}
              placeholder="Search products or SKU... (press /)"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground">
            <kbd className="px-1.5 py-0.5 rounded border bg-muted">F1</kbd>New
            <kbd className="ml-2 px-1.5 py-0.5 rounded border bg-muted">F2</kbd>Hold
            <kbd className="ml-2 px-1.5 py-0.5 rounded border bg-muted">F3</kbd>Resume
            <kbd className="ml-2 px-1.5 py-0.5 rounded border bg-muted">F5</kbd>Disc
            <kbd className="ml-2 px-1.5 py-0.5 rounded border bg-muted">F8</kbd>Pay
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto p-3 border-b bg-background">
          <Button
            variant={categoryId === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setCategoryId("all")}
          >
            All
          </Button>
          {topCategories.map((c) => (
            <Button
              key={c.id}
              variant={categoryId === c.id ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryId(c.id)}
              className="whitespace-nowrap"
            >
              {c.name}
            </Button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <ShoppingCart className="h-12 w-12 mb-2 opacity-30" />
              <p>No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
              {filteredProducts.map((p) => {
                const totalStock = p.variants.reduce((s, v) => s + v.stockQty, 0);
                const hasOffer = activeOffers.some(
                  (o) => o.appliesToAll || o.products.some((op) => op.productId === p.id)
                );
                return (
                  <Card
                    key={p.id}
                    className="cursor-pointer hover:border-primary hover:shadow-md transition-all p-3 flex flex-col gap-2 relative"
                    onClick={() => addProductToCart(p)}
                  >
                    {hasOffer && (
                      <Badge variant="success" className="absolute top-2 right-2 text-[10px]">
                        OFFER
                      </Badge>
                    )}
                    <div className="aspect-square rounded-md bg-muted flex items-center justify-center overflow-hidden">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <ShoppingCart className="h-8 w-8 text-muted-foreground opacity-40" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{p.category.name}</div>
                    <div className="font-medium text-sm line-clamp-2 leading-tight">{p.name}</div>
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-sm">{formatMoney(p.sellingPrice)}</div>
                      <Badge variant={totalStock === 0 ? "destructive" : totalStock < 5 ? "warning" : "secondary"}>
                        {totalStock}
                      </Badge>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="w-full lg:w-[380px] xl:w-[420px] border-l bg-card flex flex-col min-h-0 max-h-[60vh] lg:max-h-none">
        <div className="flex items-center justify-between p-3 border-b">
          <h2 className="font-semibold flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            Cart ({items.length})
          </h2>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setResumeOpen(true)}
              disabled={held.length === 0}
              title="Resume (F3)"
            >
              <Play className="h-4 w-4" />
              {held.length > 0 && <Badge variant="secondary" className="ml-1">{held.length}</Badge>}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => clear()}
              disabled={items.length === 0}
              title="Clear (F1)"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-3 border-b space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input
              placeholder="Customer name"
              value={customerName}
              onChange={(e) => setCustomer(e.target.value, customerPhone)}
              className="h-8 text-sm"
            />
            <Input
              placeholder="Phone"
              value={customerPhone}
              onChange={(e) => setCustomer(customerName, e.target.value)}
              className="h-8 text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6 text-center">
              <ShoppingCart className="h-10 w-10 mb-2 opacity-30" />
              <p className="text-sm">Cart is empty</p>
              <p className="text-xs mt-1">Click products to add</p>
            </div>
          ) : (
            <ul className="divide-y">
              {items.map((i) => (
                <CartRow
                  key={i.variantId}
                  item={i}
                  onQty={(q) => updateQty(i.variantId, q)}
                  onDiscount={(d) => updateItemDiscount(i.variantId, d)}
                  onRemove={() => removeItem(i.variantId)}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="border-t p-3 space-y-2 bg-muted/30">
          <div className="flex items-center gap-2">
            <Percent className="h-4 w-4 text-muted-foreground" />
            <Input
              type="number"
              placeholder="Bill discount"
              value={billDiscount || ""}
              onChange={(e) => setBillDiscount(parseFloat(e.target.value) || 0)}
              className="h-8 text-sm"
            />
            <Button
              variant={billDiscountType === "FIXED" ? "default" : "outline"}
              size="sm"
              className="h-8 px-2"
              onClick={() => setBillDiscountType("FIXED")}
            >
              Rs
            </Button>
            <Button
              variant={billDiscountType === "PERCENT" ? "default" : "outline"}
              size="sm"
              className="h-8 px-2"
              onClick={() => setBillDiscountType("PERCENT")}
            >
              %
            </Button>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatMoney(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Discount</span>
            <span className="text-destructive">- {formatMoney(discountAmt)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold pt-2 border-t">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            <Button variant="outline" onClick={() => setHoldOpen(true)} disabled={items.length === 0}>
              <Pause className="h-4 w-4" />
              Hold
            </Button>
            <Button
              variant="outline"
              onClick={() => clear()}
              disabled={items.length === 0}
              className="text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </Button>
            <Button
              size="lg"
              className="col-span-3 h-14 text-lg"
              onClick={() => setPayOpen(true)}
              disabled={items.length === 0}
            >
              <CreditCard className="h-5 w-5" />
              Pay {formatMoney(total)}
            </Button>
          </div>
        </div>
      </div>

      {pickingProduct && (
        <VariantPicker
          product={pickingProduct}
          onPick={(v) => {
            addVariant(pickingProduct, v);
            setPickingProduct(null);
          }}
          onClose={() => setPickingProduct(null)}
        />
      )}

      <PaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        total={total}
        onComplete={() => {
          setPayOpen(false);
          router.refresh();
        }}
      />
      <HoldDialog open={holdOpen} onOpenChange={setHoldOpen} />
      <ResumeDialog open={resumeOpen} onOpenChange={setResumeOpen} />
    </div>
  );
}

function CartRow({
  item,
  onQty,
  onDiscount,
  onRemove,
}: {
  item: CartItem;
  onQty: (q: number) => void;
  onDiscount: (d: number) => void;
  onRemove: () => void;
}) {
  return (
    <li className="p-3 space-y-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm truncate">{item.productName}</div>
          <div className="text-xs text-muted-foreground">{item.variantLabel}</div>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onRemove}>
          <X className="h-3 w-3" />
        </Button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => onQty(item.qty - 1)}>
            <Minus className="h-3 w-3" />
          </Button>
          <Input
            type="number"
            value={item.qty}
            onChange={(e) => onQty(parseInt(e.target.value) || 0)}
            className="h-7 w-14 text-center text-sm"
          />
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => onQty(item.qty + 1)}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <div className="text-sm text-right">
          <div>{formatMoney(item.unitPrice)} × {item.qty}</div>
          <div className="font-semibold">{formatMoney(item.unitPrice * item.qty - item.discountAmt)}</div>
        </div>
      </div>
      <Input
        type="number"
        placeholder="Item discount (Rs)"
        value={item.discountAmt || ""}
        onChange={(e) => onDiscount(parseFloat(e.target.value) || 0)}
        className="h-7 text-xs"
      />
    </li>
  );
}
