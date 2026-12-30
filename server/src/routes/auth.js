import express from 'express';
import { db } from '../db.js';
import { hashPassword, requireAuth, signToken, verifyPassword } from '../auth.js';

const router = express.Router();

router.post('/register', (req, res) => {
  const { name, email, password, phone = '', address = '' } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();

  if (!cleanName || !cleanEmail || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên, email hợp lệ và mật khẩu ít nhất 6 ký tự.' });
  }

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (exists) {
    return res.status(409).json({ error: 'Email này đã được đăng ký.' });
  }

  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)')
    .run(cleanName, cleanEmail, hashPassword(String(password)), 'customer', String(phone).trim(), String(address).trim());

  const user = {
    id: Number(info.lastInsertRowid),
    name: cleanName,
    email: cleanEmail,
    role: 'customer',
    phone: String(phone).trim(),
    address: String(address).trim(),
  };
  const token = signToken({ sub: user.id, role: user.role });
  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
  }

  const row = db
    .prepare('SELECT id, name, email, password_hash, role, phone, address FROM users WHERE email = ?')
    .get(cleanEmail);
  if (!row || !verifyPassword(String(password), row.password_hash)) {
    return res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone,
    address: row.address,
  };
  const token = signToken({ sub: user.id, role: user.role });
  res.json({ token, user });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
