import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { OFFICIAL_LOGO_SRC } from '../data/ranks';
import { useStore } from '../context/StoreContext';

export type ActiveRoute = 'store' | 'dashboard' | 'admin';

interface NavbarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute, sectionId?: string) => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeRoute,
  onNavigate,
  onOpenAuth,
}) => {
  const { user, isAdmin, authLoading } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (route: ActiveRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#242A36] bg-[#0B0D10]/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark + Official Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('store', 'top')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-2"
        >
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="APEX SMP S1 Logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-md object-cover border border-[#242A36] shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-[#F5F6F8] whitespace-nowrap shrink-0">
            APEX SMP S1
          </span>
        </button>

        {/* Zone 2: 4–5 single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#9AA3B2]"
        >
          <button
            type="button"
            onClick={() => handleNavClick('store', 'ranks')}
            className={`hover:text-[#F5F6F8] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeRoute === 'store' ? 'text-[#F5F6F8]' : ''
            }`}
          >
            Ranks
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('store', 'how-it-works')}
            className="hover:text-[#F5F6F8] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('store', 'discord')}
            className="hover:text-[#F5F6F8] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Discord
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className={`hover:text-[#F5F6F8] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeRoute === 'dashboard' ? 'text-[var(--accent-primary)]' : ''
            }`}
          >
            Player Hub
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNavClick('admin')}
              className={`hover:text-[#F5F6F8] transition-colors whitespace-nowrap shrink-0 py-1 ${
                activeRoute === 'admin' ? 'text-[var(--accent-primary)]' : ''
              }`}
            >
              Admin
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {authLoading ? (
            <span className="px-3 sm:px-4 py-2 text-xs font-medium text-[#9AA3B2] bg-[#171B23] rounded-lg whitespace-nowrap shrink-0">
              Loading...
            </span>
          ) : user ? (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="inline-flex items-center px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 min-h-[40px] max-w-[140px] truncate"
            >
              {user.minecraftIgn || user.displayName.split(' ')[0] || 'Player Hub'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Login
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#242A36] bg-[#12151B] text-[#F5F6F8] hover:bg-[#1A1F29] transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#242A36] bg-[#0F1218] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('store', 'ranks')}
            className="w-full text-left px-3 py-3 text-sm font-medium text-[#F5F6F8] rounded-lg hover:bg-[#171B23]"
          >
            Ranks &amp; Kits
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('store', 'how-it-works')}
            className="w-full text-left px-3 py-3 text-sm font-medium text-[#F5F6F8] rounded-lg hover:bg-[#171B23]"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('store', 'discord')}
            className="w-full text-left px-3 py-3 text-sm font-medium text-[#F5F6F8] rounded-lg hover:bg-[#171B23]"
          >
            Discord Community
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="w-full text-left px-3 py-3 text-sm font-medium text-[#F5F6F8] rounded-lg hover:bg-[#171B23]"
          >
            Player Hub &amp; Themes
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNavClick('admin')}
              className="w-full text-left px-3 py-3 text-sm font-medium text-[var(--accent-primary)] rounded-lg hover:bg-[#171B23]"
            >
              Admin Panel
            </button>
          )}
          {!user && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth();
              }}
              className="w-full mt-2 px-4 py-3 text-sm font-semibold rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
            >
              Sign In / Sign Up
            </button>
          )}
        </div>
      )}
    </header>
  );
};
