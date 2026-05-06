import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = parseInt(searchParams.get('offset') || '0');
  const dateFrom = searchParams.get('date_from') || '';
  const dateTo = searchParams.get('date_to') || '';

  let query = 'SELECT * FROM sales WHERE 1=1';
  const params: (string | number)[] = [];

  if (dateFrom) {
    query += ' AND date(sale_date) >= date(?)';
    params.push(dateFrom);
  }
  if (dateTo) {
    query += ' AND date(sale_date) <= date(?)';
    params.push(dateTo);
  }
  query += ' ORDER BY sale_date DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const sales = db.prepare(query).all(...params);

  const enriched = sales.map((sale) => {
    const s = sale as Record<string, unknown>;
    const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(s.id as number);
    return { ...s, items };
  });

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json();
  const { items, campaign_id, notes } = body as {
    items: { product_id: number; quantity: number; unit_price: number }[];
    campaign_id?: number;
    notes?: string;
  };

  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'No items provided' }, { status: 400 });
  }

  // Validate stock
  for (const item of items) {
    const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(item.product_id) as Record<string, unknown> | undefined;
    if (!product) {
      return NextResponse.json({ error: `Product ${item.product_id} not found` }, { status: 400 });
    }
    if ((product.stock_quantity as number) < item.quantity) {
      return NextResponse.json({ error: `Insufficient stock for ${product.name}` }, { status: 400 });
    }
  }

  const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  let discountAmount = 0;

  if (campaign_id) {
    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ? AND is_active = 1').get(campaign_id) as Record<string, unknown> | undefined;
    if (campaign) {
      if (campaign.discount_type === 'percentage') {
        discountAmount = subtotal * ((campaign.discount_value as number) / 100);
      } else {
        discountAmount = campaign.discount_value as number;
      }
    }
  }

  const totalAmount = Math.max(0, subtotal - discountAmount);
  const saleNumber = `SALE-${Date.now()}`;

  const createSale = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO sales (sale_number, subtotal, discount_amount, total_amount, campaign_id, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(saleNumber, subtotal, discountAmount, totalAmount, campaign_id || null, notes || '');

    const saleId = result.lastInsertRowid;

    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id) as Record<string, unknown>;
      db.prepare(`
        INSERT INTO sale_items (sale_id, product_id, product_name, product_sku, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(saleId, item.product_id, product.name, product.sku, item.quantity, item.unit_price, item.unit_price * item.quantity);

      // Deduct stock
      db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?').run(item.quantity, item.product_id);

      // Log stock adjustment
      db.prepare(`
        INSERT INTO stock_adjustments (product_id, product_name, adjustment, reason, type)
        VALUES (?, ?, ?, ?, ?)
      `).run(item.product_id, product.name, -item.quantity, `Sale ${saleNumber}`, 'sale');
    }

    return db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId);
  });

  try {
    const sale = createSale();
    return NextResponse.json(sale, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create sale' }, { status: 500 });
  }
}
