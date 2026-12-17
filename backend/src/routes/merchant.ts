import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { getAnalyticsSummary, getDailySeries, getMerchantBusinessId } from '../services/cashflowService.js';

const router = Router();
router.use(requireAuth);

router.get('/profile', (req: AuthRequest, res) => {
  const db = getDb();
  const merchantId = req.user?.merchantId;
  if (!merchantId) {
    res.status(400).json({ error: 'Merchant profile not available for this role' });
    return;
  }

  const user = db.prepare('SELECT id, name, mobile, preferred_language, is_demo FROM users WHERE id = ?').get(req.user!.userId);
  const merchant = db.prepare('SELECT * FROM merchants WHERE id = ?').get(merchantId);
  const business = db.prepare('SELECT * FROM businesses WHERE merchant_id = ?').get(merchantId);

  res.json({ user, merchant, business });
});

router.patch('/profile', (req: AuthRequest, res) => {
  const { preferredLanguage } = req.body as { preferredLanguage?: string };
  if (preferredLanguage) {
    const db = getDb();
    db.prepare('UPDATE users SET preferred_language = ? WHERE id = ?').run(preferredLanguage, req.user!.userId);
  }
  res.json({ success: true });
});

router.get('/dashboard', (req: AuthRequest, res) => {
  const db = getDb();
  const merchantId = req.user?.merchantId;
  if (!merchantId) {
    res.status(400).json({ error: 'Merchant ID required' });
    return;
  }

  const businessId = getMerchantBusinessId(merchantId);
  if (!businessId) {
    res.status(404).json({ error: 'Business not found' });
    return;
  }

  const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(businessId);
  const summary = getAnalyticsSummary(businessId);
  const dailySeries = getDailySeries(businessId, 14);
  const recentTransactions = db
    .prepare('SELECT * FROM transactions WHERE business_id = ? ORDER BY txn_date DESC, id DESC LIMIT 8')
    .all(businessId);
  const activeApplications = db
    .prepare('SELECT * FROM loan_applications WHERE merchant_id = ? ORDER BY created_at DESC LIMIT 3')
    .all(merchantId);
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE merchant_id = ? ORDER BY created_at DESC LIMIT 5')
    .all(merchantId);

  res.json({
    business,
    summary,
    dailySeries,
    recentTransactions,
    activeApplications,
    notifications,
    isSimulated: true,
  });
});

router.get('/consents', (req: AuthRequest, res) => {
  const db = getDb();
  const logs = db
    .prepare('SELECT * FROM consent_logs WHERE merchant_id = ? ORDER BY created_at DESC')
    .all(req.user!.merchantId);
  res.json({ consents: logs });
});

router.post('/support', (req: AuthRequest, res) => {
  const { subject, message } = req.body as { subject: string; message: string };
  if (!subject || !message) {
    res.status(400).json({ error: 'Subject and message are required' });
    return;
  }
  const db = getDb();
  const id = `sup-${uuidv4().slice(0, 8)}`;
  db.prepare('INSERT INTO support_requests (id, merchant_id, subject, message) VALUES (?, ?, ?, ?)').run(
    id,
    req.user!.merchantId,
    subject,
    message
  );
  res.status(201).json({ id, status: 'OPEN' });
});

export default router;
