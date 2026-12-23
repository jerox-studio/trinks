import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Bike, PageRoute } from '../../types.ts';
import { ALL_CATEGORIES, formatCurrency } from '../../data/bikes.ts';
import { APPLE_HEADLINE, EASE_ENTER, REVEAL_UP, STAGGER_CONTAINER, VIEWPORT_ONCE } from '../../lib/motion.ts';
import { MagneticButton } from '../ui/MagneticButton.tsx';
import {
  IconArrowRight,
  IconCube3D,
  IconDelivery,
  IconMountain,
  IconSecurity,
  IconSuspension,
  IconWheel,
} from '../icons/KinetixIcons.tsx';

interface ExtendedHomeSectionsProps {
  bikes: Bike[];
  onNavigate: (r: PageRoute) => void;
  onOpenEngineer: (bikeModel?: string) => void;
}

const LEVERAGE_CURVES: Record<
  string,
  { label: string; ratio: string; progression: string; path: string; note: string }
> = {
  XC: {
    label: 'Flex-Stay 115 mm',
    ratio: '2.55 → 2.09',
    progression: '18%',
    path: 'M24 72 C 130 84, 290 120, 456 164',
    note: 'Crisp high anti-squat pedaling platform across the first 40% of travel with controlled drop support.',
  },
  Trail: {
    label: 'Twin-Link 140 mm',
    ratio: '2.78 → 2.17',
    progression: '22%',
    path: 'M24 58 C 125 84, 285 128, 456 176',
    note: 'Balanced mid-stroke support keeps chassis geometry composed in high-G berms and root gardens.',
  },
  Enduro: {
    label: 'Active 165 mm',
    ratio: '2.92 → 2.16',
    progression: '26%',
    path: 'M24 44 C 120 78, 280 138, 456 186',
    note: 'Linear-to-progressive ramp tuned equally for high-volume air cans and steel coil dampers.',
  },
  Downhill: {
    label: 'High-Pivot 200 mm',
    ratio: '3.08 → 2.12',
    progression: '31%',
    path: 'M24 32 C 115 74, 270 150, 456 196',
    note: 'Rearward axle path swallows square-edge braking bumps at World Cup velocity.',
  },
};

const TEST_CENTERS = [
  {
    city: 'Zurich',
    elevation: '408 m',
    role: 'Composite Lab & HQ',
    address: 'Talstrasse 84 · Fatigue rigs, CNC rocker machining, final torque checks.',
  },
  {
    city: 'Valais Alps',
    elevation: '2,840 m',
    role: 'High-Alpine Validation',
    address: 'Steep granite chutes, snowmelt switchbacks, telemetry logging.',
  },
  {
    city: 'Finale Ligure',
    elevation: '1,120 m',
    role: 'Mediterranean Enduro Base',
    address: 'Year-round dust, limestone rock gardens, coil shock validation.',
  },
  {
    city: 'Whistler',
    elevation: '2,182 m',
    role: 'North American Demo Hub',
    address: 'High-speed bike park durability laps and dual-crown kinematics.',
  },
];

const RIDER_NOTES = [
  {
    quote:
      'The chassis stays eerily quiet through steep granite chutes. You point the front wheel and the frame holds the line without fighting back.',
    name: 'Lukas Meyer',
    role: 'Alpine Guide · Zermatt',
    bike: 'Enduro Carbon 170',
  },
  {
    quote:
      'Coming off a 10.6 kg race bike, dropping below nine kilos with zero flex under out-of-the-saddle sprints changed every summit split.',
    name: 'Elena Keller',
    role: 'Marathon Racer · Graubünden',
    bike: 'Apex XC RS',
  },
  {
    quote:
      'Laser-etched torque specs on every pivot and external bottom bracket threading make full winter rebuilds take one evening.',
    name: 'Marco Conti',
    role: 'Lead Mechanic · Finale Ligure',
    bike: 'Trail Alloy Pro',
  },
];

