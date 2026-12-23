import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Bike } from '../../types.ts';
import { formatCurrency } from '../../data/bikes.ts';
import { EASE_ENTER } from '../../lib/motion.ts';
import { IconClose, IconCompare } from '../icons/KinetixIcons.tsx';

interface CompareBarProps {
  compareIds: string[];
  bikes: Bike[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onViewDetails: (slug: string) => void;
}

export const CompareBar: React.FC<CompareBarProps> = ({
  compareIds,
  bikes,
  onRemove,
  onClear,
  onViewDetails,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const selected = compareIds
    .map((id) => bikes.find((b) => b.id === id))
    .filter(Boolean) as Bike[];

  return (
    <>
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE_ENTER }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,760px)] bg-[#0d0d10] text-white border border-white/15 rounded-full px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-2xl"
          >
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-mono-tech text-[#ff6214]">
                <IconCompare size={14} />
                <span>Compare ({selected.length}/3)</span>
              </div>
              {selected.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-1.5 text-xs bg-white/10 px-2.5 py-1 rounded-full"
                >
                  {b.model}
                  <button
                    onClick={() => onRemove(b.id)}
                    className="hover:text-[#ff6214] cursor-pointer"
                    aria-label={`Remove ${b.model}`}
                  >
                    <IconClose size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onClear}
                className="text-xs text-white/65 hover:text-white cursor-pointer px-2"
              >
                Clear
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="px-4 py-1.5 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors"
              >
                Compare Specs
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side-by-side comparison modal */}
      <AnimatePresence>
        {modalOpen && selected.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-black/55"
            />
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.28, ease: EASE_ENTER }}
              className="relative z-10 w-full max-w-4xl max-h-[86vh] overflow-auto bg-[#0d0d10] text-white border border-white/12 rounded-[10px]"
            >
              <div className="sticky top-0 bg-[#0d0d10] px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <h3 className="font-display text-2xl font-semibold text-white">Technical Comparison</h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 inline-flex items-center justify-center hover:bg-white/10 rounded-full cursor-pointer text-white"
                  aria-label="Close comparison"
                >
                  <IconClose size={18} />
                </button>
              </div>
              <div className="p-6 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-3 pr-4 text-xs font-mono-tech text-white/55 font-normal w-40">
                        Specification
                      </th>
                      {selected.map((b) => (
                        <th key={b.id} className="py-3 px-4 font-display text-xl font-semibold text-white">
                          <button
                            onClick={() => {
                              setModalOpen(false);
                              onViewDetails(b.slug);
                            }}
                            className="hover:text-[#ff6214] cursor-pointer text-left transition-colors"
                          >
                            {b.model}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 tabular-nums">
                    {[
                      { label: 'Price', fn: (b: Bike) => formatCurrency(b.price) },
                      { label: 'Discipline', fn: (b: Bike) => b.primaryCategory },
                      { label: 'Frame Material', fn: (b: Bike) => b.frameMaterial },
                      {
                        label: 'Travel (F / R)',
                        fn: (b: Bike) => `${b.frontTravelMm}mm / ${b.rearTravelMm}mm`,
                      },
                      { label: 'Wheel Size', fn: (b: Bike) => b.wheelSize },
                      { label: 'Weight', fn: (b: Bike) => `${b.specs.weightKg} kg` },
                      { label: 'Head Tube Angle', fn: (b: Bike) => `${b.geometry.headTubeAngle}°` },
                      { label: 'Reach (Size L)', fn: (b: Bike) => `${b.geometry.reachMm} mm` },
                      { label: 'Drivetrain', fn: (b: Bike) => b.specs.drivetrain },
                      { label: 'Fork', fn: (b: Bike) => b.specs.fork },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td className="py-3 pr-4 text-xs font-mono-tech text-white/55">
                          {row.label}
                        </td>
                        {selected.map((b) => (
                          <td key={b.id} className="py-3 px-4 text-xs sm:text-sm text-white">
                            {row.fn(b)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
