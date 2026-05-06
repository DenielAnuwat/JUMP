'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import {
  ShoppingCart, Search, Barcode, X, Plus, Minus, Trash2,
  CheckCircle, Tag, ChevronRight, Package, AlertCircle
} from 'lucide-react';

interface Product {
  id: number;
  sku: string;
  name: string;
  description: string;
  barcode: string;
  category: string;
  selling_price: number;
  stock_quantity: number;
  image_url: string;
}

interface CartItem extends Product {
  quantity: number;
  unit_price: number;
}

interface Campaign {
  id: number;
  name: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase: number;
  start_date: string;
  end_date: string;
  is_active: number;
}

export default function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [scanning, setScanning] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scannerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchProducts = useCallback(async () => {
    const params = new URLSearchParams({ active: 'true' });
    if (search) params.set('search', search);
    if (selectedCategory) params.set('category', selectedCategory);
    const res = await fetch(`/api/products?${params}`);
    const data = await res.json();
    setProducts(data);
    const cats = [...new Set(data.map((p: Product) => p.category).filter(Boolean))] as string[];
    if (!selectedCategory) setCategories(cats);
  }, [search, selectedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetch('/api/campaigns').then(r => r.json()).then((data: Campaign[]) => {
      const today = new Date().toISOString().split('T')[0];
      const active = data.filter(c => c.is_active === 1 && c.start_date <= today && c.end_date >= today);
      setCampaigns(active);
    });
  }, []);

  const addToCart = (product: Product) => {
    if (product.stock_quantity <= 0) return;
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) return prev;
        return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...product, quantity: 1, unit_price: product.selling_price }];
    });
  };

  const updateQty = (id: number, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.id !== id) return i;
      const newQty = i.quantity + delta;
      if (newQty <= 0) return i;
      if (newQty > i.stock_quantity) return i;
      return { ...i, quantity: newQty };
    }));
  };

  const removeFromCart = (id: number) => setCart(prev => prev.filter(i => i.id !== id));

  const subtotal = cart.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);

  let discountAmount = 0;
  if (selectedCampaign) {
    if (selectedCampaign.discount_type === 'percentage') {
      discountAmount = subtotal * (selectedCampaign.discount_value / 100);
    } else {
      discountAmount = selectedCampaign.discount_value;
    }
  }
  const total = Math.max(0, subtotal - discountAmount);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map(i => ({ product_id: i.id, quantity: i.quantity, unit_price: i.unit_price })),
          campaign_id: selectedCampaign?.id,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Checkout failed');
      }
      setCart([]);
      setSelectedCampaign(null);
      setCheckoutSuccess(true);
      fetchProducts();
      setTimeout(() => setCheckoutSuccess(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeSearch = async (barcode: string) => {
    const res = await fetch(`/api/products?search=${encodeURIComponent(barcode)}`);
    const data: Product[] = await res.json();
    const found = data.find(p => p.barcode === barcode);
    if (found) {
      addToCart(found);
      setSearch('');
      searchRef.current?.focus();
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search) {
      handleBarcodeSearch(search);
    }
  };

  const startScanner = async () => {
    setScanning(true);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('barcode-reader');
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 150 } },
        async (decodedText) => {
          await scanner.stop();
          setScanning(false);
          handleBarcodeSearch(decodedText);
        },
        undefined
      );
    } catch {
      setScanning(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Left: Product Grid */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">JUMP Gakuen POS</h1>
              <p className="text-xs text-gray-500">Actiff Store</p>
            </div>
          </div>
          <a href="/admin" className="text-sm text-gray-500 hover:text-gray-800 flex items-center gap-1">
            Admin <ChevronRight className="w-4 h-4" />
          </a>
        </div>

        {/* Search + Scanner */}
        <div className="bg-white px-6 py-3 border-b flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search products or scan barcode..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>
          <button
            onClick={startScanner}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            <Barcode className="w-4 h-4" />
            Scan
          </button>
        </div>

        {/* Barcode Scanner */}
        {scanning && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold">Scan Barcode</h3>
                <button onClick={() => setScanning(false)}><X className="w-5 h-5" /></button>
              </div>
              <div id="barcode-reader" ref={scannerRef} className="w-full rounded-lg overflow-hidden" />
              <p className="text-xs text-gray-500 mt-3 text-center">Point camera at product barcode</p>
            </div>
          </div>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <div className="bg-white px-6 py-2 border-b flex gap-2 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === '' ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? '' : cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === cat ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map(product => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                disabled={product.stock_quantity <= 0}
                className={`bg-white rounded-xl border text-left transition-all hover:shadow-md hover:-translate-y-0.5 active:scale-95 overflow-hidden ${product.stock_quantity <= 0 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className="aspect-square bg-gray-100 relative overflow-hidden">
                  {product.image_url ? (
                    <Image src={product.image_url} alt={product.name} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-10 h-10 text-gray-300" />
                    </div>
                  )}
                  {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
                    <div className="absolute top-2 right-2 bg-orange-100 text-orange-600 text-xs px-1.5 py-0.5 rounded-full font-medium">
                      Low
                    </div>
                  )}
                  {product.stock_quantity <= 0 && (
                    <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                      <span className="text-xs font-semibold text-red-500">Out of Stock</span>
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="text-xs text-gray-400 mb-0.5">{product.sku}</p>
                  <p className="text-sm font-medium text-gray-900 leading-tight line-clamp-2">{product.name}</p>
                  <p className="text-base font-bold text-gray-900 mt-1">฿{product.selling_price.toLocaleString()}</p>
                  <p className="text-xs text-gray-400">Stock: {product.stock_quantity}</p>
                </div>
              </button>
            ))}
          </div>

          {products.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No products found</p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Cart */}
      <div className="w-96 bg-white border-l flex flex-col shadow-xl">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            <h2 className="font-semibold text-gray-900">Cart</h2>
            {cart.length > 0 && (
              <span className="bg-black text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          {cart.length > 0 && (
            <button onClick={() => setCart([])} className="text-xs text-red-500 hover:text-red-700">
              Clear all
            </button>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {cart.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Cart is empty</p>
              <p className="text-xs mt-1">Click a product to add</p>
            </div>
          ) : cart.map(item => (
            <div key={item.id} className="flex gap-3 bg-gray-50 rounded-xl p-3">
              <div className="w-12 h-12 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0 relative">
                {item.image_url ? (
                  <Image src={item.image_url} alt={item.name} fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-5 h-5 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-400">{item.sku}</p>
                <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                <p className="text-sm font-bold text-gray-900">฿{(item.unit_price * item.quantity).toLocaleString()}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <button onClick={() => removeFromCart(item.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-1">
                  <button onClick={() => updateQty(item.id, -1)} className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300 transition-colors">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-sm font-bold w-5 text-center">{item.quantity}</span>
                  <button onClick={() => updateQty(item.id, 1)} className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300 transition-colors">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Campaign selector */}
        {cart.length > 0 && campaigns.length > 0 && (
          <div className="px-4 py-3 border-t">
            <div className="flex items-center gap-2 mb-2">
              <Tag className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">Campaign</span>
            </div>
            <select
              value={selectedCampaign?.id ?? ''}
              onChange={e => {
                const id = parseInt(e.target.value);
                setSelectedCampaign(campaigns.find(c => c.id === id) || null);
              }}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
            >
              <option value="">No campaign</option>
              {campaigns.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.discount_type === 'percentage' ? `${c.discount_value}% off` : `฿${c.discount_value} off`})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Totals */}
        {cart.length > 0 && (
          <div className="px-6 py-4 border-t space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>฿{subtotal.toLocaleString()}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount ({selectedCampaign?.name})</span>
                <span>-฿{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t">
              <span>Total</span>
              <span>฿{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mx-4 mb-2 flex items-center gap-2 bg-red-50 text-red-600 text-sm px-3 py-2 rounded-lg">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Success */}
        {checkoutSuccess && (
          <div className="mx-4 mb-2 flex items-center gap-2 bg-green-50 text-green-600 text-sm px-3 py-2 rounded-lg">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            Sale completed successfully!
          </div>
        )}

        {/* Checkout button */}
        <div className="px-6 pb-6 pt-2">
          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || loading}
            className="w-full bg-black text-white font-semibold py-4 rounded-xl hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                Checkout · ฿{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
