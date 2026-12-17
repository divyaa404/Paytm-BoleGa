import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { apiFetch, formatINR } from '../../services/api';

export default function BusinessIntelligence() {
  const [days, setDays] = useState(30);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [summary, setSummary] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [series, setSeries] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [txns, setTxns] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/analytics/summary').then(setSummary);
    apiFetch<{ transactions: unknown[] }>('/analytics/transactions?limit=25').then((r) => setTxns(r.transactions));
  }, []);

  useEffect(() => {
    apiFetch<{ series: unknown[] }>(`/analytics/daily?days=${days}`).then((r) => setSeries(r.series));
  }, [days]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Business Intelligence</h1>
          <p className="text-sm text-[#64748B]">Deterministic cash-flow analytics from simulated QR transactions</p>
        </div>
        <div className="flex gap-2">
          {[7, 14, 30, 60].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                days === d ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-[#64748B] border-[#E2E8F0]'
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">This Week</div>
            <div className="text-xl font-bold mt-1">{formatINR(summary.thisWeekTotal)}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Last 30 Days</div>
            <div className="text-xl font-bold mt-1">{formatINR(summary.thisMonthTotal)}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Active Days (30d)</div>
            <div className="text-xl font-bold mt-1">{summary.activeDays30d} / 30</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Weakest Day (30d)</div>
            <div className="text-xl font-bold mt-1">
              {summary.weakestDay ? formatINR(summary.weakestDay.total) : '—'}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
        <h2 className="font-semibold text-base mb-4">Daily Collections ({days} Days)</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series}>
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => String(v).slice(5)} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
              <Tooltip formatter={(val) => formatINR(Number(val))} />
              <Bar dataKey="total" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] font-semibold">Transaction Ledger (Simulated)</div>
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
              {txns.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 text-[#64748B]">{t.txn_date}</td>
                  <td className="px-5 py-3 font-medium">{t.customer_label}</td>
                  <td className="px-5 py-3">{t.payment_mode}</td>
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
