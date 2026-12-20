import React from 'react';
import { X } from 'lucide-react';
import { RankItem } from '../types/store';

interface RankCompareModalProps {
  ranks: RankItem[];
  onClose: () => void;
  onSelectRank: (rank: RankItem) => void;
}

export const RankCompareModal: React.FC<RankCompareModalProps> = ({
  ranks,
  onClose,
  onSelectRank,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-ranks-title"
    >
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl border border-[#242A36] bg-[#101319] overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#242A36]">
          <div>
            <h2
              id="compare-ranks-title"
              className="font-display text-xl font-bold text-[#F5F6F8]"
            >
              Compare All 7 APEX SMP S1 Ranks
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-0.5">
              Side-by-side breakdown of exact prices, perks, and kit cooldowns
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#242A36] text-[#9AA3B2] hover:text-[#F5F6F8] hover:bg-[#171B23]"
            aria-label="Close comparison table"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-auto p-6">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#242A36]">
                <th className="py-3 px-3 text-xs font-semibold text-[#9AA3B2]">
                  Specification
                </th>
                {ranks.map((r) => (
                  <th key={r.id} className="py-3 px-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: r.accentHex }}
                      />
                      <span className="font-display text-sm font-bold text-[#F5F6F8]">
                        {r.name}
                      </span>
                    </div>
                    <div className="font-mono text-sm font-semibold text-[var(--accent-primary)] tabular-nums mt-0.5">
                      ₹{r.priceInr}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E232E] text-xs text-[#D1D6E0]">
              <tr>
                <td className="py-3 px-3 font-medium text-[#9AA3B2]">Kit Cooldown</td>
                {ranks.map((r) => (
                  <td key={r.id} className="py-3 px-3 font-mono tabular-nums">
                    {r.kitCooldown}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 font-medium text-[#9AA3B2]">Total Perks</td>
                {ranks.map((r) => (
                  <td key={r.id} className="py-3 px-3 font-mono tabular-nums">
                    {r.perks.length} Perks
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 font-medium text-[#9AA3B2]">Total Kit Items</td>
                {ranks.map((r) => (
                  <td key={r.id} className="py-3 px-3 font-mono tabular-nums">
                    {r.kitItems.length} Stacks/Gear
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 font-medium text-[#9AA3B2] align-top">
                  Key Perks
                </td>
                {ranks.map((r) => (
                  <td key={r.id} className="py-3 px-3 align-top space-y-1">
                    {r.perks.slice(0, 3).map((p, idx) => (
                      <div key={idx} className="leading-snug">
                        · {p}
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 font-medium text-[#9AA3B2] align-top">
                  Highlight Kit Gear
                </td>
                {ranks.map((r) => (
                  <td key={r.id} className="py-3 px-3 align-top space-y-1">
                    {r.kitItems.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="leading-snug">
                        · {item}
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 px-3" />
                {ranks.map((r) => (
                  <td key={r.id} className="py-4 px-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectRank(r);
                      }}
                      className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
                    >
                      Buy ₹{r.priceInr}
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
