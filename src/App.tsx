import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Columns3,
  Copy,
  ExternalLink,
  Palette,
  Server,
  ShieldCheck,
} from 'lucide-react';
import {
  OFFICIAL_LOGO_SRC,
  OFFICIAL_QR_SRC,
  THEME_OPTIONS,
} from './data/ranks';
import { StoreProvider, useStore } from './context/StoreContext';
import { ActiveRoute, Navbar } from './components/Navbar';
import { ApexHero3D } from './components/ApexHero3D';
import { RankCard } from './components/RankCard';
import { RankCompareModal } from './components/RankCompareModal';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { PlayerDashboard } from './components/PlayerDashboard';
import { AdminPanel } from './components/AdminPanel';
import { SetupGuideModal } from './components/SetupGuideModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RankItem } from './types/store';

type RankFilter = 'all' | 'starter' | 'mid' | 'elite';

const StorefrontContent: React.FC = () => {
  const {
    user,
    ranks,
    serverConfig,
    isAdmin,
    themeAccent,
    reducedMotion,
    threeDQuality,
    updateAppearancePreferences,
  } = useStore();

  const [activeRoute, setActiveRoute] = useState<ActiveRoute>(() => {
    if (window.location.hash === '#dashboard') return 'dashboard';
    if (window.location.hash === '#admin') return 'admin';
    return 'store';
  });

  const [rankFilter, setRankFilter] = useState<RankFilter>('all');
  const [selectedRankForCheckout, setSelectedRankForCheckout] =
    useState<RankItem | null>(null);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [copiedIp, setCopiedIp] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#dashboard') setActiveRoute('dashboard');
      else if (window.location.hash === '#admin') setActiveRoute('admin');
      else setActiveRoute('store');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (route: ActiveRoute, sectionId?: string) => {
    setActiveRoute(route);
    if (route === 'dashboard') {
      window.history.replaceState(null, '', '#dashboard');
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      return;
    }
    if (route === 'admin') {
      window.history.replaceState(null, '', '#admin');
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      return;
    }

    window.history.replaceState(null, '', sectionId ? `#${sectionId}` : '#top');
    window.setTimeout(() => {
      if (!sectionId || sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      } else {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    }, 30);
  };

  const filteredRanks = useMemo(() => {
    if (rankFilter === 'starter') return ranks.filter((r) => r.priceInr <= 100);
    if (rankFilter === 'mid')
      return ranks.filter((r) => r.priceInr > 100 && r.priceInr <= 350);
    if (rankFilter === 'elite') return ranks.filter((r) => r.priceInr > 350);
    return ranks;
  }, [ranks, rankFilter]);

  const ipIsPending = /coming soon|added later/i.test(serverConfig.serverIp);

  const handleCopyIp = async () => {
    if (ipIsPending) return;
    try {
      await navigator.clipboard.writeText(serverConfig.serverIp);
      setCopiedIp(true);
      window.setTimeout(() => setCopiedIp(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D10] text-[#F5F6F8]">
      <Navbar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        onOpenAuth={() => setShowAuthModal(true)}
      />

      <main className="flex-1">
        {activeRoute === 'dashboard' && (
          <PlayerDashboard
            onOpenAuth={() => setShowAuthModal(true)}
            onBrowseRanks={() => handleNavigate('store', 'ranks')}
          />
        )}

        {activeRoute === 'admin' && (
          <AdminPanel
            onOpenAuth={() => setShowAuthModal(true)}
            onBackToStore={() => handleNavigate('store', 'top')}
          />
        )}

        {activeRoute === 'store' && (
          <>
            {/* 1. HERO SECTION */}
            <section
              id="top"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                {/* Left Column: Proposition & Primary Action */}
                <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                  <div className="space-y-5">
                    <div className="flex items-center gap-4">
                      <img
                        src={OFFICIAL_LOGO_SRC}
                        alt="Official APEX SMP S1 Logo"
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-[#242A36] shrink-0"
                      />
                      <div>
                        <p className="text-xs font-mono text-[var(--accent-primary)]">
                          {serverConfig.seasonLabel} · Survival SMP Store
                        </p>
                        <p className="text-sm text-[#9AA3B2] mt-1">
                          Java &amp; Bedrock Cross-Play Community
                        </p>
                      </div>
                    </div>

                    <h1
                      className="font-display font-bold tracking-tight text-[#F5F6F8] leading-[1.08]"
                      style={{
                        fontSize: 'clamp(2.25rem, 4vw, 3.75rem)',
                        textWrap: 'balance',
                      }}
                    >
                      Gear up for APEX SMP Season 1.
                    </h1>

                    <p className="text-base text-[#B7C0CE] leading-relaxed max-w-xl">
                      Explore all 7 canonical server ranks from{' '}
                      <span className="text-[#F5F6F8] font-medium">Warrior (₹59)</span> to{' '}
                      <span className="text-[#F5F6F8] font-medium">Apex (₹689)</span>. Every
                      tier includes clearly separated server perks and cooldown-balanced kits,
                      verified directly through official Paytm UPI.
                    </p>

                    {/* Server IP Status Card (Honest Coming Soon until Admin adds live IP) */}
                    <div className="rounded-xl border border-[#242A36] bg-[#12151B] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Server className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs text-[#9AA3B2]">Minecraft Server IP</div>
                          <div className="font-mono text-sm font-semibold text-[#F5F6F8] truncate">
                            {serverConfig.serverIp}
                          </div>
                        </div>
                      </div>
                      {ipIsPending ? (
                        <a
                          href={serverConfig.discordInvite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#2A3140] bg-[#171B23] text-[#F5F6F8] hover:bg-[#202632] whitespace-nowrap shrink-0"
                        >
                          <span>Get Launch IP on Discord</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={handleCopyIp}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#2A3140] bg-[#171B23] text-[#F5F6F8] hover:bg-[#202632] whitespace-nowrap shrink-0"
                        >
                          {copiedIp ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copied IP</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy IP</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Primary CTA + Secondary Player Login / Discord Link */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleNavigate('store', 'ranks')}
                      className="min-h-[46px] inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
                    >
                      <span>Browse All 7 Ranks</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {!user ? (
                      <button
                        type="button"
                        onClick={() => setShowAuthModal(true)}
                        className="min-h-[46px] inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)] transition-colors whitespace-nowrap"
                      >
                        <span>Player Login (IGN)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleNavigate('dashboard')}
                        className="min-h-[46px] inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)] transition-colors whitespace-nowrap"
                      >
                        <span>{user.minecraftIgn || 'Player Hub'}</span>
                      </button>
                    )}

                    <a
                      href={serverConfig.discordInvite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[46px] inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium border border-[#242A36] bg-[#12151B] text-[#F5F6F8] hover:bg-[#191E28] transition-colors whitespace-nowrap"
                    >
                      <span>Join Official Discord</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Right Column: Interactive 3D Floating Voxel Island */}
                <div className="lg:col-span-6">
                  <ApexHero3D
                    themeAccent={themeAccent}
                    reducedMotion={reducedMotion}
                    threeDQuality={threeDQuality}
                    onChangeQuality={(q) =>
                      void updateAppearancePreferences({ threeDQuality: q })
                    }
                    onToggleMotion={() =>
                      void updateAppearancePreferences({ reducedMotion: !reducedMotion })
                    }
                  />
                </div>
              </div>

              {/* Full-width 4-column Store Summary Strip below hero split */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#242A36] bg-[#12151B] p-4">
                  <div className="text-xs text-[#9AA3B2]">Canonical Store Catalog</div>
                  <div className="font-mono text-lg font-semibold text-[#F5F6F8] tabular-nums mt-1">
                    7 Ranks · ₹59 – ₹689
                  </div>
                </div>
                <div className="rounded-xl border border-[#242A36] bg-[#12151B] p-4">
                  <div className="text-xs text-[#9AA3B2]">Direct UPI Receiver</div>
                  <div className="font-mono text-sm font-semibold text-[#F5F6F8] mt-1.5 truncate">
                    {serverConfig.upiId}
                  </div>
                </div>
                <div className="rounded-xl border border-[#242A36] bg-[#12151B] p-4">
                  <div className="text-xs text-[#9AA3B2]">Verification Standard</div>
                  <div className="text-sm font-semibold text-[#F5F6F8] mt-1.5">
                    Manual Staff UTR Check
                  </div>
                </div>
                <div className="rounded-xl border border-[#242A36] bg-[#12151B] p-4">
                  <div className="text-xs text-[#9AA3B2]">Player Customization</div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Palette className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <div className="flex items-center gap-1.5">
                      {THEME_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            void updateAppearancePreferences({ themeAccent: t.id })
                          }
                          aria-label={`Switch theme to ${t.label}`}
                          title={t.label}
                          className={`w-5 h-5 rounded-md border transition-transform ${
                            themeAccent === t.id
                              ? 'border-white scale-110'
                              : 'border-[#2A3140] opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: t.swatchHex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. CANONICAL 7 RANKS CATALOG */}
            <section
              id="ranks"
              className="border-t border-[#1C212C] bg-[#0D1015] py-16"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                  <div>
                    <p className="text-xs font-mono text-[var(--accent-primary)]">
                      Season 1 Canonical Ranks
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F6F8] mt-1">
                      Server Perks &amp; Kit Catalog
                    </h2>
                    <p className="text-sm text-[#9AA3B2] mt-2 max-w-2xl">
                      Every rank lists its permanent Server Perks separately from its
                      claimable Kit Items. Click any BUY NOW button to pay via the official
                      Paytm UPI QR and submit your UTR reference.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0B0D10] border border-[#242A36]"
                      role="group"
                      aria-label="Filter ranks by tier"
                    >
                      {[
                        { id: 'all', label: 'All 7 Ranks' },
                        { id: 'starter', label: 'Starter (₹59–₹99)' },
                        { id: 'mid', label: 'Mid (₹211–₹299)' },
                        { id: 'elite', label: 'Elite (₹399–₹689)' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setRankFilter(f.id as RankFilter)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            rankFilter === f.id
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                              : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCompareModal(true)}
                      className="min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-[#242A36] bg-[#12151B] text-[#F5F6F8] hover:bg-[#191E28] whitespace-nowrap shrink-0"
                    >
                      <Columns3 className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span>Compare Ranks</span>
                    </button>
                  </div>
                </div>

                {/* Rank Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredRanks.map((rank) => (
                    <RankCard
                      key={rank.id}
                      rank={rank}
                      onBuyNow={(r) => setSelectedRankForCheckout(r)}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* 3. HOW IT WORKS & OFFICIAL UPI VERIFICATION */}
            <section
              id="how-it-works"
              className="border-t border-[#1C212C] py-16"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <p className="text-xs font-mono text-[var(--accent-primary)]">
                      Transparent Verification Process
                    </p>
                    <h2 className="font-display text-3xl font-bold tracking-tight text-[#F5F6F8] mt-1">
                      How Rank Activation Works
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-5">
                      <h3 className="font-display text-base font-bold text-[#F5F6F8]">
                        01. Select Your Rank &amp; Sign In
                      </h3>
                      <p className="text-sm text-[#9AA3B2] mt-1.5 leading-relaxed">
                        Choose from Warrior (₹59) through Apex (₹689) and sign in with your
                        player account so your receipt and personal theme preferences stay
                        linked.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-5">
                      <h3 className="font-display text-base font-bold text-[#F5F6F8]">
                        02. Scan Official Paytm QR or Pay {serverConfig.upiId}
                      </h3>
                      <p className="text-sm text-[#9AA3B2] mt-1.5 leading-relaxed">
                        Transfer the exact rank amount in INR to{' '}
                        <span className="text-[#F5F6F8] font-medium">
                          {serverConfig.upiPayee}
                        </span>{' '}
                        ({serverConfig.upiId}) via Paytm, PhonePe, Google Pay, or BHIM,
                        mentioning your Minecraft IGN in the payment note.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-5">
                      <h3 className="font-display text-base font-bold text-[#F5F6F8]">
                        03. Submit UTR for Real Staff Verification
                      </h3>
                      <p className="text-sm text-[#9AA3B2] mt-1.5 leading-relaxed">
                        Submit your 12-digit UTR / Transaction ID in the checkout modal. Your
                        order enters <em>Pending Verification</em> until staff confirm the
                        credit—never fake instant activation.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Unchanged Official QR Preview Card */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#F5F6F8]">
                          Official Payment Receiver
                        </h3>
                        <p className="text-xs text-[#9AA3B2]">
                          {serverConfig.upiPayee} · {serverConfig.upiId}
                        </p>
                      </div>
                      <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                    </div>

                    <div className="rounded-xl bg-white p-2 max-w-[280px] mx-auto">
                      <img
                        src={OFFICIAL_QR_SRC}
                        alt={`Official Paytm UPI QR for ${serverConfig.upiPayee}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-contain"
                      />
                    </div>

                    <p className="text-xs text-[#9AA3B2] text-center leading-relaxed">
                      Original Paytm QR shown unchanged. Click BUY NOW on any rank to
                      open full checkout and submit your UTR.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. DISCORD COMMUNITY */}
            <section
              id="discord"
              className="border-t border-[#1C212C] bg-[#0D1015] py-16"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="rounded-2xl border border-[#242A36] bg-[#12151B] p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="space-y-3 max-w-2xl">
                    <p className="text-xs font-mono text-[var(--accent-primary)]">
                      Official Community Server
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F6F8]">
                      Join the APEX SMP S1 Discord
                    </h2>
                    <p className="text-sm text-[#B7C0CE] leading-relaxed">
                      Get notified the moment the live Season 1 Minecraft Server IP drops,
                      claim your supporter role, open payment verification tickets, and
                      coordinate clan wars with other players.
                    </p>
                    <p className="text-xs font-mono text-[#9AA3B2]">
                      Official Invite: {serverConfig.discordInvite}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                    <a
                      href={serverConfig.discordInvite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
                    >
                      <span>Join Discord Server</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleNavigate('dashboard')}
                      className="min-h-[46px] px-5 py-3 rounded-xl text-sm font-medium border border-[#242A36] bg-[#171B23] text-[#F5F6F8] hover:bg-[#202632] transition-colors whitespace-nowrap"
                    >
                      Open Player Hub
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#1C212C] bg-[#0B0D10] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="APEX SMP S1"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded object-cover border border-[#242A36]"
            />
            <div>
              <div className="font-display text-sm font-bold text-[#F5F6F8]">
                APEX SMP S1
              </div>
              <div className="text-xs text-[#9AA3B2]">
                Server IP: {serverConfig.serverIp}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#9AA3B2]">
            <button
              type="button"
              onClick={() => handleNavigate('store', 'ranks')}
              className="hover:text-[#F5F6F8]"
            >
              Ranks
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="hover:text-[#F5F6F8]"
            >
              Player Hub
            </button>
            <a
              href={serverConfig.discordInvite}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F5F6F8]"
            >
              Discord
            </a>
            <button
              type="button"
              onClick={() => setShowSetupGuide(true)}
              className="hover:text-[#F5F6F8]"
            >
              Setup &amp; Verification Guide
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="text-[var(--accent-primary)] hover:underline"
            >
              {isAdmin ? 'Admin Console' : 'Staff Console'}
            </button>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {selectedRankForCheckout && (
        <CheckoutModal
          rank={selectedRankForCheckout}
          onClose={() => setSelectedRankForCheckout(null)}
          onViewOrders={() => handleNavigate('dashboard')}
        />
      )}

      {showCompareModal && (
        <RankCompareModal
          ranks={ranks}
          onClose={() => setShowCompareModal(false)}
          onSelectRank={(r) => setSelectedRankForCheckout(r)}
        />
      )}

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      {showSetupGuide && <SetupGuideModal onClose={() => setShowSetupGuide(false)} />}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontContent />
      </StoreProvider>
    </ErrorBoundary>
  );
}
