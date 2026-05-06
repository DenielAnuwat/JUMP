import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const activeOnly = searchParams.get('active') !== 'false';

  let query = 'SELECT * FROM products WHERE 1=1';
  const params: (string | number)[] = [];

  if (activeOnly) {
    query += ' AND is_active = 1';
  }
  if (search) {
    query += ' AND (name LIKE ? OR sku LIKE ? OR barcode LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY name ASC';

  const products = db.prepare(query).all(...params);
  return NextResponse.json(products);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();
  const { sku, name, description, barcode, category, cost_price, selling_price, stock_quantity, image_url } = body;

  if (!sku || !name || selling_price === undefined) {
    return NextResponse.json({ error: 'sku, name, and selling_price are required' }, { status: 400 });
  }

  try {
    const result = db.prepare(`
      INSERT INTO products (sku, name, description, barcode, category, cost_price, selling_price, stock_quantity, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sku, name, description || '', barcode || '', category || '', cost_price || 0, selling_price, stock_quantity || 0, image_url || '');

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json(product, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('UNIQUE')) {
      return NextResponse.json({ error: 'SKU already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
