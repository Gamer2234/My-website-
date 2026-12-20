import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { OFFICIAL_QR_SRC } from '../data/ranks';
import { useStore } from '../context/StoreContext';
import { AuthModal } from './AuthModal';
import type { MinecraftEdition, RankItem, RankOrder } from '../types/store';

interface CheckoutModalProps {
  rank: RankItem;
  onClose: () => void;
  onViewOrders: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  rank,
  onClose,
  onViewOrders,
}) => {
  const { user, serverConfig, submitRankOrder } = useStore();

  const [minecraftIgn, setMinecraftIgn] = useState(user?.minecraftIgn || '');
  const [minecraftEdition, setMinecraftEdition] = useState<MinecraftEdition>(
    user?.minecraftEdition || 'Java',
  );
  const [discordUsername, setDiscordUsername] = useState(user?.discordUsername || '');
  const [utrNumber, setUtrNumber] = useState('');
  const [playerNote, setPlayerNote] = useState('');

  useEffect(() => {
    if (user) {
      setMinecraftIgn((prev) => prev || user.minecraftIgn || '');
      setMinecraftEdition(user.minecraftEdition || 'Java');
      setDiscordUsername((prev) => prev || user.discordUsername || '');
    }
  }, [user]);

  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrZoomed, setQrZoomed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showInlineAuth, setShowInlineAuth] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<RankOrder | null>(null);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(serverConfig.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      setErrorMsg('Clipboard unavailable. Please copy the UPI ID manually.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setShowInlineAuth(true);
      return;
    }
    const ignTrimmed = minecraftIgn.trim();
    if (ignTrimmed.length < 2 || ignTrimmed.length > 24) {
      setErrorMsg('Enter a valid Minecraft username (2 to 24 characters).');
      return;
    }
    const discordTrimmed = discordUsername.trim();
    if (discordTrimmed.length < 2 || discordTrimmed.length > 48) {
      setErrorMsg('Enter your Discord username so staff can contact you if needed.');
      return;
    }
    const utrTrimmed = utrNumber.trim();
    if (utrTrimmed.length < 6 || !/^[a-zA-Z0-9\-_]+$/.test(utrTrimmed)) {
      setErrorMsg(
        'Enter a valid UPI UTR / Transaction Reference ID (at least 6 alphanumeric characters).',
      );
      return;
    }

    setSubmitting(true);
    try {
      const order = await submitRankOrder({
        rank,
        minecraftIgn: ignTrimmed,
        minecraftEdition,
        discordUsername: discordTrimmed,
        utrNumber: utrTrimmed,
        playerNote,
      });
      setSubmittedOrder(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to submit order verification request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[94vh] flex flex-col rounded-2xl border border-[#242A36] bg-[#101319] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#242A36]">
          <div className="min-w-0">
            <h2
              id="checkout-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#F5F6F8] truncate"
            >
              Rank Checkout · {rank.name} (₹{rank.priceInr})
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-0.5">
              Manual UPI Payment &amp; Staff Verification · Zero automatic fake delivery
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#242A36] text-[#9AA3B2] hover:text-[#F5F6F8] hover:bg-[#171B23] shrink-0"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          {submittedOrder ? (
            <div className="max-w-xl mx-auto py-4 space-y-5">
              <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
                <div className="flex items-start gap-3">
                  <Clock className="w-6 h-6 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#F5F6F8]">
                      Order Submitted — Pending Staff Verification
                    </h3>
                    <p className="text-sm text-[#D1D6E0] mt-1 leading-relaxed">
                      Your UTR reference has been recorded. APEX SMP S1 staff will verify
                      your payment of{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        ₹{submittedOrder.amountInr}
                      </span>{' '}
                      to <span className="font-mono">{submittedOrder.upiIdUsed}</span>{' '}
                      before activating <span className="font-semibold">{submittedOrder.rankName}</span>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#242A36] bg-[#141820] divide-y divide-[#202632] text-sm">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#9AA3B2]">Order ID</span>
                  <span className="font-mono text-xs text-[#F5F6F8] tabular-nums">
                    {submittedOrder.orderId}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#9AA3B2]">Minecraft IGN</span>
                  <span className="font-medium text-[#F5F6F8]">
                    {submittedOrder.minecraftIgn} ({submittedOrder.minecraftEdition})
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#9AA3B2]">UTR Reference</span>
                  <span className="font-mono text-[#F5F6F8] tabular-nums">
                    {submittedOrder.utrNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#9AA3B2]">Current Status</span>
                  <span className="font-medium text-[var(--accent-primary)]">
                    Pending Verification
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Track Order in Player Hub
                </button>
                <a
                  href={serverConfig.discordInvite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#242A36] bg-[#141820] text-[#F5F6F8] hover:bg-[#1B202B] transition-colors"
                >
                  <span>Open Discord Support</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Exact Original Paytm UPI QR Code & Details */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-[#242A36] bg-[#141820] p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div>
                      <p className="text-xs font-semibold text-[#F5F6F8]">
                        Official Paytm UPI QR
                      </p>
                      <p className="text-xs text-[#9AA3B2]">
                        Payee: {serverConfig.upiPayee}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQrZoomed((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#0B0D10] border border-[#242A36] text-[#D1D6E0] hover:text-[#F5F6F8]"
                    >
                      {qrZoomed ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Normal</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Enlarge QR</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Original uploaded QR code displayed unchanged and scannable */}
                  <div
                    className={`rounded-xl bg-white p-2 overflow-hidden flex items-center justify-center ${
                      qrZoomed ? 'max-w-full' : 'max-w-[300px] mx-auto'
                    }`}
                  >
                    <img
                      src={OFFICIAL_QR_SRC}
                      alt={`Paytm UPI QR code for ${serverConfig.upiPayee} (${serverConfig.upiId})`}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain"
                    />
                  </div>

                  {/* Exact UPI ID & Copy Control */}
                  <div className="mt-4 rounded-lg border border-[#242A36] bg-[#0B0D10] p-3">
                    <div className="text-xs text-[#9AA3B2]">Official UPI ID</div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-[#F5F6F8] break-all">
                        {serverConfig.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#171B23] hover:bg-[#222834] text-[#F5F6F8] border border-[#2A3140] shrink-0"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Exact Amount & Supplied Payment Message */}
                  <div className="mt-3 rounded-lg border border-[#242A36] bg-[#0B0D10] p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9AA3B2]">Exact Payable Amount</span>
                      <span className="font-mono text-sm font-bold text-[var(--accent-primary)] tabular-nums">
                        ₹{rank.priceInr} INR
                      </span>
                    </div>
                    <p className="text-xs text-[#B7C0CE] leading-relaxed">
                      {serverConfig.paymentNotice}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Auth + Player Details & UTR Verification Form */}
              <div className="lg:col-span-7 space-y-4">
                {!user && (
                  <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#F5F6F8]">
                        Sign in or create an account to link your order
                      </p>
                      <p className="text-xs text-[#D1D6E0] mt-0.5">
                        Your rank verification status and receipt are saved to your Player Hub.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowInlineAuth(true)}
                      className="min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                    >
                      Sign In / Sign Up
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="checkout-ign"
                        className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                      >
                        Minecraft Username (IGN)
                      </label>
                      <input
                        id="checkout-ign"
                        type="text"
                        required
                        maxLength={24}
                        value={minecraftIgn}
                        onChange={(e) => setMinecraftIgn(e.target.value)}
                        placeholder="e.g. Steve_99"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-edition"
                        className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                      >
                        Minecraft Edition
                      </label>
                      <select
                        id="checkout-edition"
                        value={minecraftEdition}
                        onChange={(e) =>
                          setMinecraftEdition(e.target.value as MinecraftEdition)
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] focus:border-[var(--accent-primary)] focus:outline-none"
                      >
                        <option value="Java">Java Edition</option>
                        <option value="Bedrock">Bedrock / Pocket Edition</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="checkout-discord"
                        className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                      >
                        Discord Username
                      </label>
                      <input
                        id="checkout-discord"
                        type="text"
                        required
                        maxLength={48}
                        value={discordUsername}
                        onChange={(e) => setDiscordUsername(e.target.value)}
                        placeholder="e.g. player_tag"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-utr"
                        className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                      >
                        UPI UTR / Transaction Ref ID
                      </label>
                      <input
                        id="checkout-utr"
                        type="text"
                        required
                        maxLength={40}
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="12-digit UTR after paying"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm font-mono text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-note"
                      className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                    >
                      Optional Note for Staff (e.g. Payer Name)
                    </label>
                    <textarea
                      id="checkout-note"
                      rows={2}
                      maxLength={240}
                      value={playerNote}
                      onChange={(e) => setPlayerNote(e.target.value)}
                      placeholder="Optional: Paid from Paytm / PhonePe account name..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>

                  {/* Summary of Rank Perks & Kit */}
                  <div className="rounded-xl border border-[#242A36] bg-[#141820] p-4 text-xs text-[#B7C0CE] space-y-1.5">
                    <div className="font-semibold text-[#F5F6F8]">
                      Included in {rank.name} (₹{rank.priceInr})
                    </div>
                    <div>
                      {rank.perks.length} Server Perks · {rank.kitItems.length} Kit Items (
                      {rank.kitCooldown} cooldown)
                    </div>
                    <div className="text-[#9AA3B2]">
                      Need help? Join Discord:{' '}
                      <a
                        href={serverConfig.discordInvite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--accent-primary)] underline"
                      >
                        {serverConfig.discordInvite}
                      </a>
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={submitting || !user}
                      className="flex-1 min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50"
                    >
                      {submitting
                        ? 'Submitting Verification...'
                        : `Submit UTR for Verification (₹${rank.priceInr})`}
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[46px] px-5 py-3 rounded-xl text-sm font-medium border border-[#242A36] bg-[#141820] text-[#D1D6E0] hover:bg-[#1B202B] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {showInlineAuth && (
        <AuthModal
          onClose={() => setShowInlineAuth(false)}
          onSuccess={() => setShowInlineAuth(false)}
        />
      )}
    </div>
  );
};
