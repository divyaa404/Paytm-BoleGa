import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  TrendingDown,
  TrendingUp,
  IndianRupee,
  BarChart3,
  ShieldCheck,
  FileText,
  ArrowUpRight,
  Bell,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { apiFetch, formatINR } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

interface DashboardData {
  business: {
    business_name: string;
    business_type: string;
    location: string;
    payment_method: string;
    business_age_years: number;
  };
  summary: {
    todayTotal: number;
    thisMonthTotal: number;
    dailyAverage30d: number;
    totalTransactions30d: number;
    monthOverMonthPct: number;
    bestDay: { date: string; total: number } | null;
  };
  dailySeries: Array<{ date: string; total: number }>;
  recentTransactions: Array<{
    id: string;
    amount: number;
    payment_mode: string;
    customer_label: string;
    txn_date: string;
  }>;
  activeApplications: Array<{
    id: string;
    reference_number: string;
    requested_amount: number;
    status: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
  }>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DashboardData>('/merchant/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-white rounded-2xl border border-[#E2E8F0]" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-[#E2E8F0]" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return <div className="text-red-600">Failed to load dashboard.</div>;

  const { business, summary, dailySeries, recentTransactions, activeApplications, notifications } = data;
  const isPositive = summary.monthOverMonthPct >= 0;

  return (
    <div className="space-y-6">
      {/* Welcome & Prominent Voice CTA */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-1">
            {business.business_name} • {business.location}
          </div>
          <h1 className="text-2xl font-bold">Namaste, {user?.name} ji</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {business.business_type} • {business.payment_method} • {business.business_age_years} yrs active (Simulated Data)
          </p>
        </div>
        <Link
          to="/assistant"
          className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#2563EB] text-white font-semibold hover:bg-blue-700 transition-colors shadow-sm shrink-0"
        >
          <Mic size={20} />
          <span>Talk to BoleGA</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="text-xs font-medium text-[#64748B]">Today’s Collection</div>
          <div className="text-2xl font-bold mt-1">{formatINR(summary.todayTotal)}</div>
          <div className="text-xs text-[#64748B] mt-2">Simulated QR settlement</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="text-xs font-medium text-[#64748B]">30-Day Collections</div>
          <div className="text-2xl font-bold mt-1">{formatINR(summary.thisMonthTotal)}</div>
          <div className={`inline-flex items-center gap-1 text-xs font-medium mt-2 ${isPositive ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
            {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            <span>{summary.monthOverMonthPct}% vs prev 30 days</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="text-xs font-medium text-[#64748B]">Daily Average (30d)</div>
          <div className="text-2xl font-bold mt-1">{formatINR(summary.dailyAverage30d)}</div>
          <div className="text-xs text-[#64748B] mt-2">{summary.totalTransactions30d} transactions</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="text-xs font-medium text-[#64748B]">Best Performing Day</div>
          <div className="text-2xl font-bold mt-1">{summary.bestDay ? formatINR(summary.bestDay.total) : '—'}</div>
          <div className="text-xs text-[#64748B] mt-2">{summary.bestDay?.date || 'No data'}</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link to="/analytics" className="bg-white p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex items-center gap-3">
          <BarChart3 size={20} className="text-[#2563EB]" />
          <span className="text-sm font-semibold">Understand Business</span>
        </Link>
        <Link to="/credit" className="bg-white p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex items-center gap-3">
          <IndianRupee size={20} className="text-[#2563EB]" />
          <span className="text-sm font-semibold">Explore Loans</span>
        </Link>
        <Link to="/insurance" className="bg-white p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex items-center gap-3">
          <ShieldCheck size={20} className="text-[#2563EB]" />
          <span className="text-sm font-semibold">Business Insurance</span>
        </Link>
        <Link to="/applications" className="bg-white p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] transition-colors flex items-center gap-3">
          <FileText size={20} className="text-[#2563EB]" />
          <span className="text-sm font-semibold">Track Application</span>
        </Link>
      </div>

      {/* Chart + Notifications */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-base">14-Day Collection Trend (Simulated)</h2>
            <Link to="/analytics" className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
              <span>Full Report</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                <Tooltip formatter={(val) => formatINR(Number(val))} />
                <Area type="monotone" dataKey="total" stroke="#2563EB" fill="#DBEAFE" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] space-y-4">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Bell size={18} className="text-[#2563EB]" />
            <span>Insights & Reminders</span>
          </div>
          <div className="space-y-3">
            {notifications.map((n) => (
              <div key={n.id} className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0]">
                <div className="text-xs font-semibold text-[#0F172A]">{n.title}</div>
                <div className="text-xs text-[#64748B] mt-1">{n.message}</div>
              </div>
            ))}
            {activeApplications.map((app) => (
              <Link
                key={app.id}
                to="/applications"
                className="block p-3 rounded-lg bg-blue-50/60 border border-blue-100 hover:border-[#2563EB]"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{app.reference_number}</span>
                  <span className="text-[#2563EB]">{app.status}</span>
                </div>
                <div className="text-xs text-[#64748B] mt-1">Amount: {formatINR(app.requested_amount)}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="font-semibold text-base">Recent QR Collections (Simulated)</h2>
          <Link to="/analytics" className="text-xs font-semibold text-[#2563EB]">
            View All
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-[#64748B] uppercase">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Mode</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {recentTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 text-[#64748B]">{t.txn_date}</td>
                  <td className="px-5 py-3 font-medium">{t.customer_label}</td>
                  <td className="px-5 py-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-xs font-medium">{t.payment_mode}</span>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-[#16A34A]">+{formatINR(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
