import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';

export default function Profile() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [profile, setProfile] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [consents, setConsents] = useState<any[]>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [ticketSent, setTicketSent] = useState(false);

  useEffect(() => {
    apiFetch('/merchant/profile').then(setProfile);
    apiFetch<{ consents: unknown[] }>('/merchant/consents').then((r) => setConsents(r.consents));
  }, []);

  const handleSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/merchant/support', {
      method: 'POST',
      body: JSON.stringify({ subject, message }),
    });
    setTicketSent(true);
    setSubject('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Merchant Profile & Consent</h1>
        <p className="text-sm text-[#64748B]">Business details, consent audit logs, and human support</p>
      </div>

      {profile && (
        <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-[#64748B]">Merchant Name</div>
            <div className="font-semibold">{profile.user?.name}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Business Name</div>
            <div className="font-semibold">{profile.business?.business_name}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">Location</div>
            <div className="font-semibold">{profile.business?.location}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">KYC Status</div>
            <div className="font-semibold text-[#16A34A]">{profile.merchant?.kyc_status}</div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] space-y-3">
          <h2 className="font-bold text-base">Consent History</h2>
          {consents.map((c) => (
            <div key={c.id} className="p-3 rounded-lg bg-slate-50 border border-[#E2E8F0] text-xs space-y-1">
              <div className="font-semibold text-[#2563EB]">{c.action_type}</div>
              <div className="text-[#0F172A]">{c.consent_text}</div>
              <div className="text-[#64748B]">{c.created_at}</div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSupport} className="bg-white p-5 rounded-2xl border border-[#E2E8F0] space-y-3">
          <h2 className="font-bold text-base">Human Support Escalation</h2>
          {ticketSent && (
            <div className="p-2.5 rounded-lg bg-green-50 text-green-800 text-xs">
              Support request submitted! Our team will reach out.
            </div>
          )}
          <input
            required
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] text-sm"
          />
          <textarea
            required
            rows={3}
            placeholder="How can we help?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
          >
            Submit Support Request
          </button>
        </form>
      </div>
    </div>
  );
}
