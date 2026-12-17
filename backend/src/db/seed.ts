import { getDb } from './database.js';
import { initializeSchema } from './schema.js';
import { calculateLoan } from '../services/loanCalculator.js';

export function seedDatabase(force = false): void {
  initializeSchema();
  const db = getDb();

  const existingUser = db.prepare("SELECT id FROM users WHERE mobile = '9876543210'").get();
  if (existingUser && !force) {
    return;
  }

  if (force) {
    db.exec(`
      DELETE FROM support_requests;
      DELETE FROM notifications;
      DELETE FROM consent_logs;
      DELETE FROM claims;
      DELETE FROM insurance_applications;
      DELETE FROM insurance_products;
      DELETE FROM repayment_records;
      DELETE FROM repayment_schedules;
      DELETE FROM loan_applications;
      DELETE FROM loan_products;
      DELETE FROM conversation_messages;
      DELETE FROM conversations;
      DELETE FROM transactions;
      DELETE FROM businesses;
      DELETE FROM merchants;
      DELETE FROM users;
    `);
  }

  // 1. Users: Demo Merchant (Rahul Sharma) + Demo Admin
  db.prepare(`
    INSERT INTO users (id, mobile, name, role, preferred_language, is_demo)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('user-rahul', '9876543210', 'Rahul Sharma', 'merchant', 'hi', 1);

  db.prepare(`
    INSERT INTO users (id, mobile, name, role, preferred_language, is_demo)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('user-admin', '9999900000', 'BoleGA Admin', 'admin', 'en', 1);

  // 2. Merchant
  db.prepare(`
    INSERT INTO merchants (id, user_id, kyc_status, onboarding_completed, credit_score_band)
    VALUES (?, ?, ?, ?, ?)
  `).run('merch-rahul', 'user-rahul', 'DEMO_VERIFIED', 1, 'GOOD_SIMULATED');

  // 3. Business
  db.prepare(`
    INSERT INTO businesses (id, merchant_id, business_name, business_type, location, payment_method, business_age_years, monthly_turnover_estimate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'biz-rahul',
    'merch-rahul',
    'Rahul General Stores',
    'Kirana Store',
    'Mumbai, Maharashtra',
    'QR-based collections',
    3,
    180000
  );

  // 4. Seed 90 days of realistic daily transactions
  // Last 30 days: ~180,000 total (avg ~6,000/day, 26 active days, ~12% lower than previous 30 days ~204,500)
  const today = new Date();
  const insertTxn = db.prepare(`
    INSERT INTO transactions (id, business_id, amount, txn_type, payment_mode, customer_label, category, txn_date)
    VALUES (?, ?, ?, 'CREDIT', ?, ?, 'SALE', ?)
  `);

  const paymentModes = ['UPI_QR', 'UPI_QR', 'UPI_QR', 'PAYTM_WALLET', 'CARD_POS'];
  const customerLabels = [
    'Walk-in Customer',
    'Ramesh Patel',
    'Sunita Devi',
    'Amit Verma',
    'Priya Nair',
    'Suresh Gupta',
    'Neha Joshi',
    'Vikram Singh',
  ];

  let txnCounter = 1;
  db.exec('BEGIN TRANSACTION;');
  try {
    for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      const dateStr = d.toISOString().split('T')[0];

      // Make ~4 days in the last 30 days inactive (e.g. Tuesdays/closed days) so active days = 26
      if (daysAgo < 30 && (daysAgo === 4 || daysAgo === 11 || daysAgo === 18 || daysAgo === 25)) {
        continue;
      }

      // Target daily total:
      // daysAgo < 30: ~6,923 on active days -> 26 * 6923 ≈ 180,000 (avg 6,000/day over 30 days)
      // daysAgo 30..59: ~6,820/day -> 30 * 6820 ≈ 204,600 (so last 30 days is ~ -12% vs prev 30 days)
      // daysAgo 60..89: ~6,400/day
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      const baseDaily = daysAgo < 30 ? 6700 : daysAgo < 60 ? 6700 : 6300;
      const weekendBoost = isWeekend ? 1.18 : 0.95;
      const targetDaily = Math.round(baseDaily * weekendBoost + ((daysAgo * 137) % 700) - 350);

      const numTxns = 4 + (daysAgo % 3);
      let remaining = targetDaily;

      for (let t = 0; t < numTxns; t++) {
        const isLast = t === numTxns - 1;
        const amt = isLast
          ? Math.max(120, remaining)
          : Math.round((targetDaily / numTxns) * (0.7 + ((t + daysAgo) % 5) * 0.15));
        remaining -= amt;

        const mode = paymentModes[(txnCounter + t) % paymentModes.length];
        const label = customerLabels[(txnCounter + t) % customerLabels.length];

        insertTxn.run(
          `txn-${String(txnCounter).padStart(4, '0')}`,
          'biz-rahul',
          amt,
          mode,
          label,
          dateStr
        );
        txnCounter++;
      }
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  // 5. Loan Products (Mock Lending Partners)
  const insertLoanProd = db.prepare(`
    INSERT INTO loan_products (
      id, partner_name, product_name, min_amount, max_amount,
      min_tenure_months, max_tenure_months, annual_interest_rate,
      interest_type, processing_fee_pct, early_repayment_note, conditions_json, is_simulated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertLoanProd.run(
    'lp-1',
    'Paytm Partner NBFC (Simulated)',
    'Vyapar Working Capital Lite',
    5000,
    50000,
    3,
    12,
    18,
    'FLAT',
    2,
    'Zero foreclosure charges after 30 days in this simulated offer.',
    JSON.stringify([
      'Illustrative offer for demo purposes only — not a guaranteed approval.',
      'Requires active QR collections for at least 6 months.',
      'Daily or weekly auto-deduction from settlement account.',
    ])
  );

  insertLoanProd.run(
    'lp-2',
    'Janata Microfinance Partner (Simulated)',
    'Kirana Stock Booster',
    10000,
    100000,
    3,
    18,
    20,
    'REDUCING',
    1.5,
    '2% early closure fee if closed within first 3 months (simulated).',
    JSON.stringify([
      'Illustrative reducing-balance offer for demo purposes.',
      'Suitable for bulk inventory & festival stock purchase.',
      'Final sanction subject to partner KYC & credit bureau check.',
    ])
  );

  insertLoanProd.run(
    'lp-3',
    'Suraksha FinServe (Simulated)',
    'Quick Dukaan Credit',
    5000,
    35000,
    1,
    6,
    16,
    'FLAT',
    1.0,
    'No prepayment penalty at any time (simulated).',
    JSON.stringify([
      'Short-term bridge credit for urgent shop expenses.',
      'Illustrative terms only.',
    ])
  );

  // 6. Seed 1 existing simulated loan application & repayment history for Post-Loan Companion
  const calc = calculateLoan({
    principal: 15000,
    tenureMonths: 3,
    annualInterestRate: 18,
    interestType: 'FLAT',
    processingFeePct: 2,
    frequency: 'MONTHLY',
  });

  db.prepare(`
    INSERT INTO loan_applications (
      id, reference_number, merchant_id, product_id, requested_amount,
      tenure_months, repayment_frequency, purpose, annual_interest_rate,
      interest_type, processing_fee, total_interest, total_repayment,
      instalment_amount, status, consent_id, timeline_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'app-seed-1',
    'BLG-2026-1042',
    'merch-rahul',
    'lp-1',
    15000,
    3,
    'MONTHLY',
    'STOCK_PURCHASE',
    18,
    'FLAT',
    calc.processingFee,
    calc.totalInterest,
    calc.totalRepayment,
    calc.instalmentAmount,
    'Approved in Simulation',
    'consent-seed-1',
    JSON.stringify([
      { stage: 'Submitted', date: '2026-10-15', note: 'Application submitted via BoleGA' },
      { stage: 'Under Review', date: '2026-10-15', note: 'Cash-flow & QR history verified (Simulated)' },
      { stage: 'Approved in Simulation', date: '2026-10-16', note: 'Illustrative sanction generated' },
    ])
  );

  const insertSched = db.prepare(`
    INSERT INTO repayment_schedules (id, application_id, instalment_number, due_date, principal_component, interest_component, total_due, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  calc.schedule.forEach((item, idx) => {
    insertSched.run(
      `sched-seed-${idx + 1}`,
      'app-seed-1',
      item.instalmentNumber,
      item.dueDate,
      item.principalComponent,
      item.interestComponent,
      item.totalDue,
      idx === 0 ? 'PAID' : idx === 1 ? 'UPCOMING' : 'PENDING'
    );
  });

  db.prepare(`
    INSERT INTO repayment_records (id, application_id, merchant_id, amount_paid, payment_date, payment_mode, reference_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    'rep-seed-1',
    'app-seed-1',
    'merch-rahul',
    calc.instalmentAmount,
    '2026-11-16',
    'UPI_AUTO_DEBIT',
    'UTR-SIM-884120'
  );

  // 7. Insurance Products (Mock Insurers)
  const insertInsProd = db.prepare(`
    INSERT INTO insurance_products (
      id, insurer_name, product_name, category, coverage_amount,
      annual_premium, monthly_premium, coverage_details_json, exclusions_json, is_simulated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertInsProd.run(
    'ins-1',
    'Bharosa General Insurance (Simulated)',
    'Dukaan Suraksha Plus',
    'SHOP',
    500000,
    2400,
    220,
    JSON.stringify([
      'Covers shop structure, furniture, and display racks up to ₹5,00,000.',
      'Includes fire, lightning, and natural calamity protection.',
      '24x7 simulated claim assistance.',
    ]),
    JSON.stringify([
      'Does not cover intentional damage or war/nuclear risks.',
      'Cash in hand above ₹25,000 is excluded.',
      'Illustrative product only — not a real insurance policy.',
    ])
  );

  insertInsProd.run(
    'ins-2',
    'Suraksha Kavach (Simulated)',
    'Kirana Stock & Theft Shield',
    'STOCK',
    300000,
    1800,
    165,
    JSON.stringify([
      'Covers grocery & FMCG inventory against burglary, theft, and fire.',
      'Covers perishable stock spoilage due to power failure (up to ₹25,000).',
    ]),
    JSON.stringify([
      'Unexplained inventory shrinkage without forced entry is excluded.',
      'Illustrative product only.',
    ])
  );

  insertInsProd.run(
    'ins-3',
    'Vyapar Bima Partner (Simulated)',
    'Equipment & POS Protection',
    'EQUIPMENT',
    150000,
    1200,
    110,
    JSON.stringify([
      'Covers refrigerators, weighing scales, POS machines, and billing tablets.',
      'Includes electrical short-circuit and accidental damage.',
    ]),
    JSON.stringify([
      'Normal wear and tear is excluded.',
      'Illustrative product only.',
    ])
  );

  // 8. Consent Log & Notifications
  db.prepare(`
    INSERT INTO consent_logs (id, merchant_id, action_type, consent_text, granted, metadata_json)
    VALUES (?, ?, ?, ?, 1, ?)
  `).run(
    'consent-seed-1',
    'merch-rahul',
    'DATA_AND_LOAN_SIMULATION',
    'I consent to Paytm BoleGA analyzing my simulated QR transaction history for cash-flow insights and illustrative loan offers.',
    JSON.stringify({ source: 'demo_seed' })
  );

  db.prepare(`
    INSERT INTO notifications (id, merchant_id, title, message, category)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    'notif-1',
    'merch-rahul',
    'Upcoming Instalment Reminder (Simulated)',
    `Your next simulated instalment of ₹${calc.instalmentAmount.toLocaleString('en-IN')} for BLG-2026-1042 is upcoming.`,
    'REPAYMENT'
  );

  db.prepare(`
    INSERT INTO notifications (id, merchant_id, title, message, category)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    'notif-2',
    'merch-rahul',
    'Cash-Flow Insight',
    'Your digital collections are 12% lower than last month. Ask BoleGA for a quick cash-flow breakdown.',
    'INSIGHT'
  );
}

// Allow running directly via `tsx src/db/seed.ts`
if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabase(true);
  console.log('Database seeded successfully.');
}
