import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const { id } = await params;
  const body = await request.json();
  const { name, description, discount_type, discount_value, min_purchase, start_date, end_date, is_active, apply_to, product_ids } = body;

  const existing = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  db.prepare(`
    UPDATE campaigns SET
      name = ?, description = ?, discount_type = ?, discount_value = ?,
      min_purchase = ?, start_date = ?, end_date = ?, is_active = ?,
      apply_to = ?, product_ids = ?
    WHERE id = ?
  `).run(
    name ?? existing.name, description ?? existing.description,
    discount_type ?? existing.discount_type, discount_value ?? existing.discount_value,
    min_purchase ?? existing.min_purchase, start_date ?? existing.start_date,
    end_date ?? existing.end_date, is_active ?? existing.is_active,
    apply_to ?? existing.apply_to,
    JSON.stringify(product_ids ?? JSON.parse(existing.product_ids as string ?? '[]')),
    id
  );

  return NextResponse.json(db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const { id } = await params;
  db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
