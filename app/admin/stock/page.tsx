'use client';

import { useState, useEffect } from 'react';
import { Package, Plus, Minus, Search, CheckCircle, AlertCircle, BarChart3 } from 'lucide-react';

interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  stock_quantity: number;
  selling_price: number;
}

interface Adjustment {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  adjustment: number;
  reason: string;
  type: string;
  created_at: string;
}

export default function StockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const [adjustValue, setAdjustValue] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchData = async () => {
    const [pRes, aRes] = await Promise.all([
      fetch('/api/products?active=false'),
      fetch('/api/stock'),
    ]);
    setProducts(await pRes.json());
    setAdjustments(await aRes.json());
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdjust = async (type: 'add' | 'subtract') => {
    if (!selected || !adjustValue) return;
    const value = parseInt(adjustValue);
    if (isNaN(value) || value <= 0) { setError('Enter a valid quantity'); return; }
    const adjustment = type === 'add' ? value : -value;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: selected.id, adjustment, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(`Stock updated! New quantity: ${data.new_stock}`);
      setAdjustValue('');
      setReason('');
      setSelected(null);
      fetchData();
      setTimeout(() => setSuccess(''), 4000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to adjust stock');
    } finally {
      setSaving(false);
    }
  };

  const handleSetStock = async () => {
    if (!selected || adjustValue === '') return;
    const targetStock = parseInt(adjustValue);
    if (isNaN(targetStock) || targetStock < 0) { setError('Enter a valid stock level'); return; }
    const adjustment = targetStock - selected.stock_quantity;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: selected.id, adjustment, reason: reason || 'Stock correction' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(`Stock set to ${data.new_stock}`);
      setAdjustValue('');
      setReason('');
      setSelected(null);
      fetchData();
      setTimeout(() => setSuccess(''), 4000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to update stock');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Stock Management</h1>
        <p className="text-sm text-gray-500 mt-1">Adjust and monitor inventory levels</p>
      </div>

      {success && (
        <div className="flex items-center gap-2 bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg mb-4">
          <CheckCircle className="w-4 h-4" />{success}
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Product List */}
        <div className="col-span-2 bg-white rounded-xl border overflow-hidden">
          <div className="px-4 py-3 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: '60vh' }}>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b sticky top-0">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Product</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">SKU</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Category</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(p => (
                  <tr
                    key={p.id}
                    onClick={() => { setSelected(p); setAdjustValue(''); setReason(''); setError(''); }}
                    className={`cursor-pointer transition-colors ${selected?.id === p.id ? 'bg-black text-white' : 'hover:bg-gray-50'}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Package className={`w-4 h-4 flex-shrink-0 ${selected?.id === p.id ? 'text-gray-300' : 'text-gray-300'}`} />
                        <span className="font-medium">{p.name}</span>
                      </div>
                    </td>
                    <td className={`px-4 py-3 font-mono text-xs ${selected?.id === p.id ? 'text-gray-300' : 'text-gray-500'}`}>{p.sku}</td>
                    <td className={`px-4 py-3 ${selected?.id === p.id ? 'text-gray-300' : 'text-gray-500'}`}>{p.category || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-bold ${selected?.id === p.id ? 'text-white' : p.stock_quantity === 0 ? 'text-red-500' : p.stock_quantity <= 5 ? 'text-orange-500' : 'text-gray-900'}`}>
                        {p.stock_quantity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Adjustment Panel */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-4 h-4 text-gray-400" />
              <h3 className="font-semibold text-gray-900">Adjust Stock</h3>
            </div>

            {!selected ? (
              <p className="text-sm text-gray-400 text-center py-6">Select a product to adjust stock</p>
            ) : (
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Selected product</p>
                  <p className="font-semibold text-gray-900">{selected.name}</p>
                  <p className="text-sm text-gray-500">Current stock: <span className="font-bold text-gray-900">{selected.stock_quantity}</span></p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />{error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number" min="0" value={adjustValue} onChange={e => setAdjustValue(e.target.value)}
                    placeholder="Enter quantity"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Reason (optional)</label>
                  <input
                    type="text" value={reason} onChange={e => setReason(e.target.value)}
                    placeholder="e.g. Restock, Damage, Correction"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAdjust('add')}
                    disabled={saving}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                  <button
                    onClick={() => handleAdjust('subtract')}
                    disabled={saving}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 disabled:opacity-50"
                  >
                    <Minus className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
                <button
                  onClick={handleSetStock}
                  disabled={saving}
                  className="w-full px-3 py-2 border-2 border-black text-black rounded-lg text-sm font-medium hover:bg-black hover:text-white transition-colors disabled:opacity-50"
                >
                  Set to this value
                </button>
              </div>
            )}
          </div>

          {/* Recent adjustments */}
          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold text-gray-900 mb-3 text-sm">Recent Adjustments</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {adjustments.slice(0, 10).map(a => (
                <div key={a.id} className="flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-gray-700 truncate max-w-32">{a.product_name}</p>
                    <p className="text-gray-400">{a.reason || a.type}</p>
                  </div>
                  <span className={`font-bold ${a.adjustment > 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {a.adjustment > 0 ? '+' : ''}{a.adjustment}
                  </span>
                </div>
              ))}
              {adjustments.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-3">No adjustments yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
