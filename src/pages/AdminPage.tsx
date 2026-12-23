import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { OrderRecord, OrderStatus, PageRoute, WebhookSettings } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { formatCurrency } from '../data/bikes.ts';
import { IconArrowRight, IconSecurity } from '../components/icons/KinetixIcons.tsx';

interface AdminPageProps {
  onNavigate: (r: PageRoute) => void;
}

const ORDER_STATUSES: OrderStatus[] = ['new', 'confirmed', 'shipped', 'cancelled'];

const WEBHOOK_BADGE: Record<string, string> = {
  sent: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  failed: 'bg-red-500/15 text-red-300 border-red-400/35',
  pending: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
  unconfigured: 'bg-white/10 text-white/60 border-white/15',
};

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  const { user, authReady, isAdmin, getIdToken, signInWithGoogle, signingIn } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  // Webhook settings state
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookEnabled, setWebhookEnabled] = useState(true);
  const [authHeaderName, setAuthHeaderName] = useState('');
  const [authHeaderValue, setAuthHeaderValue] = useState('');
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookNotice, setWebhookNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [showSample, setShowSample] = useState(false);

  // Load saved POST webhook config from Firestore and sync into runtime Express server
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    let active = true;

    const loadSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'webhook'));
        if (snap.exists() && active) {
          const data = snap.data() as WebhookSettings;
          setWebhookUrl(data.webhookUrl || '');
          setWebhookEnabled(Boolean(data.enabled));
          setAuthHeaderName(data.authHeaderName || '');
          setAuthHeaderValue(data.authHeaderValue || '');

          // Keep live server dispatcher synced after cold starts
          if (data.webhookUrl) {
            const token = await getIdToken();
            if (token) {
              await fetch('/api/admin/webhook-config', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  webhookUrl: data.webhookUrl,
                  enabled: data.enabled,
                  authHeaderName: data.authHeaderName || '',
                  authHeaderValue: data.authHeaderValue || '',
                }),
              });
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
          handleFirestoreError(err, OperationType.GET, 'settings/webhook');
        }
      }
    };

    void loadSettings();
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin, getIdToken]);

  // Real-time orders subscription (gated on verified admin)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    setLoadingOrders(true);
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRecord, 'id'>),
          }))
        );
        setLoadingOrders(false);
      },
      (err) => {
        setLoadingOrders(false);
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );
    return unsub;
  }, [authReady, user, isAdmin]);

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingWebhook(true);
    setWebhookNotice(null);

    try {
      const token = await getIdToken();
      if (!token) throw new Error('Session expired. Please sign in again.');

      const syncRes = await fetch('/api/admin/webhook-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim(),
          enabled: webhookEnabled,
          authHeaderName: authHeaderName.trim(),
          authHeaderValue: authHeaderValue.trim(),
        }),
      });
      const syncData = await syncRes.json();
      if (!syncRes.ok) {
        throw new Error(syncData.error || 'Webhook URL validation failed.');
      }

      await setDoc(doc(db, 'settings', 'webhook'), {
        webhookUrl: webhookUrl.trim(),
        enabled: Boolean(webhookEnabled && webhookUrl.trim()),
        authHeaderName: authHeaderName.trim(),
        authHeaderValue: authHeaderValue.trim(),
        lastTestStatus: 'never',
        lastTestCode: 0,
        lastTestMessage: 'Configuration saved and synced.',
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });

      setWebhookNotice({
        ok: true,
        message:
          webhookUrl.trim() && webhookEnabled
            ? 'POST webhook URL saved and active for all incoming orders.'
            : 'Webhook configuration saved (forwarding currently paused).',
      });
    } catch (err) {
      setWebhookNotice({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to save webhook configuration.',
      });
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!user) return;
    setTestingWebhook(true);
    setWebhookNotice(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Session expired.');
      const res = await fetch('/api/admin/webhook-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim(),
          authHeaderName: authHeaderName.trim(),
          authHeaderValue: authHeaderValue.trim(),
        }),
      });
      const data = await res.json();
      const ok = Boolean(data.ok);
      setWebhookNotice({
        ok,
        message: String(data.message || data.error || 'Test completed.'),
      });

      if (webhookUrl.trim()) {
        await setDoc(doc(db, 'settings', 'webhook'), {
          webhookUrl: webhookUrl.trim(),
          enabled: Boolean(webhookEnabled && webhookUrl.trim()),
          authHeaderName: authHeaderName.trim(),
          authHeaderValue: authHeaderValue.trim(),
          lastTestStatus: ok ? 'sent' : 'failed',
          lastTestCode: Number(data.statusCode || 0),
          lastTestMessage: String(data.message || '').slice(0, 300),
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });
      }
    } catch (err) {
      setWebhookNotice({
        ok: false,
        message: err instanceof Error ? err.message : 'Test request failed.',
      });
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleRetryWebhook = async (order: OrderRecord) => {
    setRetryingId(order.id);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/orders/dispatch-webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderRef: order.orderRef,
          items: order.items.map((i) => ({
            bikeId: i.bikeId,
            colorName: i.colorName,
            size: i.size,
            quantity: i.quantity,
          })),
          customer: {
            name: order.customerName,
            phone: order.customerPhone,
            address: order.shippingAddress,
            city: order.shippingCity,
            country: order.shippingCountry,
          },
          notes: order.notes,
        }),
      });
      const data = await res.json();
      await updateDoc(doc(db, 'orders', order.id), {
        webhookStatus: data.status || 'failed',
        webhookStatusCode: Number(data.statusCode || 0),
        webhookMessage: String(data.message || 'Retry complete.').slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setRetryingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setPendingDeleteId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (
        q &&
        !`${o.orderRef} ${o.customerName} ${o.customerEmail} ${o.shippingCity}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const kpis = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const newCount = orders.filter((o) => o.status === 'new').length;
    const sentCount = orders.filter((o) => o.webhookStatus === 'sent').length;
    return { total: orders.length, revenue, newCount, sentCount };
  }, [orders]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-28 text-center">
        <p className="font-mono-tech text-xs text-[#0a0a0c]">Verifying access…</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-20 lg:py-28 min-h-[68vh] flex items-center justify-center">
        <div className="max-w-lg w-full text-center space-y-5 bg-[#0d0d10] text-white border border-black/15 rounded-[12px] p-10 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]">
          <div className="inline-flex w-12 h-12 items-center justify-center bg-[#17181d] rounded-full text-[#ff6214]">
            <IconSecurity size={22} />
          </div>
          <h1 className="font-display text-4xl font-bold text-white">Admin Studio Locked</h1>
          <p className="text-sm text-white/65 leading-relaxed">
            {user
              ? `Signed in as ${user.email}. This panel is restricted to verified KINETIX studio administrators.`
              : 'Sign in with your verified administrator Google account to manage live orders and configure the POST webhook URL.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!user && (
              <button
                onClick={() => void signInWithGoogle()}
                disabled={signingIn}
                className="px-6 py-3 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] transition-colors"
              >
                {signingIn ? 'Signing in…' : 'Sign In as Admin'}
              </button>
            )}
            <button
              onClick={() => onNavigate({ page: 'home' })}
              className="px-6 py-3 border border-white/20 text-white text-xs font-medium rounded-full cursor-pointer hover:border-white/50 transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-12 lg:py-16 space-y-10 min-h-[75vh]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-black/15">
        <div>
          <p className="text-xs font-mono-tech font-semibold uppercase tracking-[0.14em] text-[#291206]">
            KINETIX Operations · Live Orders
          </p>
          <h1 className="font-display text-5xl sm:text-6xl font-bold text-[#0a0a0c] mt-1 leading-none">
            Admin Panel
          </h1>
        </div>
        <button
          onClick={() => onNavigate({ page: 'catalog', category: 'All' })}
          className="px-5 py-2.5 bg-[#0a0a0c] text-white text-xs font-semibold rounded-full cursor-pointer hover:bg-[#1e1f25] transition-colors inline-flex items-center gap-2 self-start md:self-auto"
        >
          <span>View Storefront</span>
          <IconArrowRight size={14} />
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: kpis.total.toString() },
          { label: 'Pipeline Revenue', value: formatCurrency(kpis.revenue) },
          { label: 'New Requests', value: kpis.newCount.toString() },
          { label: 'POST Delivered', value: `${kpis.sentCount} / ${kpis.total}` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#0d0d10] text-white rounded-[10px] p-5 border border-black/15 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)]"
          >
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-white/55">
              {kpi.label}
            </p>
            <p className="font-display text-3xl sm:text-4xl font-bold text-white mt-2 tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* POST Webhook Configuration */}
      <section className="bg-[#0d0d10] text-white rounded-[12px] p-6 sm:p-8 border border-black/15 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="font-mono-tech text-xs text-[#ff6214] uppercase tracking-[0.12em]">
              Live Order Dispatch
            </p>
            <h2 className="font-display text-3xl font-bold text-white mt-1">
              POST Webhook URL
            </h2>
            <p className="text-xs text-white/60 mt-1 max-w-2xl">
              Every real customer order automatically triggers an HTTP POST JSON request from our
              server to this URL (works with Make, Zapier, n8n, Telegram bot webhooks, or your CRM).
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 text-xs font-medium cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={webhookEnabled}
              onChange={(e) => setWebhookEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#ff6214] cursor-pointer"
            />
            <span>Active Forwarding</span>
          </label>
        </div>

        <form onSubmit={handleSaveWebhook} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block font-mono-tech text-[11px] text-white/60 uppercase tracking-[0.08em]">
              Destination HTTPS POST URL
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hook.eu2.make.com/your-webhook-id"
              maxLength={500}
              className="w-full h-11 px-4 bg-[#17181d] text-white placeholder:text-white/35 border border-white/15 rounded-[8px] text-sm font-mono-tech focus:outline-none focus:border-[#ff6214]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-mono-tech text-[11px] text-white/60 uppercase tracking-[0.08em]">
                Optional Secret Header Name
              </label>
              <input
                type="text"
                value={authHeaderName}
                onChange={(e) => setAuthHeaderName(e.target.value)}
                placeholder="X-Webhook-Secret"
                maxLength={64}
                className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/35 border border-white/15 rounded-[6px] text-sm font-mono-tech focus:outline-none focus:border-[#ff6214]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-mono-tech text-[11px] text-white/60 uppercase tracking-[0.08em]">
                Optional Secret Header Value
              </label>
              <input
                type="password"
                value={authHeaderValue}
                onChange={(e) => setAuthHeaderValue(e.target.value)}
                placeholder="Your secret token"
                maxLength={256}
                className="w-full h-10 px-3.5 bg-[#17181d] text-white placeholder:text-white/35 border border-white/15 rounded-[6px] text-sm font-mono-tech focus:outline-none focus:border-[#ff6214]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={savingWebhook}
              className="px-6 py-2.5 bg-[#ff6214] text-[#0a0a0c] text-xs font-semibold rounded-full cursor-pointer hover:bg-[#ff7a33] disabled:opacity-50 transition-colors"
            >
              {savingWebhook ? 'Saving…' : 'Save & Activate Webhook'}
            </button>
            <button
              type="button"
              onClick={() => void handleTestWebhook()}
              disabled={testingWebhook}
              className="px-5 py-2.5 border border-white/25 text-white text-xs font-semibold rounded-full cursor-pointer hover:border-[#ff6214] hover:text-[#ff6214] disabled:opacity-50 transition-colors"
            >
              {testingWebhook ? 'Sending Test…' : 'Send Test POST'}
            </button>
            <button
              type="button"
              onClick={() => setShowSample((v) => !v)}
              className="px-4 py-2 text-xs text-white/60 hover:text-white cursor-pointer"
            >
              {showSample ? 'Hide Sample JSON' : 'Preview JSON Payload'}
            </button>
          </div>
        </form>

        {webhookNotice && (
          <div
            className={`p-3.5 rounded-[8px] border text-xs leading-relaxed ${
              webhookNotice.ok
                ? 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200'
                : 'border-red-500/40 bg-red-950/40 text-red-200'
            }`}
          >
            {webhookNotice.message}
          </div>
        )}

        {showSample && (
          <pre className="p-4 rounded-[8px] bg-[#14151a] border border-white/10 text-[11px] font-mono-tech text-white/75 overflow-x-auto leading-relaxed">
{`{
  "event": "order.created",
  "orderRef": "KX-M8X1A-9F2K",
  "customer": { "name": "Alex Weber", "email": "alex@domain.com", "phone": "+41 44 ...", "address": "..." },
  "items": [{ "model": "Apex Carbon SL", "color": "Obsidian Carbon", "size": "L", "quantity": 1, "unitPrice": 7900 }],
  "subtotal": 7900,
  "shipping": 0,
  "total": 7900,
  "currency": "USD"
}`}
          </pre>
        )}
      </section>

      {/* Incoming Orders Table */}
      <section className="bg-[#0d0d10] text-white rounded-[12px] p-6 sm:p-8 border border-black/15 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <h2 className="font-display text-3xl font-bold text-white">Incoming Orders</h2>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search order ref, name, email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 px-3.5 bg-[#17181d] text-white placeholder:text-white/40 border border-white/15 rounded-full text-xs focus:outline-none focus:border-[#ff6214] w-56"
            />
            <div className="flex flex-wrap gap-1">
              {(['all', ...ORDER_STATUSES] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 text-[11px] font-mono-tech rounded-full capitalize cursor-pointer transition-colors ${
                    statusFilter === s
                      ? 'bg-[#ff6214] text-[#0a0a0c] font-semibold'
                      : 'bg-white/8 text-white/65 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loadingOrders ? (
          <p className="py-12 text-center font-mono-tech text-xs text-white/55">
            Streaming live orders…
          </p>
        ) : filteredOrders.length === 0 ? (
          <p className="py-14 text-center text-sm text-white/55">
            No orders match the current filter.
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {filteredOrders.map((order) => (
              <div key={order.id} className="py-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-tech text-sm font-bold text-white">
                        {order.orderRef}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-mono-tech rounded-full border ${
                          WEBHOOK_BADGE[order.webhookStatus] || WEBHOOK_BADGE.unconfigured
                        }`}
                      >
                        POST: {order.webhookStatus}
                        {order.webhookStatusCode ? ` (${order.webhookStatusCode})` : ''}
                      </span>
                    </div>
                    <p className="text-sm text-white font-medium">
                      {order.customerName}{' '}
                      <span className="text-white/55 font-normal">· {order.customerEmail}</span>
                      {order.customerPhone ? (
                        <span className="text-white/55 font-normal"> · {order.customerPhone}</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-white/55">
                      {order.shippingAddress}
                      {order.shippingCity ? `, ${order.shippingCity}` : ''}
                      {order.shippingCountry ? `, ${order.shippingCountry}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span className="font-mono-tech text-lg font-bold text-[#ff6214] tabular-nums mr-2">
                      {formatCurrency(order.total)}
                    </span>

                    <select
                      value={order.status}
                      onChange={(e) =>
                        void handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      aria-label={`Order status for ${order.orderRef}`}
                      className="h-8 px-3 bg-[#17181d] text-white border border-white/15 rounded-full text-[11px] font-mono-tech capitalize cursor-pointer focus:outline-none focus:border-[#ff6214]"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => void handleRetryWebhook(order)}
                      disabled={retryingId === order.id}
                      className="h-8 px-3 border border-white/20 text-white text-[11px] font-mono-tech rounded-full cursor-pointer hover:border-[#ff6214] hover:text-[#ff6214] disabled:opacity-50 transition-colors"
                    >
                      {retryingId === order.id ? 'Posting…' : 'Resend POST'}
                    </button>

                    {pendingDeleteId === order.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => void handleDeleteOrder(order.id)}
                          className="h-8 px-3 bg-red-600 text-white text-[11px] font-semibold rounded-full cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setPendingDeleteId(null)}
                          className="h-8 px-2 text-[11px] text-white/60 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setPendingDeleteId(order.id)}
                        className="h-8 px-2.5 text-[11px] text-white/45 hover:text-red-300 cursor-pointer transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-xs text-white/70 flex flex-wrap gap-x-4 gap-y-1">
                  {order.items.map((item, idx) => (
                    <span key={idx} className="font-mono-tech">
                      {item.quantity}× {item.model} ({item.colorName}, {item.size})
                    </span>
                  ))}
                </div>
                {order.notes && (
                  <p className="text-xs text-white/55 italic">Note: {order.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
