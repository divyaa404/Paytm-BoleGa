import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.use(requireAdmin);

router.get('/overview', (_req, res) => {
  const db = getDb();
  const merchantsCount = (db.prepare('SELECT COUNT(*) as c FROM merchants').get() as { c: number }).c;
  const loanAppsCount = (db.prepare('SELECT COUNT(*) as c FROM loan_applications').get() as { c: number }).c;
  const insuranceAppsCount = (db.prepare('SELECT COUNT(*) as c FROM insurance_applications').get() as { c: number }).c;
  const claimsCount = (db.prepare('SELECT COUNT(*) as c FROM claims').get() as { c: number }).c;
  const conversationsCount = (db.prepare('SELECT COUNT(*) as c FROM conversations').get() as { c: number }).c;
  const supportCount = (db.prepare('SELECT COUNT(*) as c FROM support_requests').get() as { c: number }).c;

  const languageDist = db
    .prepare('SELECT language, COUNT(*) as count FROM conversations GROUP BY language')
    .all();

  const intentDist = db
    .prepare(
      "SELECT intent, COUNT(*) as count FROM conversation_messages WHERE intent IS NOT NULL GROUP BY intent ORDER BY count DESC"
    )
    .all();

  const statusDist = db
    .prepare('SELECT status, COUNT(*) as count FROM loan_applications GROUP BY status')
    .all();

  res.json({
    totals: {
      merchants: merchantsCount,
      loanApplications: loanAppsCount,
      insuranceApplications: insuranceAppsCount,
      claims: claimsCount,
      conversations: conversationsCount,
      supportRequests: supportCount,
    },
    languageDistribution: languageDist,
    intentDistribution: intentDist,
    applicationStatusDistribution: statusDist,
  });
});

router.get('/applications', (_req, res) => {
  const db = getDb();
  const applications = db
    .prepare(
      `SELECT la.*, u.name as merchant_name, b.business_name, lp.product_name
       FROM loan_applications la
       JOIN merchants m ON la.merchant_id = m.id
       JOIN users u ON m.user_id = u.id
       LEFT JOIN businesses b ON b.merchant_id = m.id
       JOIN loan_products lp ON la.product_id = lp.id
       ORDER BY la.created_at DESC`
    )
    .all();
  res.json({ applications });
});

router.get('/conversations', (_req, res) => {
  const db = getDb();
  const conversations = db
    .prepare(
      `SELECT c.*, u.name as merchant_name,
        (SELECT COUNT(*) FROM conversation_messages cm WHERE cm.conversation_id = c.id) as message_count
       FROM conversations c
       JOIN merchants m ON c.merchant_id = m.id
       JOIN users u ON m.user_id = u.id
       ORDER BY c.updated_at DESC`
    )
    .all();
  res.json({ conversations });
});

router.get('/consents', (_req, res) => {
  const db = getDb();
  const consents = db
    .prepare(
      `SELECT cl.*, u.name as merchant_name
       FROM consent_logs cl
       JOIN merchants m ON cl.merchant_id = m.id
       JOIN users u ON m.user_id = u.id
       ORDER BY cl.created_at DESC`
    )
    .all();
  res.json({ consents });
});

export default router;
