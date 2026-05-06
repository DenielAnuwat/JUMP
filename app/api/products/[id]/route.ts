import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const { id } = await params;
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(product);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const { id } = await params;
  const body = await request.json();
  const { sku, name, description, barcode, category, cost_price, selling_price, stock_quantity, image_url, is_active } = body;

  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  try {
    db.prepare(`
      UPDATE products SET
        sku = ?, name = ?, description = ?, barcode = ?, category = ?,
        cost_price = ?, selling_price = ?, stock_quantity = ?, image_url = ?,
        is_active = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      sku ?? (existing as Record<string, unknown>).sku,
      name ?? (existing as Record<string, unknown>).name,
      description ?? (existing as Record<string, unknown>).description,
      barcode ?? (existing as Record<string, unknown>).barcode,
      category ?? (existing as Record<string, unknown>).category,
      cost_price ?? (existing as Record<string, unknown>).cost_price,
      selling_price ?? (existing as Record<string, unknown>).selling_price,
      stock_quantity ?? (existing as Record<string, unknown>).stock_quantity,
      image_url ?? (existing as Record<string, unknown>).image_url,
      is_active ?? (existing as Record<string, unknown>).is_active,
      id
    );
    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    return NextResponse.json(updated);
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('UNIQUE')) {
      return NextResponse.json({ error: 'SKU already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const { id } = await params;
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Soft delete
  db.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
