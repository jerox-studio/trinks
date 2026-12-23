import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { Bike, BikeCategory, FilterState, FrameMaterial } from '../types.ts';
import { ALL_CATEGORIES, BIKE_BRANDS, formatCurrency } from '../data/bikes.ts';
import { REVEAL_UP } from '../lib/motion.ts';
import { BikeCard } from '../components/ui/BikeCard.tsx';
import { IconFilter, IconSearch } from '../components/icons/KinetixIcons.tsx';

interface CatalogPageProps {
  bikes: Bike[];
  initialCategory?: BikeCategory | 'All';
  initialSearch?: string;
  favorites: string[];
  compareIds: string[];
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onViewDetails: (slug: string) => void;
}

export const CatalogPage: React.FC<CatalogPageProps> = ({
  bikes,
  initialCategory = 'All',
  initialSearch = '',
  favorites,
  compareIds,
  onToggleFavorite,
  onToggleCompare,
  onViewDetails,
}) => {
  const [filters, setFilters] = useState<FilterState>({
    search: initialSearch,
    category: initialCategory,
    brand: 'All',
    material: 'All',
    maxPrice: 12000,
    sort: 'popularity',
    view: 'grid',
  });
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return bikes
      .filter((b) => {
        if (filters.category !== 'All' && !b.categories.includes(filters.category)) return false;
        if (filters.brand !== 'All' && b.brand !== filters.brand) return false;
        if (filters.material !== 'All' && b.frameMaterial !== filters.material) return false;
        if (b.price > filters.maxPrice) return false;
        if (
          q &&
          !`${b.brand} ${b.model} ${b.primaryCategory} ${b.frameMaterial} ${b.tagline}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (filters.sort) {
          case 'price-asc':
            return a.price - b.price;
          case 'price-desc':
            return b.price - a.price;
          case 'newest':
            return b.releaseYear - a.releaseYear || b.popularity - a.popularity;
          default:
            return b.popularity - a.popularity;
        }
      });
  }, [bikes, filters]);

  const resetFilters = () =>
    setFilters({
      search: '',
      category: 'All',
      brand: 'All',
      material: 'All',
      maxPrice: 12000,
      sort: 'popularity',
      view: filters.view,
    });

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-12 lg:py-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--hairline)]">
        <div>
          <p className="text-xs font-mono-tech text-[var(--ink-muted)]">2026 Collection</p>
          <h1 className="font-display text-5xl sm:text-6xl font-semibold text-[var(--ink)] mt-1 leading-none">
            Mountain Bike Catalog
          </h1>
        </div>
        <p className="text-xs font-mono-tech text-[var(--ink-muted)] tabular-nums">
          Showing {filtered.length} of {bikes.length} models
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-5 border-b border-[var(--hairline)]">
        {(['All', ...ALL_CATEGORIES.map((c) => c.id)] as const).map((cat) => {
          const active = filters.category === cat;
          return (
            <button
              key={cat}
              onClick={() => setFilters((f) => ({ ...f, category: cat }))}
              className={`px-4 py-2 text-xs font-medium rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0a0a0c] text-white font-semibold'
                  : 'text-[#241005] hover:bg-black/10 hover:text-[#0a0a0c]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Toolbar: Search, Filters, Sort, View Toggle */}
      <div className="py-5 flex flex-wrap items-center justify-between gap-4 border-b border-black/15">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <IconSearch
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55"
          />
          <input
            type="text"
            placeholder="Search model, brand, or material…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className="w-full h-10 pl-10 pr-3.5 bg-[#0d0d10] text-white placeholder:text-white/45 border border-black/15 rounded-full text-sm focus:outline-none focus:border-white/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowMobileFilters((v) => !v)}
            className="lg:hidden h-10 px-4 border border-black/15 bg-[#0d0d10] text-white text-xs font-medium rounded-full inline-flex items-center gap-2 cursor-pointer"
          >
            <IconFilter size={14} />
            <span>Filters</span>
          </button>

          <select
            value={filters.sort}
            onChange={(e) =>
              setFilters((f) => ({ ...f, sort: e.target.value as FilterState['sort'] }))
            }
            aria-label="Sort bikes"
            className="h-10 px-4 bg-[#0d0d10] text-white border border-black/15 rounded-full text-xs font-medium focus:outline-none focus:border-white/50 cursor-pointer"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Sort: Newest</option>
          </select>

          <div className="inline-flex border border-black/20 rounded-full overflow-hidden">
            <button
              onClick={() => setFilters((f) => ({ ...f, view: 'grid' }))}
              className={`h-10 px-3.5 text-xs font-medium cursor-pointer transition-colors ${
                filters.view === 'grid'
                  ? 'bg-[#0a0a0c] text-white font-semibold'
                  : 'bg-black/10 text-[#0a0a0c]'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setFilters((f) => ({ ...f, view: 'list' }))}
              className={`h-10 px-3.5 text-xs font-medium cursor-pointer transition-colors ${
                filters.view === 'list'
                  ? 'bg-[#0a0a0c] text-white font-semibold'
                  : 'bg-black/10 text-[#0a0a0c]'
              }`}
            >
              List
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        {/* Facet Sidebar */}
        <aside
          className={`lg:col-span-3 space-y-7 ${showMobileFilters ? 'block' : 'hidden lg:block'}`}
        >
          <div className="space-y-2.5">
            <h3 className="text-xs font-mono-tech text-[var(--ink-muted)]">Brand</h3>
            <div className="flex flex-col gap-1.5">
              {(['All', ...BIKE_BRANDS] as const).map((brand) => (
                <button
                  key={brand}
                  onClick={() => setFilters((f) => ({ ...f, brand }))}
                  className={`text-left text-sm py-1 cursor-pointer transition-colors ${
                    filters.brand === brand
                      ? 'font-semibold text-[var(--ink)] underline underline-offset-4 decoration-[var(--accent)] decoration-2'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {brand}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-6 border-t border-[var(--hairline)]">
            <h3 className="text-xs font-mono-tech text-[var(--ink-muted)]">Frame Material</h3>
            <div className="flex flex-col gap-1.5">
              {(['All', 'Carbon', 'Aluminum', 'Titanium'] as Array<FrameMaterial | 'All'>).map(
                (mat) => (
                  <button
                    key={mat}
                    onClick={() => setFilters((f) => ({ ...f, material: mat }))}
                    className={`text-left text-sm py-1 cursor-pointer transition-colors ${
                      filters.material === mat
                        ? 'font-semibold text-[var(--ink)] underline underline-offset-4 decoration-[var(--accent)] decoration-2'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {mat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-3 pt-6 border-t border-[var(--hairline)]">
            <div className="flex items-center justify-between text-xs font-mono-tech">
              <span className="text-[var(--ink-muted)]">Max Price</span>
              <span className="text-[var(--ink)] tabular-nums">
                {formatCurrency(filters.maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={4000}
              max={12000}
              step={250}
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }))}
              className="kinetix-range w-full"
            />
          </div>

          <button
            onClick={resetFilters}
            className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] underline underline-offset-4 cursor-pointer"
          >
            Reset all filters
          </button>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="border border-white/10 rounded-[10px] p-12 text-center bg-[#0d0d10] text-white">
              <p className="font-display text-3xl font-semibold text-white">
                No matching bikes found
              </p>
              <p className="text-sm text-white/60 mt-2">
                Try adjusting your price cap, frame material, or category selection.
              </p>
              <button
                onClick={resetFilters}
                className="mt-6 px-6 py-2.5 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : filters.view === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filtered.map((bike, idx) => (
                <motion.div
                  key={bike.id}
                  variants={REVEAL_UP}
                  initial="hidden"
                  animate="visible"
                  custom={Math.min(idx * 0.04, 0.25)}
                >
                  <BikeCard
                    bike={bike}
                    isFavorite={favorites.includes(bike.id)}
                    isCompared={compareIds.includes(bike.id)}
                    onToggleFavorite={onToggleFavorite}
                    onToggleCompare={onToggleCompare}
                    onViewDetails={onViewDetails}
                    layout="grid"
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              {filtered.map((bike) => (
                <BikeCard
                  key={bike.id}
                  bike={bike}
                  isFavorite={favorites.includes(bike.id)}
                  isCompared={compareIds.includes(bike.id)}
                  onToggleFavorite={onToggleFavorite}
                  onToggleCompare={onToggleCompare}
                  onViewDetails={onViewDetails}
                  layout="list"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
