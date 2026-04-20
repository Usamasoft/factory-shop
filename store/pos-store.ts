"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  variantId: string;
  productId: string;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  costPrice: number;
  qty: number;
  discountAmt: number;
  stockQty: number;
};

export type HeldOrder = {
  id: string;
  createdAt: number;
  label: string;
  items: CartItem[];
  billDiscount: number;
  billDiscountType: "FIXED" | "PERCENT";
  customerName?: string;
  customerPhone?: string;
  note?: string;
};

type POSState = {
  items: CartItem[];
  billDiscount: number;
  billDiscountType: "FIXED" | "PERCENT";
  customerName: string;
  customerPhone: string;
  note: string;
  held: HeldOrder[];

  addItem: (item: Omit<CartItem, "qty" | "discountAmt"> & { qty?: number }) => void;
  updateQty: (variantId: string, qty: number) => void;
  updateItemDiscount: (variantId: string, discount: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  setBillDiscount: (v: number) => void;
  setBillDiscountType: (t: "FIXED" | "PERCENT") => void;
  setCustomer: (name: string, phone: string) => void;
  setNote: (n: string) => void;
  hold: (label?: string) => void;
  resume: (id: string) => void;
  dropHeld: (id: string) => void;
};

export const usePOS = create<POSState>()(
  persist(
    (set, get) => ({
      items: [],
      billDiscount: 0,
      billDiscountType: "FIXED",
      customerName: "",
      customerPhone: "",
      note: "",
      held: [],

      addItem: (i) => {
        const existing = get().items.find((x) => x.variantId === i.variantId);
        if (existing) {
          set({
            items: get().items.map((x) =>
              x.variantId === i.variantId
                ? { ...x, qty: Math.min(x.qty + (i.qty ?? 1), x.stockQty) }
                : x
            ),
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                variantId: i.variantId,
                productId: i.productId,
                productName: i.productName,
                variantLabel: i.variantLabel,
                unitPrice: i.unitPrice,
                costPrice: i.costPrice,
                stockQty: i.stockQty,
                qty: Math.min(i.qty ?? 1, i.stockQty),
                discountAmt: 0,
              },
            ],
          });
        }
      },
      updateQty: (variantId, qty) =>
        set({
          items: get()
            .items.map((x) =>
              x.variantId === variantId ? { ...x, qty: Math.max(0, Math.min(qty, x.stockQty)) } : x
            )
            .filter((x) => x.qty > 0),
        }),
      updateItemDiscount: (variantId, discount) =>
        set({
          items: get().items.map((x) =>
            x.variantId === variantId ? { ...x, discountAmt: Math.max(0, discount) } : x
          ),
        }),
      removeItem: (variantId) =>
        set({ items: get().items.filter((x) => x.variantId !== variantId) }),
      clear: () =>
        set({
          items: [],
          billDiscount: 0,
          billDiscountType: "FIXED",
          customerName: "",
          customerPhone: "",
          note: "",
        }),
      setBillDiscount: (v) => set({ billDiscount: Math.max(0, v) }),
      setBillDiscountType: (t) => set({ billDiscountType: t }),
      setCustomer: (name, phone) => set({ customerName: name, customerPhone: phone }),
      setNote: (n) => set({ note: n }),
      hold: (label) => {
        const { items, billDiscount, billDiscountType, customerName, customerPhone, note } = get();
        if (items.length === 0) return;
        const holdItem: HeldOrder = {
          id: `hold-${Date.now()}`,
          createdAt: Date.now(),
          label: label || customerName || `Hold #${get().held.length + 1}`,
          items,
          billDiscount,
          billDiscountType,
          customerName,
          customerPhone,
          note,
        };
        set({
          held: [...get().held, holdItem],
          items: [],
          billDiscount: 0,
          billDiscountType: "FIXED",
          customerName: "",
          customerPhone: "",
          note: "",
        });
      },
      resume: (id) => {
        const h = get().held.find((x) => x.id === id);
        if (!h) return;
        set({
          items: h.items,
          billDiscount: h.billDiscount,
          billDiscountType: h.billDiscountType,
          customerName: h.customerName || "",
          customerPhone: h.customerPhone || "",
          note: h.note || "",
          held: get().held.filter((x) => x.id !== id),
        });
      },
      dropHeld: (id) => set({ held: get().held.filter((x) => x.id !== id) }),
    }),
    { name: "afs-pos-cart" }
  )
);

export function calcTotals(state: {
  items: CartItem[];
  billDiscount: number;
  billDiscountType: "FIXED" | "PERCENT";
}) {
  const subtotal = state.items.reduce(
    (s, i) => s + (i.unitPrice * i.qty - i.discountAmt),
    0
  );
  const billDisc =
    state.billDiscountType === "PERCENT"
      ? (subtotal * state.billDiscount) / 100
      : state.billDiscount;
  const discountAmt = Math.max(0, Math.min(billDisc, subtotal));
  const total = Math.max(0, subtotal - discountAmt);
  return { subtotal, discountAmt, total };
}
