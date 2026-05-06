import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const adjustments = db.prepare(`
    SELECT sa.*, p.sku FROM stock_adjustments sa
    LEFT JOIN products p ON sa.product_id = p.id
    ORDER BY sa.created_at DESC LIMIT 200
  `).all();
  return NextResponse.json(adjustments);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();
  const { product_id, adjustment, reason } = body;

  if (!product_id || adjustment === undefined) {
    return NextResponse.json({ error: 'product_id and adjustment are required' }, { status: 400 });
  }

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id) as Record<string, unknown> | undefined;
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const newStock = (product.stock_quantity as number) + adjustment;
  if (newStock < 0) {
    return NextResponse.json({ error: 'Stock cannot go below 0' }, { status: 400 });
  }

  db.prepare('UPDATE products SET stock_quantity = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newStock, product_id);
  db.prepare(`
    INSERT INTO stock_adjustments (product_id, product_name, adjustment, reason, type)
    VALUES (?, ?, ?, ?, 'manual')
  `).run(product_id, product.name, adjustment, reason || '');

  return NextResponse.json({ success: true, new_stock: newStock });
}
