import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { Bike, CartItem, OrderLineItem, PageRoute } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { formatCurrency } from '../data/bikes.ts';
import { IconCart, IconSecurity } from '../components/icons/KinetixIcons.tsx';

interface CartPageProps {
  items: CartItem[];
  bikes: Bike[];
  onUpdateQty: (bikeId: string, colorId: string, size: string, delta: number) => void;
  onRemove: (bikeId: string, colorId: string, size: string) => void;
  onClearCart: () => void;
  onNavigate: (r: PageRoute) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  items,
  bikes,
  onUpdateQty,
  onRemove,
  onClearCart,
  onNavigate,
}) => {
  const { user, authReady, signingIn, signInWithGoogle, getIdToken } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<{
    orderRef: string;
    total: number;
    webhookStatus: string;
    webhookMessage: string;
  } | null>(null);

  useEffect(() => {
    if (!authReady || !user) return;
    setName((prev) => prev || user.displayName || '');
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (d.displayName) setName((p) => p || String(d.displayName));
          if (d.phone) setPhone((p) => p || String(d.phone));
          if (d.defaultAddress) setAddress((p) => p || String(d.defaultAddress));
          if (d.defaultCity) setCity((p) => p || String(d.defaultCity));
          if (d.defaultCountry) setCountry((p) => p || String(d.defaultCountry));
        }
      })
      .catch(() => {
        /* non-fatal profile prefill */
      });
  }, [authReady, user]);

  const enriched = items
    .map((item) => {
      const bike = bikes.find((b) => b.id === item.bikeId);
      if (!bike) return null;
      const color = bike.colors.find((c) => c.id === item.colorId) ?? bike.colors[0];
      return { item, bike, color };
    })
    .filter(Boolean) as Array<{ item: CartItem; bike: Bike; color: Bike['colors'][0] }>;

  const subtotal = enriched.reduce((sum, e) => sum + e.bike.price * e.item.quantity, 0);
  const shipping = subtotal > 0 && subtotal < 5000 ? 180 : 0;
  const total = subtotal + shipping;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user || !user.emailVerified || !user.email) {
      setError('Please sign in with a verified Google account before placing an order.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (address.trim().length < 4) {
      setError('Enter your delivery street address.');
      return;
    }
    if (enriched.length === 0) {
      setError('Your bag is empty.');
      return;
    }

    setLoading(true);
    const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    const orderRef = `KX-${Date.now().toString(36).toUpperCase()}-${randPart}`;
    const lineItems: OrderLineItem[] = enriched.map(({ item, bike, color }) => ({
      bikeId: bike.id,
      model: bike.model,
      colorName: color.name,
      size: item.size,
      quantity: item.quantity,
      unitPrice: bike.price,
    }));

    try {
      // 1. Persist real order document in Firestore (status: new, webhookStatus: pending)
      const orderDocRef = doc(db, 'orders', orderRef);
      await setDoc(orderDocRef, {
        orderRef,
        userId: user.uid,
        customerName: name.trim().slice(0, 120),
        customerEmail: user.email.slice(0, 160),
        customerPhone: phone.trim().slice(0, 40),
        shippingAddress: address.trim().slice(0, 240),
        shippingCity: city.trim().slice(0, 100),
        shippingCountry: country.trim().slice(0, 100),
        notes: notes.trim().slice(0, 600),
        items: lineItems,
        subtotal,
        shipping,
        total,
        status: 'new',
        webhookStatus: 'pending',
        webhookStatusCode: 0,
        webhookMessage: 'Dispatching order notification…',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 2. Dispatch real HTTP POST webhook through our authenticated Express endpoint
      let webhookStatus: 'sent' | 'failed' | 'unconfigured' = 'unconfigured';
      let webhookStatusCode = 0;
      let webhookMessage = 'Saved in Admin Panel.';

      const idToken = await getIdToken();
      if (idToken) {
        const res = await fetch('/api/orders/dispatch-webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            orderRef,
            items: items.map((i) => ({
              bikeId: i.bikeId,
              colorId: i.colorId,
              size: i.size,
              quantity: i.quantity,
            })),
            customer: {
              name: name.trim(),
              phone: phone.trim(),
              address: address.trim(),
              city: city.trim(),
              country: country.trim(),
            },
            notes: notes.trim(),
          }),
        });
        const data = await res.json();
        if (res.ok) {
          webhookStatus = data.status || 'unconfigured';
          webhookStatusCode = Number(data.statusCode || 0);
          webhookMessage = String(data.message || 'Processed.');
        } else {
          webhookStatus = 'failed';
          webhookStatusCode = res.status;
          webhookMessage = String(data.error || 'Webhook dispatch failed.');
        }
      }

      // 3. Record actual webhook HTTP delivery status on the order doc
      try {
        await updateDoc(orderDocRef, {
          webhookStatus,
          webhookStatusCode,
          webhookMessage: webhookMessage.slice(0, 300),
          updatedAt: serverTimestamp(),
        });
      } catch {
        /* non-fatal status log update */
      }

      setSubmittedOrder({
        orderRef,
        total,
        webhookStatus,
        webhookMessage,
      });
      onClearCart();
    } catch (err) {
      if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderRef}`);
      }
      setError(err instanceof Error ? err.message : 'Could not submit order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submittedOrder) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-20 lg:py-28 min-h-[70vh] flex items-center justify-center">
        <div className="w-full max-w-xl bg-[#0d0d10] text-white rounded-[12px] p-8 sm:p-10 space-y-6 border border-black/15 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]">
          <div className="space-y-2">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#ff6214]">
              Order Confirmed
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white leading-[0.98]">
              Request received.
            </h1>
            <p className="text-sm text-white/65 leading-relaxed">
              Your bike build order has been saved to our Zurich studio queue. We will reach out
              shortly with build timing and freight confirmation.
            </p>
          </div>

          <div className="p-4 rounded-[8px] bg-[#17181d] border border-white/10 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-white/55 font-mono-tech">Order Reference</span>
              <span className="text-white font-mono-tech font-semibold">
                {submittedOrder.orderRef}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/55 font-mono-tech">Total</span>
              <span className="text-[#ff6214] font-mono-tech font-semibold tabular-nums">
                {formatCurrency(submittedOrder.total)}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-white/10">
              <span className="text-white/55 font-mono-tech">Live Dispatch</span>
              <span className="text-white/85 text-right">{submittedOrder.webhookMessage}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate({ page: 'account' })}
              className="px-6 py-3 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors"
            >
              View in My Orders
            </button>
            <button
              onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
              className="px-6 py-3 border border-white/20 text-white text-xs font-medium rounded-full cursor-pointer hover:border-white/45 transition-colors"
            >
              Back to Catalog
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20 min-h-[70vh]">
      <div className="pb-8 border-b border-[var(--hairline)]">
        <p className="text-xs font-mono-tech text-[var(--ink-muted)]">Order Review</p>
        <h1 className="font-display text-5xl font-bold text-[#0a0a0c] mt-1">
          Shopping Bag &amp; Checkout
        </h1>
      </div>

      {enriched.length === 0 ? (
        <div className="py-24 text-center flex flex-col items-center">
          <IconCart size={36} className="text-[var(--ink-muted)] mb-4" />
          <h2 className="font-display text-3xl font-bold text-[#0a0a0c]">Your bag is empty</h2>
          <p className="text-sm text-[var(--ink-muted)] mt-2">
            Add a mountain bike configuration to calculate shipping and submit your build request.
          </p>
          <button
            onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
            className="mt-6 px-6 py-3 bg-[#0a0a0c] text-white text-xs font-semibold rounded-full hover:bg-[#1e1e22] transition-colors cursor-pointer"
          >
            Explore Bikes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-10">
          {/* Line Items */}
          <div className="lg:col-span-7 divide-y divide-[var(--hairline)] border-b border-[var(--hairline)]">
            {enriched.map(({ item, bike, color }) => (
              <div
                key={`${item.bikeId}-${item.colorId}-${item.size}`}
                className="py-6 flex flex-col sm:flex-row gap-6"
              >
                <div className="w-full sm:w-40 aspect-[4/3] bg-[#0d0d10] rounded-[8px] overflow-hidden shrink-0 flex items-center justify-center">
                  {bike.image ? (
                    <img
                      src={bike.image}
                      alt={bike.model}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-mono-tech text-white/60">
                      {bike.primaryCategory}
                    </span>
                  )}
                </div>
                <div className="flex-1 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {bike.brand} · {bike.primaryCategory}
                      </p>
                      <button
                        onClick={() => onNavigate({ page: 'product', slug: bike.slug })}
                        className="font-display text-2xl font-bold text-[#0a0a0c] hover:underline underline-offset-4 cursor-pointer text-left"
                      >
                        {bike.model}
                      </button>
                      <p className="text-xs text-[var(--ink-muted)] mt-1">
                        Finish: {color.name} · Size: {item.size}
                      </p>
                    </div>
                    <span className="font-mono-tech text-lg font-semibold tabular-nums text-[#0a0a0c]">
                      {formatCurrency(bike.price * item.quantity)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center border border-black/25 rounded-[6px]">
                      <button
                        onClick={() => onUpdateQty(item.bikeId, item.colorId, item.size, -1)}
                        className="w-8 h-8 hover:bg-black/10 cursor-pointer transition-colors"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="w-9 text-center text-xs font-mono-tech tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQty(item.bikeId, item.colorId, item.size, 1)}
                        className="w-8 h-8 hover:bg-black/10 cursor-pointer transition-colors"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => onRemove(item.bikeId, item.colorId, item.size)}
                      className="text-xs text-[var(--ink-muted)] hover:text-[#0a0a0c] underline cursor-pointer"
                    >
                      Remove item
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Authenticated Checkout Gate / Order Submission Form */}
          <div className="lg:col-span-5 bg-[#0d0d10] text-white border border-black/15 rounded-[12px] p-6 sm:p-8 space-y-5 h-fit shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]">
            <div className="space-y-3 text-sm pb-5 border-b border-white/10">
              <h2 className="font-display text-3xl font-bold text-white">Order Summary</h2>
              <div className="flex justify-between text-white/60">
                <span>Subtotal</span>
                <span className="font-mono-tech tabular-nums text-white">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-white/60">
                <span>Insured Freight</span>
                <span className="font-mono-tech tabular-nums text-white">
                  {shipping === 0 ? 'Complimentary' : formatCurrency(shipping)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold pt-2 border-t border-white/10 text-white">
                <span>Total</span>
                <span className="font-mono-tech tabular-nums text-[#ff6214]">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>

            {!user ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-[8px] bg-[#17181d] border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-white text-sm font-semibold">
                    <IconSecurity size={16} className="text-[#ff6214]" />
                    <span>Sign in required to purchase</span>
                  </div>
                  <p className="text-xs text-white/65 leading-relaxed">
                    Please sign in with your verified Google account to submit this order, track
                    status updates, and receive studio confirmation.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={signingIn}
                  className="w-full py-3.5 bg-white text-[#0a0a0c] hover:bg-neutral-100 text-sm font-semibold rounded-full cursor-pointer disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2.5"
                >
                  <span>{signingIn ? 'Signing in…' : 'Sign In with Google to Buy'}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-3">
                <div className="px-3.5 py-2 rounded-[6px] bg-[#17181d] border border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-white/60 truncate">
                    Buying as <strong className="text-white">{user.email}</strong>
                  </span>
                </div>

                <input
                  type="text"
                  placeholder="Full name *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={120}
                  className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                />
                <input
                  type="tel"
                  placeholder="Phone / Telegram / WhatsApp"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={40}
                  className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                />
                <input
                  type="text"
                  placeholder="Street address *"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  maxLength={240}
                  className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    maxLength={100}
                    className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                  />
                  <input
                    type="text"
                    placeholder="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    maxLength={100}
                    className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Optional notes (rider weight, brake setup, delivery timing)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={600}
                  className="w-full px-3.5 py-2.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214] resize-none"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#ff6214] text-[#0a0a0c] font-semibold text-sm rounded-full hover:bg-[#ff7a33] cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Submitting live order…' : `Submit Order · ${formatCurrency(total)}`}
                </button>

                {error && (
                  <div className="p-3 text-xs rounded-[6px] border border-red-500/40 bg-red-950/50 text-red-200 leading-relaxed">
                    {error}
                  </div>
                )}

                <div className="flex items-start gap-2 text-xs text-white/55 leading-relaxed pt-1">
                  <IconSecurity size={14} className="shrink-0 mt-0.5 text-[#ff6214]" />
                  <span>
                    Saved immediately in our studio database and dispatched live via configured POST
                    webhook.
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
