import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Send, Volume2, VolumeX, RotateCcw, Sparkles } from 'lucide-react';
import { apiFetch, formatINR } from '../../services/api';
import {
  SupportedLang,
  startListening,
  speakText,
  stopSpeaking,
  SpeechRecognizerHandle,
} from '../../services/voice';
import { useAuth } from '../../contexts/AuthContext';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  intent?: string;
  card?: {
    type: string;
    title: string;
    data: Record<string, unknown>;
  } | null;
}

const SUGGESTED_PROMPTS = [
  'Meri dukaan ki sales kaisi chal rahi hain?',
  'Aaj meri total sale kitni hui?',
  'Mujhe stock kharidne ke liye ₹20,000 chahiye.',
  'Agar main jaldi repay kar doon toh?',
  'Mera loan application status kya hai?',
  'Main apni dukaan ka insurance karwana chahta hoon.',
];

export default function Assistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [lang, setLang] = useState<SupportedLang>(user?.preferredLanguage || 'hi');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [interimText, setInterimText] = useState('');
  const recognizerRef = useRef<SpeechRecognizerHandle | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    apiFetch<{ id: string }>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ language: lang, title: 'Voice Assistant Session' }),
    }).then((res) => {
      setConversationId(res.id);
      setMessages([
        {
          id: 'welcome',
          sender: 'assistant',
          content:
            lang === 'en'
              ? `Namaste ${user?.name?.split(' ')[0] || ''} ji! I am BoleGA. Ask me about your sales, cash flow, business loans, or shop insurance.`
              : `Namaste ${user?.name?.split(' ')[0] || ''} ji! Main BoleGA hoon. Aap mujhse apni dukaan ki sales, cash flow, business loan ya insurance ke baare mein pooch sakte hain.`,
        },
      ]);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text: string, isVoice = false) => {
    if (!text.trim() || !conversationId) return;
    setVoiceError('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      content: text.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch<{
        assistantMessage: ChatMessage;
      }>(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text.trim(), language: lang, isVoice }),
      });

      setMessages((prev) => [...prev, res.assistantMessage]);
      speakText(
        res.assistantMessage.content,
        lang,
        () => setSpeaking(true),
        () => setSpeaking(false)
      );
    } catch (err) {
      setVoiceError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      setInterimText('');
      return;
    }

    setVoiceError('');
    setInterimText('');
    setListening(true);
    recognizerRef.current = startListening(
      lang,
      (interim) => setInterimText(interim),
      (finalText) => {
        setListening(false);
        setInterimText('');
        sendMessage(finalText, true);
      },
      (errMsg) => {
        setListening(false);
        setInterimText('');
        setVoiceError(errMsg);
      }
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center">
            <Sparkles size={18} />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">Paytm BoleGA Assistant</h1>
            <p className="text-xs text-[#64748B]">Conversational Cash-Flow Intelligence (Simulated Data)</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as SupportedLang)}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium bg-white"
            aria-label="Select Language"
          >
            <option value="hi">Hindi / Hinglish</option>
            <option value="en">English</option>
            <option value="mr">Marathi</option>
          </select>

          {speaking && (
            <button
              onClick={() => {
                stopSpeaking();
                setSpeaking(false);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold border border-red-200 cursor-pointer"
            >
              <VolumeX size={14} />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-[#2563EB] text-white rounded-br-xs'
                  : 'bg-slate-100 text-[#0F172A] rounded-bl-xs'
              }`}
            >
              <p>{m.content}</p>
              {m.sender === 'assistant' && (
                <button
                  onClick={() =>
                    speakText(
                      m.content,
                      lang,
                      () => setSpeaking(true),
                      () => setSpeaking(false)
                    )
                  }
                  className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#2563EB] font-medium hover:underline cursor-pointer"
                >
                  <RotateCcw size={12} />
                  <span>Replay Voice</span>
                </button>
              )}
            </div>

            {/* Contextual Financial Card */}
            {m.card && m.card.type === 'LOAN_OFFER_CARD' && (
              <div className="mt-2 max-w-[85%] md:max-w-[70%] w-full bg-white border border-blue-200 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#2563EB] uppercase">{m.card.title}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    Illustrative
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <div className="text-[#64748B]">Principal</div>
                    <div className="font-bold">{formatINR(Number(m.card.data.principal))}</div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <div className="text-[#64748B]">Monthly EMI</div>
                    <div className="font-bold text-[#2563EB]">{formatINR(Number(m.card.data.instalmentAmount))}</div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <div className="text-[#64748B]">Total Repay</div>
                    <div className="font-bold">{formatINR(Number(m.card.data.totalRepayment))}</div>
                  </div>
                </div>
                <button
                  onClick={() =>
                    navigate('/loan-details', {
                      state: {
                        productId: m.card!.data.productId,
                        amount: m.card!.data.principal,
                        tenureMonths: m.card!.data.tenureMonths,
                        purpose: m.card!.data.purpose,
                      },
                    })
                  }
                  className="w-full py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  Review & Confirm Application
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <Volume2 size={14} className="animate-pulse text-[#2563EB]" />
            <span>BoleGA is analyzing your cash flow...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested Questions */}
      <div className="px-5 py-2 border-t border-[#E2E8F0] bg-slate-50/50 flex gap-2 overflow-x-auto">
        {SUGGESTED_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q, false)}
            className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-medium text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Voice & Text Input */}
      <div className="p-4 border-t border-[#E2E8F0] bg-white space-y-2">
        {voiceError && <div className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">{voiceError}</div>}
        {interimText && <div className="text-xs text-[#2563EB] italic">Listening: “{interimText}”</div>}
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleMic}
            className={`p-3.5 rounded-xl transition-all cursor-pointer shrink-0 ${
              listening
                ? 'bg-red-600 text-white animate-pulse shadow-md'
                : 'bg-[#2563EB] text-white hover:bg-blue-700'
            }`}
            title={listening ? 'Stop Listening' : 'Tap to Speak'}
          >
            {listening ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendMessage(input, false);
            }}
            placeholder="Type or tap mic to speak in Hindi, English, or Marathi..."
            className="flex-1 px-4 py-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#2563EB]"
          />

          <button
            onClick={() => sendMessage(input, false)}
            disabled={!input.trim() || loading}
            className="p-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
