import React from 'react';
import type { Bike, PageRoute } from '../types.ts';
import { BikeCard } from '../components/ui/BikeCard.tsx';
import { IconHeart } from '../components/icons/KinetixIcons.tsx';

interface FavoritesPageProps {
  bikes: Bike[];
  favorites: string[];
  compareIds: string[];
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onNavigate: (r: PageRoute) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  bikes,
  favorites,
  compareIds,
  onToggleFavorite,
  onToggleCompare,
  onNavigate,
}) => {
  const saved = bikes.filter((b) => favorites.includes(b.id));

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20 min-h-[65vh]">
      <div className="pb-8 border-b border-[var(--hairline)] flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Saved Hardware</p>
          <h1 className="font-display text-5xl font-semibold text-[var(--ink)] mt-1">
            Favorites
          </h1>
        </div>
        <span className="text-xs font-mono-tech text-[var(--ink-muted)] tabular-nums">
          {saved.length} {saved.length === 1 ? 'model' : 'models'}
        </span>
      </div>

      {saved.length === 0 ? (
        <div className="py-24 text-center flex flex-col items-center">
          <IconHeart size={36} className="text-[var(--ink-muted)] mb-4" />
          <h2 className="font-display text-3xl font-semibold text-[var(--ink)]">
            No saved bikes yet
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-2 max-w-sm">
            Select the heart icon on any bike in the catalog to bookmark builds for side-by-side
            comparison.
          </p>
          <button
            onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
            className="mt-6 px-6 py-3 bg-[#0a0a0c] text-white text-xs font-semibold rounded-full hover:bg-[#1e1e22] transition-colors cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-10">
          {saved.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              isFavorite
              isCompared={compareIds.includes(bike.id)}
              onToggleFavorite={onToggleFavorite}
              onToggleCompare={onToggleCompare}
              onViewDetails={(slug) => onNavigate({ page: 'product', slug })}
            />
          ))}
        </div>
      )}
    </div>
  );
};
