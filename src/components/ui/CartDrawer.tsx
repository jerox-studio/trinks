import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Bike, CartItem, PageRoute } from '../../types.ts';
import { formatCurrency } from '../../data/bikes.ts';
import { EASE_ENTER, EASE_EXIT } from '../../lib/motion.ts';
import { IconCart, IconClose } from '../icons/KinetixIcons.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  bikes: Bike[];
  onUpdateQty: (bikeId: string, colorId: string, size: string, delta: number) => void;
  onRemove: (bikeId: string, colorId: string, size: string) => void;
  onNavigate: (r: PageRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  bikes,
  onUpdateQty,
  onRemove,
  onNavigate,
}) => {
  const enriched = items
    .map((item) => {
      const bike = bikes.find((b) => b.id === item.bikeId);
      if (!bike) return null;
      const color = bike.colors.find((c) => c.id === item.colorId) ?? bike.colors[0];
      return { item, bike, color };
    })
    .filter(Boolean) as Array<{
    item: CartItem;
    bike: Bike;
    color: Bike['colors'][0];
  }>;

  const subtotal = enriched.reduce((sum, entry) => sum + entry.bike.price * entry.item.quantity, 0);
  const shipping = subtotal > 0 && subtotal < 5000 ? 180 : 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/45"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.36, ease: EASE_ENTER }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#0d0d10] text-white border-l border-white/12 flex flex-col"
            aria-label="Shopping cart drawer"
          >
            <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <IconCart size={18} />
                <h2 className="font-display text-2xl font-semibold text-white">Your Bag</h2>
                <span className="text-xs font-mono-tech text-white/55 tabular-nums">
                  ({enriched.reduce((n, e) => n + e.item.quantity, 0)})
                </span>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 inline-flex items-center justify-center hover:bg-white/10 rounded-full cursor-pointer text-white"
                aria-label="Close bag"
              >
                <IconClose size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {enriched.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <IconCart size={36} className="text-white/40 mb-4" />
                  <p className="font-display text-2xl font-semibold text-white">
                    Your bag is empty
                  </p>
                  <p className="text-sm text-white/60 mt-1.5 max-w-xs">
                    Explore our 2026 mountain bike lineup and configure your build in 3D.
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      onNavigate({ page: 'catalog', category: 'All' });
                    }}
                    className="mt-6 px-6 py-2.5 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full hover:bg-[#ff7a33] cursor-pointer transition-colors"
                  >
                    Explore Catalog
                  </button>
                </div>
              ) : (
                enriched.map(({ item, bike, color }) => (
                  <div
                    key={`${item.bikeId}-${item.colorId}-${item.size}`}
                    className="flex gap-4 pb-5 border-b border-white/10"
                  >
                    <div className="w-24 h-20 shrink-0 bg-[#17181d] rounded-[6px] overflow-hidden flex items-center justify-center">
                      {bike.image ? (
                        <img
                          src={bike.image}
                          alt={bike.model}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-mono-tech text-white/55">
                          {bike.primaryCategory}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold leading-tight truncate text-white">
                          {bike.model}
                        </h3>
                        <button
                          onClick={() => onRemove(item.bikeId, item.colorId, item.size)}
                          className="text-[11px] text-white/55 hover:text-[#ff6214] cursor-pointer transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                      <p className="text-xs text-white/60 mt-0.5">
                        {color.name} · Size {item.size}
                      </p>
                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-white/15 rounded-[6px] text-white">
                          <button
                            onClick={() => onUpdateQty(item.bikeId, item.colorId, item.size, -1)}
                            className="w-7 h-7 text-sm hover:bg-white/10 cursor-pointer transition-colors"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-xs font-mono-tech tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateQty(item.bikeId, item.colorId, item.size, 1)}
                            className="w-7 h-7 text-sm hover:bg-white/10 cursor-pointer transition-colors"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono-tech text-sm font-medium tabular-nums text-white">
                          {formatCurrency(bike.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {enriched.length > 0 && (
              <motion.div
                exit={{ opacity: 0, transition: { ease: EASE_EXIT } }}
                className="p-6 border-t border-white/10 bg-[#14151a] space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-white/60">
                  <span>Subtotal</span>
                  <span className="font-mono-tech tabular-nums text-white">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-white/60">
                  <span>Insured Studio Freight</span>
                  <span className="font-mono-tech tabular-nums text-white">
                    {shipping === 0 ? 'Complimentary' : formatCurrency(shipping)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-base font-semibold pt-2 border-t border-white/10 text-white">
                  <span>Total</span>
                  <span className="font-mono-tech tabular-nums">
                    {formatCurrency(subtotal + shipping)}
                  </span>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onNavigate({ page: 'cart' });
                  }}
                  className="w-full mt-2 py-3 bg-[#ff6214] text-[#0a0a0c] font-semibold text-sm rounded-full hover:bg-[#ff7a33] transition-colors cursor-pointer"
                >
                  Review Bag &amp; Checkout
                </button>
              </motion.div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
