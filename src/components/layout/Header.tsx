import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PageRoute } from '../../types.ts';
import { EASE_ENTER } from '../../lib/motion.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  IconAccount,
  IconCart,
  IconClose,
  IconHeart,
  IconSearch,
  KinetixBrandMark,
} from '../icons/KinetixIcons.tsx';

interface HeaderProps {
  route: PageRoute;
  onNavigate: (r: PageRoute) => void;
  cartCount: number;
  favoritesCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onOpenEngineer: () => void;
}

const NAV_ITEMS: Array<{ label: string; route: PageRoute }> = [
  { label: 'Catalog', route: { page: 'catalog', category: 'All' } },
  { label: 'Categories', route: { page: 'categories' } },
  { label: 'Technology', route: { page: 'technology' } },
  { label: 'About', route: { page: 'about' } },
  { label: 'Contact', route: { page: 'contact' } },
];

export const Header: React.FC<HeaderProps> = ({
  route,
  onNavigate,
  cartCount,
  favoritesCount,
  onOpenCart,
  onOpenSearch,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin } = useAuth();

  const navigateAndClose = (next: PageRoute) => {
    onNavigate(next);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[rgba(255,98,20,0.86)] backdrop-blur-xl border-b border-black/12">
      <div className="mx-auto max-w-[1440px] h-16 px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          onClick={() => navigateAndClose({ page: 'home' })}
          className="inline-flex items-center gap-2.5 text-[#0a0a0c] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a0a0c]"
          aria-label="KINETIX Home"
        >
          <KinetixBrandMark size={22} />
          <span className="font-display text-xl font-bold tracking-tight leading-none">
            KINETIX
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#241005]">
          {NAV_ITEMS.map((item) => {
            const active = route.page === item.route.page;
            return (
              <button
                key={item.label}
                onClick={() => navigateAndClose(item.route)}
                data-active={active}
                className={`nav-link-line cursor-pointer whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  active ? 'text-[#0a0a0c] font-semibold' : 'hover:text-[#0a0a0c]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Functional Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {isAdmin && (
            <button
              onClick={() => navigateAndClose({ page: 'admin' })}
              className={`hidden sm:inline-flex items-center h-8 px-3 rounded-full text-[11px] font-mono-tech font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                route.page === 'admin'
                  ? 'bg-[#0a0a0c] text-[#ff6214]'
                  : 'border border-black/25 text-[#0a0a0c] hover:bg-black/10'
              }`}
            >
              Admin
            </button>
          )}

          <button
            onClick={onOpenSearch}
            className="w-10 h-10 inline-flex items-center justify-center text-[#0a0a0c] hover:bg-black/10 rounded-full cursor-pointer transition-colors"
            aria-label="Search bikes"
          >
            <IconSearch size={18} />
          </button>

          <button
            onClick={() => navigateAndClose({ page: 'favorites' })}
            className="relative w-10 h-10 hidden sm:inline-flex items-center justify-center text-[#0a0a0c] hover:bg-black/10 rounded-full cursor-pointer transition-colors"
            aria-label={`Favorites (${favoritesCount})`}
          >
            <IconHeart size={18} filled={route.page === 'favorites'} />
            {favoritesCount > 0 && (
              <span className="absolute top-1.5 right-1.5 text-[10px] font-mono-tech font-bold text-[#ff6214] bg-[#0a0a0c] min-w-[15px] h-[15px] px-0.5 inline-flex items-center justify-center rounded-full">
                {favoritesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => navigateAndClose(user ? { page: 'account' } : { page: 'auth', mode: 'signin' })}
            className="relative w-10 h-10 hidden sm:inline-flex items-center justify-center text-[#0a0a0c] hover:bg-black/10 rounded-full cursor-pointer transition-colors"
            aria-label={user ? `Account (${user.email})` : 'Account & Sign In'}
          >
            <IconAccount size={18} />
            {user && (
              <span
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#0a0a0c] ring-2 ring-[#ff6214]"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 h-9 px-4 bg-[#0a0a0c] text-white hover:bg-[#1f2026] rounded-full text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
            aria-label={`Shopping cart (${cartCount} items)`}
          >
            <IconCart size={15} />
            <span className="font-mono-tech tabular-nums">{cartCount}</span>
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center text-[#0a0a0c] hover:bg-black/10 rounded-full cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? (
              <IconClose size={20} />
            ) : (
              <span className="flex flex-col gap-1.5 w-5">
                <span className="block h-[1.5px] w-full bg-current" />
                <span className="block h-[1.5px] w-full bg-current" />
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: EASE_ENTER }}
            className="lg:hidden bg-[#0d0d10] border-b border-white/12 px-5 py-5"
          >
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => navigateAndClose(item.route)}
                  className="text-left py-2.5 text-base font-display font-semibold text-white border-b border-white/10 cursor-pointer hover:text-[#ff6214]"
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={() => navigateAndClose({ page: 'favorites' })}
                className="text-left py-2.5 text-base font-display font-semibold text-white border-b border-white/10 cursor-pointer hover:text-[#ff6214]"
              >
                Favorites ({favoritesCount})
              </button>
              <button
                onClick={() => navigateAndClose({ page: 'faq' })}
                className="text-left py-2.5 text-base font-display font-semibold text-white border-b border-white/10 cursor-pointer hover:text-[#ff6214]"
              >
                FAQ
              </button>
              <button
                onClick={() =>
                  navigateAndClose(user ? { page: 'account' } : { page: 'auth', mode: 'signin' })
                }
                className="text-left py-2.5 text-base font-display font-semibold text-white border-b border-white/10 cursor-pointer hover:text-[#ff6214]"
              >
                {user ? 'My Account & Orders' : 'Sign In / Account'}
              </button>
              <button
                onClick={() => navigateAndClose({ page: 'admin' })}
                className="text-left py-2.5 text-base font-display font-semibold text-[#ff6214] cursor-pointer hover:text-[#ff7a33]"
              >
                Admin Panel
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
