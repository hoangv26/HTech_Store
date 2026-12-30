import express from 'express';
import { db } from '../db.js';

const router = express.Router();

router.get('/', (_req, res) => {
  const stores = db
    .prepare(
      `SELECT
        s.id, s.slug, s.name, s.city, s.address, s.phone, s.open_hours as openHours,
        COALESCE(SUM(pss.stock), 0) as totalStock,
        COUNT(DISTINCT CASE WHEN pss.stock > 0 THEN pss.product_id END) as availableProducts
       FROM stores s
       LEFT JOIN product_store_stock pss ON pss.store_id = s.id
       GROUP BY s.id
       ORDER BY s.id ASC`
    )
    .all();

  res.json({ stores });
});

export default router;
