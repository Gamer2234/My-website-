import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Package, Shield } from 'lucide-react';
import { RankItem } from '../types/store';

interface RankCardProps {
  rank: RankItem;
  onBuyNow: (rank: RankItem) => void;
}

export const RankCard: React.FC<RankCardProps> = ({ rank, onBuyNow }) => {
  const [activeTab, setActiveTab] = useState<'both' | 'perks' | 'kit'>('both');
  const isApex = rank.id === 'apex';

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border bg-[#12151B] p-6 transition-transform duration-200 hover:-translate-y-0.5 ${
        isApex
          ? 'border-[var(--accent-border)] bg-[#141820]'
          : 'border-[#242A36] hover:border-[#343C4D]'
      }`}
    >
      <div>
        {/* Quiet 1-line unboxed metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#9AA3B2]">
          <span className="font-mono tabular-nums">
            Tier 0{rank.order} · Kit Cooldown {rank.kitCooldown}
          </span>
          {isApex && (
            <span className="font-medium text-[var(--accent-primary)]">
              Flagship Tier
            </span>
          )}
        </div>

        {/* Title & Exact Price */}
        <div className="mt-3 flex items-baseline justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-3 h-3 rounded-sm shrink-0"
              style={{ backgroundColor: rank.accentHex }}
              aria-hidden="true"
            />
            <h3 className="font-display text-2xl font-bold tracking-tight text-[#F5F6F8] truncate">
              {rank.name}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono text-2xl font-semibold text-[#F5F6F8] tabular-nums">
              ₹{rank.priceInr}
            </span>
          </div>
        </div>

        <p className="mt-2 text-sm text-[#9AA3B2] leading-relaxed">
          {rank.tagline}
        </p>

        {/* Interactive section toggle for compact mobile or full view */}
        <div
          className="mt-4 inline-flex items-center gap-1 p-1 rounded-lg bg-[#0B0D10] border border-[#242A36]"
          role="group"
          aria-label={`Inspect ${rank.name} perks and kit`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('both')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'both'
                ? 'bg-[#1D222D] text-[#F5F6F8]'
                : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
            }`}
          >
            All ({rank.perks.length + rank.kitItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('perks')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'perks'
                ? 'bg-[#1D222D] text-[#F5F6F8]'
                : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
            }`}
          >
            Perks ({rank.perks.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kit')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'kit'
                ? 'bg-[#1D222D] text-[#F5F6F8]'
                : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
            }`}
          >
            Kit ({rank.kitItems.length})
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Separated Perks Section */}
          {(activeTab === 'both' || activeTab === 'perks') && (
            <section aria-label={`${rank.name} Server Perks`}>
              <div className="flex items-center gap-2 pb-2 border-b border-[#202632]">
                <Shield className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <h4 className="text-xs font-semibold tracking-wide text-[#F5F6F8]">
                  Server Perks
                </h4>
              </div>
              <ul className="mt-2.5 space-y-2">
                {rank.perks.map((perk, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-[#D1D6E0] leading-snug"
                  >
                    <Check
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{ color: rank.accentHex }}
                    />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Separated Kit Items Section */}
          {(activeTab === 'both' || activeTab === 'kit') && (
            <section aria-label={`${rank.name} Kit Items`}>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#202632]">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <h4 className="text-xs font-semibold tracking-wide text-[#F5F6F8]">
                    Kit Items (/kit {rank.name.toLowerCase()})
                  </h4>
                </div>
                <span className="text-xs text-[#9AA3B2] font-mono tabular-nums">
                  {rank.kitCooldown}
                </span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {rank.kitItems.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-[#B7C0CE] leading-snug"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-2 shrink-0 bg-[#647084]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Primary Buy Action */}
      <div className="mt-6 pt-5 border-t border-[#202632]">
        <button
          type="button"
          onClick={() => onBuyNow(rank)}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-sm bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
        >
          BUY NOW — ₹{rank.priceInr}
        </button>
      </div>
    </article>
  );
};

void ChevronDown;
void ChevronUp;
