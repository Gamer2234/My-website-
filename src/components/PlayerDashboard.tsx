import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  LogOut,
  Palette,
  Save,
  Settings,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { THEME_OPTIONS } from '../data/ranks';
import { useStore } from '../context/StoreContext';
import { MinecraftAuthForm } from './MinecraftAuthForm';
import type { MinecraftEdition, ThemeAccent, ThreeDQuality } from '../types/store';

interface PlayerDashboardProps {
  onOpenAuth?: () => void;
  onBrowseRanks: () => void;
}

export const PlayerDashboard: React.FC<PlayerDashboardProps> = ({
  onBrowseRanks,
}) => {
  const {
    user,
    myOrders,
    serverConfig,
    themeAccent,
    reducedMotion,
    threeDQuality,
    updatePlayerProfile,
    updateAppearancePreferences,
    changePassword,
    signOut,
  } = useStore();

  const [displayName, setDisplayName] = useState('');
  const [minecraftIgn, setMinecraftIgn] = useState('');
  const [minecraftEdition, setMinecraftEdition] = useState<MinecraftEdition>('Java');
  const [discordUsername, setDiscordUsername] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setMinecraftIgn(user.minecraftIgn || '');
      setMinecraftEdition(user.minecraftEdition || 'Java');
      setDiscordUsername(user.discordUsername || '');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);
    if (!displayName.trim()) {
      setSaveError('Display name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      await updatePlayerProfile({
        displayName,
        minecraftIgn,
        minecraftEdition,
        discordUsername,
      });
      setSaveMessage('Player profile saved to your account.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage('Password updated successfully.');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to update password.',
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleThemeSelect = async (accent: ThemeAccent) => {
    try {
      await updateAppearancePreferences({ themeAccent: accent });
    } catch {
      // local state already updates immediately
    }
  };

  if (!user) {
    return (
      <section className="max-w-lg mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F6F8]">
              Minecraft Player Login
            </h1>
            <p className="text-sm text-[#9AA3B2] leading-relaxed">
              Sign in or register using your Minecraft username and password to track rank
              orders and save your theme preferences.
            </p>
          </div>

          <MinecraftAuthForm />

          <div className="pt-2 border-t border-[#202632] text-center">
            <button
              type="button"
              onClick={onBrowseRanks}
              className="text-xs font-medium text-[#9AA3B2] hover:text-[#F5F6F8] underline"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </section>
    );
  }

  const verifiedRanks = myOrders.filter((o) => o.status === 'verified');
  const pendingCount = myOrders.filter((o) => o.status === 'pending_verification').length;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Profile Banner */}
      <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-mono text-[var(--accent-primary)]">
            Player Account · {user.email || `IGN: ${user.minecraftIgn}`}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F6F8] mt-1">
            {user.minecraftIgn
              ? `${user.minecraftIgn} (${user.minecraftEdition})`
              : user.displayName || 'Apex Player'}
          </h1>
          <p className="text-sm text-[#9AA3B2] mt-1">
            Verified Ranks:{' '}
            <span className="font-mono text-[#F5F6F8] tabular-nums">
              {verifiedRanks.length}
            </span>
            {' · '}
            Pending Checks:{' '}
            <span className="font-mono text-[#F5F6F8] tabular-nums">
              {pendingCount}
            </span>
            {' · '}
            Active Theme: <span className="text-[#F5F6F8] capitalize">{themeAccent}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBrowseRanks}
            className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            Browse Ranks
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[#242A36] bg-[#171B23] text-[#D1D6E0] hover:text-[#F5F6F8] hover:bg-[#212734] transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Profile & Personal Theme Settings */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#202632]">
              <Settings className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
                Account &amp; Minecraft Settings
              </h2>
            </div>

            <div>
              <label
                htmlFor="dash-display-name"
                className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
              >
                Display Name
              </label>
              <input
                id="dash-display-name"
                type="text"
                maxLength={80}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="dash-ign"
                  className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                >
                  Minecraft IGN {!user.email && <span className="text-[#9AA3B2]">(Login ID)</span>}
                </label>
                <input
                  id="dash-ign"
                  type="text"
                  required={!user.email}
                  minLength={!user.email ? 2 : undefined}
                  maxLength={24}
                  value={minecraftIgn}
                  onChange={(e) => setMinecraftIgn(e.target.value)}
                  placeholder="In-game name"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="dash-edition"
                  className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                >
                  Edition
                </label>
                <select
                  id="dash-edition"
                  value={minecraftEdition}
                  onChange={(e) => setMinecraftEdition(e.target.value as MinecraftEdition)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="Java">Java Edition</option>
                  <option value="Bedrock">Bedrock Edition</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="dash-discord"
                className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
              >
                Discord Username
              </label>
              <input
                id="dash-discord"
                type="text"
                maxLength={48}
                value={discordUsername}
                onChange={(e) => setDiscordUsername(e.target.value)}
                placeholder="e.g. apex_player"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            {saveMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{saveMessage}</span>
              </div>
            )}

            {saveError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{saveError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Account Settings'}</span>
            </button>
          </form>

          {/* Password Security */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#202632]">
              <KeyRound className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
                Login Password
              </h2>
            </div>

            {user.authProvider === 'password' && (
              <div>
                <label
                  htmlFor="dash-current-pw"
                  className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                >
                  Current Password
                </label>
                <input
                  id="dash-current-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="dash-new-pw"
                  className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                >
                  New Password
                </label>
                <input
                  id="dash-new-pw"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="dash-confirm-pw"
                  className="block text-xs font-medium text-[#D1D6E0] mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="dash-confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>

            {passwordMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{passwordMessage}</span>
              </div>
            )}

            {passwordError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{passwordError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[#242A36] bg-[#171B23] text-[#F5F6F8] hover:bg-[#202632] transition-colors disabled:opacity-60"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
            </button>
          </form>

          {/* Individual Color Theme & 3D Preferences */}
          <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#202632]">
              <Palette className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
                Personal Color Theme &amp; 3D
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {THEME_OPTIONS.map((opt) => {
                const active = themeAccent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void handleThemeSelect(opt.id)}
                    className={`text-left p-3 rounded-xl border transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[#171C26]'
                        : 'border-[#242A36] bg-[#0B0D10] hover:border-[#343C4D]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: opt.swatchHex }}
                      />
                      <span className="text-xs font-semibold text-[#F5F6F8]">
                        {opt.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9AA3B2] mt-1">{opt.subtitle}</p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-2 border-t border-[#202632]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#F5F6F8]">
                    Reduced Motion
                  </div>
                  <div className="text-[11px] text-[#9AA3B2]">
                    Pauses 3D island rotation &amp; transitions
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reducedMotion}
                  onClick={() =>
                    void updateAppearancePreferences({ reducedMotion: !reducedMotion })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    reducedMotion
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-[var(--accent-primary)]'
                      : 'bg-[#0B0D10] text-[#9AA3B2] border-[#242A36]'
                  }`}
                >
                  {reducedMotion ? 'Enabled' : 'Off'}
                </button>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#F5F6F8] mb-2">
                  3D Hero Quality
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B0D10] border border-[#242A36]">
                  {(['high', 'balanced', 'off'] as ThreeDQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        void updateAppearancePreferences({ threeDQuality: q })
                      }
                      className={`py-2 text-xs font-medium rounded-lg capitalize transition-colors ${
                        threeDQuality === q
                          ? 'bg-[#1A202B] text-[#F5F6F8]'
                          : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order & Verification Receipts */}
        <div className="lg:col-span-7 rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#202632]">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-display text-lg font-bold text-[#F5F6F8]">
                Rank Orders &amp; UPI Verification Status
              </h2>
            </div>
            <a
              href={serverConfig.discordInvite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              <span>Discord Support</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {myOrders.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-medium text-[#F5F6F8]">
                No rank orders submitted yet
              </p>
              <p className="text-xs text-[#9AA3B2] max-w-sm mx-auto">
                Pick any of the 7 Season 1 ranks, pay via the official Paytm UPI QR, and
                submit your UTR reference to track staff verification here.
              </p>
              <button
                type="button"
                onClick={onBrowseRanks}
                className="mt-2 min-h-[40px] px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
              >
                Explore Ranks
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myOrders.map((order) => {
                const isVerified = order.status === 'verified';
                const isRejected = order.status === 'rejected';
                return (
                  <div
                    key={order.orderId}
                    className="rounded-xl border border-[#242A36] bg-[#0B0D10] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-display text-base font-bold text-[#F5F6F8]">
                          {order.rankName} Rank
                        </span>
                        <span className="mx-2 text-[#647084]">·</span>
                        <span className="font-mono text-sm font-semibold text-[var(--accent-primary)] tabular-nums">
                          ₹{order.amountInr}
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        {isVerified ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span className="text-emerald-300">Verified by Staff</span>
                          </>
                        ) : isRejected ? (
                          <>
                            <XCircle className="w-4 h-4 text-red-400" />
                            <span className="text-red-300">Verification Rejected</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-4 h-4 text-amber-400" />
                            <span className="text-amber-300">Pending Staff Verification</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#9AA3B2]">
                      <div>
                        IGN:{' '}
                        <span className="text-[#F5F6F8] font-medium">
                          {order.minecraftIgn} ({order.minecraftEdition})
                        </span>
                      </div>
                      <div>
                        UTR:{' '}
                        <span className="font-mono text-[#F5F6F8] tabular-nums">
                          {order.utrNumber}
                        </span>
                      </div>
                      <div className="sm:text-right font-mono text-[11px]">
                        {order.orderId}
                      </div>
                    </div>

                    {order.adminNote && (
                      <div className="text-xs text-[#D1D6E0] pt-2 border-t border-[#1A202B]">
                        Staff Note: {order.adminNote}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
