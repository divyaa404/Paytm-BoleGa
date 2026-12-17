import { getDb } from './database.js';

export function initializeSchema(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      mobile TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('merchant', 'admin')),
      preferred_language TEXT NOT NULL DEFAULT 'hi',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      kyc_status TEXT NOT NULL DEFAULT 'DEMO_VERIFIED',
      onboarding_completed INTEGER NOT NULL DEFAULT 1,
      credit_score_band TEXT NOT NULL DEFAULT 'GOOD_SIMULATED',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      business_name TEXT NOT NULL,
      business_type TEXT NOT NULL,
      location TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'QR-based collections',
      business_age_years INTEGER NOT NULL DEFAULT 3,
      monthly_turnover_estimate REAL NOT NULL DEFAULT 180000,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      txn_type TEXT NOT NULL DEFAULT 'CREDIT' CHECK(txn_type IN ('CREDIT', 'DEBIT')),
      payment_mode TEXT NOT NULL DEFAULT 'UPI_QR',
      customer_label TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'SALE',
      txn_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_business_date ON transactions(business_id, txn_date);

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      language TEXT NOT NULL DEFAULT 'hi',
      title TEXT NOT NULL DEFAULT 'New Conversation',
      context_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS conversation_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender TEXT NOT NULL CHECK(sender IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'hi',
      intent TEXT,
      entities_json TEXT,
      card_json TEXT,
      is_voice INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_conv_messages_conv ON conversation_messages(conversation_id, created_at);

    CREATE TABLE IF NOT EXISTS loan_products (
      id TEXT PRIMARY KEY,
      partner_name TEXT NOT NULL,
      product_name TEXT NOT NULL,
      min_amount REAL NOT NULL,
      max_amount REAL NOT NULL,
      min_tenure_months INTEGER NOT NULL,
      max_tenure_months INTEGER NOT NULL,
      annual_interest_rate REAL NOT NULL,
      interest_type TEXT NOT NULL CHECK(interest_type IN ('FLAT', 'REDUCING')),
      processing_fee_pct REAL NOT NULL,
      early_repayment_note TEXT NOT NULL,
      conditions_json TEXT NOT NULL,
      is_simulated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS loan_applications (
      id TEXT PRIMARY KEY,
      reference_number TEXT UNIQUE NOT NULL,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES loan_products(id),
      requested_amount REAL NOT NULL,
      tenure_months INTEGER NOT NULL,
      repayment_frequency TEXT NOT NULL CHECK(repayment_frequency IN ('DAILY', 'WEEKLY', 'MONTHLY')),
      purpose TEXT NOT NULL,
      annual_interest_rate REAL NOT NULL,
      interest_type TEXT NOT NULL,
      processing_fee REAL NOT NULL,
      total_interest REAL NOT NULL,
      total_repayment REAL NOT NULL,
      instalment_amount REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN (
        'Draft',
        'Submitted',
        'Under Review',
        'Additional Information Required',
        'Approved in Simulation',
        'Rejected in Simulation'
      )),
      consent_id TEXT,
      timeline_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS repayment_schedules (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES loan_applications(id) ON DELETE CASCADE,
      instalment_number INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      principal_component REAL NOT NULL,
      interest_component REAL NOT NULL,
      total_due REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'PAID', 'UPCOMING'))
    );

    CREATE TABLE IF NOT EXISTS repayment_records (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES loan_applications(id) ON DELETE CASCADE,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      amount_paid REAL NOT NULL,
      payment_date TEXT NOT NULL,
      payment_mode TEXT NOT NULL DEFAULT 'UPI_AUTO_DEBIT',
      reference_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS insurance_products (
      id TEXT PRIMARY KEY,
      insurer_name TEXT NOT NULL,
      product_name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('SHOP', 'STOCK', 'FIRE', 'THEFT', 'EQUIPMENT')),
      coverage_amount REAL NOT NULL,
      annual_premium REAL NOT NULL,
      monthly_premium REAL NOT NULL,
      coverage_details_json TEXT NOT NULL,
      exclusions_json TEXT NOT NULL,
      is_simulated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS insurance_applications (
      id TEXT PRIMARY KEY,
      reference_number TEXT UNIQUE NOT NULL,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES insurance_products(id),
      status TEXT NOT NULL DEFAULT 'Submitted (Simulated)',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      reference_number TEXT UNIQUE NOT NULL,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      estimated_loss REAL NOT NULL DEFAULT 0,
      checklist_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Registered (Simulated)',
      timeline_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS consent_logs (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL,
      consent_text TEXT NOT NULL,
      granted INTEGER NOT NULL DEFAULT 1,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'INFO',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS support_requests (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
