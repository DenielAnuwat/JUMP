'use client';

import { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, TrendingDown, ShoppingBag, Package, AlertTriangle, ChevronDown } from 'lucide-react';

interface DashboardData {
  monthly_data: { month: string; revenue: number; gross_revenue: number; total_discount: number; sale_count: number }[];
  kpi: {
    this_month: { sale_count: number; revenue: number };
    last_month: { sale_count: number; revenue: number };
    year_total: { sale_count: number; revenue: number };
    total_products: number;
  };
  low_stock: { id: number; name: string; sku: string; stock_quantity: number }[];
  top_products: { product_name: string; product_sku: string; total_qty: number; total_revenue: number }[];
  daily_sales: { day: string; sale_count: number; revenue: number }[];
}

function KpiCard({ title, value, sub, trend, icon: Icon }: {
  title: string; value: string; sub: string; trend?: number; icon: React.ElementType
}) {
  return (
    <div className="bg-white rounded-xl border p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{title}</span>
        <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
          <Icon className="w-4 h-4 text-gray-600" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{sub}</p>
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
          {trend >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          {Math.abs(trend).toFixed(1)}% vs last month
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/dashboard?year=${year}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); });
  }, [year]);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { kpi, monthly_data, low_stock, top_products, daily_sales } = data;
  const revenueTrend = kpi.last_month.revenue > 0
    ? ((kpi.this_month.revenue - kpi.last_month.revenue) / kpi.last_month.revenue) * 100
    : 0;
  const salesTrend = kpi.last_month.sale_count > 0
    ? ((kpi.this_month.sale_count - kpi.last_month.sale_count) / kpi.last_month.sale_count) * 100
    : 0;

  // Commission calculations
  const actiffFee = kpi.year_total.revenue * 0.15;
  const denielFee = kpi.year_total.revenue * 0.10;
  const netRevenue = kpi.year_total.revenue * 0.75;

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 3 }, (_, i) => currentYear - i);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Sales overview & analytics</p>
        </div>
        <div className="relative">
          <select
            value={year}
            onChange={e => setYear(parseInt(e.target.value))}
            className="appearance-none bg-white border border-gray-200 rounded-lg px-4 py-2 pr-8 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          title="This Month Revenue"
          value={`฿${kpi.this_month.revenue.toLocaleString()}`}
          sub={`${kpi.this_month.sale_count} sales`}
          trend={revenueTrend}
          icon={TrendingUp}
        />
        <KpiCard
          title="This Month Orders"
          value={kpi.this_month.sale_count.toString()}
          sub="transactions"
          trend={salesTrend}
          icon={ShoppingBag}
        />
        <KpiCard
          title={`${year} Year Total`}
          value={`฿${kpi.year_total.revenue.toLocaleString()}`}
          sub={`${kpi.year_total.sale_count} sales`}
          icon={TrendingUp}
        />
        <KpiCard
          title="Active Products"
          value={kpi.total_products.toString()}
          sub="SKUs in store"
          icon={Package}
        />
      </div>

      {/* Revenue Breakdown */}
      <div className="bg-white rounded-xl border p-5 mb-6">
        <h3 className="font-semibold text-gray-900 mb-1">Year Revenue Breakdown ({year})</h3>
        <p className="text-xs text-gray-400 mb-4">After consignment & marketing fees</p>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500">Gross Revenue</p>
            <p className="text-xl font-bold text-gray-900">฿{kpi.year_total.revenue.toLocaleString()}</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-4">
            <p className="text-xs text-orange-500">Actiff Fee (15%) + Deniel (10%)</p>
            <p className="text-xl font-bold text-orange-600">-฿{(actiffFee + denielFee).toLocaleString()}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-xs text-green-600">Net to JUMP (75%)</p>
            <p className="text-xl font-bold text-green-700">฿{netRevenue.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Monthly Bar Chart */}
        <div className="col-span-2 bg-white rounded-xl border p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Monthly Revenue ({year})</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthly_data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `฿${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => [`฿${Number(v).toLocaleString()}`, '']} />
              <Legend />
              <Bar dataKey="revenue" name="Revenue" fill="#111" radius={[4, 4, 0, 0]} />
              <Bar dataKey="total_discount" name="Discount" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-xl border p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Top Products ({year})</h3>
          {top_products.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No sales data yet</p>
          ) : (
            <div className="space-y-3">
              {top_products.map((p, i) => (
                <div key={p.product_sku} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-gray-100 text-xs font-bold text-gray-500 flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{p.product_name}</p>
                    <p className="text-xs text-gray-400">{p.total_qty} units</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 flex-shrink-0">
                    ฿{p.total_revenue.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Daily Sales Line Chart */}
        <div className="col-span-2 bg-white rounded-xl border p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Daily Sales (Last 30 Days)</h3>
          {daily_sales.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={daily_sales} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} tickFormatter={v => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `฿${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => [`฿${Number(v).toLocaleString()}`, 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="#111" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <h3 className="font-semibold text-gray-900">Low Stock Alert</h3>
          </div>
          {low_stock.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">All products are well stocked</p>
          ) : (
            <div className="space-y-2">
              {low_stock.map(p => (
                <div key={p.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900 truncate max-w-32">{p.name}</p>
                    <p className="text-xs text-gray-400">{p.sku}</p>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${p.stock_quantity === 0 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                    {p.stock_quantity === 0 ? 'Out' : `${p.stock_quantity} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
