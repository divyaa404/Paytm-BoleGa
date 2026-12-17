import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.post('/', (req: AuthRequest, res) => {
  const { category, description, estimatedLoss } = req.body as {
    category: string;
    description: string;
    estimatedLoss?: number;
  };

  if (!category || !description) {
    res.status(400).json({ error: 'Category and description are required' });
    return;
  }

  const db = getDb();
  const id = `clm-${uuidv4().slice(0, 8)}`;
  const ref = `CLM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const todayStr = new Date().toISOString().split('T')[0];

  const checklist = [
    'Merchant ID & Shop Registration Copy',
    'Photos of damaged stock/equipment',
    'FIR / Police Report (for theft claims)',
    'Purchase invoices or stock register',
  ];

  const timeline = [
    { stage: 'Registered (Simulated)', date: todayStr, note: 'Claim registered via Paytm BoleGA' },
  ];

  db.prepare(
    `INSERT INTO claims (id, reference_number, merchant_id, category, description, estimated_loss, checklist_json, status, timeline_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Registered (Simulated)', ?)`
  ).run(
    id,
    ref,
    req.user!.merchantId,
    category,
    description,
    Number(estimatedLoss || 0),
    JSON.stringify(checklist),
    JSON.stringify(timeline)
  );

  res.status(201).json({ id, referenceNumber: ref, status: 'Registered (Simulated)', checklist, isSimulated: true });
});

router.get('/', (req: AuthRequest, res) => {
  const db = getDb();
  const claims = db
    .prepare('SELECT * FROM claims WHERE merchant_id = ? ORDER BY created_at DESC')
    .all(req.user!.merchantId);
  res.json({ claims, isSimulated: true });
});

router.get('/:id', (req: AuthRequest, res) => {
  const db = getDb();
  const claim = db
    .prepare('SELECT * FROM claims WHERE id = ? AND merchant_id = ?')
    .get(String(req.params.id), req.user!.merchantId);
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  res.json({ claim, isSimulated: true });
});

export default router;