const FAQ_PREVIEW = [
  {
    q: 'Do I need an account to purchase a bike?',
    a: 'Yes. Verified Google Sign-In protects your order, stores your delivery address safely, and lets you track live build and shipment status from My Account.',
  },
  {
    q: 'How are orders delivered?',
    a: 'Every bike ships 95% pre-assembled inside a reinforced flight case with insured freight, calibrated torque wrench, shock pump, and signed QC sheet.',
  },
  {
    q: 'What does the Lifetime Structural Warranty cover?',
    a: 'Original owners receive lifetime coverage on carbon and Grade 9 titanium front triangles and rear stays, plus crash-replacement pricing on damaged parts.',
  },
  {
    q: 'Can I customize frame paint and cockpit width?',
    a: 'Yes. Preview finishes directly in our 3D Studio and add cockpit width, stem length, or rider weight notes directly at checkout for tailored assembly.',
  },
];

export const MarqueeBand: React.FC = () => (
  <div className="w-full bg-[#0a0a0c] text-[#ff6214] border-y border-black/30 overflow-hidden py-5 select-none">
    <div className="flex whitespace-nowrap gap-12 animate-[marquee_28s_linear_infinite]">
      {[0, 1].map((dup) => (
        <div key={dup} className="flex items-center gap-12 shrink-0">
          {[
            'TORAY T1100 MONOCOQUE',
            '2,840 M ALPINE TESTED',
            'CNC 7075 ROCKER YOKES',
            'LIFETIME CHASSIS WARRANTY',
            'GRADE 9 TITANIUM HARDWARE',
            'ZURICH CARBON LAB',
          ].map((item) => (
            <span
              key={`${dup}-${item}`}
              className="font-mono-tech text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase inline-flex items-center gap-12"
            >
              <span>{item}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff6214]" aria-hidden="true" />
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const EngineeringMetricsBand: React.FC = () => (
  <section className="w-full bg-[#070709] text-white border-y border-black/25 py-24 lg:py-32">
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-16">
      <motion.div
        variants={APPLE_HEADLINE}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="max-w-4xl"
      >
        <p className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#ff6214]">
          02 · Measured Precision
        </p>
        <h2 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-[-0.045em] text-white mt-4 leading-[0.95] text-balance">
          Every gram justified in the lab before it earns a trail pass.
        </h2>
      </motion.div>

      <motion.div
        variants={STAGGER_CONTAINER}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 pt-10 border-t border-white/12 tabular-nums"
      >
        {[
          { num: '140,000', unit: 'cycles', label: 'Asymmetric frame fatigue rig validation' },
          { num: '0.02', unit: 'mm', label: 'Bearing bore CNC machining tolerance' },
          { num: '8.9', unit: 'kg', label: 'Lightest complete full-suspension build' },
          { num: '62.5°', unit: 'HTA', label: 'Slackest World Cup gravity head angle' },
        ].map((stat) => (
          <motion.div key={stat.label} variants={REVEAL_UP} className="space-y-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-4xl sm:text-6xl font-bold text-white tracking-[-0.04em]">
                {stat.num}
              </span>
              <span className="font-mono-tech text-xs text-[#ff6214]">{stat.unit}</span>
            </div>
            <p className="text-xs sm:text-sm text-white/60 leading-relaxed max-w-[220px]">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
);

export const DisciplineMatrixSection: React.FC<{
  bikes: Bike[];
  onNavigate: (r: PageRoute) => void;
}> = ({ bikes, onNavigate }) => {
  const [selectedId, setSelectedId] = useState('Enduro');
  const activeCat = ALL_CATEGORIES.find((c) => c.id === selectedId) ?? ALL_CATEGORIES[2];
  const sampleBike = bikes.find((b) => b.primaryCategory === activeCat.id) ?? bikes[0];

  return (
    <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32 border-b border-black/15">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
        <div>
          <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.14em] text-[#0a0a0c]/75">
            04 · Discipline Matrix
          </p>
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] text-[#0a0a0c] mt-2.5">
            Pick your vertical.
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {['XC', 'Trail', 'Enduro', 'Downhill', 'E-MTB'].map((catId) => (
            <button
              key={catId}
              onClick={() => setSelectedId(catId)}
              className={`px-4 py-2 text-xs font-mono-tech rounded-full border cursor-pointer transition-colors ${
                selectedId === catId
                  ? 'bg-[#0a0a0c] text-white border-[#0a0a0c] font-semibold'
                  : 'border-black/25 text-[#0a0a0c] hover:bg-black/10'
              }`}
            >
              {catId}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#0d0d10] text-white rounded-[12px] overflow-hidden border border-black/20 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]">
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <span className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#ff6214]">
              {activeCat.travelRange}
            </span>
            <h3 className="font-display text-4xl sm:text-5xl font-bold text-white leading-none">
              {activeCat.name}
            </h3>
            <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-md">
              {activeCat.summary}
            </p>
            <p className="text-xs font-mono-tech text-white/50 pt-1">{activeCat.terrain}</p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 tabular-nums">
            <div>
              <p className="font-mono-tech text-xs text-white/50">Flagship</p>
              <p className="font-semibold text-sm text-white mt-0.5">{sampleBike.model}</p>
            </div>
            <div>
              <p className="font-mono-tech text-xs text-white/50">Reach (L)</p>
              <p className="font-semibold text-sm text-white mt-0.5">
                {sampleBike.geometry.reachMm} mm
              </p>
            </div>
            <div>
              <p className="font-mono-tech text-xs text-white/50">Starting</p>
              <p className="font-semibold text-sm text-[#ff6214] mt-0.5">
                {formatCurrency(sampleBike.price)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate({ page: 'catalog', category: activeCat.id })}
              className="px-6 py-3 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors inline-flex items-center gap-2"
            >
              <span>Browse {activeCat.id}</span>
              <IconArrowRight size={14} />
            </button>
            <button
              onClick={() => onNavigate({ page: 'product', slug: sampleBike.slug })}
              className="px-6 py-3 border border-white/20 text-white text-xs font-medium rounded-full cursor-pointer hover:border-white/50 transition-colors"
            >
              Inspect {sampleBike.model}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-[440px] bg-[#14151a]">
          {sampleBike.image ? (
            <img
              src={sampleBike.image}
              alt={sampleBike.model}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/40 font-mono-tech text-xs">
              {sampleBike.model}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d0d10]/70 via-transparent to-transparent lg:block hidden" />
        </div>
      </div>
    </section>
  );
};

export const CarbonBreakdownSection: React.FC = () => (
  <section className="w-full bg-[#0a0a0c] text-white py-24 lg:py-32 border-y border-black/25">
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-16">
      <div className="max-w-3xl">
        <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#ff6214]">
          06 · Composite Architecture
        </p>
        <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-[-0.04em] text-white mt-3 leading-[0.96]">
          Four engineering pillars beneath the matte finish.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            idx: '01',
            icon: <IconCube3D size={24} className="text-[#ff6214]" />,
            title: 'T1100 High-Modulus Carbon',
            desc: 'Over 420 hand-oriented unidirectional plies per size maximize lateral stiffness while allowing tuned vertical compliance.',
          },
          {
            idx: '02',
            icon: <IconSuspension size={24} className="text-[#ff6214]" />,
            title: 'EPS Mandrel Molding',
            desc: 'Rigid internal forms eliminate resin wrinkles inside sharp bottom-bracket and head-tube junctions for reliable fatigue life.',
          },
          {
            idx: '03',
            icon: <IconSecurity size={24} className="text-[#ff6214]" />,
            title: 'Grade 9 Titanium Hardware',
            desc: 'Laser-etched torque specs directly on anodized collets and axle bolts keep trailside maintenance effortless.',
          },
          {
            idx: '04',
            icon: <IconWheel size={24} className="text-[#ff6214]" />,
            title: 'Dual-Row MAX Bearings',
            desc: 'Oversized angular-contact pivot bearings resist radial torsion through wet alpine seasons and pressure washes.',
          },
        ].map((item) => (
          <div
            key={item.idx}
            className="bg-[#121318] border border-white/10 rounded-[10px] p-7 space-y-5 flex flex-col justify-between hover:border-[#ff6214]/45 transition-colors"
          >
            <div className="flex items-center justify-between">
              {item.icon}
              <span className="font-mono-tech text-xs text-white/40">{item.idx}</span>
            </div>
            <div className="space-y-2.5">
              <h3 className="font-display text-2xl font-bold text-white leading-tight">
                {item.title}
              </h3>
              <p className="text-sm text-white/60 leading-relaxed">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export const FullFleetStrip: React.FC<{
  bikes: Bike[];
  onNavigate: (r: PageRoute) => void;
}> = ({ bikes, onNavigate }) => (
  <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32 border-b border-black/15">
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
      <div>
        <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.14em] text-[#0a0a0c]/75">
          07 · Complete 2026 Fleet
        </p>
        <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0a0a0c] mt-2">
          Built across every discipline.
        </h2>
      </div>
      <button
        onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
        className="text-sm font-semibold text-[#0a0a0c] hover:underline underline-offset-4 inline-flex items-center gap-2 cursor-pointer"
      >
        <span>Open full filterable catalog</span>
        <IconArrowRight size={15} />
      </button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {bikes.map((bike) => (
        <button
          key={bike.id}
          onClick={() => onNavigate({ page: 'product', slug: bike.slug })}
          className="group text-left bg-[#0d0d10] text-white border border-black/15 rounded-[10px] p-5 hover:border-white/35 transition-colors cursor-pointer flex items-center justify-between gap-4 shadow-[0_14px_34px_-22px_rgba(0,0,0,0.45)]"
        >
          <div className="space-y-1 min-w-0">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#ff6214]">
              {bike.primaryCategory} · {bike.frameMaterial}
            </p>
            <h3 className="font-display text-xl font-bold text-white truncate">{bike.model}</h3>
            <p className="text-xs text-white/55 font-mono-tech tabular-nums">
              {bike.frontTravelMm}/{bike.rearTravelMm} mm · {bike.specs.weightKg} kg
            </p>
          </div>
          <div className="text-right shrink-0 space-y-1">
            <p className="font-mono-tech text-sm font-bold text-white tabular-nums">
              {formatCurrency(bike.price)}
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#ff6214] group-hover:translate-x-0.5 transition-transform">
              View <IconArrowRight size={12} />
            </span>
          </div>
        </button>
      ))}
    </div>
  </section>
);

export const KinematicsLabBand: React.FC<{ onOpenEngineer: () => void }> = ({ onOpenEngineer }) => {
  const [active, setActive] = useState('Enduro');
  const curve = LEVERAGE_CURVES[active];

  return (
    <section className="w-full bg-[#0d0d10] text-white py-24 lg:py-32 border-y border-black/25">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-5 space-y-6">
          <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#ff6214]">
            08 · Kinematic Leverage Curve
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white leading-[0.98]">
            {curve.label}
          </h2>
          <p className="text-sm sm:text-base text-white/65 leading-relaxed">{curve.note}</p>

          <div className="flex flex-wrap gap-2">
            {Object.keys(LEVERAGE_CURVES).map((k) => (
              <button
                key={k}
                onClick={() => setActive(k)}
                className={`px-4 py-2 text-xs font-mono-tech rounded-full border cursor-pointer transition-colors ${
                  active === k
                    ? 'bg-[#ff6214] text-[#0a0a0c] border-[#ff6214] font-semibold'
                    : 'border-white/20 text-white/70 hover:text-white'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-8 pt-4 border-t border-white/10 font-mono-tech text-xs tabular-nums">
            <div>
              <p className="text-white/45">Leverage Ratio</p>
              <p className="text-white text-sm font-semibold mt-0.5">{curve.ratio}</p>
            </div>
            <div>
              <p className="text-white/45">Progression</p>
              <p className="text-[#ff6214] text-sm font-semibold mt-0.5">{curve.progression}</p>
            </div>
          </div>

          <button
            onClick={onOpenEngineer}
            className="px-6 py-3 border border-white/25 text-white text-xs font-semibold rounded-full cursor-pointer hover:border-[#ff6214] hover:text-[#ff6214] transition-colors"
          >
            Calculate Your Shock PSI
          </button>
        </div>

        <div className="lg:col-span-7 bg-[#16171d] border border-white/10 rounded-[12px] p-6 sm:p-10">
          <svg viewBox="0 0 480 230" className="w-full h-auto" aria-label="Suspension leverage graph">
            {[40, 80, 120, 160, 200].map((y) => (
              <line
                key={y}
                x1="24"
                y1={y}
                x2="456"
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
            ))}
            {[24, 132, 240, 348, 456].map((x) => (
              <line
                key={x}
                x1={x}
                y1="24"
                x2={x}
                y2="204"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1"
              />
            ))}
            <motion.path
              key={active}
              d={curve.path}
              fill="none"
              stroke="#ff6214"
              strokeWidth="3.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, ease: EASE_ENTER }}
            />
            <text x="24" y="222" fill="rgba(255,255,255,0.48)" fontSize="10" fontFamily="monospace">
              0% Sag
            </text>
            <text x="392" y="222" fill="rgba(255,255,255,0.48)" fontSize="10" fontFamily="monospace">
              100% Travel
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
};

export const QuickSizeFinderSection: React.FC<{
  onOpenEngineer: () => void;
  onNavigate: (r: PageRoute) => void;
}> = ({ onOpenEngineer, onNavigate }) => {
  const [heightCm, setHeightCm] = useState(179);

  const rec = useMemo(() => {
    if (heightCm < 167) return { size: 'S', reach: '430–445 mm', bar: '760 mm', dropper: '150 mm' };
    if (heightCm < 177) return { size: 'M', reach: '455–470 mm', bar: '780 mm', dropper: '175 mm' };
    if (heightCm < 187) return { size: 'L', reach: '480–495 mm', bar: '780–800 mm', dropper: '200 mm' };
    return { size: 'XL', reach: '505–520 mm', bar: '800 mm', dropper: '210 mm' };
  }, [heightCm]);

  return (
    <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32 border-b border-black/15">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.14em] text-[#0a0a0c]/75">
            10 · Instant Sizing Finder
          </p>
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] text-[#0a0a0c] leading-[0.96]">
            Dial your frame before you ride.
          </h2>
          <p className="text-base text-[#291206] leading-relaxed max-w-md font-medium">
            Drag to match your height and see our starting frame recommendation, cockpit reach, and
            dropper travel.
          </p>
          <div className="pt-4 space-y-3 max-w-md">
            <div className="flex justify-between font-mono-tech text-xs font-bold text-[#0a0a0c]">
              <span>Rider Height</span>
              <span className="tabular-nums">{heightCm} cm</span>
            </div>
            <input
              type="range"
              min={155}
              max={200}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="kinetix-range w-full"
            />
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#0d0d10] text-white rounded-[12px] p-8 sm:p-10 border border-black/20 space-y-8 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]">
          <div className="flex items-end justify-between border-b border-white/10 pb-6">
            <div>
              <p className="font-mono-tech text-xs text-white/55 uppercase tracking-[0.12em]">
                Recommended Frame
              </p>
              <p className="font-display text-7xl font-bold text-[#ff6214] leading-none mt-2">
                {rec.size}
              </p>
            </div>
            <span className="font-mono-tech text-xs text-white/50 tabular-nums">
              {heightCm} cm target
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 tabular-nums">
            <div>
              <p className="font-mono-tech text-[11px] text-white/50">Ideal Reach</p>
              <p className="text-sm font-semibold text-white mt-1">{rec.reach}</p>
            </div>
            <div>
              <p className="font-mono-tech text-[11px] text-white/50">Bar Width</p>
              <p className="text-sm font-semibold text-white mt-1">{rec.bar}</p>
            </div>
            <div>
              <p className="font-mono-tech text-[11px] text-white/50">Dropper</p>
              <p className="text-sm font-semibold text-white mt-1">{rec.dropper}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={onOpenEngineer}
              className="px-6 py-3 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors"
            >
              Full Suspension Engineer
            </button>
            <button
              onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
              className="px-6 py-3 border border-white/20 text-white text-xs font-medium rounded-full cursor-pointer hover:border-white/50 transition-colors"
            >
              Shop Size {rec.size} Builds
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const FulfillmentTimelineSection: React.FC = () => (
  <section className="w-full bg-[#070709] text-white py-24 lg:py-32 border-y border-black/25">
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-16">
      <div className="max-w-3xl">
        <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#ff6214]">
          11 · Studio Delivery Process
        </p>
        <h2 className="font-display text-4xl sm:text-6xl font-bold text-white mt-3 leading-[0.96]">
          From verified order to flight case in 14 days.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-white/12 pt-12">
        {[
          {
            step: 'Step 01',
            title: 'Order Allocation',
            desc: 'Signed-in request hits our Zurich queue instantly with live chassis serial reservation.',
          },
          {
            step: 'Step 02',
            title: 'QC & Bearing Prep',
            desc: 'Each frame passes ultrasonic carbon inspection and greased Enduro MAX pivot installation.',
          },
          {
            step: 'Step 03',
            title: 'Torque Assembly',
            desc: 'Full drivetrain indexing, brake bleed, and suspension baseline sag tuned for your weight.',
          },
          {
            step: 'Step 04',
            title: 'Insured Dispatch',
            desc: '95% built in a reinforced box with digital torque sheet and live courier tracking.',
          },
        ].map((item) => (
          <div key={item.step} className="space-y-3">
            <span className="font-mono-tech text-xs text-[#ff6214] uppercase tracking-[0.12em]">
              {item.step}
            </span>
            <h3 className="font-display text-2xl font-bold text-white">{item.title}</h3>
            <p className="text-sm text-white/60 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export const TestCentersSection: React.FC = () => (
  <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32 border-b border-black/15">
    <div className="mb-14 max-w-2xl">
      <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.14em] text-[#0a0a0c]/75">
        12 · Global Validation Hubs
      </p>
      <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.04em] text-[#0a0a0c] mt-2.5 leading-[0.98]">
        Tested across four elevations.
      </h2>
    </div>

    <div className="divide-y divide-black/15 border-y border-black/15">
      {TEST_CENTERS.map((hub) => (
        <div
          key={hub.city}
          className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-black/[0.04] px-3 -mx-3 rounded-[8px] transition-colors"
        >
          <div className="md:col-span-3 font-display text-3xl font-bold text-[#0a0a0c]">
            {hub.city}
          </div>
          <div className="md:col-span-2 font-mono-tech text-xs font-semibold text-[#291206] tabular-nums">
            {hub.elevation}
          </div>
          <div className="md:col-span-3 text-sm font-bold text-[#0a0a0c]">{hub.role}</div>
          <div className="md:col-span-4 text-sm text-[#291206]">{hub.address}</div>
        </div>
      ))}
    </div>
  </section>
);

export const RiderReviewsSection: React.FC = () => (
  <section className="w-full bg-[#0d0d10] text-white py-24 lg:py-32 border-y border-black/25">
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 space-y-14">
      <div className="max-w-2xl">
        <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#ff6214]">
          13 · Field Reports
        </p>
        <h2 className="font-display text-4xl sm:text-5xl font-bold text-white mt-2.5 leading-[0.98]">
          Voices from the alpine ridge.
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {RIDER_NOTES.map((r) => (
          <div
            key={r.name}
            className="bg-[#14151a] border border-white/10 rounded-[12px] p-7 flex flex-col justify-between gap-8"
          >
            <p className="text-base text-white/85 leading-relaxed font-medium">
              &ldquo;{r.quote}&rdquo;
            </p>
            <div className="pt-5 border-t border-white/10 space-y-0.5">
              <p className="text-sm font-bold text-white">{r.name}</p>
              <p className="text-xs text-white/55">{r.role}</p>
              <p className="text-[11px] font-mono-tech text-[#ff6214] pt-1">{r.bike}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export const QuickFaqSection: React.FC<{ onNavigate: (r: PageRoute) => void }> = ({
  onNavigate,
}) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-24 lg:py-32">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-4 space-y-4">
          <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.14em] text-[#0a0a0c]/75">
            14 · Common Questions
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#0a0a0c] leading-[0.96]">
            Before you order.
          </h2>
          <p className="text-sm text-[#291206] leading-relaxed">
            Clear answers on verified checkout, international freight, sizing, and lifetime
            structural warranty coverage.
          </p>
          <button
            onClick={() => onNavigate({ page: 'faq' })}
            className="text-sm font-semibold text-[#0a0a0c] underline underline-offset-4 cursor-pointer"
          >
            View full FAQ &amp; shipping policy
          </button>
        </div>

        <div className="lg:col-span-8 divide-y divide-black/15 border-y border-black/15">
          {FAQ_PREVIEW.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full py-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-xl sm:text-2xl font-bold text-[#0a0a0c]">
                    {item.q}
                  </span>
                  <span className="font-mono-tech text-xl text-[#0a0a0c] shrink-0">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: EASE_ENTER }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 text-sm sm:text-base text-[#291206] leading-relaxed max-w-2xl">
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
    </section>
  );
};

export const ClosingCtaBand: React.FC<{ onNavigate: (r: PageRoute) => void }> = ({
  onNavigate,
}) => (
  <section className="w-full bg-[#070709] text-white py-28 lg:py-40 border-t border-black/25 relative overflow-hidden">
    <div
      aria-hidden="true"
      className="pointer-events-none select-none flex items-center justify-center absolute inset-0 overflow-hidden"
    >
      <span className="font-display font-bold text-[clamp(8rem,24vw,22rem)] leading-none tracking-[-0.06em] text-white/[0.03] whitespace-nowrap">
        KINETIX
      </span>
    </div>

    <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 text-center space-y-8">
      <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#ff6214]">
        Zurich Carbon Lab · 2026 Series
      </p>
      <h2 className="font-display text-5xl sm:text-7xl lg:text-8xl font-bold tracking-[-0.05em] text-white leading-[0.9] max-w-4xl mx-auto">
        Ready for the ridge.
      </h2>
      <p className="text-base sm:text-lg text-white/65 max-w-xl mx-auto leading-relaxed">
        Configure your finish in 3D, sign in with Google to reserve your build allocation, and track
        every step from Zurich assembly to delivery.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <MagneticButton
          variant="dark"
          size="lg"
          onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
        >
          <IconMountain size={16} />
          <span>Explore All Bikes</span>
        </MagneticButton>
        <button
          onClick={() => onNavigate({ page: 'auth', mode: 'signin' })}
          className="px-7 py-3.5 rounded-full border border-white/25 text-white text-sm font-semibold hover:border-[#ff6214] hover:text-[#ff6214] cursor-pointer transition-colors"
        >
          Sign In to Order
        </button>
      </div>
      <div className="pt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-mono-tech text-white/45">
        <span className="inline-flex items-center gap-2">
          <IconDelivery size={14} className="text-[#ff6214]" /> Insured Flight Case
        </span>
        <span className="inline-flex items-center gap-2">
          <IconSecurity size={14} className="text-[#ff6214]" /> Lifetime Carbon Warranty
        </span>
      </div>
    </div>
  </section>
);
