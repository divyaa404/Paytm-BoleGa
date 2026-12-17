import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { seedDatabase } from './db/seed.js';
import authRouter from './routes/auth.js';
import merchantRouter from './routes/merchant.js';
import analyticsRouter from './routes/analytics.js';
import conversationsRouter from './routes/conversations.js';
import loansRouter from './routes/loans.js';
import insuranceRouter from './routes/insurance.js';
import claimsRouter from './routes/claims.js';
import repaymentsRouter from './routes/repayments.js';
import adminRouter from './routes/admin.js';
dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());
// Initialize & seed SQLite database on startup if empty
seedDatabase(false);
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'Paytm BoleGA API',
        speechMode: process.env.SARVAM_API_KEY ? 'sarvam_configured' : 'browser_and_demo_fallback',
        llmMode: process.env.GEMINI_API_KEY ? 'gemini_configured' : 'deterministic_orchestrator',
    });
});
app.use('/api/auth', authRouter);
app.use('/api/merchant', merchantRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/loans', loansRouter);
app.use('/api/insurance', insuranceRouter);
app.use('/api/claims', claimsRouter);
app.use('/api/repayments', repaymentsRouter);
app.use('/api/admin', adminRouter);
if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`Paytm BoleGA Backend running on http://localhost:${PORT}`);
    });
}
export default app;
