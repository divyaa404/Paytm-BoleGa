import React, { useEffect, useState } from 'react';
import { apiFetch, formatINR } from '../../services/api';

export default function Repayments() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [summary, setSummary] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<{ records: any[]; upcoming: any[] }>({ records: [], upcoming: [] });

  useEffect(() => {
    apiFetch('/repayments/summary').then(setSummary);
    apiFetch<{ records: unknown[]; upcoming: unknown[] }>('/repayments').then(setData);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Repayments & Financial Companion</h1>
        <p className="text-sm text-[#64748B]">Track upcoming instalments, repayment history, and outstanding balance</p>
      </div>

      {summary && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Total Repaid (Simulated)</div>
            <div className="text-2xl font-bold text-[#16A34A] mt-1">{formatINR(summary.totalRepaid)}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Outstanding Balance (Simulated)</div>
            <div className="text-2xl font-bold text-[#0F172A] mt-1">{formatINR(summary.outstandingBalance)}</div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] font-semibold">Upcoming Instalments</div>
          <div className="divide-y divide-[#E2E8F0]">
            {data.upcoming.map((u) => (
              <div key={u.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold">{u.reference_number} • #{u.instalment_number}</div>
                  <div className="text-xs text-[#64748B]">Due: {u.due_date}</div>
                </div>
                <div className="font-bold text-[#2563EB]">{formatINR(u.total_due)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] font-semibold">Repayment History</div>
          <div className="divide-y divide-[#E2E8F0]">
            {data.records.map((r) => (
              <div key={r.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold">{r.reference_number}</div>
                  <div className="text-xs text-[#64748B]">{r.payment_date} • {r.reference_id}</div>
                </div>
                <div className="font-bold text-[#16A34A]">{formatINR(r.amount_paid)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
