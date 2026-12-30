import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.NODE_ENV === 'test' ? ':memory:' : path.join(dataDir, 'techpulse.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      icon TEXT DEFAULT 'cpu',
      description TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      brand TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER,
      stock INTEGER NOT NULL DEFAULT 0,
      rating REAL DEFAULT 4.8,
      reviews_count INTEGER DEFAULT 0,
      image_url TEXT DEFAULT '',
      short_desc TEXT DEFAULT '',
      description TEXT DEFAULT '',
      specs_json TEXT DEFAULT '{}',
      tags TEXT DEFAULT '',
      featured INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT DEFAULT '',
      shipping_address TEXT NOT NULL,
      note TEXT DEFAULT '',
      payment_method TEXT DEFAULT 'COD',
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending', 'confirmed', 'shipping', 'delivered', 'cancelled')),
      total_amount INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS chat_sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      title TEXT DEFAULT 'Tư vấn mua sắm',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      product_ids_json TEXT DEFAULT '[]',
      provider TEXT DEFAULT 'local',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      user_id INTEGER,
      event_type TEXT NOT NULL CHECK(event_type IN ('view', 'search', 'add_to_cart', 'chat')),
      product_id INTEGER,
      category_slug TEXT DEFAULT '',
      brand TEXT DEFAULT '',
      query TEXT DEFAULT '',
      price INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      open_hours TEXT DEFAULT '08:30 - 21:30'
    );

    CREATE TABLE IF NOT EXISTS product_store_stock (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      store_id INTEGER NOT NULL,
      condition TEXT NOT NULL CHECK(condition IN ('new', 'used', 'warranty_return')),
      price INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      warranty_note TEXT DEFAULT 'Bảo hành chính hãng 12 tháng',
      UNIQUE(product_id, store_id, condition),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percent', 'fixed')),
      discount_value INTEGER NOT NULL,
      max_discount INTEGER,
      min_order_amount INTEGER NOT NULL DEFAULT 0,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS installment_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_code TEXT NOT NULL UNIQUE,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      product_price INTEGER NOT NULL,
      store_slug TEXT DEFAULT 'all',
      provider TEXT NOT NULL CHECK(provider IN ('credit_card', 'finance_company')),
      down_payment_percent INTEGER NOT NULL DEFAULT 0,
      down_payment_amount INTEGER NOT NULL DEFAULT 0,
      months INTEGER NOT NULL,
      interest_rate REAL NOT NULL DEFAULT 0,
      monthly_payment INTEGER NOT NULL,
      total_payable INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      cccd_last4 TEXT DEFAULT '',
      note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS trade_in_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_code TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'smartphone',
      old_device_name TEXT NOT NULL,
      old_condition TEXT NOT NULL CHECK(old_condition IN ('like_new', 'good', 'scratched', 'broken')),
      estimated_value INTEGER NOT NULL DEFAULT 0,
      trade_in_bonus INTEGER NOT NULL DEFAULT 0,
      target_product_name TEXT DEFAULT '',
      estimated_top_up INTEGER,
      store_slug TEXT DEFAULT 'hn',
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'appraised', 'completed', 'cancelled')),
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  if (!db.prepare('PRAGMA table_info(product_store_stock)').all().some(c => c.name === 'listed_at')) {
    db.exec('ALTER TABLE product_store_stock ADD COLUMN listed_at INTEGER DEFAULT 0');
  }

  // Safe migration for existing orders table
  const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!orderCols.includes('coupon_code')) {
    db.exec("ALTER TABLE orders ADD COLUMN coupon_code TEXT DEFAULT ''");
  }
  if (!orderCols.includes('discount_amount')) {
    db.exec('ALTER TABLE orders ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0');
  }

  // Safe migration for member loyalty columns on users table
  const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!userCols.includes('points')) {
    db.exec('ALTER TABLE users ADD COLUMN points INTEGER NOT NULL DEFAULT 0');
  }
  if (!userCols.includes('total_spent')) {
    db.exec('ALTER TABLE users ADD COLUMN total_spent INTEGER NOT NULL DEFAULT 0');
  }
  if (!userCols.includes('member_tier')) {
    db.exec("ALTER TABLE users ADD COLUMN member_tier TEXT NOT NULL DEFAULT 'bronze'");
  }
}

export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  db.prepare(
    `INSERT INTO settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(key, String(value ?? ''));
}

export function formatProduct(row) {
  if (!row) return null;
  let specs = {};
  try {
    specs = JSON.parse(row.specs_json || '{}');
  } catch {
    specs = {};
  }
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    brand: row.brand,
    categoryId: row.category_id,
    categorySlug: row.category_slug || '',
    categoryName: row.category_name || '',
    price: row.price,
    originalPrice: row.original_price || row.price,
    stock: row.stock,
    rating: row.rating,
    reviewsCount: row.reviews_count,
    imageUrl: row.image_url,
    shortDesc: row.short_desc,
    description: row.description,
    specs,
    tags: (row.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    featured: Boolean(row.featured),
    createdAt: row.created_at,
  };
}
