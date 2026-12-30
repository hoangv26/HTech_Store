import express from 'express';
import { db } from '../db.js';
import { optionalAuth } from '../auth.js';
import { getAiStatus, getRecommendations, handleChat, smartSearch } from '../ai/engine.js';

const router = express.Router();

router.get('/status', (_req, res) => {
  res.json(getAiStatus());
});

router.post('/search', optionalAuth, (req, res) => {
  const { query = '', sessionId = 'guest' } = req.body || {};
  const result = smartSearch(query);

  if (query && String(query).trim().length >= 2) {
    db.prepare(
      `INSERT INTO user_events (session_id, user_id, event_type, category_slug, brand, query, price)
       VALUES (?, ?, 'search', ?, ?, ?, ?)`
    ).run(
      String(sessionId),
      req.user?.id || null,
      result.intent?.categories?.[0] || '',
      result.intent?.brands?.[0] || '',
      String(query).trim(),
      result.intent?.maxPrice || null
    );
  }

  res.json(result);
});

router.get('/recommendations', optionalAuth, (req, res) => {
  const { sessionId = '', productId = '', limit = '6' } = req.query;
  const data = getRecommendations({
    sessionId: String(sessionId),
    userId: req.user?.id || null,
    productId: productId ? Number(productId) : null,
    limit: Math.min(12, Math.max(1, Number(limit) || 6)),
  });
  res.json(data);
});

router.post('/events', optionalAuth, (req, res) => {
  const { sessionId = 'guest', eventType = 'view', productId = null, categorySlug = '', brand = '', query = '', price = null } = req.body || {};
  const validTypes = ['view', 'search', 'add_to_cart', 'chat'];
  if (!validTypes.includes(eventType)) {
    return res.status(400).json({ error: 'eventType không hợp lệ.' });
  }
  db.prepare(
    `INSERT INTO user_events (session_id, user_id, event_type, product_id, category_slug, brand, query, price)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    String(sessionId),
    req.user?.id || null,
    eventType,
    productId ? Number(productId) : null,
    String(categorySlug),
    String(brand),
    String(query),
    price ? Number(price) : null
  );
  res.json({ ok: true });
});

router.post('/chat', optionalAuth, async (req, res) => {
  const { message = '', sessionId = 'default-session', contextProductId = null } = req.body || {};
  const cleanMsg = String(message).trim();
  if (!cleanMsg) {
    return res.status(400).json({ error: 'Nội dung tin nhắn không được để trống.' });
  }
  try {
    const response = await handleChat({
      sessionId: String(sessionId),
      userId: req.user?.id || null,
      message: cleanMsg,
      contextProductId: contextProductId ? Number(contextProductId) : null,
    });
    res.json(response);
  } catch (err) {
    console.error('AI chat error:', err);
    res.status(500).json({ error: 'Trợ lý AI đang bận, vui lòng thử lại.' });
  }
});

export default router;
