"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney, formatDateShort } from "@/lib/utils";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Report = {
  from: string;
  to: string;
  summary: {
    revenue: number;
    cogs: number;
    grossProfit: number;
    discountTotal: number;
    refundTotal: number;
    expenseTotal: number;
    netProfit: number;
    profitPct: number;
    orderCount: number;
  };
  timeline: { date: string; revenue: number; profit: number; orders: number }[];
  paymentBreakdown: Record<string, number>;
  topProducts: { name: string; qty: number; revenue: number }[];
  orders: {
    id: string;
    orderNo: string;
    createdAt: string;
    total: number;
    paymentMethod: string;
  }[];
};

const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function ReportsClient() {
  const today = new Date();
  const start = new Date();
  start.setDate(today.getDate() - 29);
  const [from, setFrom] = useState(iso(start));
  const [to, setTo] = useState(iso(today));
  const [group, setGroup] = useState<"day" | "month" | "year">("day");
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/reports?from=${from}&to=${to}&group=${group}`);
    if (res.ok) {
      setData(await res.json());
    } else {
      toast.error("Failed to load report");
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setRange(days: number) {
    const end = new Date();
    const s = new Date();
    s.setDate(end.getDate() - days + 1);
    setFrom(iso(s));
    setTo(iso(end));
  }

  function setThisMonth() {
    const now = new Date();
    setFrom(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
    setTo(iso(now));
    setGroup("day");
  }

  function setThisYear() {
    const now = new Date();
    setFrom(iso(new Date(now.getFullYear(), 0, 1)));
    setTo(iso(now));
    setGroup("month");
  }

  async function exportPDF() {
    if (!data) return;
    const [{ default: jsPDF }, autoTable] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("A Factory Shop — Sales Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Period: ${from} to ${to}`, 14, 26);

    const rows = [
      ["Revenue", formatMoney(data.summary.revenue)],
      ["COGS", formatMoney(data.summary.cogs)],
      ["Gross Profit", formatMoney(data.summary.grossProfit)],
      ["Discounts", formatMoney(data.summary.discountTotal)],
      ["Refunds", formatMoney(data.summary.refundTotal)],
      ["Expenses", formatMoney(data.summary.expenseTotal)],
      ["Net Profit", formatMoney(data.summary.netProfit)],
      ["Profit %", `${data.summary.profitPct.toFixed(2)}%`],
      ["Orders", data.summary.orderCount.toString()],
    ];
    (autoTable as any).default(doc, {
      startY: 32,
      head: [["Metric", "Value"]],
      body: rows,
    });

    const startY = (doc as any).lastAutoTable.finalY + 10;
    (autoTable as any).default(doc, {
      startY,
      head: [["Date", "Revenue", "Profit", "Orders"]],
      body: data.timeline.map((t) => [
        t.date,
        formatMoney(t.revenue),
        formatMoney(t.profit),
        t.orders.toString(),
      ]),
    });

    doc.save(`report-${from}-to-${to}.pdf`);
  }

  async function exportExcel() {
    if (!data) return;
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();

    const summaryWS = XLSX.utils.aoa_to_sheet([
      ["Metric", "Value"],
      ["Revenue", data.summary.revenue],
      ["COGS", data.summary.cogs],
      ["Gross Profit", data.summary.grossProfit],
      ["Discounts", data.summary.discountTotal],
      ["Refunds", data.summary.refundTotal],
      ["Expenses", data.summary.expenseTotal],
      ["Net Profit", data.summary.netProfit],
      ["Profit %", data.summary.profitPct],
      ["Orders", data.summary.orderCount],
    ]);
    XLSX.utils.book_append_sheet(wb, summaryWS, "Summary");

    const timelineWS = XLSX.utils.json_to_sheet(data.timeline);
    XLSX.utils.book_append_sheet(wb, timelineWS, "Timeline");

    const topWS = XLSX.utils.json_to_sheet(data.topProducts);
    XLSX.utils.book_append_sheet(wb, topWS, "Top Products");

    const ordersWS = XLSX.utils.json_to_sheet(data.orders);
    XLSX.utils.book_append_sheet(wb, ordersWS, "Orders");

    XLSX.writeFile(wb, `report-${from}-to-${to}.xlsx`);
  }

  const pieData = data
    ? Object.entries(data.paymentBreakdown).map(([method, amount]) => ({ method, amount }))
    : [];

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">Sales, profit & financial analytics</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportPDF} disabled={!data}>
            <Download className="h-4 w-4" /> PDF
          </Button>
          <Button variant="outline" onClick={exportExcel} disabled={!data}>
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-44" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Group by</Label>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value as any)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="day">Day</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-1 ml-auto">
            <Button size="sm" variant="outline" onClick={() => setRange(1)}>Today</Button>
            <Button size="sm" variant="outline" onClick={() => setRange(7)}>7d</Button>
            <Button size="sm" variant="outline" onClick={() => setRange(30)}>30d</Button>
            <Button size="sm" variant="outline" onClick={setThisMonth}>This Month</Button>
            <Button size="sm" variant="outline" onClick={setThisYear}>This Year</Button>
            <Button size="sm" onClick={load} disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Apply
            </Button>
          </div>
        </CardContent>
      </Card>

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            <SummaryCard label="Revenue" value={formatMoney(data.summary.revenue)} />
            <SummaryCard label="Gross Profit" value={formatMoney(data.summary.grossProfit)} />
            <SummaryCard label="Net Profit" value={formatMoney(data.summary.netProfit)} tone="emerald" />
            <SummaryCard label="Profit %" value={`${data.summary.profitPct.toFixed(1)}%`} />
            <SummaryCard label="Orders" value={data.summary.orderCount.toString()} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Revenue & Profit over time</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={data.timeline}>
                    <XAxis dataKey="date" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v: number) => formatMoney(v)} />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Payment breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="amount"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={(e: any) => e.method}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatMoney(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top selling products</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.topProducts} layout="vertical">
                    <XAxis type="number" fontSize={11} />
                    <YAxis dataKey="name" type="category" width={110} fontSize={11} />
                    <Tooltip formatter={(v: number) => formatMoney(v)} />
                    <Bar dataKey="revenue" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Daily breakdown</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-72 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Orders</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.timeline.map((t) => (
                        <TableRow key={t.date}>
                          <TableCell>{t.date}</TableCell>
                          <TableCell className="text-right">{t.orders}</TableCell>
                          <TableCell className="text-right">{formatMoney(t.revenue)}</TableCell>
                          <TableCell className="text-right text-emerald-600">
                            {formatMoney(t.profit)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "emerald" | "blue" | "red";
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div
          className={`mt-1 text-xl font-bold ${
            tone === "emerald" ? "text-emerald-600" : ""
          }`}
        >
          {value}
        </div>
      </CardContent>
    </Card>
  );
}
