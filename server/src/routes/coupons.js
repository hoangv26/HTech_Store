import express from 'express';
import { db } from '../db.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

export function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.active) {
    return { valid: false, error: 'Mã giảm giá không tồn tại hoặc đã tạm dừng.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at + 'T23:59:59Z') < new Date()) {
    return { valid: false, error: 'Mã giảm giá đã hết hạn sử dụng.' };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, error: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      error: `Đơn hàng cần tối thiểu ${new Intl.NumberFormat('vi-VN').format(coupon.min_order_amount)}₫ để dùng mã ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = Math.round((subtotal * coupon.discount_value) / 100);
    if (coupon.max_discount) {
      discount = Math.min(discount, coupon.max_discount);
    }
  } else {
    discount = coupon.discount_value;
  }
  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    discountAmount: discount,
    coupon: formatCoupon(coupon),
  };
}

function formatCoupon(c) {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    discountType: c.discount_type,
    discountValue: c.discount_value,
    maxDiscount: c.max_discount,
    minOrderAmount: c.min_order_amount,
    usageLimit: c.usage_limit,
    usedCount: c.used_count,
    active: Boolean(c.active),
    expiresAt: c.expires_at,
  };
}

// Public: list active coupons for storefront & cart
router.get('/', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT * FROM coupons
       WHERE active = 1
         AND (expires_at IS NULL OR expires_at = '' OR date(expires_at) >= date('now'))
       ORDER BY id ASC`
    )
    .all();
  res.json({ coupons: rows.map(formatCoupon) });
});

// Public: validate coupon against cart subtotal
router.post('/validate', (req, res) => {
  const { code = '', subtotal = 0 } = req.body || {};
  const cleanCode = String(code).trim().toUpperCase();
  if (!cleanCode) {
    return res.status(400).json({ error: 'Vui lòng nhập mã giảm giá.' });
  }
  const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(cleanCode);
  const result = calculateCouponDiscount(coupon, Number(subtotal || 0));
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  res.json(result);
});

// Admin endpoints
router.get('/all', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
  res.json({ coupons: rows.map(formatCoupon) });
});

router.post('/', requireAdmin, (req, res) => {
  const {
    code,
    title,
    description = '',
    discountType = 'fixed',
    discountValue,
    maxDiscount = null,
    minOrderAmount = 0,
    usageLimit = null,
    expiresAt = null,
  } = req.body || {};

  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode || !title || !Number(discountValue)) {
    return res.status(400).json({ error: 'Vui lòng nhập mã, tiêu đề và giá trị giảm.' });
  }
  if (!['percent', 'fixed'].includes(discountType)) {
    return res.status(400).json({ error: 'Loại giảm giá không hợp lệ.' });
  }

  try {
    const info = db
      .prepare(
        `INSERT INTO coupons (
          code, title, description, discount_type, discount_value, max_discount, min_order_amount, usage_limit, active, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .run(
        cleanCode,
        String(title).trim(),
        String(description).trim(),
        discountType,
        Math.max(1, Number(discountValue)),
        maxDiscount ? Number(maxDiscount) : null,
        Math.max(0, Number(minOrderAmount || 0)),
        usageLimit ? Number(usageLimit) : null,
        expiresAt || null
      );
    const created = db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ coupon: formatCoupon(created) });
  } catch (err) {
    res.status(400).json({ error: `Không thể tạo mã giảm giá: ${err.message}` });
  }
});

router.patch('/:id/toggle', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT active FROM coupons WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
  }
  const next = existing.active ? 0 : 1;
  db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(next, id);
  res.json({ ok: true, active: Boolean(next) });
});

router.delete('/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
  }
  res.json({ ok: true });
});

export default router;
