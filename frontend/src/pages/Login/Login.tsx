import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function Login() {
  const { loginDemo, registerDemo } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'demo' | 'register'>('demo');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    businessName: '',
    businessType: 'Kirana Store',
    location: '',
    preferredLanguage: 'hi',
  });

  const handleDemoLogin = async (role: 'merchant' | 'admin') => {
    setError('');
    setLoading(true);
    try {
      await loginDemo(role);
      navigate(role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerDemo(form);
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 md:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-lg">
            B
          </div>
          <span className="font-bold text-xl">Paytm BoleGA</span>
        </div>
        <p className="text-sm text-[#64748B] mb-6">
          Hackathon Demo Authentication — clearly separated from production KYC/OTP verification.
        </p>

        <div className="flex rounded-lg bg-slate-100 p-1 mb-6">
          <button
            onClick={() => setMode('demo')}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              mode === 'demo' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Quick Demo Login
          </button>
          <button
            onClick={() => setMode('register')}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            New Demo Merchant
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        {mode === 'demo' ? (
          <div className="space-y-3">
            <button
              onClick={() => handleDemoLogin('merchant')}
              disabled={loading}
              className="w-full flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-blue-50/40 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-[#2563EB] flex items-center justify-center">
                  <Store size={20} />
                </div>
                <div>
                  <div className="font-semibold text-sm">Rahul Sharma (Demo Merchant)</div>
                  <div className="text-xs text-[#64748B]">Rahul General Stores • Mumbai • Hindi</div>
                </div>
              </div>
              <ArrowRight size={18} className="text-[#64748B]" />
            </button>

            <button
              onClick={() => handleDemoLogin('admin')}
              disabled={loading}
              className="w-full flex items-center justify-between p-4 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-blue-50/40 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <div className="font-semibold text-sm">BoleGA Admin (Demo)</div>
                  <div className="text-xs text-[#64748B]">Platform Analytics, Applications & Consents</div>
                </div>
              </div>
              <ArrowRight size={18} className="text-[#64748B]" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <input
              required
              placeholder="Merchant Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <input
              required
              placeholder="Mobile Number"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <input
              required
              placeholder="Business Name"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.businessType}
                onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                className="px-3 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option>Kirana Store</option>
                <option>Tea Stall / Restaurant</option>
                <option>Retail Store</option>
                <option>Salon & Beauty</option>
                <option>Service Provider</option>
              </select>
              <select
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                className="px-3 py-2.5 rounded-lg border border-[#E2E8F0] text-sm bg-white"
              >
                <option value="hi">Hindi</option>
                <option value="en">English</option>
                <option value="mr">Marathi</option>
              </select>
            </div>
            <input
              required
              placeholder="City, State"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#2563EB] text-white font-semibold text-sm hover:bg-blue-700 transition-colors cursor-pointer"
            >
              {loading ? 'Creating Demo Account...' : 'Create Demo Merchant Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
