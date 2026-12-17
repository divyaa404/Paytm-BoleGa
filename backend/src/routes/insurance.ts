import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/products', (_req, res) => {
  const db = getDb();
  const products = db.prepare('SELECT * FROM insurance_products').all();
  res.json({ products, isSimulated: true });
});

router.post('/applications', (req: AuthRequest, res) => {
  const { productId } = req.body as { productId: string };
  if (!productId) {
    res.status(400).json({ error: 'productId is required' });
    return;
  }
  const db = getDb();
  const id = `insapp-${uuidv4().slice(0, 8)}`;
  const ref = `INS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  db.prepare(
    `INSERT INTO insurance_applications (id, reference_number, merchant_id, product_id, status)
     VALUES (?, ?, ?, ?, 'Submitted (Simulated)')`
  ).run(id, ref, req.user!.merchantId, productId);

  res.status(201).json({ id, referenceNumber: ref, status: 'Submitted (Simulated)', isSimulated: true });
});

export default router;
