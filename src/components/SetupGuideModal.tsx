import React from 'react';
import { ShieldCheck, Terminal, X } from 'lucide-react';

interface SetupGuideModalProps {
  onClose: () => void;
}

export const SetupGuideModal: React.FC<SetupGuideModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-guide-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#242A36] bg-[#101319] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242A36]">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 id="setup-guide-title" className="font-display text-lg font-bold text-[#F5F6F8]">
              APEX SMP S1 — Deployment &amp; Operations Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#242A36] text-[#9AA3B2] hover:text-[#F5F6F8]"
            aria-label="Close setup guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5 text-sm text-[#D1D6E0]">
          <div className="rounded-xl border border-[#242A36] bg-[#141820] p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#F5F6F8]">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>1. Authentication &amp; Admin Protection</span>
            </div>
            <p className="text-xs text-[#9AA3B2] leading-relaxed">
              Players sign in with their Minecraft username (IGN) and password (hashed with
              scrypt) or desktop Google Sign-In. Accessing the Staff Console requires signing
              in and verifying the server-side administrator passcode (set via{' '}
              <span className="font-mono text-[#F5F6F8]">ADMIN_PASSCODE</span> secret or
              first-run claim). No admin secrets exist in frontend code.
            </p>
          </div>

          <div className="rounded-xl border border-[#242A36] bg-[#141820] p-4 space-y-2">
            <h3 className="font-semibold text-[#F5F6F8] text-sm">
              2. Adding the Live Minecraft Server IP Later
            </h3>
            <p className="text-xs text-[#9AA3B2] leading-relaxed">
              Sign in, open <strong>Staff Console</strong> in the footer, unlock with your
              admin passcode, select <strong>Server IP &amp; UPI Config</strong>, enter your
              domain/IP and port, and click <strong>Save Server Configuration</strong>. The
              hero and footer update automatically.
            </p>
          </div>

          <div className="rounded-xl border border-[#242A36] bg-[#141820] p-4 space-y-2">
            <h3 className="font-semibold text-[#F5F6F8] text-sm">
              3. Manual UPI Verification Workflow
            </h3>
            <p className="text-xs text-[#9AA3B2] leading-relaxed">
              Players scan the unchanged Paytm QR code or transfer to{' '}
              <span className="font-mono text-[#F5F6F8]">7488003570@ptyes</span> (Gulshan
              Kumar) and submit their UTR reference. Orders stay in{' '}
              <em>Pending Verification</em> until staff match the UTR in Paytm/SBI and mark
              them Verified inside the Admin Order Queue before running the in-game rank
              command (e.g. LuckPerms).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
