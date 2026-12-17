import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { apiFetch, formatINR } from '../../services/api';

export default function Applications() {
  const location = useLocation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const newRef = (location.state as any)?.newRef;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [apps, setApps] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<{ applications: unknown[] }>('/loans/applications').then((r) => setApps(r.applications));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Application Tracking</h1>
        <p className="text-sm text-[#64748B]">Track your simulated loan applications and status timelines</p>
      </div>

      {newRef && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 flex items-center gap-3 text-sm">
          <CheckCircle2 size={20} className="text-[#16A34A] shrink-0" />
          <span>
            Simulated application <strong>{newRef}</strong> submitted successfully! (No real money has been disbursed.)
          </span>
        </div>
      )}

      <div className="space-y-4">
        {apps.map((app) => {
          const timeline = JSON.parse(app.timeline_json || '[]') as Array<{
            stage: string;
            date: string;
            note: string;
          }>;
          return (
            <div key={app.id} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#2563EB]">{app.reference_number}</div>
                  <h3 className="font-bold text-lg">{app.product_name}</h3>
                  <div className="text-xs text-[#64748B]">{app.partner_name}</div>
                </div>
                <span className="px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-semibold border border-blue-200">
                  {app.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-slate-50">
                  <div className="text-xs text-[#64748B]">Amount</div>
                  <div className="font-bold">{formatINR(app.requested_amount)}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <div className="text-xs text-[#64748B]">Tenure</div>
                  <div className="font-bold">{app.tenure_months} Months</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <div className="text-xs text-[#64748B]">Instalment</div>
                  <div className="font-bold">{formatINR(app.instalment_amount)}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <div className="text-xs text-[#64748B]">Total Repay</div>
                  <div className="font-bold">{formatINR(app.total_repayment)}</div>
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
                <div className="text-xs font-semibold text-[#64748B] uppercase">Status Timeline</div>
                {timeline.map((t, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <Clock size={14} className="text-[#2563EB] mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold">{t.stage}</span> ({t.date}) —{' '}
                      <span className="text-[#64748B]">{t.note}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
