import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiFetch, formatINR } from '../../services/api';

export default function Insurance() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [products, setProducts] = useState<any[]>([]);
  const [appliedRef, setAppliedRef] = useState('');

  useEffect(() => {
    apiFetch<{ products: unknown[] }>('/insurance/products').then((r) => setProducts(r.products));
  }, []);

  const handleApply = async (productId: string) => {
    const res = await apiFetch<{ referenceNumber: string }>('/insurance/applications', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
    setAppliedRef(res.referenceNumber);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Business Protection & Insurance</h1>
        <p className="text-sm text-[#64748B]">
          Illustrative shop, stock, and equipment protection plans (mock insurer data)
        </p>
      </div>

      {appliedRef && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center gap-2">
          <CheckCircle2 size={18} className="text-[#16A34A]" />
          <span>Illustrative insurance enquiry submitted! Reference: <strong>{appliedRef}</strong></span>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        {products.map((p) => {
          const coverage = JSON.parse(p.coverage_details_json || '[]') as string[];
          const exclusions = JSON.parse(p.exclusions_json || '[]') as string[];
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2563EB]">{p.category} PROTECTION</span>
                  <ShieldCheck size={18} className="text-[#2563EB]" />
                </div>
                <h3 className="font-bold text-lg">{p.product_name}</h3>
                <div className="text-xs text-[#64748B]">{p.insurer_name}</div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <div className="text-[11px] text-[#64748B]">Coverage</div>
                    <div className="font-bold text-sm">{formatINR(p.coverage_amount)}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-50">
                    <div className="text-[11px] text-[#2563EB]">Monthly Est.</div>
                    <div className="font-bold text-sm">{formatINR(p.monthly_premium)}/mo</div>
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <div className="text-xs font-semibold">What’s Covered:</div>
                  {coverage.map((c, i) => (
                    <div key={i} className="text-xs text-[#64748B]">• {c}</div>
                  ))}
                </div>

                <div className="space-y-1 pt-2 border-t border-[#E2E8F0]">
                  <div className="text-xs font-semibold text-[#D97706] flex items-center gap-1">
                    <AlertTriangle size={12} /> Key Exclusions:
                  </div>
                  {exclusions.map((e, i) => (
                    <div key={i} className="text-xs text-[#64748B]">• {e}</div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleApply(p.id)}
                className="mt-5 w-full py-2.5 rounded-xl bg-[#2563EB] text-white font-semibold text-sm hover:bg-blue-700 cursor-pointer"
              >
                Request Illustrative Quote
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
