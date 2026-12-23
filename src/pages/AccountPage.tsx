import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import type { OrderRecord, PageRoute } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { formatCurrency } from '../data/bikes.ts';
import { IconArrowRight, IconSecurity } from '../components/icons/KinetixIcons.tsx';

interface AccountPageProps {
  onNavigate: (r: PageRoute) => void;
}

const STATUS_STYLE: Record<string, string> = {
  new: 'bg-[#ff6214]/20 text-[#ff8b52] border-[#ff6214]/40',
  confirmed: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
  shipped: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  cancelled: 'bg-white/10 text-white/60 border-white/15',
};

export const AccountPage: React.FC<AccountPageProps> = ({ onNavigate }) => {
  const { user, authReady, isAdmin, signOut } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [defaultCity, setDefaultCity] = useState('');
  const [defaultCountry, setDefaultCountry] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileCreatedAt, setProfileCreatedAt] = useState<unknown>(null);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;

    const loadProfile = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists() && active) {
          const d = snap.data();
          setDisplayName(String(d.displayName || user.displayName || ''));
          setPhone(String(d.phone || ''));
          setDefaultAddress(String(d.defaultAddress || ''));
          setDefaultCity(String(d.defaultCity || ''));
          setDefaultCountry(String(d.defaultCountry || ''));
          setProfileCreatedAt(d.createdAt || null);
        } else if (active) {
          setDisplayName(user.displayName || '');
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }
      }
    };

    const loadOrders = async () => {
      setLoadingOrders(true);
      try {
        const q = query(
          collection(db, 'orders'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(30)
        );
        const res = await getDocs(q);
        if (active) {
          setOrders(
            res.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<OrderRecord, 'id'>),
            }))
          );
        }
      } catch (err) {
        // Fallback query without composite index requirement if index is still building
        try {
          const fallbackQ = query(
            collection(db, 'orders'),
            where('userId', '==', user.uid),
            limit(30)
          );
          const res = await getDocs(fallbackQ);
          if (active) {
            const list = res.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<OrderRecord, 'id'>),
            }));
            list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setOrders(list);
          }
        } catch (innerErr) {
          handleFirestoreError(innerErr, OperationType.LIST, 'orders');
        }
      } finally {
        if (active) setLoadingOrders(false);
      }
    };

    void loadProfile();
    void loadOrders();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email.slice(0, 160),
        displayName: displayName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 40),
        defaultAddress: defaultAddress.trim().slice(0, 240),
        defaultCity: defaultCity.trim().slice(0, 100),
        defaultCountry: defaultCountry.trim().slice(0, 100),
        createdAt: profileCreatedAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2500);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-28 text-center">
        <p className="font-mono-tech text-xs text-[#0a0a0c]">Checking session…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-20 lg:py-28 min-h-[65vh] flex items-center justify-center">
        <div className="max-w-lg text-center space-y-5 bg-[#0d0d10] text-white border border-black/15 rounded-[12px] p-10 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]">
          <div className="inline-flex w-12 h-12 items-center justify-center bg-[#17181d] rounded-full text-[#ff6214]">
            <IconSecurity size={22} />
          </div>
          <h1 className="font-display text-4xl font-bold text-white">Protected Account Area</h1>
          <p className="text-sm text-white/65 leading-relaxed">
            Sign in with your verified Google account to view your orders, saved delivery details,
            and studio status.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onNavigate({ page: 'auth', mode: 'signin' })}
              className="px-6 py-3 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors"
            >
              Sign In with Google
            </button>
            <button
              onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
              className="px-6 py-3 border border-white/20 text-white text-xs font-medium rounded-full cursor-pointer hover:border-white/50 transition-colors"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14 lg:py-20 space-y-12 min-h-[72vh]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--hairline)]">
        <div>
          <p className="text-xs font-mono-tech uppercase tracking-[0.12em] text-[#291206]">
            Verified Account
          </p>
          <h1 className="font-display text-5xl sm:text-6xl font-bold text-[#0a0a0c] mt-1 leading-none">
            {user.displayName || 'My Garage'}
          </h1>
          <p className="font-mono-tech text-xs text-[#291206] mt-2">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => onNavigate({ page: 'admin' })}
              className="px-5 py-2.5 bg-[#0a0a0c] text-white text-xs font-semibold rounded-full cursor-pointer hover:bg-[#1e1f25] transition-colors inline-flex items-center gap-2"
            >
              <span>Open Admin Panel</span>
              <IconArrowRight size={14} />
            </button>
          )}
          <button
            onClick={() => void signOut()}
            className="px-5 py-2.5 border border-black/30 text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-black/10 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Saved Delivery Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-4 bg-[#0d0d10] text-white rounded-[12px] p-6 sm:p-7 space-y-4 border border-black/15 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]"
        >
          <h2 className="font-display text-2xl font-bold text-white">Default Shipping Details</h2>
          <input
            type="text"
            placeholder="Full name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={120}
            className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
          />
          <input
            type="tel"
            placeholder="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
            className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
          />
          <input
            type="text"
            placeholder="Street address"
            value={defaultAddress}
            onChange={(e) => setDefaultAddress(e.target.value)}
            maxLength={240}
            className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="City"
              value={defaultCity}
              onChange={(e) => setDefaultCity(e.target.value)}
              maxLength={100}
              className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
            />
            <input
              type="text"
              placeholder="Country"
              value={defaultCountry}
              onChange={(e) => setDefaultCountry(e.target.value)}
              maxLength={100}
              className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-[6px] text-sm focus:outline-none focus:border-[#ff6214]"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] disabled:opacity-50 transition-colors"
          >
            {savingProfile ? 'Saving…' : profileSaved ? 'Saved' : 'Save Delivery Defaults'}
          </button>
        </form>

        {/* Order History */}
        <div className="lg:col-span-8 bg-[#0d0d10] text-white rounded-[12px] p-6 sm:p-8 border border-black/15 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)] space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
            <h2 className="font-display text-2xl font-bold text-white">Your Orders</h2>
            <span className="font-mono-tech text-xs text-white/55 tabular-nums">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {loadingOrders ? (
            <p className="py-10 text-center text-xs font-mono-tech text-white/55">
              Loading your orders…
            </p>
          ) : orders.length === 0 ? (
            <div className="py-14 text-center space-y-4">
              <p className="font-display text-2xl font-semibold text-white">No orders yet</p>
              <p className="text-sm text-white/60">
                Configure a bike and submit your checkout request to track it here.
              </p>
              <button
                onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
                className="px-6 py-2.5 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors"
              >
                Explore Bikes
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {orders.map((order) => (
                <div key={order.id} className="py-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tech text-sm font-semibold text-white">
                        {order.orderRef}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-mono-tech rounded-full border capitalize ${
                          STATUS_STYLE[order.status] || STATUS_STYLE.new
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <span className="font-mono-tech text-base font-semibold text-[#ff6214] tabular-nums">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                  <div className="text-xs text-white/65 space-y-1">
                    {order.items.map((item, idx) => (
                      <p key={idx}>
                        {item.quantity}× {item.model} · {item.colorName} · Size {item.size}
                      </p>
                    ))}
                  </div>
                  <p className="text-[11px] font-mono-tech text-white/45">
                    Deliver to: {order.shippingAddress}
                    {order.shippingCity ? `, ${order.shippingCity}` : ''}
                    {order.shippingCountry ? `, ${order.shippingCountry}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
