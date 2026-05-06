import Link from 'next/link';
import { ShoppingCart, LayoutDashboard, Package } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Package className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">JUMP Gakuen</h1>
        <p className="text-gray-500 mb-10">Inventory & Point of Sale System · Actiff Store</p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/pos"
            className="flex items-center gap-3 bg-black text-white px-6 py-4 rounded-xl font-medium hover:bg-gray-800 transition-colors"
          >
            <ShoppingCart className="w-5 h-5" />
            Open POS
          </Link>
          <Link
            href="/admin"
            className="flex items-center gap-3 bg-white text-gray-900 px-6 py-4 rounded-xl font-medium border-2 border-gray-200 hover:border-gray-400 transition-colors"
          >
            <LayoutDashboard className="w-5 h-5" />
            Admin Panel
          </Link>
        </div>
      </div>
    </div>
  );
}
