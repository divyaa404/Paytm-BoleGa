import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req: AuthRequest, res) => {
  const db = getDb();
  const records = db
    .prepare(
      `SELECT rr.*, la.reference_number
       FROM repayment_records rr
       JOIN loan_applications la ON rr.application_id = la.id
       WHERE rr.merchant_id = ?
       ORDER BY rr.payment_date DESC`
    )
    .all(req.user!.merchantId);

  const upcoming = db
    .prepare(
      `SELECT rs.*, la.reference_number, la.product_id
       FROM repayment_schedules rs
       JOIN loan_applications la ON rs.application_id = la.id
       WHERE la.merchant_id = ? AND rs.status IN ('UPCOMING', 'PENDING')
       ORDER BY rs.due_date ASC`
    )
    .all(req.user!.merchantId);

  res.json({ records, upcoming, isSimulated: true });
});

router.get('/summary', (req: AuthRequest, res) => {
  const db = getDb();
  const paidRow = db
    .prepare('SELECT COALESCE(SUM(amount_paid), 0) as total_paid FROM repayment_records WHERE merchant_id = ?')
    .get(req.user!.merchantId) as { total_paid: number };

  const dueRow = db
    .prepare(
      `SELECT COALESCE(SUM(rs.total_due), 0) as outstanding
       FROM repayment_schedules rs
       JOIN loan_applications la ON rs.application_id = la.id
       WHERE la.merchant_id = ? AND rs.status IN ('UPCOMING', 'PENDING')`
    )
    .get(req.user!.merchantId) as { outstanding: number };

  res.json({
    totalRepaid: Math.round(paidRow.total_paid),
    outstandingBalance: Math.round(dueRow.outstanding),
    isSimulated: true,
  });
});

export default router;
