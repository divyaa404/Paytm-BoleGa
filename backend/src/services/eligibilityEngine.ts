import { getDb } from '../db/database.js';
import { getAnalyticsSummary, getMerchantBusinessId } from './cashflowService.js';
import { calculateLoan, InterestType, RepaymentFrequency } from './loanCalculator.js';

export interface EligibilityInput {
  merchantId: string;
  requestedAmount: number;
  tenureMonths: number;
  frequency: RepaymentFrequency;
  purpose: string;
}

export interface EvaluatedOffer {
  productId: string;
  partnerName: string;
  productName: string;
  eligibleInSimulation: boolean;
  reason: string;
  calculation: ReturnType<typeof calculateLoan> | null;
  earlyRepaymentNote: string;
  conditions: string[];
}

export function evaluateEligibility(input: EligibilityInput): {
  merchantSummary: {
    monthlyCollections: number;
    dailyAverage: number;
    businessAgeYears: number;
    creditScoreBand: string;
  };
  maxIndicativeLimit: number;
  offers: EvaluatedOffer[];
  disclaimer: string;
} {
  const db = getDb();
  const businessId = getMerchantBusinessId(input.merchantId);
  if (!businessId) {
    throw new Error('Business not found for merchant');
  }

  const business = db
    .prepare('SELECT business_age_years FROM businesses WHERE id = ?')
    .get(businessId) as { business_age_years: number };

  const merchant = db
    .prepare('SELECT credit_score_band FROM merchants WHERE id = ?')
    .get(input.merchantId) as { credit_score_band: string };

  const summary = getAnalyticsSummary(businessId);
  // Deterministic indicative limit: up to 40% of monthly digital collections, capped at 1,00,000
  const maxIndicativeLimit = Math.min(100000, Math.max(10000, Math.round(summary.thisMonthTotal * 0.4)));

  const products = db.prepare('SELECT * FROM loan_products').all() as Array<{
    id: string;
    partner_name: string;
    product_name: string;
    min_amount: number;
    max_amount: number;
    min_tenure_months: number;
    max_tenure_months: number;
    annual_interest_rate: number;
    interest_type: InterestType;
    processing_fee_pct: number;
    early_repayment_note: string;
    conditions_json: string;
  }>;

  const offers: EvaluatedOffer[] = products.map((p) => {
    const conditions = JSON.parse(p.conditions_json) as string[];
    let eligible = true;
    let reason = 'Matches your simulated QR cash-flow profile.';

    if (input.requestedAmount < p.min_amount || input.requestedAmount > p.max_amount) {
      eligible = false;
      reason = `Amount must be between ₹${p.min_amount.toLocaleString('en-IN')} and ₹${p.max_amount.toLocaleString('en-IN')}.`;
    } else if (input.tenureMonths < p.min_tenure_months || input.tenureMonths > p.max_tenure_months) {
      eligible = false;
      reason = `Tenure must be between ${p.min_tenure_months} and ${p.max_tenure_months} months.`;
    } else if (input.requestedAmount > maxIndicativeLimit) {
      eligible = false;
      reason = `Requested amount exceeds indicative cash-flow limit of ₹${maxIndicativeLimit.toLocaleString('en-IN')}.`;
    }

    const calculation = eligible
      ? calculateLoan({
          principal: input.requestedAmount,
          tenureMonths: input.tenureMonths,
          annualInterestRate: p.annual_interest_rate,
          interestType: p.interest_type,
          processingFeePct: p.processing_fee_pct,
          frequency: input.frequency,
        })
      : null;

    return {
      productId: p.id,
      partnerName: p.partner_name,
      productName: p.product_name,
      eligibleInSimulation: eligible,
      reason,
      calculation,
      earlyRepaymentNote: p.early_repayment_note,
      conditions,
    };
  });

  return {
    merchantSummary: {
      monthlyCollections: summary.thisMonthTotal,
      dailyAverage: summary.dailyAverage30d,
      businessAgeYears: business.business_age_years,
      creditScoreBand: merchant.credit_score_band,
    },
    maxIndicativeLimit,
    offers,
    disclaimer:
      'All eligibility results and offers are illustrative simulations using demo data. Final credit decisions are made by authorized RBI-regulated banks/NBFCs.',
  };
}
