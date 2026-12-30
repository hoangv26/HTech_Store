import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { seedDatabase } from './seed.js';
import authRoutes from './routes/auth.js';
import productsRoutes from './routes/products.js';
import ordersRoutes from './routes/orders.js';
import aiRoutes from './routes/ai.js';
import adminRoutes from './routes/admin.js';
import storesRoutes from './routes/stores.js';
import couponsRoutes from './routes/coupons.js';
import installmentsRoutes from './routes/installments.js';
import memberRoutes from './routes/member.js';
import tradeInRoutes from './routes/tradein.js';
import { getAiStatus } from './ai/engine.js';

// Initialize schema and seed demo data automatically on first start
seedDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'TechPulse AI API',
    ai: getAiStatus(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/stores', storesRoutes);
app.use('/api/coupons', couponsRoutes);
app.use('/api/installments', installmentsRoutes);
app.use('/api/member', memberRoutes);
app.use('/api/tradein', tradeInRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Đã xảy ra lỗi máy chủ.' });
});

app.listen(PORT, () => {
  console.log(`TechPulse AI server running on http://localhost:${PORT}`);
});
