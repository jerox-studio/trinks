import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { PageRoute } from '../types.ts';
import { REVEAL_UP, VIEWPORT_ONCE } from '../lib/motion.ts';
import { MagneticButton } from '../components/ui/MagneticButton.tsx';
import { IconCube3D, IconSuspension, IconWheel } from '../components/icons/KinetixIcons.tsx';

interface TechnologyPageProps {
  onNavigate: (r: PageRoute) => void;
  onOpenEngineer: () => void;
}

const CURVES: Record<string, { label: string; progression: string; points: string; note: string }> = {
  XC: {
    label: 'XC · Flex-Stay 115mm',
    progression: '18% progressive',
    points: 'M20 75 C 140 88, 280 120, 440 165',
    note: 'Crisp high anti-squat pedaling platform from 0–40% travel with smooth bottom-out support on drop landings.',
  },
  Trail: {
    label: 'Trail · Twin-Link 140mm',
    progression: '22% progressive',
    points: 'M20 62 C 130 85, 290 128, 440 176',
    note: 'Balanced mid-stroke support holds rider geometry high in berms while staying supple over roots.',
  },
  Enduro: {
    label: 'Enduro · Active 165mm',
    progression: '26% progressive',
    points: 'M20 48 C 125 78, 275 136, 440 185',
    note: 'Linear-to-progressive ramp pairs seamlessly with both high-volume air and steel coil shocks.',
  },
  Downhill: {
    label: 'Downhill · High-Pivot 200mm',
    progression: '31% progressive',
    points: 'M20 35 C 115 80, 265 148, 440 192',
    note: 'Rearward axle path isolates square-edge braking bumps while keeping deep mid-stroke composure.',
  },
};

export const TechnologyPage: React.FC<TechnologyPageProps> = ({ onNavigate, onOpenEngineer }) => {
  const [activeCurve, setActiveCurve] = useState<string>('Enduro');
  const curve = CURVES[activeCurve];

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20 space-y-24">
      <div className="max-w-3xl">
        <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Engineering Architecture</p>
        <h1 className="font-display text-5xl sm:text-7xl font-semibold text-[var(--ink)] leading-[0.95] mt-2 text-balance">
          Materials, kinematics, and zero wasted grams.
        </h1>
        <p className="text-base sm:text-lg text-[var(--ink-muted)] leading-relaxed mt-6 max-w-xl">
          Every tube profile in the KINETIX lineup is modeled with anisotropic finite-element
          analysis and tuned on high-speed alpine test rigs before cutting production molds.
        </p>
      </div>

      {/* Interactive Leverage Curve Lab */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-[#0d0d10] border border-black/15 text-white p-7 sm:p-12 rounded-[10px] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-mono-tech text-[#ff6214]">Kinematic Leverage Curve</p>
            <h2 className="font-display text-4xl font-semibold mt-2 leading-tight text-white">
              {curve.label}
            </h2>
            <p className="text-sm text-white/65 leading-relaxed mt-3">
              {curve.note}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(CURVES).map((k) => (
              <button
                key={k}
                onClick={() => setActiveCurve(k)}
                className={`px-4 py-2 text-xs font-mono-tech rounded-full border cursor-pointer transition-colors ${
                  activeCurve === k
                    ? 'bg-[#ff6214] text-[#0a0a0c] border-[#ff6214] font-semibold'
                    : 'border-white/20 text-white/70 hover:text-white'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <p className="text-xs font-mono-tech text-white/60">
            Progression Rate: <span className="text-white">{curve.progression}</span>
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-[#14151a] border border-white/10 rounded-[8px] p-6">
            <svg viewBox="0 0 460 220" className="w-full h-auto" aria-label="Leverage ratio graph">
              {/* Hairline Grid */}
              {[40, 80, 120, 160, 200].map((y) => (
                <line
                  key={y}
                  x1="20"
                  y1={y}
                  x2="440"
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />
              ))}
              {[20, 125, 230, 335, 440].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="20"
                  x2={x}
                  y2="200"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
              ))}
              <motion.path
                key={activeCurve}
                d={curve.points}
                fill="none"
                stroke="#ff6214"
                strokeWidth="3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
              <text x="20" y="216" fill="rgba(255,255,255,0.5)" fontSize="10" fontFamily="JetBrains Mono">
                0% Travel
              </text>
              <text x="380" y="216" fill="rgba(255,255,255,0.5)" fontSize="10" fontFamily="JetBrains Mono">
                100% Travel
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* Three Technical Pillars */}
      <motion.section
        variants={REVEAL_UP}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="grid grid-cols-1 md:grid-cols-3 gap-10 pt-4 border-t border-[var(--hairline)]"
      >
        <div className="space-y-3">
          <IconCube3D size={22} />
          <h3 className="font-display text-2xl font-semibold text-[var(--ink)]">
            01. T1100 Monocoque Layup
          </h3>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Internal EPS mandrel molding removes resin pooling inside sharp frame junctions, raising
            stiffness-to-weight ratios while preserving clean internal hose routing channels.
          </p>
        </div>
        <div className="space-y-3">
          <IconSuspension size={22} className="text-[var(--accent)]" />
          <h3 className="font-display text-2xl font-semibold text-[var(--ink)]">
            02. Oversized Dual-Row Pivots
          </h3>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Custom-sealed Enduro MAX bearings housed inside CNC titanium collets resist radial
            torsion under hard cornering and four-season alpine washdowns.
          </p>
        </div>
        <div className="space-y-3">
          <IconWheel size={22} className="text-[var(--accent)]" />
          <h3 className="font-display text-2xl font-semibold text-[var(--ink)]">
            03. Mixed-Wheel Balance
          </h3>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Flip-chip dropout geometry preserves identical bottom bracket height and head angle
            whether configured with fast-rolling 29&quot; or agile 29&quot;/27.5&quot; wheels.
          </p>
        </div>
      </motion.section>

      <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-[var(--hairline)]">
        <MagneticButton variant="primary" onClick={onOpenEngineer}>
          Open Suspension & Sizing Engineer
        </MagneticButton>
        <MagneticButton variant="outline" onClick={() => onNavigate({ page: 'catalog', category: 'All' })}>
          View Bikes in Catalog
        </MagneticButton>
      </div>
    </div>
  );
};
