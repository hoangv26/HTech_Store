import express from 'express';
import { db } from '../db.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

export const TRADE_IN_PRESETS = [
  { name: 'iPhone 15 Pro 256GB', category: 'smartphone', baseValue: 18_500_000 },
  { name: 'iPhone 14 Pro 128GB', category: 'smartphone', baseValue: 13_200_000 },
  { name: 'iPhone 13 128GB', category: 'smartphone', baseValue: 8_400_000 },
  { name: 'Samsung Galaxy S23 Ultra 256GB', category: 'smartphone', baseValue: 12_800_000 },
  { name: 'Xiaomi 13T 256GB', category: 'smartphone', baseValue: 6_200_000 },
  { name: 'MacBook Air M2 13" 8GB/256GB', category: 'laptop', baseValue: 15_500_000 },
  { name: 'MacBook Air M1 13" 8GB/256GB', category: 'laptop', baseValue: 11_200_000 },
  { name: 'MacBook Pro M2 14" 16GB/512GB', category: 'laptop', baseValue: 26_500_000 },
  { name: 'Dell XPS 13 (Gen 12/13)', category: 'laptop', baseValue: 14_800_000 },
  { name: 'Lenovo ThinkPad T14 / E14', category: 'laptop', baseValue: 8_500_000 },
  { name: 'Sony WH-1000XM4', category: 'audio', baseValue: 3_100_000 },
  { name: 'Apple AirPods Pro 2', category: 'audio', baseValue: 3_000_000 },
  { name: 'Apple Watch Series 9', category: 'wearable', baseValue: 5_200_000 },
];

const CONDITION_FACTOR = {
  like_new: 1.0,
  good: 0.85,
  scratched: 0.68,
  broken: 0.45,
};

export function estimateTradeIn({ category = 'smartphone', oldDeviceName = '', oldCondition = 'good', targetPrice = 0 }) {
  const cleanName = String(oldDeviceName || '').trim().toLowerCase();
  const preset = TRADE_IN_PRESETS.find((p) => cleanName && cleanName.includes(p.name.toLowerCase().split(' ').slice(0, 2).join(' ')));
  const fallbackBase = category === 'laptop' ? 9_000_000 : category === 'smartphone' ? 7_500_000 : category === 'wearable' ? 3_500_000 : 2_200_000;
  const baseValue = preset ? preset.baseValue : fallbackBase;

  const factor = CONDITION_FACTOR[oldCondition] || 0.85;
  const estimatedValue = Math.round((baseValue * factor) / 100_000) * 100_000;
  const tradeInBonus = Number(targetPrice) >= 15_000_000 ? 1_500_000 : Number(targetPrice) >= 8_000_000 ? 800_000 : Number(targetPrice) > 0 ? 400_000 : 500_000;
  const totalCredit = estimatedValue + tradeInBonus;
  const estimatedTopUp = Number(targetPrice) > 0 ? Math.max(0, Number(targetPrice) - totalCredit) : null;

  return {
    baseValue,
    estimatedValue,
    tradeInBonus,
    totalCredit,
    estimatedTopUp,
  };
}

router.get('/catalog', (_req, res) => {
  res.json({ presets: TRADE_IN_PRESETS });
});

router.post('/', (req, res) => {
  const {
    category = 'smartphone',
    oldDeviceName = '',
    oldCondition = 'good',
    targetProductId = null,
    targetProductName = '',
    storeSlug = 'hn',
    customerName = '',
    customerPhone = '',
    note = '',
  } = req.body || {};

  if (!oldDeviceName.trim() || !customerName.trim() || !customerPhone.trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập tên máy cũ, họ tên và số điện thoại.' });
  }
  if (!CONDITION_FACTOR[oldCondition]) {
    return res.status(400).json({ error: 'Tình trạng máy không hợp lệ.' });
  }

  let resolvedTargetName = String(targetProductName || '').trim();
  let targetPrice = 0;
  if (targetProductId) {
    const prod = db.prepare('SELECT name, price FROM products WHERE id = ?').get(Number(targetProductId));
    if (prod) {
      resolvedTargetName = prod.name;
      targetPrice = prod.price;
    }
  }

  const calc = estimateTradeIn({
    category,
    oldDeviceName,
    oldCondition,
    targetPrice,
  });

  const requestCode = `TC-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  const info = db
    .prepare(
      `INSERT INTO trade_in_requests (
        request_code, category, old_device_name, old_condition,
        estimated_value, trade_in_bonus, target_product_name, estimated_top_up,
        store_slug, customer_name, customer_phone, note, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(
      requestCode,
      String(category),
      oldDeviceName.trim(),
      oldCondition,
      calc.estimatedValue,
      calc.tradeInBonus,
      resolvedTargetName,
      calc.estimatedTopUp,
      String(storeSlug || 'hn'),
      customerName.trim(),
      customerPhone.trim(),
      String(note || '').trim()
    );

  res.status(201).json({
    request: {
      id: Number(info.lastInsertRowid),
      requestCode,
      oldDeviceName: oldDeviceName.trim(),
      oldCondition,
      targetProductName: resolvedTargetName,
      status: 'pending',
      ...calc,
    },
  });
});

router.get('/', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, request_code as requestCode, category, old_device_name as oldDeviceName,
              old_condition as oldCondition, estimated_value as estimatedValue,
              trade_in_bonus as tradeInBonus, target_product_name as targetProductName,
              estimated_top_up as estimatedTopUp, store_slug as storeSlug,
              customer_name as customerName, customer_phone as customerPhone, note,
              status, created_at as createdAt
       FROM trade_in_requests
       ORDER BY id DESC`
    )
    .all();
  res.json({ requests: rows });
});

router.patch('/:id/status', requireAdmin, (req, res) => {
  const allowed = ['pending', 'appraised', 'completed', 'cancelled'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
  }
  const info = db
    .prepare('UPDATE trade_in_requests SET status = ? WHERE id = ?')
    .run(status, Number(req.params.id));
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Không tìm thấy phiếu thu cũ.' });
  }
  res.json({ ok: true, status });
});

export default router;
