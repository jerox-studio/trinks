/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { BikeSize, CartItem, PageRoute } from './types.ts';
import { BIKES } from './data/bikes.ts';
import { PAGE_TRANSITION } from './lib/motion.ts';
import { Header } from './components/layout/Header.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { CartDrawer } from './components/ui/CartDrawer.tsx';
import { CompareBar } from './components/ui/CompareBar.tsx';
import { EngineerModal } from './components/ui/EngineerModal.tsx';
import { IconClose, IconSearch } from './components/icons/KinetixIcons.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { TechnologyPage } from './pages/TechnologyPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { FavoritesPage } from './pages/FavoritesPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { FaqPage } from './pages/FaqPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { FirebaseAuthProvider, useAuth } from './context/AuthContext.tsx';

const CART_KEY = 'kinetix_cart_v1';
const FAV_KEY = 'kinetix_favorites_v1';

function AppContent() {
  const { user } = useAuth();
  const [route, setRoute] = useState<PageRoute>({ page: 'home' });
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAV_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [engineerOpen, setEngineerOpen] = useState(false);
  const [engineerBike, setEngineerBike] = useState<string | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* ignore storage quota */
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch {
      /* ignore storage quota */
    }
  }, [favorites]);

  const navigate = (next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (bikeId: string, colorId: string, size: BikeSize) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.bikeId === bikeId && i.colorId === colorId && i.size === size
      );
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: Math.min(i.quantity + 1, 10) } : i
        );
      }
      return [...prev, { bikeId, colorId, size, quantity: 1 }];
    });
    setCartDrawerOpen(true);
  };

  const updateCartQty = (bikeId: string, colorId: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.bikeId === bikeId && i.colorId === colorId && i.size === size
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (bikeId: string, colorId: string, size: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.bikeId === bikeId && i.colorId === colorId && i.size === size))
    );
  };

  const clearCart = () => setCart([]);

  const toggleFavorite = (bikeId: string) => {
    setFavorites((prev) =>
      prev.includes(bikeId) ? prev.filter((id) => id !== bikeId) : [...prev, bikeId]
    );
  };

  const toggleCompare = (bikeId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(bikeId)) return prev.filter((id) => id !== bikeId);
      if (prev.length >= 3) return [...prev.slice(1), bikeId];
      return [...prev, bikeId];
    });
  };

  const openEngineer = (bikeModel?: string) => {
    setEngineerBike(bikeModel);
    setEngineerOpen(true);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const quickResults = searchQuery.trim()
    ? BIKES.filter((b) =>
        `${b.brand} ${b.model} ${b.primaryCategory} ${b.frameMaterial}`
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
      )
    : BIKES.slice(0, 4);

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return (
          <HomePage
            bikes={BIKES}
            favorites={favorites}
            compareIds={compareIds}
            onToggleFavorite={toggleFavorite}
            onToggleCompare={toggleCompare}
            onNavigate={navigate}
            onOpenEngineer={openEngineer}
          />
        );
      case 'catalog':
        return (
          <CatalogPage
            key={route.category ?? 'All'}
            bikes={BIKES}
            initialCategory={route.category ?? 'All'}
            favorites={favorites}
            compareIds={compareIds}
            onToggleFavorite={toggleFavorite}
            onToggleCompare={toggleCompare}
            onViewDetails={(slug) => navigate({ page: 'product', slug })}
          />
        );
      case 'product': {
        const bike = BIKES.find((b) => b.slug === route.slug) ?? BIKES[0];
        return (
          <ProductDetailPage
            key={bike.id}
            bike={bike}
            isFavorite={favorites.includes(bike.id)}
            isCompared={compareIds.includes(bike.id)}
            onAddToCart={addToCart}
            onToggleFavorite={toggleFavorite}
            onToggleCompare={toggleCompare}
            onNavigate={navigate}
            onOpenEngineer={openEngineer}
          />
        );
      }
      case 'categories':
        return <CategoriesPage bikes={BIKES} onNavigate={navigate} />;
      case 'technology':
        return <TechnologyPage onNavigate={navigate} onOpenEngineer={() => openEngineer()} />;
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'favorites':
        return (
          <FavoritesPage
            bikes={BIKES}
            favorites={favorites}
            compareIds={compareIds}
            onToggleFavorite={toggleFavorite}
            onToggleCompare={toggleCompare}
            onNavigate={navigate}
          />
        );
      case 'cart':
        return (
          <CartPage
            items={cart}
            bikes={BIKES}
            onUpdateQty={updateCartQty}
            onRemove={removeFromCart}
            onClearCart={clearCart}
            onNavigate={navigate}
          />
        );
      case 'auth':
        return (
          <AuthPage
            initialMode={route.mode ?? 'signin'}
            returnToCart={cart.length > 0 && !user}
            onNavigate={navigate}
          />
        );
      case 'account':
        return <AccountPage onNavigate={navigate} />;
      case 'admin':
        return <AdminPage onNavigate={navigate} />;
      case 'contact':
        return <ContactPage />;
      case 'faq':
        return <FaqPage />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
        <Header
          route={route}
          onNavigate={navigate}
          cartCount={totalCartItems}
          favoritesCount={favorites.length}
          onOpenCart={() => setCartDrawerOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenEngineer={() => openEngineer()}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${route.page}-${route.page === 'product' ? route.slug : route.page === 'catalog' ? route.category ?? 'all' : ''}`}
              variants={PAGE_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={navigate} />

        {/* Slide-Over Cart Drawer */}
        <CartDrawer
          open={cartDrawerOpen}
          onClose={() => setCartDrawerOpen(false)}
          items={cart}
          bikes={BIKES}
          onUpdateQty={updateCartQty}
          onRemove={removeFromCart}
          onNavigate={navigate}
        />

        {/* Bottom Comparison Tray */}
        <CompareBar
          compareIds={compareIds}
          bikes={BIKES}
          onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onClear={() => setCompareIds([])}
          onViewDetails={(slug) => navigate({ page: 'product', slug })}
        />

        {/* Gemini 4 Carbon Geometry & Suspension Engineer Modal */}
        <EngineerModal
          open={engineerOpen}
          onClose={() => setEngineerOpen(false)}
          defaultBikeModel={engineerBike}
        />

        {/* Global Quick Search Overlay */}
        <AnimatePresence>
          {searchOpen && (
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSearchOpen(false)}
                className="absolute inset-0 bg-black/45"
              />
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="relative z-10 w-full max-w-xl bg-[#0d0d10] text-white border border-white/12 rounded-[10px] overflow-hidden shadow-2xl"
              >
                <div className="flex items-center px-4 h-14 border-b border-white/10 gap-3">
                  <IconSearch size={18} className="text-white/55 shrink-0" />
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search XC, Enduro, Titanium, Pulse SL…"
                    className="flex-1 bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
                  />
                  <button
                    onClick={() => setSearchOpen(false)}
                    className="w-8 h-8 inline-flex items-center justify-center text-white hover:bg-white/10 rounded-full cursor-pointer transition-colors"
                    aria-label="Close search"
                  >
                    <IconClose size={16} />
                  </button>
                </div>
                <div className="divide-y divide-white/10 max-h-80 overflow-y-auto">
                  {quickResults.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate({ page: 'product', slug: b.slug });
                      }}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/5 text-left cursor-pointer transition-colors"
                    >
                      <div>
                        <p className="font-display text-lg font-semibold leading-tight text-white">
                          {b.model}
                        </p>
                        <p className="text-xs text-white/60">
                          {b.primaryCategory} · {b.frameMaterial} · {b.wheelSize}
                        </p>
                      </div>
                      <span className="font-mono-tech text-xs text-[#ff6214] font-medium tabular-nums">
                        ${b.price.toLocaleString()}
                      </span>
                    </button>
                  ))}
                  {quickResults.length === 0 && (
                    <p className="px-5 py-6 text-xs text-white/60 text-center">
                      No bikes match &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <FirebaseAuthProvider>
      <AppContent />
    </FirebaseAuthProvider>
  );
}
