import React from 'react';
import { motion } from 'framer-motion';
import type { Bike, BikeCategory, PageRoute } from '../types.ts';
import { ALL_CATEGORIES } from '../data/bikes.ts';
import { REVEAL_UP, STAGGER_CONTAINER, VIEWPORT_ONCE } from '../lib/motion.ts';
import { IconArrowRight } from '../components/icons/KinetixIcons.tsx';

interface CategoriesPageProps {
  bikes: Bike[];
  onNavigate: (r: PageRoute) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ bikes, onNavigate }) => {
  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl pb-12 border-b border-[var(--hairline)]">
        <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Platform Architecture</p>
        <h1 className="font-display text-5xl sm:text-6xl font-semibold text-[var(--ink)] mt-2 leading-[0.95]">
          Seven disciplines. One engineering standard.
        </h1>
      </div>

      <motion.div
        variants={STAGGER_CONTAINER}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="divide-y divide-[var(--hairline)] border-b border-[var(--hairline)]"
      >
        {ALL_CATEGORIES.map((cat, i) => {
          const matching = bikes.filter((b) => b.categories.includes(cat.id as BikeCategory));
          const heroImg = matching.find((b) => b.image)?.image;

          return (
            <motion.button
              key={cat.id}
              variants={REVEAL_UP}
              onClick={() => onNavigate({ page: 'catalog', category: cat.id })}
              className="group w-full text-left py-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center cursor-pointer transition-colors hover:bg-black/8 px-4 -mx-4 rounded-[10px]"
            >
              <div className="md:col-span-1 font-mono-tech text-xs text-[var(--ink-muted)]">
                0{i + 1}
              </div>
              <div className="md:col-span-4">
                <h2 className="font-display text-4xl font-semibold text-[#0a0a0c] transition-opacity group-hover:opacity-80">
                  {cat.name}
                </h2>
                <p className="text-xs font-mono-tech text-[var(--ink-muted)] mt-1">
                  {cat.travelRange} · {matching.length} {matching.length === 1 ? 'model' : 'models'}
                </p>
              </div>
              <div className="md:col-span-4">
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{cat.summary}</p>
                <p className="text-xs text-[#0a0a0c] mt-2 font-medium">{cat.terrain}</p>
              </div>
              <div className="md:col-span-3 flex items-center justify-end gap-4">
                {heroImg && (
                  <div className="w-28 h-20 rounded-[6px] overflow-hidden bg-[#0d0d10] hidden sm:block">
                    <img
                      src={heroImg}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <IconArrowRight
                  size={18}
                  className="text-[#0a0a0c] transition-transform group-hover:translate-x-1"
                />
              </div>
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
};
