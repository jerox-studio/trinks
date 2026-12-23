import React from 'react';
import type { PageRoute } from '../../types.ts';
import { KinetixBrandMark } from '../icons/KinetixIcons.tsx';

interface FooterProps {
  onNavigate: (r: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[var(--graphite)] text-[var(--ink-on-dark)] border-t border-[var(--hairline-dark)]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-[var(--hairline-dark)]">
          <div className="md:col-span-5 space-y-5">
            <button
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center gap-2.5 cursor-pointer"
            >
              <KinetixBrandMark size={24} />
              <span className="font-display text-3xl font-bold tracking-tight">KINETIX</span>
            </button>
            <p className="text-sm text-[var(--ink-muted-on-dark)] max-w-sm leading-relaxed">
              Precision mountain bicycles designed and torque-validated in Zurich. Built for steep
              alpine ascents, composed high-speed descents, and decades of trail service.
            </p>
            <p className="text-xs font-mono-tech text-[var(--ink-muted-on-dark)]">
              Talstrasse 84 · 8001 Zurich · Switzerland
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono-tech text-[var(--ink-muted-on-dark)] mb-4">
              Platforms
            </h4>
            {(['XC', 'Trail', 'Enduro', 'Downhill', 'Hardtail', 'E-MTB'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => onNavigate({ page: 'catalog', category: cat })}
                className="block text-sm text-[var(--ink-on-dark)]/85 hover:text-[#ff6214] transition-colors cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono-tech text-[var(--ink-muted-on-dark)] mb-4">
              Studio
            </h4>
            {[
              { label: 'All Bikes', route: { page: 'catalog', category: 'All' } as PageRoute },
              { label: 'Categories', route: { page: 'categories' } as PageRoute },
              { label: 'Technology', route: { page: 'technology' } as PageRoute },
              { label: 'About Brand', route: { page: 'about' } as PageRoute },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => onNavigate(item.route)}
                className="block text-sm text-[var(--ink-on-dark)]/85 hover:text-[#ff6214] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono-tech text-[var(--ink-muted-on-dark)] mb-4">
              Support
            </h4>
            {[
              { label: 'Contact Studio', route: { page: 'contact' } as PageRoute },
              { label: 'FAQ & Shipping', route: { page: 'faq' } as PageRoute },
              { label: 'Favorites', route: { page: 'favorites' } as PageRoute },
              { label: 'Account & Orders', route: { page: 'account' } as PageRoute },
              { label: 'Admin Panel', route: { page: 'admin' } as PageRoute },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => onNavigate(item.route)}
                className="block text-sm text-[var(--ink-on-dark)]/85 hover:text-[#ff6214] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--ink-muted-on-dark)]">
          <span>© 2026 KINETIX Bicycles AG. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Lifetime Carbon Warranty</span>
            <span aria-hidden="true">·</span>
            <span>
              3D Model: &ldquo;Carbon Frame Bike&rdquo; by prefrontal cortex (CC-BY-SA-4.0)
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
