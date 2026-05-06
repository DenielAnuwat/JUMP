import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'jump.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      barcode TEXT DEFAULT '',
      category TEXT DEFAULT '',
      cost_price REAL DEFAULT 0,
      selling_price REAL NOT NULL DEFAULT 0,
      stock_quantity INTEGER DEFAULT 0,
      image_url TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percentage', 'fixed')),
      discount_value REAL NOT NULL DEFAULT 0,
      min_purchase REAL DEFAULT 0,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      apply_to TEXT DEFAULT 'all',
      product_ids TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_number TEXT UNIQUE NOT NULL,
      sale_date TEXT DEFAULT (datetime('now')),
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      campaign_id INTEGER REFERENCES campaigns(id),
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL REFERENCES sales(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      product_sku TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_adjustments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      adjustment INTEGER NOT NULL,
      reason TEXT DEFAULT '',
      type TEXT DEFAULT 'manual',
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Seed demo data if products table is empty
  const count = (db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number }).cnt;
  if (count === 0) {
    seedDemoData(db);
  }
}

function seedDemoData(db: Database.Database) {
  const insertProduct = db.prepare(`
    INSERT INTO products (sku, name, description, barcode, category, cost_price, selling_price, stock_quantity, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    ['JMP-001', 'JUMP Vol.1 Manga', 'Weekly Shonen Jump Volume 1', '9784088820019', 'Manga', 150, 290, 25, ''],
    ['JMP-002', 'JUMP Vol.2 Manga', 'Weekly Shonen Jump Volume 2', '9784088820026', 'Manga', 150, 290, 20, ''],
    ['JMP-003', 'JUMP Tote Bag', 'Official JUMP Gakuen canvas tote bag', '8850123456789', 'Accessories', 200, 590, 15, ''],
    ['JMP-004', 'JUMP Keychain Set', 'Set of 3 character keychains', '8850123456796', 'Accessories', 120, 350, 30, ''],
    ['JMP-005', 'JUMP Poster A2', 'Limited edition A2 poster', '8850123456803', 'Posters', 80, 199, 10, ''],
    ['JMP-006', 'JUMP Sticker Pack', '20-piece sticker collection', '8850123456810', 'Stationery', 50, 149, 50, ''],
  ];

  for (const p of products) {
    insertProduct.run(...p);
  }
}
