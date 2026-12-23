import React from 'react';
import { EDITORIAL_ALPINE_IMAGE } from '../data/bikes.ts';
import type { PageRoute } from '../types.ts';
import { MagneticButton } from '../components/ui/MagneticButton.tsx';

interface AboutPageProps {
  onNavigate: (r: PageRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20 space-y-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
        <div className="lg:col-span-8">
          <p className="text-xs font-mono-tech text-[var(--ink-muted)]">About KINETIX</p>
          <h1 className="font-display text-5xl sm:text-7xl font-semibold text-[var(--ink)] leading-[0.95] mt-2 text-balance">
            Built between a Zurich CNC studio and the Valais Alps.
          </h1>
        </div>
        <p className="lg:col-span-4 text-sm text-[var(--ink-muted)] leading-relaxed">
          Founded in 2019 by composite structural engineers and former alpine racers, KINETIX builds
          a tight, focused fleet of mountain bikes free from annual cosmetic noise.
        </p>
      </div>

      <div className="aspect-[16/9] w-full rounded-[4px] overflow-hidden bg-[var(--surface)] relative">
        <img
          src={EDITORIAL_ALPINE_IMAGE}
          alt="Alpine granite ridge test track"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 py-10 border-y border-[var(--hairline)] tabular-nums">
        <div>
          <p className="font-display text-5xl font-semibold text-[var(--ink)]">140k</p>
          <p className="text-xs text-[var(--ink-muted)] mt-1">Fatigue test cycles per chassis</p>
        </div>
        <div>
          <p className="font-display text-5xl font-semibold text-[var(--ink)]">2,840m</p>
          <p className="text-xs text-[var(--ink-muted)] mt-1">Alpine field validation ridge</p>
        </div>
        <div>
          <p className="font-display text-5xl font-semibold text-[var(--ink)]">95%</p>
          <p className="text-xs text-[var(--ink-muted)] mt-1">Pre-assembled torque delivery</p>
        </div>
        <div>
          <p className="font-display text-5xl font-semibold text-[var(--accent)]">Lifetime</p>
          <p className="text-xs text-[var(--ink-muted)] mt-1">Carbon & Ti structural warranty</p>
        </div>
      </div>

      <div className="max-w-2xl space-y-5">
        <h2 className="font-display text-4xl font-semibold text-[var(--ink)]">Design Principles</h2>
        <p className="text-base text-[var(--ink-muted)] leading-relaxed">
          We borrow industrial restraint from precision Swiss instruments: replaceable bearing
          hardware, laser-etched torque specs directly on every pivot bolt, serviceable external
          bottom brackets, and timeless matte, raw-silver, and graphite finishes.
        </p>
        <div className="pt-4">
          <MagneticButton variant="primary" onClick={() => onNavigate({ page: 'catalog', category: 'All' })}>
            Explore the 2026 Lineup
          </MagneticButton>
        </div>
      </div>
    </div>
  );
};
