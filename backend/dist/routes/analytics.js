import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { getAnalyticsSummary, getDailySeries, getMerchantBusinessId } from '../services/cashflowService.js';
const router = Router();
router.use(requireAuth);
router.get('/summary', (req, res) => {
    const businessId = getMerchantBusinessId(req.user.merchantId);
    if (!businessId) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    res.json(getAnalyticsSummary(businessId));
});
router.get('/daily', (req, res) => {
    const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));
    const businessId = getMerchantBusinessId(req.user.merchantId);
    if (!businessId) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    res.json({ days, series: getDailySeries(businessId, days), isSimulated: true });
});
router.get('/transactions', (req, res) => {
    const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 30));
    const businessId = getMerchantBusinessId(req.user.merchantId);
    if (!businessId) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    const db = getDb();
    const transactions = db
        .prepare('SELECT * FROM transactions WHERE business_id = ? ORDER BY txn_date DESC, id DESC LIMIT ?')
        .all(businessId, limit);
    res.json({ transactions, isSimulated: true });
});
export default router;
