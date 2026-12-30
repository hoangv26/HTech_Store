import express from 'express';
import { db } from '../db.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

const ALLOWED_MONTHS = [3, 6, 9, 12];
const ALLOWED_DOWN_PAYMENTS = [0, 20, 30, 40, 50];

export function calculateInstallment({ price, provider = 'credit_card', downPaymentPercent = 0, months = 6 }) {
  const cleanPrice = Math.max(0, Number(price || 0));
  const cleanMonths = ALLOWED_MONTHS.includes(Number(months)) ? Number(months) : 6;
  const cleanDownPct = ALLOWED_DOWN_PAYMENTS.includes(Number(downPaymentPercent))
    ? Number(downPaymentPercent)
    : provider === 'finance_company'
      ? 20
      : 0;

  const downPaymentAmount = Math.round((cleanPrice * cleanDownPct) / 100);
  const loanAmount = Math.max(0, cleanPrice - downPaymentAmount);

  // 0% monthly for credit card, flat 1.8%/month for finance company (demo standard rate)
  const monthlyRate = provider === 'finance_company' ? 1.8 : 0;
  const monthlyInterest = Math.round((loanAmount * monthlyRate) / 100);
  const monthlyPrincipal = cleanMonths > 0 ? Math.round(loanAmount / cleanMonths) : loanAmount;
  const monthlyPayment = monthlyPrincipal + monthlyInterest;
  const totalPayable = downPaymentAmount + monthlyPayment * cleanMonths;
  const interestTotal = Math.max(0, totalPayable - cleanPrice);

  return {
    productPrice: cleanPrice,
    provider,
    downPaymentPercent: cleanDownPct,
    downPaymentAmount,
    loanAmount,
    months: cleanMonths,
    interestRate: monthlyRate,
    monthlyPayment,
    interestTotal,
    totalPayable,
  };
}

// Public: submit installment registration
router.post('/', (req, res) => {
  const {
    productId = null,
    productName = '',
    productPrice = 0,
    storeSlug = 'all',
    provider = 'credit_card',
    downPaymentPercent = 0,
    months = 6,
    customerName = '',
    customerPhone = '',
    cccdLast4 = '',
    note = '',
  } = req.body || {};

  if (!customerName.trim() || !customerPhone.trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên và số điện thoại.' });
  }
  if (!ALLOWED_MONTHS.includes(Number(months))) {
    return res.status(400).json({ error: 'Kỳ hạn trả góp không hợp lệ (chọn 3, 6, 9 hoặc 12 tháng).' });
  }

  let resolvedPrice = Number(productPrice || 0);
  let resolvedName = String(productName || '').trim();
  if (productId) {
    const prod = db.prepare('SELECT id, name, price FROM products WHERE id = ?').get(Number(productId));
    if (prod) {
      resolvedName = resolvedName || prod.name;
      if (!resolvedPrice) resolvedPrice = prod.price;
    }
  }
  if (!resolvedName || resolvedPrice <= 0) {
    return res.status(400).json({ error: 'Thông tin sản phẩm trả góp không hợp lệ.' });
  }

  const calc = calculateInstallment({
    price: resolvedPrice,
    provider: provider === 'finance_company' ? 'finance_company' : 'credit_card',
    downPaymentPercent,
    months,
  });

  const requestCode = `TG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanCccd = String(cccdLast4 || '').replace(/\D/g, '').slice(-4);

  const info = db
    .prepare(
      `INSERT INTO installment_requests (
        request_code, product_id, product_name, product_price, store_slug,
        provider, down_payment_percent, down_payment_amount, months, interest_rate,
        monthly_payment, total_payable, customer_name, customer_phone, cccd_last4, note, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(
      requestCode,
      productId ? Number(productId) : null,
      resolvedName,
      calc.productPrice,
      String(storeSlug || 'all'),
      calc.provider,
      calc.downPaymentPercent,
      calc.downPaymentAmount,
      calc.months,
      calc.interestRate,
      calc.monthlyPayment,
      calc.totalPayable,
      customerName.trim(),
      customerPhone.trim(),
      cleanCccd,
      String(note || '').trim()
    );

  res.status(201).json({
    request: {
      id: Number(info.lastInsertRowid),
      requestCode,
      productName: resolvedName,
      status: 'pending',
      ...calc,
    },
  });
});

// Admin: list all installment requests
router.get('/', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, request_code as requestCode, product_id as productId, product_name as productName,
              product_price as productPrice, store_slug as storeSlug, provider,
              down_payment_percent as downPaymentPercent, down_payment_amount as downPaymentAmount,
              months, interest_rate as interestRate, monthly_payment as monthlyPayment,
              total_payable as totalPayable, customer_name as customerName,
              customer_phone as customerPhone, cccd_last4 as cccdLast4, note, status,
              created_at as createdAt
       FROM installment_requests
       ORDER BY id DESC`
    )
    .all();
  res.json({ requests: rows });
});

// Admin: update status
router.patch('/:id/status', requireAdmin, (req, res) => {
  const allowed = ['pending', 'approved', 'rejected'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
  }
  const info = db
    .prepare('UPDATE installment_requests SET status = ? WHERE id = ?')
    .run(status, Number(req.params.id));
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Không tìm thấy hồ sơ trả góp.' });
  }
  res.json({ ok: true, status });
});

export default router;
