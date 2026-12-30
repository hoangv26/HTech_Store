import express from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

export const MEMBER_TIERS = [
  {
    id: 'bronze',
    name: 'Thành viên',
    minSpent: 0,
    discountPercent: 0,
    pointsRate: 1, // % of order converted to points (1 point = 1,000đ)
    perks: [
      'Tích 1% giá trị đơn hàng thành điểm',
      'Áp dụng mã chào mừng WELCOME200 (-200.000₫)',
      'Đổi trả trong 15 ngày đối với lỗi NSX',
    ],
  },
  {
    id: 'silver',
    name: 'Bạc',
    minSpent: 10_000_000,
    discountPercent: 1,
    pointsRate: 1.5,
    perks: [
      'Giảm thêm 1% trực tiếp mọi đơn hàng',
      'Tích 1.5% giá trị đơn thành điểm',
      'Miễn phí vận chuyển cho mọi đơn hàng',
    ],
  },
  {
    id: 'gold',
    name: 'Vàng',
    minSpent: 30_000_000,
    discountPercent: 2,
    pointsRate: 2,
    perks: [
      'Giảm thêm 2% trực tiếp mọi đơn hàng',
      'Tích 2% giá trị đơn thành điểm',
      'Ưu tiên bảo hành nhanh & quà sinh nhật',
      'Miễn phí vệ sinh & cài đặt phần mềm',
    ],
  },
  {
    id: 'platinum',
    name: 'Kim cương',
    minSpent: 60_000_000,
    discountPercent: 3,
    pointsRate: 3,
    perks: [
      'Giảm thêm 3% trực tiếp mọi đơn hàng',
      'Tích 3% giá trị đơn thành điểm',
      'Đổi trả mở rộng lên đến 30 ngày',
      'Đường dây hỗ trợ kỹ thuật ưu tiên',
    ],
  },
];

export const REDEEM_REWARDS = [
  { id: 'r100', points: 100, discountValue: 100_000, minOrderAmount: 500_000, title: 'Voucher giảm 100.000₫' },
  { id: 'r200', points: 200, discountValue: 250_000, minOrderAmount: 1_500_000, title: 'Voucher giảm 250.000₫' },
  { id: 'r400', points: 400, discountValue: 550_000, minOrderAmount: 3_000_000, title: 'Voucher giảm 550.000₫' },
];

export function resolveTier(totalSpent = 0) {
  let current = MEMBER_TIERS[0];
  for (const t of MEMBER_TIERS) {
    if (totalSpent >= t.minSpent) current = t;
  }
  return current;
}

export function getMemberSummary(userId) {
  const user = db
    .prepare('SELECT id, name, email, role, points, total_spent, member_tier FROM users WHERE id = ?')
    .get(userId);
  if (!user) return null;

  const tier = resolveTier(user.total_spent);
  const idx = MEMBER_TIERS.findIndex((t) => t.id === tier.id);
  const nextTier = MEMBER_TIERS[idx + 1] || null;
  const remainingToNext = nextTier ? Math.max(0, nextTier.minSpent - user.total_spent) : 0;
  const progressPercent = nextTier
    ? Math.min(100, Math.round(((user.total_spent - tier.minSpent) / (nextTier.minSpent - tier.minSpent)) * 100))
    : 100;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    points: user.points || 0,
    totalSpent: user.total_spent || 0,
    tier,
    nextTier,
    remainingToNext,
    progressPercent,
    rewards: REDEEM_REWARDS,
  };
}

// Public: list all member tiers & redemption options
router.get('/tiers', (_req, res) => {
  res.json({ tiers: MEMBER_TIERS, rewards: REDEEM_REWARDS });
});

// Auth: current user's member profile
router.get('/me', requireAuth, (req, res) => {
  const summary = getMemberSummary(req.user.id);
  res.json({ member: summary });
});

// Auth: redeem points into a real usable coupon code
router.post('/redeem', requireAuth, (req, res) => {
  const { rewardId } = req.body || {};
  const reward = REDEEM_REWARDS.find((r) => r.id === rewardId);
  if (!reward) {
    return res.status(400).json({ error: 'Gói đổi điểm không hợp lệ.' });
  }

  const user = db.prepare('SELECT id, points FROM users WHERE id = ?').get(req.user.id);
  if (!user || (user.points || 0) < reward.points) {
    return res.status(400).json({ error: `Bạn cần tối thiểu ${reward.points} điểm để đổi voucher này.` });
  }

  const code = `MB${reward.discountValue / 1000}K-${Math.floor(100 + Math.random() * 900)}`;

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET points = points - ? WHERE id = ?').run(reward.points, req.user.id);
    db.prepare(
      `INSERT INTO coupons (code, title, description, discount_type, discount_value, min_order_amount, usage_limit, active, expires_at)
       VALUES (?, ?, ?, 'fixed', ?, ?, 1, 1, '2027-12-31')`
    ).run(
      code,
      reward.title,
      `Đổi từ ${reward.points} điểm thành viên HTech Member.`,
      reward.discountValue,
      reward.minOrderAmount
    );
    db.exec('COMMIT');
    res.status(201).json({
      code,
      reward,
      member: getMemberSummary(req.user.id),
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: `Không thể đổi điểm: ${err.message}` });
  }
});

export default router;
