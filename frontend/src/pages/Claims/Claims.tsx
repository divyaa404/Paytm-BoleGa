import React, { useEffect, useState } from 'react';
import { ClipboardList, CheckCircle2 } from 'lucide-react';
import { apiFetch, formatINR } from '../../services/api';

export default function Claims() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [claims, setClaims] = useState<any[]>([]);
  const [category, setCategory] = useState('STOCK_DAMAGE');
  const [description, setDescription] = useState('');
  const [estimatedLoss, setEstimatedLoss] = useState('');
  const [createdRef, setCreatedRef] = useState('');

  const loadClaims = () => {
    apiFetch<{ claims: unknown[] }>('/claims').then((r) => setClaims(r.claims));
  };

  useEffect(() => {
    loadClaims();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ referenceNumber: string }>('/claims', {
      method: 'POST',
      body: JSON.stringify({ category, description, estimatedLoss: Number(estimatedLoss || 0) }),
    });
    setCreatedRef(res.referenceNumber);
    setDescription('');
    setEstimatedLoss('');
    loadClaims();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Claim Registration & Tracking</h1>
        <p className="text-sm text-[#64748B]">Register a simulated claim and view required document checklists</p>
      </div>

      {createdRef && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center gap-2">
          <CheckCircle2 size={18} className="text-[#16A34A]" />
          <span>Simulated claim registered! Reference: <strong>{createdRef}</strong></span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-[#E2E8F0] space-y-4">
          <h2 className="font-bold text-base">Register New Claim (Simulated)</h2>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Claim Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white"
            >
              <option value="STOCK_DAMAGE">Stock Damage</option>
              <option value="FIRE">Fire Incident</option>
              <option value="THEFT">Theft / Burglary</option>
              <option value="EQUIPMENT">Equipment / POS Damage</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Estimated Loss (₹)</label>
            <input
              type="number"
              placeholder="e.g. 15000"
              value={estimatedLoss}
              onChange={(e) => setEstimatedLoss(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Incident Description</label>
            <textarea
              required
              rows={3}
              placeholder="Describe what happened..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white font-semibold text-sm hover:bg-blue-700 cursor-pointer"
          >
            Register Simulated Claim
          </button>
        </form>

        <div className="space-y-4">
          <h2 className="font-bold text-base">Your Claims</h2>
          {claims.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] text-sm text-[#64748B] flex items-center gap-2">
              <ClipboardList size={18} />
              <span>No claims registered yet.</span>
            </div>
          ) : (
            claims.map((c) => (
              <div key={c.id} className="bg-white p-5 rounded-2xl border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#2563EB]">{c.reference_number}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-semibold">
                    {c.status}
                  </span>
                </div>
                <div className="font-semibold text-sm">{c.category} — Est. {formatINR(c.estimated_loss)}</div>
                <p className="text-xs text-[#64748B]">{c.description}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
