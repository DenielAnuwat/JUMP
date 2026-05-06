import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString());

  // Monthly sales for the selected year
  const monthlySales = db.prepare(`
    SELECT
      strftime('%m', sale_date) as month,
      COUNT(*) as sale_count,
      SUM(total_amount) as revenue,
      SUM(subtotal) as gross_revenue,
      SUM(discount_amount) as total_discount
    FROM sales
    WHERE strftime('%Y', sale_date) = ?
    GROUP BY strftime('%m', sale_date)
    ORDER BY month
  `).all(year.toString()) as Record<string, unknown>[];

  // Fill all 12 months
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthlyData = monthNames.map((name, idx) => {
    const m = String(idx + 1).padStart(2, '0');
    const found = monthlySales.find((r) => r.month === m);
    return {
      month: name,
      revenue: found ? (found.revenue as number) : 0,
      gross_revenue: found ? (found.gross_revenue as number) : 0,
      total_discount: found ? (found.total_discount as number) : 0,
      sale_count: found ? (found.sale_count as number) : 0,
    };
  });

  // KPIs
  const thisMonth = new Date();
  const thisMonthStr = `${thisMonth.getFullYear()}-${String(thisMonth.getMonth() + 1).padStart(2, '0')}`;
  const lastMonthDate = new Date(thisMonth.getFullYear(), thisMonth.getMonth() - 1, 1);
  const lastMonthStr = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

  const monthKpi = (monthStr: string) => db.prepare(`
    SELECT COUNT(*) as sale_count, COALESCE(SUM(total_amount), 0) as revenue
    FROM sales WHERE strftime('%Y-%m', sale_date) = ?
  `).get(monthStr) as { sale_count: number; revenue: number };

  const thisMonthKpi = monthKpi(thisMonthStr);
  const lastMonthKpi = monthKpi(lastMonthStr);

  const yearKpi = db.prepare(`
    SELECT COUNT(*) as sale_count, COALESCE(SUM(total_amount), 0) as revenue
    FROM sales WHERE strftime('%Y', sale_date) = ?
  `).get(year.toString()) as { sale_count: number; revenue: number };

  const totalProducts = (db.prepare('SELECT COUNT(*) as cnt FROM products WHERE is_active = 1').get() as { cnt: number }).cnt;
  const lowStockProducts = db.prepare('SELECT * FROM products WHERE is_active = 1 AND stock_quantity <= 5 ORDER BY stock_quantity ASC').all();

  // Top selling products this year
  const topProducts = db.prepare(`
    SELECT si.product_id, si.product_name, si.product_sku,
      SUM(si.quantity) as total_qty, SUM(si.subtotal) as total_revenue
    FROM sale_items si
    JOIN sales s ON si.sale_id = s.id
    WHERE strftime('%Y', s.sale_date) = ?
    GROUP BY si.product_id
    ORDER BY total_qty DESC LIMIT 5
  `).all(year.toString());

  // Daily sales last 30 days
  const dailySales = db.prepare(`
    SELECT date(sale_date) as day, COUNT(*) as sale_count, COALESCE(SUM(total_amount), 0) as revenue
    FROM sales
    WHERE sale_date >= datetime('now', '-30 days')
    GROUP BY date(sale_date)
    ORDER BY day
  `).all();

  return NextResponse.json({
    monthly_data: monthlyData,
    kpi: {
      this_month: thisMonthKpi,
      last_month: lastMonthKpi,
      year_total: yearKpi,
      total_products: totalProducts,
    },
    low_stock: lowStockProducts,
    top_products: topProducts,
    daily_sales: dailySales,
  });
}
