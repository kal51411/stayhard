import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Check, Download, Lock, Share2, Trophy, X } from 'lucide-react';
import type { RecoveryState, StreakMetrics } from '../types/recovery';
import {
  computeWarriorRank,
  getDisciplineBadges,
  type FocusLockStats,
} from '../utils/milestones';

interface StreakMilestonesModalProps {
  isOpen: boolean;
  state: RecoveryState;
  metrics: StreakMetrics;
  proofSnapsCount: number;
  focusStats: FocusLockStats;
  onClose: () => void;
}

export function StreakMilestonesModal({
  isOpen,
  state,
  metrics,
  proofSnapsCount,
  focusStats,
  onClose,
}: StreakMilestonesModalProps) {
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const rankInfo = useMemo(
    () => computeWarriorRank(metrics.currentStreak),
    [metrics.currentStreak]
  );

  const badges = useMemo(
    () => getDisciplineBadges(state, metrics, proofSnapsCount, focusStats),
    [state, metrics, proofSnapsCount, focusStats]
  );

  if (!isOpen) return null;

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const createMilestoneCardBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1120;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      // Rich dark-violet gradient background
      const grad = ctx.createLinearGradient(0, 0, 900, 1120);
      grad.addColorStop(0, '#141122');
      grad.addColorStop(0.55, '#292149');
      grad.addColorStop(1, '#111018');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 900, 1120);

      // Decorative accent border
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, 804, 1024);

      // Brand header
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText('STAYHARD', 96, 136);

      ctx.fillStyle = '#EE8408';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('DISCIPLINE MILESTONE', 96, 182);

      // Center hero streak number
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 240px sans-serif';
      ctx.fillText(`${metrics.currentStreak}`, 92, 470);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 42px sans-serif';
      ctx.fillText(
        metrics.currentStreak === 1 ? 'DAY CLEAN' : 'DAYS CLEAN',
        96,
        535
      );

      // Rank pill
      ctx.fillStyle = '#776BBC';
      ctx.fillRect(96, 600, 708, 120);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(`Rank: ${rankInfo.current.title}`, 128, 658);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '24px sans-serif';
      ctx.fillText(rankInfo.current.tagline, 128, 698);

      // Bottom stats strip
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(96, 770, 708, 160);

      ctx.fillStyle = '#EE8408';
      ctx.font = 'bold 44px monospace';
      ctx.fillText(`${metrics.longestStreak}d`, 132, 845);
      ctx.fillText(`${metrics.totalResistedUrges}`, 380, 845);
      ctx.fillText(`${unlockedCount}/${badges.length}`, 615, 845);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '24px sans-serif';
      ctx.fillText('Best Streak', 132, 890);
      ctx.fillText('Urges Beat', 380, 890);
      ctx.fillText('Badges', 615, 890);

      // Footer
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '22px monospace';
      ctx.fillText(
        `Saved privately from Stayhard · ${new Date().toLocaleDateString('en-US')}`,
        96,
        1010
      );

      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  };

  const handleShareOrDownload = async (forceDownload: boolean) => {
    setShareStatus(null);
    const blob = await createMilestoneCardBlob();
    if (!blob) {
      setShareStatus('Could not render card image on this device.');
      return;
    }

    const file = new File([blob], `stayhard-day-${metrics.currentStreak}.png`, {
      type: 'image/png',
    });

    if (
      !forceDownload &&
      typeof navigator !== 'undefined' &&
      'share' in navigator &&
      (!('canShare' in navigator) || navigator.canShare({ files: [file] }))
    ) {
      try {
        await navigator.share({
          title: `Stayhard · ${metrics.currentStreak} Days Clean`,
          text: `Rank: ${rankInfo.current.title} (${metrics.currentStreak} days clean on Stayhard).`,
          files: [file],
        });
        setShareStatus('Shared milestone card.');
        return;
      } catch {
        // User cancelled or share unsupported — fall through to download
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stayhard-day-${metrics.currentStreak}.png`;
    a.click();
    URL.revokeObjectURL(url);
    setShareStatus('Milestone PNG card saved to downloads.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stayhard Ranks & Share Card"
      className="fixed inset-0 z-50 bg-black/82 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 28, opacity: 0.88 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        className="w-full max-w-[460px] max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#14121E] border border-white/15 text-white p-4 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[#776BBC] text-white flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Discipline Ranks &amp; Badges
              </h2>
              <p className="text-[11px] text-slate-300">
                {unlockedCount} of {badges.length} badges earned
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ranks Modal"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shareable Card Preview */}
        <div className="rounded-[24px] bg-gradient-to-br from-[#292149] via-[#1C1730] to-[#12101B] border border-[#776BBC]/45 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-[#EE8408]">
              {rankInfo.current.title}
            </span>
            <span className="text-xs font-mono text-slate-300 tabular-nums">
              Best: {metrics.longestStreak}d
            </span>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-5xl font-bold tabular-nums text-white leading-none">
              {metrics.currentStreak}
            </span>
            <span className="text-sm font-semibold text-slate-200">
              {metrics.currentStreak === 1 ? 'Day Clean' : 'Days Clean'}
            </span>
          </div>

          <p className="text-xs text-slate-300">{rankInfo.current.tagline}</p>

          {rankInfo.next ? (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[11px] text-slate-300 font-mono tabular-nums">
                <span>Next: {rankInfo.next.title}</span>
                <span>{rankInfo.daysToNext}d left</span>
              </div>
              <div className="h-2 rounded-full bg-black/45 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#EE8408] transition-all duration-300"
                  style={{ width: `${rankInfo.progressPercent}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-xs font-semibold text-emerald-300">
              Maximum Sovereign Mind rank reached!
            </p>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleShareOrDownload(false)}
              className="min-h-[42px] px-3 rounded-xl bg-white hover:bg-slate-100 text-black text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Card</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareOrDownload(true)}
              className="min-h-[42px] px-3 rounded-xl bg-black/50 hover:bg-black/70 border border-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save PNG</span>
            </button>
          </div>

          {shareStatus && (
            <p className="text-[11px] text-emerald-300 font-medium">{shareStatus}</p>
          )}
        </div>

        {/* Earned & Upcoming Badges */}
        <div className="space-y-2.5">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#EE8408]" />
            <span>Milestone Badges</span>
          </h3>

          <div className="grid grid-cols-2 gap-2">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl p-3 border text-left space-y-1 ${
                  badge.unlocked
                    ? 'bg-[#1E1A2E] border-[#776BBC]/50 text-white'
                    : 'bg-[#12101A] border-white/[0.07] text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold truncate">{badge.title}</span>
                  {badge.unlocked ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] leading-snug">{badge.requirement}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
