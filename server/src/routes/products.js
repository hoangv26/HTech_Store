import express from 'express';
import { db, formatProduct } from '../db.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

function makeSlug(text) {
  return (
    String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.floor(100 + Math.random() * 900)
  );
}

router.get('/categories', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    )
    .all();
  res.json({ categories: rows });
});

function attachInventory(products, storeSlug = 'all', condition = 'all') {
  if (!products.length) return products;
  const ids = products.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');
  const invRows = db
    .prepare(
      `SELECT
        pss.listed_at as listedAt,
        pss.product_id as productId,
        pss.store_id as storeId,
        s.slug as storeSlug,
        s.name as storeName,
        s.city,
        s.address,
        s.phone,
        s.open_hours as openHours,
        pss.condition,
        pss.price,
        pss.stock,
        pss.warranty_note as warrantyNote
       FROM product_store_stock pss
       JOIN stores s ON pss.store_id = s.id
       WHERE pss.product_id IN (${placeholders})
       ORDER BY s.id ASC, CASE pss.condition WHEN 'new' THEN 1 WHEN 'used' THEN 2 ELSE 3 END`
    )
    .all(...ids);

  const byProduct = new Map();
  for (const r of invRows) {
    if (!byProduct.has(r.productId)) byProduct.set(r.productId, []);
    byProduct.get(r.productId).push(r);
  }

  return products.map((p) => {
    const inventory = byProduct.get(p.id) || [];
    const targetCondition = ['new', 'used', 'warranty_return'].includes(condition) ? condition : 'new';

    if (!inventory.some(r => r.condition === 'new')) {
      inventory.push({productId:p.id, storeSlug:'all', city:'Toàn quốc', condition:'new', price:p.price, stock:p.stock});
    }
    const scoped = inventory.filter((row) => {
      const storeOk = storeSlug === 'all' || row.storeSlug === storeSlug;
      const condOk = condition === 'all' || condition === 'accessory' ? row.condition === targetCondition : row.condition === condition;
      return storeOk && condOk;
    });

    const inStockScoped = scoped.filter((r) => r.stock > 0);
    const activePrice = scoped.length > 0
      ? Math.min(...(inStockScoped.length > 0 ? inStockScoped : scoped).map((r) => r.price))
      : p.price;
    const activeStock = scoped.reduce((sum, r) => sum + Number(r.stock || 0), 0);

    return {
      ...p,
      price: condition !== 'all' && condition !== 'accessory' ? activePrice : storeSlug !== 'all' && scoped.length ? activePrice : p.price,
      activeCondition: condition !== 'all' && condition !== 'accessory' ? condition : 'new',
      activeStoreSlug: storeSlug,
      activeStock,
      ...(condition !== 'all' && {stock: activeStock}),
      inventoryOrder: Math.max(0, ...inStockScoped.map(r => r.listedAt || 0)),
      inventory,
      inStockAtStore: activeStock > 0,
      conditionSummary: {
        new: inventory.filter((r) => r.condition === 'new' && (storeSlug === 'all' || r.storeSlug === storeSlug)).reduce((s, r) => s + r.stock, 0),
        used: inventory.filter((r) => r.condition === 'used' && (storeSlug === 'all' || r.storeSlug === storeSlug)).reduce((s, r) => s + r.stock, 0),
        warranty_return: inventory.filter((r) => r.condition === 'warranty_return' && (storeSlug === 'all' || r.storeSlug === storeSlug)).reduce((s, r) => s + r.stock, 0),
      },
    };
  });
}

router.get('/', (req, res) => {
  const { category, brand, search, minPrice, maxPrice, sort = 'featured', store = 'all', condition = 'all' } = req.query;

  const conditions = [];
  const params = [];

  if (condition === 'accessory') {
    conditions.push("c.slug = 'accessory'");
  } else if (category && category !== 'all') {
    conditions.push('c.slug = ?');
    params.push(String(category));
  }
  if (brand && brand !== 'all') {
    conditions.push('LOWER(p.brand) = LOWER(?)');
    params.push(String(brand));
  }
  if (search) {
    conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.short_desc) LIKE ? OR LOWER(p.tags) LIKE ? OR LOWER(p.brand) LIKE ?)');
    const like = `%${String(search).toLowerCase()}%`;
    params.push(like, like, like, like);
  }
  let orderBy = "p.featured DESC, p.rating DESC, CASE WHEN p.sku LIKE 'HT-V-%' THEN p.id ELSE -p.id END";
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'rating_desc') orderBy = 'p.rating DESC, p.reviews_count DESC';
  else if (sort === 'newest') orderBy = 'p.id DESC';

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${where}
       ORDER BY ${orderBy}`
    )
    .all(...params);

  let products = attachInventory(rows.map(formatProduct), String(store), String(condition));

  if (['new', 'used', 'warranty_return'].includes(String(condition))) {
    products = products.filter((p) =>
      p.inventory.some(
        (r) =>
          r.condition === String(condition) &&
          (String(store) === 'all' || r.storeSlug === String(store)) &&
          r.stock > 0
      )
    );
  }

  if (minPrice) products = products.filter(p => p.price >= Number(minPrice));
  if (maxPrice) products = products.filter(p => p.price <= Number(maxPrice));
  if (sort === 'price_asc') products.sort((a,b) => a.price-b.price);
  if (sort === 'price_desc') products.sort((a,b) => b.price-a.price);
  if (sort === 'newest' && condition === 'used') products.sort((a,b) => b.inventoryOrder-a.inventoryOrder);
  const brands = [...new Set(products.map(p => p.brand))].sort((a,b) => a.localeCompare(b,'vi'));
  if (req.query.compact === '1') {
    products = products.map(({inventory,description,tags,conditionSummary,inventoryOrder,...p}) => ({
      ...p,
      stock: inventory.reduce((total,row) => row.condition === p.activeCondition && row.price === p.price &&
        (store === 'all' || store === row.storeSlug) ? total + row.stock : total,0),
    }));
  }
  res.json({
    products,
    brands,
  });
});

router.get('/:id', (req, res) => {
  const row = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`
    )
    .get(Number(req.params.id));
  if (!row) {
    return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  }
  const [enriched] = attachInventory([formatProduct(row)], String(req.query.store || 'all'), 'all');
  res.json({ product: enriched });
});

