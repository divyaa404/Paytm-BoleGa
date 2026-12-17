import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { apiFetch, formatINR } from '../../services/api';

export default function LoanDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const state = (location.state as any) || {
    productId: 'lp-1',
    amount: 20000,
    tenureMonths: 3,
    frequency: 'MONTHLY',
    purpose: 'STOCK_PURCHASE',
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [calc, setCalc] = useState<any>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/loans/calculate', {
      method: 'POST',
      body: JSON.stringify({
        principal: state.amount,
        tenureMonths: state.tenureMonths,
        annualInterestRate: 18,
        interestType: 'FLAT',
        processingFeePct: 2,
        frequency: state.frequency || 'MONTHLY',
      }),
    }).then(setCalc);
  }, []);

  const handleSubmit = async () => {
    if (!consentChecked) {
      setError('Please confirm your explicit consent before submitting.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ referenceNumber: string }>('/loans/applications', {
        method: 'POST',
        body: JSON.stringify({
          productId: state.productId || 'lp-1',
          requestedAmount: state.amount,
          tenureMonths: state.tenureMonths,
          frequency: state.frequency || 'MONTHLY',
          purpose: state.purpose || 'STOCK_PURCHASE',
          consentConfirmed: true,
        }),
      });
      navigate('/applications', { state: { newRef: res.referenceNumber } });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Back</span>
      </button>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <div>
            <h1 className="text-xl font-bold">Review Loan Application (Simulated)</h1>
            <p className="text-xs text-[#64748B]">Verify all terms and fees before confirming</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            Illustrative Terms
          </span>
        </div>

        {calc && (
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-[#64748B]">Requested Amount</div>
              <div className="text-lg font-bold">{formatINR(calc.principal)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-[#64748B]">Instalment ({calc.frequency})</div>
              <div className="text-lg font-bold text-[#2563EB]">{formatINR(calc.instalmentAmount)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-[#64748B]">Interest Rate & Basis</div>
              <div className="font-semibold">
                {calc.annualInterestRate}% p.a. ({calc.interestType})
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-[#64748B]">Processing Fee</div>
              <div className="font-semibold">{formatINR(calc.processingFee)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-[#64748B]">Total Interest</div>
              <div className="font-semibold">{formatINR(calc.totalInterest)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100">
              <div className="text-xs text-[#2563EB]">Total Repayment</div>
              <div className="text-lg font-bold text-[#0F172A]">{formatINR(calc.totalRepayment)}</div>
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 border border-[#E2E8F0] text-xs text-[#64748B] space-y-1">
          <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-[#16A34A]" />
            <span>Important Disclosures</span>
          </div>
          <p>• This is a simulated hackathon prototype. No real loan is sanctioned or disbursed.</p>
          <p>• Paytm BoleGA never asks for UPI PINs, OTPs, or banking passwords.</p>
        </div>

        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-1 w-4 h-4 accent-[#2563EB]"
          />
          <span>
            I have reviewed the interest, processing fee, and total repayment above, and I explicitly confirm
            submitting this simulated loan application.
          </span>
        </label>

        {error && <div className="text-sm text-red-600">{error}</div>}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-[#2563EB] text-white font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
        >
          {submitting ? 'Submitting Simulated Application...' : 'Confirm & Submit Application'}
        </button>
      </div>
    </div>
  );
}
