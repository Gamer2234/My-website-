import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  Save,
  Server,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type {
  AdminAuditLog,
  OrderStatus,
  RankItem,
  RankOrder,
  ServerConfig,
} from '../types/store';

interface AdminPanelProps {
  onOpenAuth: () => void;
  onBackToStore: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onOpenAuth,
  onBackToStore,
}) => {
  const {
    user,
    isAdmin,
    adminStatus,
    ranks,
    serverConfig,
    refreshAdminStatus,
    claimAdminPasscode,
    unlockAdminConsole,
    fetchAdminOverview,
    seedCanonicalCatalog,
    adminUpdateRank,
    adminUpdateServerConfig,
    adminReviewOrder,
  } = useStore();

  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<'orders' | 'ranks' | 'server' | 'audit'>('orders');
  const [allOrders, setAllOrders] = useState<RankOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const [editingRank, setEditingRank] = useState<RankItem | null>(null);
  const [perksText, setPerksText] = useState('');
  const [kitText, setKitText] = useState('');

  const [configDraft, setConfigDraft] = useState<ServerConfig>(serverConfig);
  const [busy, setBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    setConfigDraft(serverConfig);
  }, [serverConfig]);

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    try {
      const data = await fetchAdminOverview();
      setAllOrders(data.orders);
      setAuditLogs(data.auditLogs);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load admin console data.',
      );
    }
  }, [user, isAdmin, fetchAdminOverview]);

  useEffect(() => {
    if (user && !isAdmin) {
      void refreshAdminStatus();
    }
  }, [user, isAdmin, refreshAdminStatus]);

  useEffect(() => {
    if (user && isAdmin) {
      void loadAdminData();
    }
  }, [user, isAdmin, loadAdminData]);

  const handleClaimOrUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (adminStatus.needsFirstRunSetup) {
        await claimAdminPasscode(passcodeInput);
      } else {
        await unlockAdminConsole(passcodeInput);
      }
      setPasscodeInput('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Admin verification failed.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  if (!user) {
    return (
      <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-red-500/35 bg-[#12151B] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-red-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#F5F6F8]">
            403 · Admin Authorization Required
          </h1>
          <p className="text-sm text-[#9AA3B2] leading-relaxed">
            This staff route requires signing in first and verifying administrator access
            on the server. No admin credentials exist in frontend code.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-medium border border-[#242A36] bg-[#171B23] text-[#F5F6F8]"
            >
              Return to Store
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-[var(--accent-primary)]" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#F5F6F8]">
                {adminStatus.needsFirstRunSetup
                  ? 'First-Run Admin Setup'
                  : 'Unlock Staff Console'}
              </h1>
              <p className="text-xs text-[#9AA3B2]">
                Signed in as {user.email || user.minecraftIgn}
              </p>
            </div>
          </div>

          <p className="text-sm text-[#B7C0CE] leading-relaxed">
            {adminStatus.needsFirstRunSetup
              ? 'No ADMIN_PASSCODE secret or claimed admin credential exists yet. Set your initial Staff Console passcode below (min 8 characters). This one-time claim locks automatically once saved.'
              : 'Enter the server administrator passcode to authorize access to order verification, rank editing, server IP settings, and audit logs.'}
          </p>

          <form onSubmit={handleClaimOrUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="admin-passcode-input"
                className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
              >
                {adminStatus.needsFirstRunSetup
                  ? 'Choose Admin Passcode (min 8 chars)'
                  : 'Administrator Passcode'}
              </label>
              <div className="relative">
                <input
                  id="admin-passcode-input"
                  type={showPasscode ? 'text' : 'password'}
                  required
                  minLength={adminStatus.needsFirstRunSetup ? 8 : 1}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter passcode"
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#9AA3B2] hover:text-[#F5F6F8]"
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{authError}</span>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={authBusy}
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {authBusy
                  ? 'Verifying...'
                  : adminStatus.needsFirstRunSetup
                  ? 'Claim Admin Console'
                  : 'Unlock Admin Panel'}
              </button>
              <button
                type="button"
                onClick={onBackToStore}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium border border-[#242A36] bg-[#171B23] text-[#D1D6E0]"
              >
                Back
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  const startEditRank = (rank: RankItem) => {
    setEditingRank({ ...rank });
    setPerksText(rank.perks.join('\n'));
    setKitText(rank.kitItems.join('\n'));
    setStatusBanner(null);
    setErrorBanner(null);
  };

  const handleSaveRank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRank) return;
    setBusy(true);
    setErrorBanner(null);
    setStatusBanner(null);
    try {
      const perks = perksText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const kitItems = kitText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      if (perks.length === 0 || kitItems.length === 0) {
        throw new Error('Each rank requires at least 1 perk and 1 kit item.');
      }
      await adminUpdateRank({
        ...editingRank,
        priceInr: Number(editingRank.priceInr),
        perks,
        kitItems,
      });
      await loadAdminData();
      setStatusBanner(`Saved changes to ${editingRank.name} and recorded audit log.`);
      setEditingRank(null);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update rank.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedCanonical = async () => {
    setBusy(true);
    setErrorBanner(null);
    setStatusBanner(null);
    try {
      await seedCanonicalCatalog();
      await loadAdminData();
      setStatusBanner('Restored all 7 canonical ranks & official server config.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to sync canonical store.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorBanner(null);
    setStatusBanner(null);
    try {
      await adminUpdateServerConfig(configDraft);
      await loadAdminData();
      setStatusBanner('Server IP and payment configuration updated & logged.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update config.');
    } finally {
      setBusy(false);
    }
  };

  const handleOrderAction = async (order: RankOrder, status: OrderStatus) => {
    setBusy(true);
    setErrorBanner(null);
    setStatusBanner(null);
    try {
      const note =
        noteDrafts[order.orderId] ||
        (status === 'verified'
          ? 'UPI UTR verified by staff. Rank activation queued.'
          : 'UTR could not be matched. Open a Discord ticket with receipt.');
      await adminReviewOrder(order, status, note);
      await loadAdminData();
      setStatusBanner(`Order ${order.orderId} marked as ${status}.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update order.');
    } finally {
      setBusy(false);
    }
  };

  const filteredOrders =
    orderFilter === 'all'
      ? allOrders
      : allOrders.filter((o) => o.status === orderFilter);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242A36] pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-primary)]">
            <ShieldAlert className="w-4 h-4" />
            <span>Authorized Admin · {user.email || user.minecraftIgn}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F5F6F8] mt-1">
            APEX SMP S1 Staff Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAdminData()}
            disabled={busy}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-[#242A36] bg-[#12151B] text-[#F5F6F8] hover:bg-[#191E28]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSeedCanonical()}
            disabled={busy}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)] transition-colors disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            <span>Restore Canonical Ranks &amp; Config</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'orders', label: `Order Queue (${allOrders.length})` },
          { id: 'ranks', label: 'Canonical Ranks (7)' },
          { id: 'server', label: 'Server IP & UPI Config' },
          { id: 'audit', label: `Audit Logs (${auditLogs.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                : 'bg-[#12151B] text-[#9AA3B2] border border-[#242A36] hover:text-[#F5F6F8]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {statusBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusBanner}</span>
        </div>
      )}

      {errorBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* TAB 1: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending_verification', 'verified', 'rejected'] as const).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOrderFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border ${
                    orderFilter === f
                      ? 'border-[var(--accent-primary)] bg-[#171C26] text-[#F5F6F8]'
                      : 'border-[#242A36] bg-[#101319] text-[#9AA3B2]'
                  }`}
                >
                  {f.replace('_', ' ')}
                </button>
              ),
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-10 text-center text-sm text-[#9AA3B2]">
              No rank orders match this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <div
                  key={order.orderId}
                  className="rounded-2xl border border-[#242A36] bg-[#12151B] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-display text-lg font-bold text-[#F5F6F8]">
                        {order.rankName} (₹{order.amountInr})
                      </span>
                      <span className="mx-2 text-[#647084]">·</span>
                      <span className="text-sm text-[#D1D6E0]">
                        IGN: <strong>{order.minecraftIgn}</strong> ({order.minecraftEdition})
                      </span>
                    </div>
                    <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-[#0B0D10] border border-[#242A36] text-[#F5F6F8] capitalize">
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#9AA3B2]">
                    <div>
                      UTR: <span className="font-mono text-[#F5F6F8]">{order.utrNumber}</span>
                    </div>
                    <div>
                      Discord: <span className="text-[#F5F6F8]">{order.discordUsername}</span>
                    </div>
                    <div>
                      Account:{' '}
                      <span className="text-[#F5F6F8]">
                        {order.userEmail || `IGN: ${order.minecraftIgn}`}
                      </span>
                    </div>
                  </div>

                  {order.playerNote && (
                    <div className="text-xs text-[#B7C0CE] bg-[#0B0D10] rounded-lg px-3 py-2 border border-[#1E232E]">
                      Player Note: {order.playerNote}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      maxLength={240}
                      value={noteDrafts[order.orderId] ?? order.adminNote ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [order.orderId]: e.target.value,
                        }))
                      }
                      placeholder="Staff verification note..."
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleOrderAction(order, 'verified')}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verify Payment</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleOrderAction(order, 'rejected')}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RANKS */}
      {tab === 'ranks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            {ranks.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#242A36] bg-[#12151B] p-4"
              >
                <div>
                  <div className="font-display text-base font-bold text-[#F5F6F8]">
                    {r.order}. {r.name}
                  </div>
                  <div className="text-xs font-mono text-[#9AA3B2] tabular-nums">
                    ₹{r.priceInr} · {r.perks.length} perks · {r.kitItems.length} kit items
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startEditRank(r)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1A202B] text-[#F5F6F8] hover:bg-[#252D3D]"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7">
            {editingRank ? (
              <form
                onSubmit={handleSaveRank}
                className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-[#F5F6F8]">
                  Editing Rank: {editingRank.name}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#D1D6E0] mb-1">
                      Price (INR ₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      required
                      value={editingRank.priceInr}
                      onChange={(e) =>
                        setEditingRank({
                          ...editingRank,
                          priceInr: Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm font-mono text-[#F5F6F8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#D1D6E0] mb-1">
                      Kit Cooldown
                    </label>
                    <input
                      type="text"
                      required
                      value={editingRank.kitCooldown}
                      onChange={(e) =>
                        setEditingRank({ ...editingRank, kitCooldown: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#D1D6E0] mb-1">
                    Server Perks (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={perksText}
                    onChange={(e) => setPerksText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#D1D6E0] mb-1">
                    Kit Items (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={kitText}
                    onChange={(e) => setKitText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8]"
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Rank Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRank(null)}
                    className="min-h-[42px] px-4 py-2 rounded-xl text-xs border border-[#242A36] text-[#9AA3B2]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-8 text-center text-sm text-[#9AA3B2]">
                Select any rank on the left to modify its canonical price, perks, or kit
                items. All updates are audited on the server.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SERVER CONFIG */}
      {tab === 'server' && (
        <form
          onSubmit={handleSaveConfig}
          className="max-w-3xl rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-[#202632]">
            <Server className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
              Server Connection &amp; Payment Configuration
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#D1D6E0] mb-1">
                Minecraft Server IP (Add when ready)
              </label>
              <input
                type="text"
                maxLength={120}
                value={configDraft.serverIp}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, serverIp: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm font-mono text-[#F5F6F8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D1D6E0] mb-1">Server Port</label>
              <input
                type="text"
                maxLength={16}
                value={configDraft.serverPort}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, serverPort: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm font-mono text-[#F5F6F8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#D1D6E0] mb-1">UPI ID</label>
              <input
                type="text"
                maxLength={80}
                value={configDraft.upiId}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, upiId: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm font-mono text-[#F5F6F8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D1D6E0] mb-1">Discord Invite</label>
              <input
                type="text"
                maxLength={120}
                value={configDraft.discordInvite}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, discordInvite: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#D1D6E0] mb-1">
              Supplied Payment Message
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={configDraft.paymentNotice}
              onChange={(e) =>
                setConfigDraft({ ...configDraft, paymentNotice: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
          >
            <Save className="w-4 h-4" />
            <span>Save Server Configuration</span>
          </button>
        </form>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#202632]">
            <ClipboardList className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
              Immutable Admin Audit Trail
            </h2>
          </div>

          {auditLogs.length === 0 ? (
            <p className="text-sm text-[#9AA3B2] py-6 text-center">
              No administrative actions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#202632]">
              {auditLogs.map((log) => (
                <div key={log.logId} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[var(--accent-primary)]">
                      {log.action} · {log.targetId}
                    </span>
                    <span className="text-[#9AA3B2]">{log.actorEmail}</span>
                  </div>
                  <p className="text-xs text-[#D1D6E0]">{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
