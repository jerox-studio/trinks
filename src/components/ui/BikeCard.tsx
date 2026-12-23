import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { Bike } from '../../types.ts';
import { formatCurrency } from '../../data/bikes.ts';
import { EASE_ENTER } from '../../lib/motion.ts';
import { IconCompare, IconCube3D, IconHeart } from '../icons/KinetixIcons.tsx';

interface BikeCardProps {
  bike: Bike;
  isFavorite: boolean;
  isCompared: boolean;
  onToggleFavorite: (bikeId: string) => void;
  onToggleCompare: (bikeId: string) => void;
  onViewDetails: (slug: string) => void;
  layout?: 'grid' | 'list';
}

/**
 * Architectural Blueprint SVG fallback when a product image is intentionally omitted
 * (for models beyond the 6-image batch cap) or fails to load.
 */
const BikeBlueprintFallback: React.FC<{ bike: Bike }> = ({ bike }) => (
  <div className="w-full h-full flex flex-col items-center justify-center bg-[var(--surface)] p-6 relative overflow-hidden">
    <div
      className="absolute inset-0 opacity-[0.07]"
      style={{
        backgroundImage:
          'linear-gradient(to right, var(--ink) 1px, transparent 1px), linear-gradient(to bottom, var(--ink) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    />
    <svg
      viewBox="0 0 360 210"
      className="w-full max-w-[280px] h-auto text-white relative z-10"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {/* Wheels */}
      <circle cx="88" cy="142" r="46" strokeWidth="2.2" />
      <circle cx="88" cy="142" r="39" strokeWidth="0.8" strokeOpacity="0.35" />
      <circle cx="272" cy="142" r="46" strokeWidth="2.2" />
      <circle cx="272" cy="142" r="39" strokeWidth="0.8" strokeOpacity="0.35" />
      {/* Frame silhouette */}
      <path d="M88 142L152 142L232 68L138 78L88 142Z" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M152 142L134 56" strokeWidth="2.4" />
      <path d="M232 68L272 142" strokeWidth="2.6" />
      <path d="M214 54L244 54" strokeWidth="2.2" />
      <path d="M122 54L148 54" strokeWidth="2.4" />
      {/* Electric orange accent pivot */}
      <circle cx="152" cy="142" r="5" fill="#ff6214" stroke="none" />
      {bike.rearTravelMm > 0 && (
        <line x1="158" y1="106" x2="206" y2="92" stroke="#ff6214" strokeWidth="3.2" />
      )}
    </svg>
    <div className="relative z-10 mt-3 flex items-center gap-2 text-[11px] font-mono-tech text-white/60">
      <IconCube3D size={13} />
      <span>Interactive 3D Model Ready</span>
    </div>
  </div>
);

export const BikeCard: React.FC<BikeCardProps> = ({
  bike,
  isFavorite,
  isCompared,
  onToggleFavorite,
  onToggleCompare,
  onViewDetails,
  layout = 'grid',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const showImage = Boolean(bike.image) && !imgFailed;

  if (layout === 'list') {
    return (
      <article className="group border border-white/10 bg-[#0d0d10] text-white rounded-[8px] overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-colors hover:border-white/30">
        <div
          onClick={() => onViewDetails(bike.slug)}
          className="md:col-span-4 aspect-[4/3] bg-[#14151a] cursor-pointer overflow-hidden relative"
        >
          {showImage ? (
            <img
              src={bike.image}
              alt={`${bike.brand} ${bike.model}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <BikeBlueprintFallback bike={bike} />
          )}
        </div>

        <div className="md:col-span-8 p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-xs text-white/60 flex items-center gap-2">
                <span>{bike.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{bike.primaryCategory}</span>
                <span aria-hidden="true">·</span>
                <span>{bike.frameMaterial}</span>
              </p>
              <h3
                onClick={() => onViewDetails(bike.slug)}
                className="font-display text-3xl font-semibold text-white mt-1 cursor-pointer hover:text-[#ff6214] transition-colors"
              >
                {bike.model}
              </h3>
              <p className="text-sm text-white/65 mt-1.5 max-w-xl leading-relaxed">
                {bike.tagline}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="font-mono-tech text-xl font-medium text-white tabular-nums">
                {formatCurrency(bike.price)}
              </p>
              <p className="text-xs text-white/55 tabular-nums mt-0.5">
                {bike.rating.toFixed(1)} · {bike.reviewCount} reviews
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono-tech text-white/60">
              <span>
                Travel {bike.frontTravelMm}/{bike.rearTravelMm}mm
              </span>
              <span>Wheel {bike.wheelSize}</span>
              <span>{bike.specs.weightKg} kg</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onToggleCompare(bike.id)}
                className={`h-9 px-3.5 text-xs border rounded-full inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isCompared
                    ? 'bg-white text-[#0a0a0c] border-white font-semibold'
                    : 'border-white/20 text-white/75 hover:text-white'
                }`}
                aria-label="Toggle comparison"
              >
                <IconCompare size={14} />
                <span>{isCompared ? 'Compared' : 'Compare'}</span>
              </button>
              <button
                onClick={() => onToggleFavorite(bike.id)}
                className={`w-9 h-9 border rounded-full inline-flex items-center justify-center cursor-pointer transition-colors ${
                  isFavorite
                    ? 'text-[#0a0a0c] bg-[#ff6214] border-[#ff6214]'
                    : 'border-white/20 text-white/75 hover:text-white'
                }`}
                aria-label="Toggle favorite"
              >
                <IconHeart size={15} filled={isFavorite} />
              </button>
              <button
                onClick={() => onViewDetails(bike.slug)}
                className="h-9 px-4 bg-[#ff6214] text-[#0a0a0c] hover:bg-[#ff7a33] text-xs font-semibold rounded-full cursor-pointer transition-colors whitespace-nowrap"
              >
                View Details
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.24, ease: EASE_ENTER }}
      className="group flex flex-col h-full bg-[#0d0d10] text-white border border-black/15 rounded-[10px] overflow-hidden shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]"
    >
      {/* Image Container (uniform 4:3 ratio) */}
      <div
        onClick={() => onViewDetails(bike.slug)}
        className="relative aspect-[4/3] w-full bg-[#15161b] overflow-hidden cursor-pointer"
      >
        {showImage ? (
          <img
            src={bike.image}
            alt={`${bike.brand} ${bike.model}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <BikeBlueprintFallback bike={bike} />
        )}

        {/* Quick corner utility buttons */}
        <div
          className="absolute top-3 right-3 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onToggleCompare(bike.id)}
            title={isCompared ? 'Remove from comparison' : 'Compare bike'}
            aria-label={isCompared ? 'Remove from comparison' : 'Compare bike'}
            className={`w-8 h-8 rounded-full inline-flex items-center justify-center border cursor-pointer transition-colors ${
              isCompared
                ? 'bg-[#ff6214] text-[#0a0a0c] border-[#ff6214]'
                : 'bg-[rgba(12,12,15,0.82)] text-white border-white/15 hover:border-white/40'
            }`}
          >
            <IconCompare size={14} />
          </button>
          <button
            onClick={() => onToggleFavorite(bike.id)}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`w-8 h-8 rounded-full inline-flex items-center justify-center border cursor-pointer transition-colors ${
              isFavorite
                ? 'bg-[#ff6214] text-[#0a0a0c] border-[#ff6214]'
                : 'bg-[rgba(12,12,15,0.82)] text-white border-white/15 hover:border-white/40'
            }`}
          >
            <IconHeart size={14} filled={isFavorite} />
          </button>
        </div>
      </div>

      {/* Card Body (unboxed clean metadata — zero pill clutter) */}
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-[12px] text-white/60">
          <div className="flex items-center gap-1.5 truncate">
            <span>{bike.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{bike.primaryCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{bike.frameMaterial}</span>
          </div>
          <span className="font-mono-tech tabular-nums shrink-0 text-white/80">{bike.rating.toFixed(1)}</span>
        </div>

        <h3
          onClick={() => onViewDetails(bike.slug)}
          className="font-display text-2xl font-semibold text-white leading-tight mt-1.5 cursor-pointer group-hover:text-[#ff6214] transition-colors"
        >
          {bike.model}
        </h3>

        <p className="text-xs font-mono-tech text-white/55 mt-2 tabular-nums">
          {bike.frontTravelMm}/{bike.rearTravelMm}mm · {bike.wheelSize} · {bike.specs.weightKg} kg
        </p>

        {/* Colorway dots */}
        <div className="flex items-center gap-1.5 mt-4">
          {bike.colors.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => setActiveColorIdx(idx)}
              title={c.name}
              aria-label={`Preview ${c.name}`}
              className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                idx === activeColorIdx ? 'border-[#ff6214] scale-110' : 'border-white/25'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
          <span className="text-[11px] text-white/60 ml-1.5 truncate">
            {bike.colors[activeColorIdx]?.name}
          </span>
        </div>

        <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-white/10">
          <span className="font-mono-tech text-lg font-semibold text-white tabular-nums">
            {formatCurrency(bike.price)}
          </span>
          <button
            onClick={() => onViewDetails(bike.slug)}
            className="text-xs font-semibold text-[#ff6214] hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
          >
            <span>View Details</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
