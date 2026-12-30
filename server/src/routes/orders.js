import { resolveItems, deductInventory } from '../orderInventory.js';
import express from 'express';
import { db } from '../db.js';
import { optionalAuth, requireAdmin, requireAuth } from '../auth.js';
import { calculateCouponDiscount } from './coupons.js';
import { resolveTier } from './member.js';
import { sendOrderConfirmationEmail } from '../mailer.js';

const router = express.Router();

function loadOrderItems(orderId) {
  return db
    .prepare('SELECT id, product_id as productId, product_name as productName, unit_price as unitPrice, quantity, subtotal FROM order_items WHERE order_id = ?')
    .all(orderId);
}

router.post('/', optionalAuth, async (req, res) => {
  const {
    customerName,
    customerPhone,
    customerEmail = '',
    shippingAddress,
    note = '',
    paymentMethod = 'COD',
    couponCode = '',
    items = [],
  } = req.body || {};

  if (!customerName || !customerPhone || !shippingAddress) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên, số điện thoại và địa chỉ giao hàng.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Giỏ hàng đang trống.' });
  }

  let resolvedItems;
  try {
    resolvedItems = resolveItems(db,items);
  } catch (err) {
    return res.status(400).json({error:err.message});
  }
  const totalAmount = resolvedItems.reduce((sum,line) => sum+line.subtotal,0);

  // Re-validate coupon server-side if provided
  let appliedCouponCode = '';
  let discountAmount = 0;
  let couponRow = null;
  if (couponCode && String(couponCode).trim()) {
    const cleanCode = String(couponCode).trim().toUpperCase();
    couponRow = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(cleanCode);
    const check = calculateCouponDiscount(couponRow, totalAmount);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }
    appliedCouponCode = couponRow.code;
    discountAmount = check.discountAmount;
  }

  // Member tier extra discount (server-side)
  let memberDiscount = 0;
  let memberRow = null;
  let earnedPoints = 0;
  let nextTierId = 'bronze';
  if (req.user?.id) {
    memberRow = db.prepare('SELECT id, points, total_spent, member_tier FROM users WHERE id = ?').get(req.user.id);
    if (memberRow) {
      const currentTier = resolveTier(memberRow.total_spent || 0);
      memberDiscount = Math.round(((totalAmount - discountAmount) * currentTier.discountPercent) / 100);
      const afterAllDiscounts = Math.max(0, totalAmount - discountAmount - memberDiscount);
      earnedPoints = Math.max(1, Math.round((afterAllDiscounts * currentTier.pointsRate) / 100_000));
      nextTierId = resolveTier((memberRow.total_spent || 0) + afterAllDiscounts).id;
    }
  }

  const totalDiscount = discountAmount + memberDiscount;
  const finalAmount = Math.max(0, totalAmount - totalDiscount);
  const orderCode = `TP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  db.exec('BEGIN');
  try {
    const info = db
      .prepare(
        `INSERT INTO orders (
          order_code, user_id, customer_name, customer_phone, customer_email,
          shipping_address, note, payment_method, status, total_amount, coupon_code, discount_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
      )
      .run(
        orderCode,
        req.user?.id || null,
        String(customerName).trim(),
        String(customerPhone).trim(),
        String(customerEmail).trim(),
        String(shippingAddress).trim(),
        String(note).trim(),
        paymentMethod === 'BANKING' ? 'BANKING' : 'COD',
        finalAmount,
        appliedCouponCode,
        totalDiscount
      );

    if (couponRow) {
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(couponRow.id);
    }
    if (memberRow) {
      db.prepare('UPDATE users SET points = points + ?, total_spent = total_spent + ?, member_tier = ? WHERE id = ?').run(
        earnedPoints,
        finalAmount,
        nextTierId,
        memberRow.id
      );
    }

    const orderId = Number(info.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const ri of resolvedItems) {
      insertItem.run(orderId, ri.productId, ri.productName, ri.unitPrice, ri.quantity, ri.subtotal);
      deductInventory(db, ri);
    }

    db.exec('COMMIT');

    const orderPayload = {
      id: orderId,
      orderCode,
      status: 'pending',
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: String(customerEmail).trim(),
      shippingAddress: String(shippingAddress).trim(),
      note: String(note).trim(),
      subtotal: totalAmount,
      couponCode: appliedCouponCode,
      discountAmount: totalDiscount,
      memberDiscount,
      earnedPoints,
      totalAmount: finalAmount,
      paymentMethod: paymentMethod === 'BANKING' ? 'BANKING' : 'COD',
      items: resolvedItems.map(({ allocations, ...line }) => line),
    };

    const emailStatus = await sendOrderConfirmationEmail(orderPayload);

    res.status(201).json({
      order: {
        ...orderPayload,
        emailStatus,
      },
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: `Không thể tạo đơn hàng: ${err.message}` });
  }
});

router.get('/my', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, order_code as orderCode, customer_name as customerName, customer_phone as customerPhone,
              shipping_address as shippingAddress, payment_method as paymentMethod, status,
              total_amount as totalAmount, created_at as createdAt
       FROM orders WHERE user_id = ? ORDER BY id DESC`
    )
    .all(req.user.id);

  const orders = rows.map((o) => ({ ...o, items: loadOrderItems(o.id) }));
  res.json({ orders });
});

router.get('/', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, order_code as orderCode, customer_name as customerName, customer_phone as customerPhone,
              customer_email as customerEmail, shipping_address as shippingAddress, note,
              payment_method as paymentMethod, status, total_amount as totalAmount,
              created_at as createdAt, updated_at as updatedAt
       FROM orders ORDER BY id DESC`
    )
    .all();

  const orders = rows.map((o) => ({ ...o, items: loadOrderItems(o.id) }));
  res.json({ orders });
});

router.patch('/:id/status', requireAdmin, (req, res) => {
  const allowed = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
  }
  const info = db
    .prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .run(status, Number(req.params.id));
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
  }
  res.json({ ok: true, status });
});

export default router;