router.post('/', requireAdmin, (req, res) => {
  const {
    sku,
    name,
    brand,
    categoryId,
    price,
    originalPrice,
    stock = 0,
    imageUrl = '',
    shortDesc = '',
    description = '',
    specs = {},
    tags = [],
    featured = false,
  } = req.body || {};

  if (!name || !brand || !categoryId || !Number(price)) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên, thương hiệu, danh mục và giá bán.' });
  }

  const finalSku = String(sku || `TP-${Date.now().toString().slice(-6)}`).trim();
  const slug = makeSlug(name);
  const tagString = Array.isArray(tags) ? tags.join(',') : String(tags || '');

  try {
    const info = db
      .prepare(
        `INSERT INTO products (
          sku, name, slug, brand, category_id, price, original_price, stock,
          image_url, short_desc, description, specs_json, tags, featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        finalSku,
        String(name).trim(),
        slug,
        String(brand).trim(),
        Number(categoryId),
        Number(price),
        Number(originalPrice || price),
        Math.max(0, Number(stock)),
        String(imageUrl).trim(),
        String(shortDesc).trim(),
        String(description).trim(),
        JSON.stringify(specs || {}),
        tagString,
        featured ? 1 : 0
      );

    const created = db
      .prepare(
        `SELECT p.*, c.slug as category_slug, c.name as category_name
         FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?`
      )
      .get(Number(info.lastInsertRowid));
    res.status(201).json({ product: formatProduct(created) });
  } catch (err) {
    res.status(400).json({ error: `Không thể thêm sản phẩm: ${err.message}` });
  }
});

router.put('/:id/used', requireAdmin, (req,res) => {
  const { storeId, price, stock, warrantyNote } = req.body || {};
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(stock) || stock < 0 || !Number.isSafeInteger(price) || price < 1 ||
      !Number.isSafeInteger(storeId) || typeof warrantyNote !== 'string' || warrantyNote.length > 250) {
    return res.status(400).json({error:'Kiểm tra chi nhánh, giá, số lượng và bảo hành.'});
  }
  if (!db.prepare('SELECT id FROM products WHERE id=?').get(id) ||
      !db.prepare('SELECT id FROM stores WHERE id=?').get(storeId)) {
    return res.status(404).json({error:'Không tìm thấy sản phẩm hoặc chi nhánh.'});
  }
  // A refreshed listing moves to the front of the used catalog.
  db.prepare(`INSERT INTO product_store_stock(product_id,store_id,condition,price,stock,warranty_note,listed_at)
    VALUES (?,?,'used',?,?,?,?) ON CONFLICT(product_id,store_id,condition)
    DO UPDATE SET listed_at=excluded.listed_at,
      price=excluded.price,stock=excluded.stock,warranty_note=excluded.warranty_note`)
    .run(id,storeId,price,stock,warrantyNote.trim(),Date.now());
  res.json({ok:true});
});

router.put('/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  }

  const {
    name = existing.name,
    brand = existing.brand,
    categoryId = existing.category_id,
    price = existing.price,
    originalPrice = existing.original_price,
    stock = existing.stock,
    imageUrl = existing.image_url,
    shortDesc = existing.short_desc,
    description = existing.description,
    specs,
    tags,
    featured,
  } = req.body || {};

  const tagString =
    tags === undefined ? existing.tags : Array.isArray(tags) ? tags.join(',') : String(tags);
  const specsJson = specs === undefined ? existing.specs_json : JSON.stringify(specs || {});

  db.prepare(
    `UPDATE products SET
      name = ?, brand = ?, category_id = ?, price = ?, original_price = ?, stock = ?,
      image_url = ?, short_desc = ?, description = ?, specs_json = ?, tags = ?, featured = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    String(name).trim(),
    String(brand).trim(),
    Number(categoryId),
    Number(price),
    Number(originalPrice || price),
    Math.max(0, Number(stock)),
    String(imageUrl).trim(),
    String(shortDesc).trim(),
    String(description).trim(),
    specsJson,
    tagString,
    featured === undefined ? existing.featured : featured ? 1 : 0,
    id
  );

  const updated = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?`
    )
    .get(id);
  res.json({ product: formatProduct(updated) });
});

router.delete('/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  }
  res.json({ ok: true });
});

export default router;
