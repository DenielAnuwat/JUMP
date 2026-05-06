import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const campaigns = db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all();
  return NextResponse.json(campaigns);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();
  const { name, description, discount_type, discount_value, min_purchase, start_date, end_date, apply_to, product_ids } = body;

  if (!name || !discount_type || discount_value === undefined || !start_date || !end_date) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const result = db.prepare(`
    INSERT INTO campaigns (name, description, discount_type, discount_value, min_purchase, start_date, end_date, apply_to, product_ids)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, description || '', discount_type, discount_value, min_purchase || 0, start_date, end_date, apply_to || 'all', JSON.stringify(product_ids || []));

  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(campaign, { status: 201 });
}
