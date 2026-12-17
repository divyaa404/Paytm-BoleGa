import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { calculateLoan, InterestType, RepaymentFrequency } from '../services/loanCalculator.js';
import { evaluateEligibility } from '../services/eligibilityEngine.js';

const router = Router();
router.use(requireAuth);

router.get('/products', (_req, res) => {
  const db = getDb();
  const products = db.prepare('SELECT * FROM loan_products').all();
  res.json({ products, isSimulated: true });
});

router.post('/calculate', (req, res) => {
  try {
    const { principal, tenureMonths, annualInterestRate, interestType, processingFeePct, frequency } = req.body as {
      principal: number;
      tenureMonths: number;
      annualInterestRate: number;
      interestType: InterestType;
      processingFeePct: number;
      frequency: RepaymentFrequency;
    };

    const result = calculateLoan({
      principal: Number(principal),
      tenureMonths: Number(tenureMonths),
      annualInterestRate: Number(annualInterestRate),
      interestType: interestType || 'FLAT',
      processingFeePct: Number(processingFeePct ?? 2),
      frequency: frequency || 'MONTHLY',
    });

    res.json({ ...result, isSimulated: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post('/eligibility', (req: AuthRequest, res) => {
  try {
    const { requestedAmount, tenureMonths, frequency, purpose } = req.body as {
      requestedAmount: number;
      tenureMonths: number;
      frequency?: RepaymentFrequency;
      purpose?: string;
    };

    const result = evaluateEligibility({
      merchantId: req.user!.merchantId!,
      requestedAmount: Number(requestedAmount),
      tenureMonths: Number(tenureMonths),
      frequency: frequency || 'MONTHLY',
      purpose: purpose || 'WORKING_CAPITAL',
    });

    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post('/applications', (req: AuthRequest, res) => {
  const { productId, requestedAmount, tenureMonths, frequency, purpose, consentConfirmed } = req.body as {
    productId: string;
    requestedAmount: number;
    tenureMonths: number;
    frequency: RepaymentFrequency;
    purpose: string;
    consentConfirmed: boolean;
  };

  if (!consentConfirmed) {
    res.status(400).json({ error: 'Explicit user confirmation and consent are required before submission.' });
    return;
  }

  const db = getDb();
  const product = db.prepare('SELECT * FROM loan_products WHERE id = ?').get(productId) as
    | {
        id: string;
        annual_interest_rate: number;
        interest_type: InterestType;
        processing_fee_pct: number;
      }
    | undefined;

  if (!product) {
    res.status(404).json({ error: 'Loan product not found' });
    return;
  }

  const calc = calculateLoan({
    principal: Number(requestedAmount),
    tenureMonths: Number(tenureMonths),
    annualInterestRate: product.annual_interest_rate,
    interestType: product.interest_type,
    processingFeePct: product.processing_fee_pct,
    frequency: frequency || 'MONTHLY',
  });

  const consentId = `consent-${uuidv4().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO consent_logs (id, merchant_id, action_type, consent_text, granted, metadata_json)
     VALUES (?, ?, 'LOAN_APPLICATION_SUBMISSION', ?, 1, ?)`
  ).run(
    consentId,
    req.user!.merchantId,
    `Explicitly confirmed simulated loan application for ₹${requestedAmount} (${tenureMonths} months).`,
    JSON.stringify({ productId, requestedAmount, tenureMonths })
  );

  const appId = `app-${uuidv4().slice(0, 8)}`;
  const refNum = `BLG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const todayStr = new Date().toISOString().split('T')[0];

  const timeline = [
    { stage: 'Submitted', date: todayStr, note: 'Application submitted via Paytm BoleGA' },
    { stage: 'Under Review', date: todayStr, note: 'Simulated partner evaluation in progress' },
  ];

  db.prepare(
    `INSERT INTO loan_applications (
      id, reference_number, merchant_id, product_id, requested_amount,
      tenure_months, repayment_frequency, purpose, annual_interest_rate,
      interest_type, processing_fee, total_interest, total_repayment,
      instalment_amount, status, consent_id, timeline_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    appId,
    refNum,
    req.user!.merchantId,
    product.id,
    calc.principal,
    calc.tenureMonths,
    calc.frequency,
    purpose || 'WORKING_CAPITAL',
    calc.annualInterestRate,
    calc.interestType,
    calc.processingFee,
    calc.totalInterest,
    calc.totalRepayment,
    calc.instalmentAmount,
    'Submitted',
    consentId,
    JSON.stringify(timeline)
  );

  const insertSched = db.prepare(
    `INSERT INTO repayment_schedules (id, application_id, instalment_number, due_date, principal_component, interest_component, total_due, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  calc.schedule.forEach((s, idx) => {
    insertSched.run(
      `sched-${uuidv4().slice(0, 8)}`,
      appId,
      s.instalmentNumber,
      s.dueDate,
      s.principalComponent,
      s.interestComponent,
      s.totalDue,
      idx === 0 ? 'UPCOMING' : 'PENDING'
    );
  });

  res.status(201).json({
    id: appId,
    referenceNumber: refNum,
    status: 'Submitted',
    calculation: calc,
    isSimulated: true,
    note: 'Simulated application recorded. No real money has been disbursed.',
  });
});

router.get('/applications', (req: AuthRequest, res) => {
  const db = getDb();
  const applications = db
    .prepare(
      `SELECT la.*, lp.product_name, lp.partner_name
       FROM loan_applications la
       JOIN loan_products lp ON la.product_id = lp.id
       WHERE la.merchant_id = ?
       ORDER BY la.created_at DESC`
    )
    .all(req.user!.merchantId);
  res.json({ applications, isSimulated: true });
});

router.get('/applications/:id', (req: AuthRequest, res) => {
  const db = getDb();
  const app = db
    .prepare(
      `SELECT la.*, lp.product_name, lp.partner_name
       FROM loan_applications la
       JOIN loan_products lp ON la.product_id = lp.id
       WHERE la.id = ? AND la.merchant_id = ?`
    )
    .get(String(req.params.id), req.user!.merchantId);

  if (!app) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  const schedule = db
    .prepare('SELECT * FROM repayment_schedules WHERE application_id = ? ORDER BY instalment_number ASC')
    .all(String(req.params.id));

  res.json({ application: app, schedule, isSimulated: true });
});

export default router;
