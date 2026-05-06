'use client';

import { useState, useEffect } from 'react';
import { Search, ChevronDown, Eye, X, Receipt } from 'lucide-react';

interface SaleItem {
  id: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface Sale {
  id: number;
  sale_number: string;
  sale_date: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  notes: string;
  items: SaleItem[];
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const fetchSales = async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '200' });
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);
    const res = await fetch(`/api/sales?${params}`);
    setSales(await res.json());
    setLoading(false);
  };

  useEffect(() => { fetchSales(); }, [dateFrom, dateTo]);

  const filtered = sales.filter(s =>
    s.sale_number.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = filtered.reduce((sum, s) => sum + s.total_amount, 0);
  const totalDiscount = filtered.reduce((sum, s) => sum + s.discount_amount, 0);

  // Commission summary
  const actiffFee = totalRevenue * 0.15;
  const denielFee = totalRevenue * 0.10;
  const netRevenue = totalRevenue * 0.75;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Sales History</h1>
        <p className="text-sm text-gray-500 mt-1">All transactions and revenue breakdown</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500">Total Sales</p>
          <p className="text-xl font-bold text-gray-900">{filtered.length}</p>
          <p className="text-xs text-gray-400">transactions</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500">Gross Revenue</p>
          <p className="text-xl font-bold text-gray-900">฿{totalRevenue.toLocaleString()}</p>
          <p className="text-xs text-gray-400">฿{totalDiscount.toLocaleString()} discount</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-orange-500">Fees (Actiff 15% + Deniel 10%)</p>
          <p className="text-xl font-bold text-orange-600">-฿{(actiffFee + denielFee).toLocaleString()}</p>
          <p className="text-xs text-gray-400">Actiff ฿{actiffFee.toLocaleString()} · Deniel ฿{denielFee.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-green-600">Net to JUMP (75%)</p>
          <p className="text-xl font-bold text-green-700">฿{netRevenue.toLocaleString()}</p>
          <p className="text-xs text-gray-400">after all fees</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by sale number..."
            className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black" />
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
          <span className="text-gray-400 text-sm">to</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black" />
        </div>
        {(dateFrom || dateTo) && (
          <button onClick={() => { setDateFrom(''); setDateTo(''); }} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700">
            <X className="w-3.5 h-3.5" /> Clear dates
          </button>
        )}
        <button onClick={fetchSales} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 px-3 py-2 rounded-lg hover:bg-gray-50">
          <ChevronDown className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Sale #</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Date & Time</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500">Items</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500">Subtotal</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500">Discount</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500">Total</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500">Net (75%)</th>
              <th className="text-center px-4 py-3 font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-10">
                <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto" />
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-12 text-gray-400">
                <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30" />
                No sales found
              </td></tr>
            ) : filtered.map(s => (
              <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{s.sale_number}</td>
                <td className="px-4 py-3 text-gray-500">
                  {new Date(s.sale_date).toLocaleString('en-GB', {
                    day: '2-digit', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </td>
                <td className="px-4 py-3 text-right text-gray-500">
                  {s.items?.reduce((sum, i) => sum + i.quantity, 0) || 0}
                </td>
                <td className="px-4 py-3 text-right text-gray-500">฿{s.subtotal.toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-green-600">
                  {s.discount_amount > 0 ? `-฿${s.discount_amount.toFixed(2)}` : '—'}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">฿{s.total_amount.toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-green-700 font-medium">
                  ฿{(s.total_amount * 0.75).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </td>
                <td className="px-4 py-3 text-center">
                  <button
                    onClick={() => setSelectedSale(s)}
                    className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Sale Detail Modal */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div>
                <h2 className="font-semibold text-gray-900">Sale Receipt</h2>
                <p className="text-xs text-gray-400 font-mono">{selectedSale.sale_number}</p>
              </div>
              <button onClick={() => setSelectedSale(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6">
              <p className="text-xs text-gray-400 mb-4">
                {new Date(selectedSale.sale_date).toLocaleString('en-GB', {
                  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </p>
              <div className="space-y-2 mb-4">
                {selectedSale.items?.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <div>
                      <p className="font-medium text-gray-900">{item.product_name}</p>
                      <p className="text-xs text-gray-400">{item.product_sku} × {item.quantity}</p>
                    </div>
                    <p className="font-medium text-gray-900">฿{item.subtotal.toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <div className="border-t pt-3 space-y-1">
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Subtotal</span><span>฿{selectedSale.subtotal.toLocaleString()}</span>
                </div>
                {selectedSale.discount_amount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span><span>-฿{selectedSale.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gray-900 text-base pt-1 border-t mt-1">
                  <span>Total</span><span>฿{selectedSale.total_amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-green-700 mt-2">
                  <span>Net to JUMP (75%)</span>
                  <span>฿{(selectedSale.total_amount * 0.75).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Actiff fee (15%)</span>
                  <span>฿{(selectedSale.total_amount * 0.15).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Deniel marketing (10%)</span>
                  <span>฿{(selectedSale.total_amount * 0.10).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
