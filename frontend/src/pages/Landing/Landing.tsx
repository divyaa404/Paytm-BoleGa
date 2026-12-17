import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mic, BarChart3, IndianRupee, ShieldCheck, CalendarClock, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function Landing() {
  const { loginDemo } = useAuth();
  const navigate = useNavigate();

  const handleExploreDemo = async () => {
    await loginDemo('merchant');
    navigate('/dashboard');
  };

  const capabilities = [
    {
      icon: BarChart3,
      title: 'Voice Business Intelligence',
      desc: 'Ask about daily sales, monthly trends, and cash-flow health in Hindi, English, or Marathi.',
    },
    {
      icon: Sparkles,
      title: 'Smart Financial Need Detection',
      desc: 'Proactive cash-flow insights that understand your shop’s rhythm before suggesting options.',
    },
    {
      icon: IndianRupee,
      title: 'Smart Business Loan Assistant',
      desc: 'Transparent, deterministic repayment estimates with clear interest and fee breakdowns.',
    },
    {
      icon: ShieldCheck,
      title: 'Business Protection',
      desc: 'Compare illustrative shop, stock, and equipment insurance plans with clear exclusions.',
    },
    {
      icon: CalendarClock,
      title: 'Post-Loan Companion',
      desc: 'Track applications, upcoming instalments, and repayment history in one place.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Navbar */}
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-lg">
              B
            </div>
            <span className="font-bold text-xl tracking-tight">Paytm BoleGA</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-[#0F172A] hover:text-[#2563EB] transition-colors"
            >
              Sign In
            </Link>
            <button
              onClick={handleExploreDemo}
              className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Explore Demo
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold mb-5">
            <Mic size={14} />
            <span>Voice-First Merchant Financial Intelligence</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight mb-4">
            Your Business. <br />
            <span className="text-[#2563EB]">Your Voice.</span> Your Growth.
          </h1>
          <p className="text-[#64748B] text-lg mb-8 leading-relaxed">
            Paytm BoleGA is a multilingual conversational financial companion for India’s small merchants.
            Understand your QR cash flow, explore working capital, and manage business protection simply by speaking.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] text-white font-semibold hover:bg-blue-700 transition-colors shadow-sm"
            >
              <span>Get Started</span>
              <ArrowRight size={18} />
            </Link>
            <button
              onClick={handleExploreDemo}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-[#E2E8F0] text-[#0F172A] font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span>Explore Rahul’s Demo Store</span>
            </button>
          </div>
        </div>

        {/* Visual Conversation Card */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
              <span className="text-sm font-semibold">Rahul General Stores • Mumbai</span>
            </div>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-[#64748B] font-medium">Hindi / Hinglish</span>
          </div>

          <div className="space-y-3">
            <div className="bg-slate-100 rounded-xl p-3.5 text-sm ml-8">
              “Mujhe apni dukaan ke liye ₹20,000 chahiye stock kharidne ke liye. Main kitna repay karunga?”
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5 text-sm mr-6 space-y-2">
              <p className="font-medium text-[#0F172A]">
                “Rahul ji, aapke liye ek illustrative option available hai: ₹20,000, 3 mahine ke liye 18% p.a. par. Total repayment ₹20,900 hoga.”
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                <div className="bg-white p-2 rounded-lg border border-blue-100">
                  <div className="text-[#64748B]">Monthly EMI</div>
                  <div className="font-bold text-[#2563EB]">₹6,967</div>
                </div>
                <div className="bg-white p-2 rounded-lg border border-blue-100">
                  <div className="text-[#64748B]">Processing Fee</div>
                  <div className="font-bold">₹400</div>
                </div>
                <div className="bg-white p-2 rounded-lg border border-blue-100">
                  <div className="text-[#64748B]">Mode</div>
                  <div className="font-bold text-[#16A34A]">Simulated</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Capabilities */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="text-2xl font-bold mb-6">Five Interconnected Modules</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-xs">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center mb-3">
                  <Icon size={20} />
                </div>
                <h3 className="font-semibold text-base mb-1.5">{cap.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{cap.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
