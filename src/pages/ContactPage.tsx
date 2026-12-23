import React, { useState } from 'react';
import { IconContact } from '../components/icons/KinetixIcons.tsx';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Sizing & Custom Build');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit inquiry.');
      setFeedback({ ok: true, text: data.message });
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to send inquiry right now.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Studio Contact</p>
            <h1 className="font-display text-5xl sm:text-6xl font-semibold text-[var(--ink)] mt-1 leading-[0.95]">
              Speak with a chassis specialist.
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed mt-5">
              Reach our Zurich workshop for sizing consultations, custom suspension tunes, demo
              fleet bookings, or global freight quotes.
            </p>
          </div>

          <div className="space-y-4 pt-6 border-t border-[var(--hairline)] text-sm">
            <div>
              <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Showroom & Lab</p>
              <p className="mt-1">Talstrasse 84, 8001 Zurich, Switzerland</p>
            </div>
            <div>
              <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Hours</p>
              <p className="mt-1">Tue–Sat · 09:30–18:30 CET</p>
            </div>
            <div className="flex items-center gap-2 text-[var(--ink)]">
              <IconContact size={15} />
              <span className="font-mono-tech text-xs">studio@kinetix-bikes.example</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#0d0d10] text-white border border-black/15 rounded-[10px] p-7 sm:p-9 space-y-5 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-mono-tech text-white/60">Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full h-10 px-3.5 bg-[#17181d] text-white border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-mono-tech text-white/60">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full h-10 px-3.5 bg-[#17181d] text-white border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-mono-tech text-white/60">Subject</span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1 w-full h-10 px-3.5 bg-[#17181d] text-white border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
            >
              <option>Sizing &amp; Custom Build</option>
              <option>Order &amp; Freight Support</option>
              <option>Demo Ride Booking</option>
              <option>Warranty &amp; Service</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-mono-tech text-white/60">Message</span>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full p-3.5 bg-[#17181d] text-white border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
            />
          </label>

          <button
            type="submit"
            disabled={sending}
            className="px-7 py-3 bg-[#ff6214] text-[#0a0a0c] hover:bg-[#ff7a33] text-sm font-semibold rounded-full cursor-pointer disabled:opacity-50 transition-colors"
          >
            {sending ? 'Sending inquiry…' : 'Send Message'}
          </button>

          {feedback && (
            <div
              className={`p-3.5 text-xs rounded-[6px] border ${
                feedback.ok
                  ? 'border-white/15 bg-[#17181d] text-white'
                  : 'border-red-500/40 bg-red-950/50 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
