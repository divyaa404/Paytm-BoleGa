import { getDb } from '../db/database.js';

export interface AnalyticsSummary {
  todayTotal: number;
  yesterdayTotal: number;
  todayVsYesterdayDiff: number;
  thisMonthTotal: number;
  lastMonthTotal: number;
  monthOverMonthPct: number;
  thisWeekTotal: number;
  lastWeekTotal: number;
  weekOverWeekPct: number;
  dailyAverage30d: number;
  activeDays30d: number;
  totalTransactions30d: number;
  bestDay: { date: string; total: number } | null;
  weakestDay: { date: string; total: number } | null;
  isSimulated: true;
}

export function getMerchantBusinessId(merchantId: string): string | null {
  const db = getDb();
  const row = db.prepare('SELECT id FROM businesses WHERE merchant_id = ?').get(merchantId) as
    | { id: string }
    | undefined;
  return row ? row.id : null;
}

export function getAnalyticsSummary(businessId: string): AnalyticsSummary {
  const db = getDb();
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const d7 = new Date(now);
  d7.setDate(d7.getDate() - 6);
  const d7Str = d7.toISOString().split('T')[0];

  const d14 = new Date(now);
  d14.setDate(d14.getDate() - 13);
  const d14Str = d14.toISOString().split('T')[0];

  const d30 = new Date(now);
  d30.setDate(d30.getDate() - 29);
  const d30Str = d30.toISOString().split('T')[0];

  const d60 = new Date(now);
  d60.setDate(d60.getDate() - 59);
  const d60Str = d60.toISOString().split('T')[0];

  const sumRange = (start: string, end: string): { total: number; count: number } => {
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count
         FROM transactions
         WHERE business_id = ? AND txn_type = 'CREDIT' AND txn_date >= ? AND txn_date <= ?`
      )
      .get(businessId, start, end) as { total: number; count: number };
    return { total: Math.round(row.total), count: row.count };
  };

  const today = sumRange(todayStr, todayStr);
  const yest = sumRange(yesterdayStr, yesterdayStr);
  const thisWeek = sumRange(d7Str, todayStr);
  const prevWeekEnd = new Date(d7);
  prevWeekEnd.setDate(prevWeekEnd.getDate() - 1);
  const lastWeek = sumRange(d14Str, prevWeekEnd.toISOString().split('T')[0]);

  const thisMonth = sumRange(d30Str, todayStr);
  const prevMonthEnd = new Date(d30);
  prevMonthEnd.setDate(prevMonthEnd.getDate() - 1);
  const lastMonth = sumRange(d60Str, prevMonthEnd.toISOString().split('T')[0]);

  const activeDaysRow = db
    .prepare(
      `SELECT COUNT(DISTINCT txn_date) as active_days
       FROM transactions
       WHERE business_id = ? AND txn_type = 'CREDIT' AND txn_date >= ? AND txn_date <= ?`
    )
    .get(businessId, d30Str, todayStr) as { active_days: number };

  const dailyTotals = db
    .prepare(
      `SELECT txn_date as date, SUM(amount) as total
       FROM transactions
       WHERE business_id = ? AND txn_type = 'CREDIT' AND txn_date >= ? AND txn_date <= ?
       GROUP BY txn_date
       ORDER BY total DESC`
    )
    .all(businessId, d30Str, todayStr) as Array<{ date: string; total: number }>;

  const bestDay = dailyTotals.length > 0 ? { date: dailyTotals[0].date, total: Math.round(dailyTotals[0].total) } : null;
  const weakestDay =
    dailyTotals.length > 0
      ? { date: dailyTotals[dailyTotals.length - 1].date, total: Math.round(dailyTotals[dailyTotals.length - 1].total) }
      : null;

  const monthOverMonthPct =
    lastMonth.total > 0 ? Math.round(((thisMonth.total - lastMonth.total) / lastMonth.total) * 1000) / 10 : 0;
  const weekOverWeekPct =
    lastWeek.total > 0 ? Math.round(((thisWeek.total - lastWeek.total) / lastWeek.total) * 1000) / 10 : 0;

  return {
    todayTotal: today.total,
    yesterdayTotal: yest.total,
    todayVsYesterdayDiff: today.total - yest.total,
    thisMonthTotal: thisMonth.total,
    lastMonthTotal: lastMonth.total,
    monthOverMonthPct,
    thisWeekTotal: thisWeek.total,
    lastWeekTotal: lastWeek.total,
    weekOverWeekPct,
    dailyAverage30d: Math.round(thisMonth.total / 30),
    activeDays30d: activeDaysRow.active_days,
    totalTransactions30d: thisMonth.count,
    bestDay,
    weakestDay,
    isSimulated: true,
  };
}

export function getDailySeries(businessId: string, days = 30): Array<{ date: string; total: number; count: number }> {
  const db = getDb();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  const startStr = start.toISOString().split('T')[0];

  const rows = db
    .prepare(
      `SELECT txn_date as date, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
       FROM transactions
       WHERE business_id = ? AND txn_type = 'CREDIT' AND txn_date >= ?
       GROUP BY txn_date
       ORDER BY txn_date ASC`
    )
    .all(businessId, startStr) as Array<{ date: string; total: number; count: number }>;

  return rows.map((r) => ({ ...r, total: Math.round(r.total) }));
}
