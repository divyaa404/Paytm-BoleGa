import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch, formatINR } from '../../services/api';

export default function CreditAssistant() {
  const navigate = useNavigate();
  const [amount, setAmount] = useState(20000);
  const [tenureMonths, setTenureMonths] = useState(3);
  const [frequency, setFrequency] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('MONTHLY');
  const [purpose, setPurpose] = useState('STOCK_PURCHASE');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [eligibility, setEligibility] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runCheck = () => {
    setLoading(true);
    apiFetch('/loans/eligibility', {
      method: 'POST',
      body: JSON.stringify({ requestedAmount: amount, tenureMonths, frequency, purpose }),
    })
      .then(setEligibility)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    runCheck();
  }, [amount, tenureMonths, frequency, purpose]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Smart Credit Assistant</h1>
        <p className="text-sm text-[#64748B]">
          Interactive repayment calculator & illustrative mock lender offers (not a guaranteed approval)
        </p>
      </div>

      {/* Calculator Inputs */}
      <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] grid md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Loan Amount (₹)</label>
          <input
            type="number"
            min={5000}
            max={100000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Tenure (Months)</label>
          <select
            value={tenureMonths}
            onChange={(e) => setTenureMonths(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white font-semibold"
          >
            <option value={3}>3 Months</option>
            <option value={6}>6 Months</option>
            <option value={9}>9 Months</option>
            <option value={12}>12 Months</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Repayment Frequency</label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY')}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white font-semibold"
          >
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Funding Purpose</label>
          <select
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white font-semibold"
          >
            <option value="STOCK_PURCHASE">Stock Purchase</option>
            <option value="WORKING_CAPITAL">Working Capital</option>
            <option value="SHOP_RENOVATION">Shop Renovation</option>
            <option value="EQUIPMENT_PURCHASE">Equipment Purchase</option>
            <option value="SEASONAL_FUNDING">Seasonal Funding</option>
          </select>
        </div>
      </div>

      {eligibility && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <span className="font-semibold">Indicative Cash-Flow Limit (Simulated): </span>
            <span className="font-bold text-[#2563EB]">{formatINR(eligibility.maxIndicativeLimit)}</span>
          </div>
          <div className="text-xs text-[#64748B]">{eligibility.disclaimer}</div>
        </div>
      )}

      {/* Offer Comparison */}
      <div className="grid md:grid-cols-3 gap-5">
        {loading && <div className="text-sm text-[#64748B]">Calculating offers...</div>}
        {eligibility?.offers?.map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (offer: any) => (
            <div
              key={offer.productId}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between ${
                offer.eligibleInSimulation ? 'border-[#E2E8F0]' : 'border-slate-200 opacity-70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#2563EB]">{offer.partnerName}</span>
                  {offer.eligibleInSimulation ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
                      <CheckCircle2 size={14} /> Eligible (Sim)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#D97706]">
                      <AlertCircle size={14} /> Not Eligible
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-lg mb-3">{offer.productName}</h3>

                {offer.calculation ? (
                  <div className="space-y-2 text-sm border-t border-[#E2E8F0] pt-3">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Instalment ({frequency})</span>
                      <span className="font-bold text-[#2563EB]">{formatINR(offer.calculation.instalmentAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Interest Rate</span>
                      <span className="font-medium">
                        {offer.calculation.annualInterestRate}% p.a. ({offer.calculation.interestType})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Processing Fee</span>
                      <span className="font-medium">{formatINR(offer.calculation.processingFee)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Total Interest</span>
                      <span className="font-medium">{formatINR(offer.calculation.totalInterest)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold">
                      <span>Total Repayment</span>
                      <span>{formatINR(offer.calculation.totalRepayment)}</span>
                    </div>
                    <p className="text-xs text-[#64748B] pt-1">{offer.calculation.explanation}</p>
                  </div>
                ) : (
                  <p className="text-xs text-[#D97706] mt-2">{offer.reason}</p>
                )}
              </div>

              {offer.eligibleInSimulation && (
                <button
                  onClick={() =>
                    navigate('/loan-details', {
                      state: {
                        productId: offer.productId,
                        amount,
                        tenureMonths,
                        frequency,
                        purpose,
                      },
                    })
                  }
                  className="mt-5 w-full py-2.5 rounded-xl bg-[#2563EB] text-white font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calculator size={16} />
                  <span>Review & Apply</span>
                </button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
