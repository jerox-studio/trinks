import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EASE_ENTER } from '../../lib/motion.ts';
import { IconClose, IconSuspension } from '../icons/KinetixIcons.tsx';

interface EngineerModalProps {
  open: boolean;
  onClose: () => void;
  defaultBikeModel?: string;
}

export const EngineerModal: React.FC<EngineerModalProps> = ({
  open,
  onClose,
  defaultBikeModel,
}) => {
  const [heightCm, setHeightCm] = useState('178');
  const [inseamCm, setInseamCm] = useState('84');
  const [weightKg, setWeightKg] = useState('76');
  const [style, setStyle] = useState('Enduro / Steep Alpine Technical');
  const [question, setQuestion] = useState(
    defaultBikeModel
      ? `Calculate recommended frame size, reach adjustment, fork/shock PSI, rebound clicks, and tire pressures for the ${defaultBikeModel}.`
      : 'Recommend the ideal KINETIX platform, frame size, suspension sag targets, and cockpit setup for my body metrics and riding style.'
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/engineer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          heightCm: Number(heightCm),
          inseamCm: Number(inseamCm),
          weightKg: Number(weightKg),
          style,
          question,
          bikeModel: defaultBikeModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Engineering service returned an error.');
      }
      setResult(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach sizing engineer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55"
          />
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: EASE_ENTER }}
            className="relative z-10 w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#0d0d10] text-white border border-white/12 rounded-[10px]"
          >
            <div className="sticky top-0 bg-[#0d0d10] px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconSuspension size={18} className="text-[#ff6214]" />
                <h3 className="font-display text-2xl font-semibold text-white">
                  Geometry &amp; Suspension Engineer
                </h3>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 inline-flex items-center justify-center hover:bg-white/10 rounded-full cursor-pointer text-white"
                aria-label="Close engineer modal"
              >
                <IconClose size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <p className="text-sm text-white/65 leading-relaxed">
                Enter your anthropometric metrics and terrain preferences for deep kinematic sizing,
                spring-rate, and damping recommendations calculated via Gemini 4 Carbon high-thinking
                analysis.
              </p>

              <div className="grid grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-mono-tech text-white/60">Height (cm)</span>
                  <input
                    type="number"
                    min={140}
                    max={215}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="mt-1.5 w-full h-10 px-3 bg-[#17181d] border border-white/15 text-white rounded-[6px] text-sm font-mono-tech tabular-nums focus:outline-none focus:border-[#ff6214]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-mono-tech text-white/60">Inseam (cm)</span>
                  <input
                    type="number"
                    min={65}
                    max={105}
                    value={inseamCm}
                    onChange={(e) => setInseamCm(e.target.value)}
                    className="mt-1.5 w-full h-10 px-3 bg-[#17181d] border border-white/15 text-white rounded-[6px] text-sm font-mono-tech tabular-nums focus:outline-none focus:border-[#ff6214]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-mono-tech text-white/60">Weight (kg)</span>
                  <input
                    type="number"
                    min={40}
                    max={140}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="mt-1.5 w-full h-10 px-3 bg-[#17181d] border border-white/15 text-white rounded-[6px] text-sm font-mono-tech tabular-nums focus:outline-none focus:border-[#ff6214]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-mono-tech text-white/60">
                  Primary Terrain &amp; Riding Style
                </span>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="mt-1.5 w-full h-10 px-3 bg-[#17181d] border border-white/15 text-white rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                >
                  <option>Cross Country / Fast Climbs</option>
                  <option>All-Mountain Trail / Mixed Singletrack</option>
                  <option>Enduro / Steep Alpine Technical</option>
                  <option>Downhill Bike Park / Gravity</option>
                  <option>Long-Range E-MTB Backcountry</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-mono-tech text-white/60">
                  Specific Engineering Question
                </span>
                <textarea
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="mt-1.5 w-full p-3 bg-[#17181d] border border-white/15 text-white rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#ff6214] text-[#0a0a0c] hover:bg-[#ff7a33] text-sm font-semibold rounded-full cursor-pointer disabled:opacity-50 transition-colors"
              >
                {loading ? 'Analyzing kinematics & spring rates…' : 'Calculate Custom Setup'}
              </button>

              {error && (
                <div className="p-4 border border-red-500/40 bg-red-950/50 text-red-200 text-xs rounded-[6px] leading-relaxed">
                  {error}
                </div>
              )}

              {result && (
                <div className="p-5 bg-[#17181d] border border-white/12 rounded-[6px] space-y-2">
                  <p className="text-xs font-mono-tech text-[#ff6214]">
                    Engineering Setup Sheet
                  </p>
                  <div className="text-sm text-white/90 whitespace-pre-wrap leading-relaxed">
                    {result}
                  </div>
                </div>
              )}
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
