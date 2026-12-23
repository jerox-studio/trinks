import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FAQS } from '../data/bikes.ts';
import { EASE_ENTER } from '../lib/motion.ts';

export const FaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20 min-h-[65vh]">
      <div className="max-w-3xl">
        <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Support Documentation</p>
        <h1 className="font-display text-5xl sm:text-6xl font-semibold text-[var(--ink)] mt-1 leading-[0.95]">
          Frequently Asked Questions
        </h1>

        <div className="mt-12 divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-6 text-left cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="font-display text-2xl font-semibold text-[var(--ink)]">
                    {item.q}
                  </span>
                  <span className="font-mono-tech text-lg text-[var(--ink-muted)] shrink-0">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: EASE_ENTER }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 text-sm text-[var(--ink-muted)] leading-relaxed max-w-2xl">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
