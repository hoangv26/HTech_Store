import express from 'express';
import { db, getSetting, setSetting } from '../db.js';
import { requireAdmin } from '../auth.js';
import { getAiStatus } from '../ai/engine.js';
import { getSmtpConfig, isSmtpConfigured, sendTestEmail } from '../mailer.js';

const router = express.Router();

router.use(requireAdmin);

router.get('/stats', (_req, res) => {
  const totalRevenue =
    db
      .prepare("SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE status != 'cancelled'")
      .get().total || 0;

  const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
  const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get().count;
  const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  const totalCustomers = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'customer'").get().count;
  const totalAiChats = db.prepare("SELECT COUNT(*) as count FROM chat_messages WHERE role = 'user'").get().count;
  const totalSmartSearches = db.prepare("SELECT COUNT(*) as count FROM user_events WHERE event_type = 'search'").get().count;

  const ordersByStatus = db
    .prepare('SELECT status, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as amount FROM orders GROUP BY status')
    .all();

  const lowStockProducts = db
    .prepare(
      `SELECT id, sku, name, stock, price, brand
       FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 6`
    )
    .all();

  const topProducts = db
    .prepare(
      `SELECT oi.product_id as productId, oi.product_name as name, SUM(oi.quantity) as soldQty, SUM(oi.subtotal) as revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.status != 'cancelled'
       GROUP BY oi.product_id, oi.product_name
       ORDER BY revenue DESC
       LIMIT 5`
    )
    .all();

  const recentChats = db
    .prepare(
      `SELECT m.id, m.session_id as sessionId, m.content, m.provider, m.created_at as createdAt
       FROM chat_messages m
       WHERE m.role = 'user'
       ORDER BY m.id DESC
       LIMIT 10`
    )
    .all();

  res.json({
    kpis: {
      totalRevenue,
      totalOrders,
      pendingOrders,
      totalProducts,
      totalCustomers,
      totalAiChats,
      totalSmartSearches,
    },
    ordersByStatus,
    lowStockProducts,
    topProducts,
    recentChats,
    aiStatus: getAiStatus(),
  });
});

router.get('/ai-settings', (_req, res) => {
  res.json({
    aiProvider: getSetting('ai_provider', 'auto'),
    geminiModel: getSetting('gemini_model', 'gemini-2.5-flash'),
    openaiModel: getSetting('openai_model', 'gpt-4o-mini'),
    hasGeminiKey: Boolean(getSetting('gemini_api_key', '') || process.env.GEMINI_API_KEY),
    hasOpenaiKey: Boolean(getSetting('openai_api_key', '') || process.env.OPENAI_API_KEY),
    status: getAiStatus(),
  });
});

router.put('/ai-settings', (req, res) => {
  const { aiProvider, geminiApiKey, openaiApiKey, geminiModel, openaiModel } = req.body || {};
  if (aiProvider && ['auto', 'local', 'gemini', 'openai'].includes(aiProvider)) {
    setSetting('ai_provider', aiProvider);
  }
  if (geminiModel) setSetting('gemini_model', String(geminiModel).trim());
  if (openaiModel) setSetting('openai_model', String(openaiModel).trim());
  if (typeof geminiApiKey === 'string' && geminiApiKey.trim() !== '') {
    setSetting('gemini_api_key', geminiApiKey.trim());
  }
  if (typeof openaiApiKey === 'string' && openaiApiKey.trim() !== '') {
    setSetting('openai_api_key', openaiApiKey.trim());
  }
  res.json({ ok: true, status: getAiStatus() });
});

router.post('/ai-test', async (_req, res) => {
  const geminiKey = getSetting('gemini_api_key', '') || process.env.GEMINI_API_KEY || '';
  const model = getSetting('gemini_model', process.env.GEMINI_MODEL || 'gemini-2.5-flash');
  if (!geminiKey) {
    return res.status(400).json({ ok: false, error: 'Chưa có Gemini API Key. Hãy nhập key và bấm Lưu trước.' });
  }
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Trả lời ngắn 1 câu tiếng Việt: Xin chào, kết nối thành công!' }] }],
      }),
    });
    const text = await r.text();
    if (!r.ok) {
      return res.status(400).json({
        ok: false,
        status: r.status,
        error: `Gemini trả về lỗi HTTP ${r.status}: ${text.slice(0, 260)}`,
      });
    }
    const data = JSON.parse(text);
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Kết nối thành công!';
    res.json({ ok: true, model, reply });
  } catch (err) {
    res.status(500).json({ ok: false, error: `Lỗi kết nối mạng: ${err.message}` });
  }
});

router.get('/email-settings', (_req, res) => {
  const cfg = getSmtpConfig();
  res.json({
    smtpHost: cfg.host,
    smtpPort: String(cfg.port),
    smtpUser: cfg.user,
    smtpFrom: cfg.from,
    hasSmtpPass: Boolean(cfg.pass),
    configured: isSmtpConfigured(),
  });
});

router.put('/email-settings', (req, res) => {
  const { smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom } = req.body || {};
  if (smtpHost !== undefined) setSetting('smtp_host', String(smtpHost).trim());
  if (smtpPort !== undefined) setSetting('smtp_port', String(smtpPort).trim());
  if (smtpUser !== undefined) setSetting('smtp_user', String(smtpUser).trim());
  if (smtpFrom !== undefined) setSetting('smtp_from', String(smtpFrom).trim());
  if (typeof smtpPass === 'string' && smtpPass.trim() !== '') {
    setSetting('smtp_pass', smtpPass.trim());
  }
  res.json({ ok: true, configured: isSmtpConfigured() });
});

router.post('/email-test', async (req, res) => {
  const to = String(req.body?.to || getSmtpConfig().user || '').trim();
  if (!to) {
    return res.status(400).json({ ok: false, error: 'Vui lòng nhập email nhận thử.' });
  }
  try {
    await sendTestEmail(to);
    res.json({ ok: true, message: `Đã gửi email thử tới ${to}. Kiểm tra hộp thư nhé!` });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

export default router;
