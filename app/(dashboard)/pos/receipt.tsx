"use client";
import { formatMoney, formatDate } from "@/lib/utils";

type ReceiptOrder = {
  orderNo: string;
  createdAt: string | Date;
  subtotal: number;
  discountAmt: number;
  total: number;
  paymentMethod: string;
  customerName?: string | null;
  customerPhone?: string | null;
  note?: string | null;
  cashGiven?: number;
  change?: number;
  items: {
    productName: string;
    variantLabel: string | null;
    qty: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  cashier?: string;
};

export function Receipt({ order }: { order: ReceiptOrder }) {
  const shopName = process.env.NEXT_PUBLIC_SHOP_NAME || "A Factory Shop";
  const location = process.env.NEXT_PUBLIC_SHOP_LOCATION || "Shujabad";

  return (
    <div id="print-area" className="font-mono text-xs bg-white text-black p-3 border rounded-md max-h-[60vh] overflow-y-auto">
      <div className="text-center">
        <div className="font-bold text-sm">{shopName}</div>
        <div>Garments & School Uniforms</div>
        <div>{location}</div>
      </div>
      <div className="border-t border-b border-dashed my-2 py-1">
        <div>Order: {order.orderNo}</div>
        <div>Date: {formatDate(order.createdAt)}</div>
        {order.cashier && <div>Cashier: {order.cashier}</div>}
        {order.customerName && <div>Customer: {order.customerName}</div>}
        {order.customerPhone && <div>Phone: {order.customerPhone}</div>}
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-dashed">
            <th className="text-left">Item</th>
            <th className="text-right">Qty</th>
            <th className="text-right">Price</th>
            <th className="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i, idx) => (
            <tr key={idx}>
              <td className="pr-1">
                {i.productName}
                {i.variantLabel ? <span className="text-[10px]"> ({i.variantLabel})</span> : null}
              </td>
              <td className="text-right">{i.qty}</td>
              <td className="text-right">{i.unitPrice.toFixed(0)}</td>
              <td className="text-right">{i.lineTotal.toFixed(0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-dashed my-2 pt-2 space-y-0.5">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatMoney(order.subtotal)}</span>
        </div>
        {order.discountAmt > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span>- {formatMoney(order.discountAmt)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-sm border-t border-dashed pt-1">
          <span>TOTAL</span>
          <span>{formatMoney(order.total)}</span>
        </div>
        <div className="flex justify-between">
          <span>Payment</span>
          <span>{order.paymentMethod}</span>
        </div>
        {order.cashGiven !== undefined && order.cashGiven > 0 && (
          <>
            <div className="flex justify-between">
              <span>Cash Given</span>
              <span>{formatMoney(order.cashGiven)}</span>
            </div>
            <div className="flex justify-between">
              <span>Change</span>
              <span>{formatMoney(order.change || 0)}</span>
            </div>
          </>
        )}
      </div>
      {order.note && <div className="mt-2 text-[10px]">Note: {order.note}</div>}
      <div className="text-center mt-3 border-t border-dashed pt-2">
        <div>Thank you for shopping!</div>
        <div className="text-[10px]">Exchange within 7 days with receipt</div>
      </div>
    </div>
  );
}
