import React, { useState } from 'react';
import type { Bike, BikeSize, PageRoute } from '../types.ts';
import { formatCurrency } from '../data/bikes.ts';
import { BikeViewer3D } from '../components/three/BikeViewer3D.tsx';
import { MagneticButton } from '../components/ui/MagneticButton.tsx';
import {
  IconCompare,
  IconDelivery,
  IconHeart,
  IconSecurity,
  IconSuspension,
} from '../components/icons/KinetixIcons.tsx';

interface ProductDetailPageProps {
  bike: Bike;
  isFavorite: boolean;
  isCompared: boolean;
  onAddToCart: (bikeId: string, colorId: string, size: BikeSize) => void;
  onToggleFavorite: (bikeId: string) => void;
  onToggleCompare: (bikeId: string) => void;
  onNavigate: (r: PageRoute) => void;
  onOpenEngineer: (bikeModel: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  bike,
  isFavorite,
  isCompared,
  onAddToCart,
  onToggleFavorite,
  onToggleCompare,
  onNavigate,
  onOpenEngineer,
}) => {
  const [selectedColor, setSelectedColor] = useState(bike.colors[0]);
  const [selectedSize, setSelectedSize] = useState<BikeSize>(
    bike.sizes.includes('L') ? 'L' : bike.sizes[0]
  );
  const [mediaMode, setMediaMode] = useState<'3d' | 'photo'>('3d');
  const [addedToast, setAddedToast] = useState(false);

  const handleAdd = () => {
    onAddToCart(bike.id, selectedColor.id, selectedSize);
    setAddedToast(true);
    window.setTimeout(() => setAddedToast(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-10 lg:py-14">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--ink-muted)] mb-8">
        <button
          onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
          className="hover:text-[var(--ink)] cursor-pointer"
        >
          Catalog
        </button>
        <span aria-hidden="true">/</span>
        <button
          onClick={() => onNavigate({ page: 'catalog', category: bike.primaryCategory })}
          className="hover:text-[var(--ink)] cursor-pointer"
        >
          {bike.primaryCategory}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--ink)] font-medium">{bike.model}</span>
      </nav>

      {/* Main Split: 3D Viewer + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Interactive 3D Stage & Studio Photo */}
        <div className="lg:col-span-8 space-y-4">
          {bike.image && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setMediaMode('3d')}
                className={`px-4 py-1.5 text-xs font-mono-tech rounded-full cursor-pointer transition-colors ${
                  mediaMode === '3d'
                    ? 'bg-[#0a0a0c] text-white font-semibold'
                    : 'bg-black/10 text-[#0a0a0c] hover:bg-black/20'
                }`}
              >
                Interactive 3D Studio
              </button>
              <button
                onClick={() => setMediaMode('photo')}
                className={`px-4 py-1.5 text-xs font-mono-tech rounded-full cursor-pointer transition-colors ${
                  mediaMode === 'photo'
                    ? 'bg-[#0a0a0c] text-white font-semibold'
                    : 'bg-black/10 text-[#0a0a0c] hover:bg-black/20'
                }`}
              >
                Studio Photography
              </button>
            </div>
          )}

          {mediaMode === '3d' || !bike.image ? (
            <BikeViewer3D
              bike={bike}
              selectedColor={selectedColor}
              onColorChange={setSelectedColor}
              heightClass="h-[460px] sm:h-[580px]"
            />
          ) : (
            <div className="w-full h-[460px] sm:h-[580px] bg-[#0d0d10] border border-black/20 rounded-[10px] overflow-hidden">
              <img
                src={bike.image}
                alt={`${bike.brand} ${bike.model}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Right: Sticky Purchase Module */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6 bg-[#0d0d10] text-white border border-black/15 rounded-[10px] p-6 sm:p-7 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]">
          <div>
            <p className="text-xs font-mono-tech text-white/60 flex items-center gap-2">
              <span>{bike.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{bike.primaryCategory}</span>
              <span aria-hidden="true">·</span>
              <span>{bike.frameMaterial}</span>
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white leading-[0.96] mt-1.5">
              {bike.model}
            </h1>
            <div className="flex items-baseline justify-between gap-4 mt-4 pb-5 border-b border-white/10">
              <span className="font-mono-tech text-2xl font-semibold text-white tabular-nums">
                {formatCurrency(bike.price)}
              </span>
              <span className="text-xs text-white/60 tabular-nums">
                {bike.rating.toFixed(1)} · {bike.reviewCount} reviews
              </span>
            </div>
          </div>

          <p className="text-sm text-white/70 leading-relaxed">{bike.description}</p>

          {/* Finish / Color Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono-tech text-white/60">Finish</span>
              <span className="font-medium text-white">{selectedColor.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {bike.colors.map((color) => {
                const active = color.id === selectedColor.id;
                return (
                  <button
                    key={color.id}
                    onClick={() => setSelectedColor(color)}
                    title={color.name}
                    aria-label={`Select color ${color.name}`}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'border-[#ff6214] scale-105' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Frame Size Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono-tech text-white/60">Frame Size</span>
              <button
                onClick={() => onOpenEngineer(bike.model)}
                className="text-[#ff6214] font-medium hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <IconSuspension size={12} />
                <span>Sizing Engineer</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {bike.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`h-10 text-xs font-mono-tech font-medium border rounded-full cursor-pointer transition-colors ${
                    selectedSize === size
                      ? 'bg-[#ff6214] text-[#0a0a0c] border-[#ff6214] font-semibold'
                      : 'border-white/20 text-white hover:border-white/45'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-2.5 pt-2">
            <MagneticButton variant="dark" size="lg" className="w-full" onClick={handleAdd}>
              <span>{addedToast ? 'Added to Bag' : 'Add to Bag'}</span>
            </MagneticButton>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onToggleFavorite(bike.id)}
                className={`h-10 border rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isFavorite
                    ? 'bg-white text-[#0a0a0c] border-white font-semibold'
                    : 'border-white/20 text-white hover:border-white/45'
                }`}
              >
                <IconHeart size={14} filled={isFavorite} />
                <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
              </button>
              <button
                onClick={() => onToggleCompare(bike.id)}
                className={`h-10 border rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isCompared
                    ? 'bg-white text-[#0a0a0c] border-white font-semibold'
                    : 'border-white/20 text-white hover:border-white/45'
                }`}
              >
                <IconCompare size={14} />
                <span>{isCompared ? 'Compared' : 'Compare'}</span>
              </button>
            </div>
          </div>

          {/* Availability & Guarantees */}
          <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs text-white/65">
            <div className="flex items-center gap-2.5">
              <IconDelivery size={15} className="shrink-0 text-[#ff6214]" />
              <span>
                {bike.inStock ? 'In stock' : 'Waitlist allocation'} · {bike.leadTime}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <IconSecurity size={15} className="shrink-0 text-[#ff6214]" />
              <span>Lifetime frame warranty · 30-day return window</span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications & Geometry Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mt-20 pt-14 border-t border-[var(--hairline)]">
        <div className="lg:col-span-7">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink)] mb-6">
            Component Specifications
          </h2>
          <dl className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)] text-sm">
            {[
              ['Frame', bike.specs.frame],
              ['Suspension Fork', bike.specs.fork],
              ['Rear Shock', bike.specs.rearShock],
              ['Drivetrain', bike.specs.drivetrain],
              ['Brakes', bike.specs.brakes],
              ['Wheelset', bike.specs.wheels],
              ['Tires', bike.specs.tires],
              ['Cockpit', bike.specs.cockpit],
              ['Seatpost', bike.specs.seatpost],
              ['Complete Weight', `${bike.specs.weightKg} kg`],
              ...(bike.specs.batteryWh ? [['Battery', `${bike.specs.batteryWh} Wh integrated`]] : []),
              ...(bike.specs.motorNm ? [['Drive Unit', `${bike.specs.motorNm} Nm mid-drive`]] : []),
            ].map(([label, val]) => (
              <div key={label} className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2">
                <dt className="sm:col-span-4 font-mono-tech text-xs text-[var(--ink-muted)]">
                  {label}
                </dt>
                <dd className="sm:col-span-8 text-[var(--ink)]">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-5">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink)] mb-6">
            Geometry (Size L)
          </h2>
          <dl className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)] text-sm tabular-nums">
            {[
              ['Head Tube Angle', `${bike.geometry.headTubeAngle}°`],
              ['Seat Tube Angle', `${bike.geometry.seatTubeAngle}°`],
              ['Reach', `${bike.geometry.reachMm} mm`],
              ['Stack', `${bike.geometry.stackMm} mm`],
              ['Wheelbase', `${bike.geometry.wheelbaseMm} mm`],
              ['Chainstay Length', `${bike.geometry.chainstayMm} mm`],
              ['Bottom Bracket Drop', `${bike.geometry.bbDropMm} mm`],
              ['Wheel Size', bike.wheelSize],
            ].map(([label, val]) => (
              <div key={label} className="py-3.5 flex items-center justify-between gap-4">
                <dt className="font-mono-tech text-xs text-[var(--ink-muted)]">{label}</dt>
                <dd className="font-mono-tech font-medium text-[var(--ink)]">{val}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
};
