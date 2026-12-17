import React, { useEffect, useState } from 'react';
import { apiFetch, formatINR } from '../../services/api';

export default function Admin() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [overview, setOverview] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [applications, setApplications] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [consents, setConsents] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/admin/overview').then(setOverview);
    apiFetch<{ applications: unknown[] }>('/admin/applications').then((r) => setApplications(r.applications));
    apiFetch<{ consents: unknown[] }>('/admin/consents').then((r) => setConsents(r.consents));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Console</h1>
        <p className="text-sm text-[#64748B]">Role-protected platform analytics, applications, and consent audit logs</p>
      </div>

      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Merchants</div>
            <div className="text-xl font-bold mt-1">{overview.totals.merchants}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Loan Apps</div>
            <div className="text-xl font-bold mt-1">{overview.totals.loanApplications}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Insurance</div>
            <div className="text-xl font-bold mt-1">{overview.totals.insuranceApplications}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Claims</div>
            <div className="text-xl font-bold mt-1">{overview.totals.claims}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Conversations</div>
            <div className="text-xl font-bold mt-1">{overview.totals.conversations}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
            <div className="text-xs text-[#64748B]">Support</div>
            <div className="text-xl font-bold mt-1">{overview.totals.supportRequests}</div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] font-semibold">All Loan Applications</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-[#64748B] uppercase">
              <tr>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Merchant</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {applications.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3 font-semibold text-[#2563EB]">{a.reference_number}</td>
                  <td className="px-5 py-3">{a.merchant_name} ({a.business_name})</td>
                  <td className="px-5 py-3">{a.product_name}</td>
                  <td className="px-5 py-3 font-semibold">{formatINR(a.requested_amount)}</td>
                  <td className="px-5 py-3">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
        <h2 className="font-semibold">Recent Consent Logs</h2>
        {consents.map((c) => (
          <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0] text-xs">
            <span className="font-semibold">{c.merchant_name}</span> • {c.action_type} — {c.consent_text}
          </div>
        ))}
      </div>
    </div>
  );
}
