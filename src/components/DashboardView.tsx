import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Dumbbell,
  LifeBuoy,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  Wind,
} from 'lucide-react';
import type { NavTab, RecoveryState, StreakMetrics } from '../types/recovery';
import {
  MOTIVATION_QUOTES,
  formatShortDate,
  formatWeekdayShort,
  getDailyMotivation,
  getPastDateKeys,
  getTriggerBreakdown,
  toLocalDateKey,
} from '../utils/recoveryEngine';
import {
  computeWarriorRank,
  type FocusLockStats,
} from '../utils/milestones';
import { SOS_HORIZON_IMAGE, getChallengeVisual } from '../utils/visualAssets';

interface DashboardViewProps {
  state: RecoveryState;
  metrics: StreakMetrics;
  proofSnapsCount: number;
  focusStats: FocusLockStats;
  onNavigate: (tab: NavTab) => void;
  onToggleChallenge: (challengeId: string) => void;
  onOpenMovementStudio: () => void;
  onOpenBreathingStudio: () => void;
  onOpenGitaReader: () => void;
  onOpenFocusLock: () => void;
  onOpenMilestones: () => void;
  onQuickMarkCleanToday: () => void;
  onOpenRelapseModal: () => void;
}

const STUDIO_META: Record<
  string,
  {
    badge: string;
    subtitleOverride: string;
    titleOverride?: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  'ch-exercise': {
    badge: '20m Studio',
    subtitleOverride: 'Animated workout & walk',
    icon: Dumbbell,
  },
  'ch-meditation': {
    badge: '3D Nature',
    subtitleOverride: '3D lotus + nature sounds',
    icon: Wind,
  },
  'ch-reading': {
    badge: 'Full Book',
    titleOverride: 'Bhagavad Gita · 15 Verses',
    subtitleOverride: 'All 18 chapters · EN & HI',
    icon: BookOpen,
  },
  'ch-deepwork': {
    badge: 'Focus Lock',
    subtitleOverride: 'Block reels & lock focus',
    icon: Shield,
  },
};

const QUICK_TOOL_RINGS: Array<{
  id: string;
  label: string;
  target: NavTab;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 't-sos', label: 'Urge SOS', target: 'sos', icon: LifeBuoy },
  { id: 't-camera', label: 'Camera', target: 'camera', icon: Camera },
  { id: 't-coach', label: 'AI Coach', target: 'coach', icon: Sparkles },
  { id: 't-journal', label: 'Journal', target: 'journal', icon: BookOpen },
  { id: 't-stats', label: 'Insights', target: 'analytics', icon: BarChart3 },
];

export function DashboardView({
  state,
  metrics,
  proofSnapsCount,
  focusStats,
  onNavigate,
  onToggleChallenge,
  onOpenMovementStudio,
  onOpenBreathingStudio,
  onOpenGitaReader,
  onOpenFocusLock,
  onOpenMilestones,
  onQuickMarkCleanToday,
  onOpenRelapseModal,
}: DashboardViewProps) {
  const rankInfo = computeWarriorRank(metrics.currentStreak);
  const todayKey = toLocalDateKey();
  const todayLog = state.dayLogs[todayKey];
  const activeChallenges = state.challenges.filter((c) => c.active);
  const completedTodayIds = todayLog?.completedChallengeIds ?? [];
  const past14Keys = getPastDateKeys(14, todayKey);
  const past7Keys = past14Keys.slice(-7);
  const triggerStats = getTriggerBreakdown(state.urges).slice(0, 3);

  const defaultQuote = getDailyMotivation(todayKey);
  const [quoteIdx, setQuoteIdx] = useState<number>(() =>
    MOTIVATION_QUOTES.findIndex((q) => q.quote === defaultQuote.quote)
  );
  const activeQuote = MOTIVATION_QUOTES[quoteIdx >= 0 ? quoteIdx : 0];
  const [showAllHabits, setShowAllHabits] = useState(false);

  const cycleQuote = () => {
    setQuoteIdx((prev) => (prev + 1) % MOTIVATION_QUOTES.length);
  };

  const todayCheckedIn = Boolean(todayLog);
  const displayedChallenges = showAllHabits
    ? activeChallenges
    : activeChallenges.slice(0, 4);

  const formattedFullDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const handleOpenStudioForChallenge = (challengeId: string) => {
    if (challengeId === 'ch-exercise') {
      onOpenMovementStudio();
      return;
    }
    if (challengeId === 'ch-meditation') {
      onOpenBreathingStudio();
      return;
    }
    if (challengeId === 'ch-reading') {
      onOpenGitaReader();
      return;
    }
    if (challengeId === 'ch-deepwork') {
      onOpenFocusLock();
      return;
    }
    onToggleChallenge(challengeId);
  };

  return (
    <div className="view-enter space-y-5">
      {/* CARD 1: Iris Violet (#776BBC) — Streak Hero & Interactive Studio Habit Tiles */}
      <motion.section
        initial={{ opacity: 0.92, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="rounded-[28px] bg-[#776BBC] text-white p-4 space-y-4"
      >
        {/* Welcome / Streak Hero Band (Tapping streak opens Warrior Ranks & Share Card) */}
        <button
          type="button"
          onClick={onOpenMilestones}
          className="w-full rounded-[22px] bg-white/20 hover:bg-white/25 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-display text-2xl font-semibold italic tracking-tight text-white">
                Stayhard
              </p>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/35 text-white">
                {rankInfo.current.title}
              </span>
            </div>
            <p className="text-xs text-white/90 mt-0.5 leading-snug">
              {todayCheckedIn
                ? todayLog.status === 'relapse'
                  ? 'Compassionate reset saved · Keep moving'
                  : 'Checked in today · Protecting your goal'
                : 'Zero pressure · One clean choice today'}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span
              data-testid="current-streak-value"
              className="font-display text-4xl font-bold tabular-nums leading-none text-white"
            >
              {metrics.currentStreak}
            </span>
            <p className="text-[11px] font-medium text-white/90 mt-1">
              {metrics.currentStreak === 1 ? 'Day Clean' : 'Days Clean'} ›
            </p>
          </div>
        </button>

        {/* Black Date Capsule Strip */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            aria-label="Open daily calendar tracker"
            className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center hover:bg-neutral-900 transition-colors shrink-0"
          >
            <Calendar className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="flex-1 min-w-0 min-h-[44px] px-3 rounded-full bg-black text-white text-xs font-medium flex items-center justify-center hover:bg-neutral-900 transition-colors"
          >
            <span className="truncate">{formattedFullDate}</span>
          </button>

          {!todayCheckedIn ? (
            <button
              type="button"
              onClick={onQuickMarkCleanToday}
              className="min-h-[44px] px-3.5 rounded-full bg-white text-black hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {metrics.totalLoggedDays === 0 ? 'Start Day 1' : 'Mark Clean'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              aria-label="Update today's check-in"
              className="min-h-[44px] px-3.5 rounded-full bg-white text-black hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>Update</span>
            </button>
          )}
        </div>

        {/* "My Plan" Interactive Photo-Backed 2-Column Mobile Habit Tiles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                My Plan
              </h2>
              <p className="text-[11px] text-white/85 tabular-nums">
                {completedTodayIds.length} of {activeChallenges.length} done ·{' '}
                {proofSnapsCount} snaps
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('camera')}
                className="min-h-[34px] px-3 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>Snap</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAllHabits((v) => !v)}
                className="min-h-[34px] px-3 rounded-full bg-black text-white text-xs font-medium hover:bg-neutral-900 transition-colors whitespace-nowrap"
              >
                {showAllHabits ? 'Less' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                aria-label="Customize daily habits"
                className="w-8 h-8 rounded-full border border-white/40 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {displayedChallenges.map((ch) => {
              const done = completedTodayIds.includes(ch.id);
              const imgSrc = getChallengeVisual(ch);
              const studio = STUDIO_META[ch.id];
              const StudioIcon = studio?.icon;
              const displayTitle = studio?.titleOverride ?? ch.title;
              const displaySubtitle = studio
                ? studio.subtitleOverride
                : `${ch.category} · ${ch.targetDetail}`;

              return (
                <motion.div
                  key={ch.id}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={`group relative aspect-[5/4] rounded-[20px] overflow-hidden text-left ${
                    done ? 'ring-2 ring-black shadow-lg' : 'ring-1 ring-white/25'
                  }`}
                >
                  <img
                    src={imgSrc}
                    alt={displayTitle}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-white/95 via-white/75 to-black/20"
                  />

                  {/* Primary card touch target opens interactive studio (or toggles non-studio habits) */}
                  <button
                    type="button"
                    onClick={() => handleOpenStudioForChallenge(ch.id)}
                    aria-label={
                      studio
                        ? `Open ${displayTitle} (${studio.badge})`
                        : `Toggle ${displayTitle}`
                    }
                    className="relative z-10 w-full h-full p-3 pb-10 flex flex-col justify-between text-left"
                  >
                    <div className="space-y-1">
                      {studio && StudioIcon && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/85 text-white text-[9px] font-semibold tracking-wide">
                          <StudioIcon className="w-2.5 h-2.5" />
                          <span>{studio.badge}</span>
                        </span>
                      )}
                      <p className="font-display text-sm font-semibold text-neutral-950 leading-tight line-clamp-2">
                        {displayTitle}
                      </p>
                      <p className="text-[11px] font-medium text-neutral-700 line-clamp-1">
                        {displaySubtitle}
                      </p>
                    </div>
                  </button>

                  {/* Independent 1-tap toggle pill (sibling button — valid HTML) */}
                  <div className="absolute bottom-2.5 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
                    <button
                      type="button"
                      onClick={() => onToggleChallenge(ch.id)}
                      aria-pressed={done}
                      aria-label={`Mark ${displayTitle} ${done ? 'incomplete' : 'done'}`}
                      className={`pointer-events-auto text-[10px] font-semibold px-2.5 py-1 rounded-full transition-colors ${
                        done
                          ? 'bg-black text-white'
                          : 'bg-white/95 text-neutral-900 hover:bg-white'
                      }`}
                    >
                      {done ? 'Done ✓' : studio ? 'Mark done' : 'Tap to log'}
                    </button>

                    {studio && (
                      <button
                        type="button"
                        onClick={() => handleOpenStudioForChallenge(ch.id)}
                        aria-label={`Launch ${displayTitle}`}
                        className="pointer-events-auto text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#776BBC] text-white shadow-sm hover:bg-[#6457AD] transition-colors"
                      >
                        Open
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Frosted 4-Day Quick Strip + Clean Rate Ring */}
        <div className="rounded-[22px] bg-white/20 p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {past7Keys.slice(-4).map((dk) => {
              const log = state.dayLogs[dk];
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  title={formatShortDate(dk)}
                  className={`w-9 h-11 rounded-xl flex flex-col items-center justify-center text-[10px] font-mono tabular-nums transition-colors ${
                    log?.status === 'clean' || log?.status === 'resisted'
                      ? 'bg-white text-black font-bold'
                      : log?.status === 'relapse'
                        ? 'bg-black text-[#EE8408] font-bold'
                        : 'bg-white/25 text-white'
                  }`}
                >
                  <span>{formatWeekdayShort(dk).slice(0, 2)}</span>
                  <span>{dk.slice(8)}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              aria-label="Open full daily check-in"
              className="w-11 h-11 rounded-xl bg-white/85 hover:bg-white text-[#776BBC] flex items-center justify-center transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="w-14 h-14 rounded-full bg-white/25 flex flex-col items-center justify-center text-center shrink-0">
            <span className="font-display text-xs font-bold tabular-nums text-white leading-none">
              {metrics.cleanRatePercent}%
            </span>
            <span className="text-[10px] text-white/90 mt-0.5 tabular-nums">
              {metrics.totalCleanDays}/{metrics.totalLoggedDays}d
            </span>
          </div>
        </div>
      </motion.section>

      {/* CARD 2: AI Coach Quick Banner */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={() => onNavigate('coach')}
        className="w-full rounded-[26px] bg-[#191724] hover:bg-[#211E30] border border-[#776BBC]/40 p-4 flex items-center justify-between gap-3 text-left transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-[#776BBC] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate">
              AI Coach Personal Insights
            </p>
            <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
              Tracks your {metrics.totalLoggedDays} days, {state.urges.length} urges &amp; snaps
            </p>
          </div>
        </div>
        <span className="min-h-[34px] px-3 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1 shrink-0">
          <span>Ask</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </motion.button>

      {/* CARD 3: Tangerine Amber (#EE8408) — Quick Discipline, Metrics & Emergency CTA */}
      <motion.section
        initial={{ opacity: 0.94, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-[28px] bg-[#EE8408] text-neutral-950 p-4 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Daily Discipline
            </h2>
            <p className="text-xs font-medium text-neutral-900/80 mt-0.5">
              Best streak:{' '}
              <span className="font-mono tabular-nums font-bold">
                {metrics.longestStreak}{' '}
                {metrics.longestStreak === 1 ? 'day' : 'days'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRelapseModal}
            className="min-h-[36px] px-3.5 rounded-full bg-black text-white text-xs font-medium hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0"
          >
            Reset Gently
          </button>
        </div>

        {/* Circular Quick-Action Icons */}
        <div className="grid grid-cols-5 gap-1.5">
          {QUICK_TOOL_RINGS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.target)}
                className="flex flex-col items-center gap-1.5 group"
              >
                <span className="w-11 h-11 rounded-full bg-white text-neutral-950 shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold text-neutral-950 whitespace-nowrap">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Power Modules Row: Dopamine Focus Lock + Shareable Rank Card */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenFocusLock}
            className="rounded-[18px] bg-black text-white hover:bg-neutral-900 p-3 text-left flex items-center gap-2.5 transition-transform active:scale-[0.98]"
          >
            <span className="w-9 h-9 rounded-xl bg-emerald-500 text-black flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold leading-tight truncate">
                Focus Lock
              </p>
              <p className="text-[10px] text-slate-300 font-mono tabular-nums mt-0.5 truncate">
                {focusStats.totalMinutes}m saved
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenMilestones}
            className="rounded-[18px] bg-white text-neutral-950 hover:bg-slate-100 p-3 text-left flex items-center gap-2.5 transition-transform active:scale-[0.98]"
          >
            <span className="w-9 h-9 rounded-xl bg-[#776BBC] text-white flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold leading-tight truncate">
                Ranks &amp; Share
              </p>
              <p className="text-[10px] text-neutral-700 mt-0.5 truncate">
                {rankInfo.current.title}
              </p>
            </div>
          </button>
        </div>

        {/* Recovery Pulse 3-Card Row */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-sm font-bold text-neutral-950">
                Recovery Pulse
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="px-2.5 py-0.5 rounded-full bg-black text-white text-[11px] font-medium"
              >
                log urge
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              aria-label="Open Progress Analytics"
              className="w-8 h-8 rounded-full bg-white text-black hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="rounded-[18px] bg-white/30 hover:bg-white/40 p-3 text-left transition-colors flex flex-col justify-between min-h-[108px]"
            >
              <span className="w-7 h-7 rounded-full bg-white text-neutral-950 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                {metrics.currentStreak}
              </span>
              <div>
                <p className="font-display text-xs font-bold text-neutral-950 leading-tight">
                  Streak
                </p>
                <p className="text-[10px] text-neutral-900/80 font-mono tabular-nums mt-0.5">
                  {metrics.currentStreak}d run
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="rounded-[18px] bg-white/30 hover:bg-white/40 p-3 text-left transition-colors flex flex-col justify-between min-h-[108px]"
            >
              <span className="w-7 h-7 rounded-full bg-white text-neutral-950 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                {metrics.totalResistedUrges}
              </span>
              <div>
                <p className="font-display text-xs font-bold text-neutral-950 leading-tight">
                  Overcome
                </p>
                <p className="text-[10px] text-neutral-900/80 mt-0.5">
                  Urges beat
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="rounded-[18px] bg-white/30 hover:bg-white/40 p-3 text-left transition-colors flex flex-col justify-between min-h-[108px]"
            >
              <span className="w-7 h-7 rounded-full bg-white text-neutral-950 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                {state.journalEntries.length}
              </span>
              <div>
                <p className="font-display text-xs font-bold text-neutral-950 leading-tight">
                  Notes
                </p>
                <p className="text-[10px] text-neutral-900/80 mt-0.5 truncate">
                  {triggerStats.length > 0
                    ? triggerStats[0].trigger
                    : 'Reflections'}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Grounding Thought Card */}
        <div className="rounded-[20px] bg-white/28 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-neutral-950">
              Daily Grounding Thought
            </span>
            <button
              type="button"
              onClick={cycleQuote}
              aria-label="Next motivation quote"
              className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center hover:bg-neutral-900 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <blockquote className="text-xs font-medium text-neutral-950 leading-relaxed">
            &ldquo;{activeQuote.quote}&rdquo;
          </blockquote>
          {state.activeRecoveryPlan ? (
            <p className="text-[11px] font-medium text-neutral-900 pt-1 border-t border-black/10">
              24h Boundary: {state.activeRecoveryPlan.plan}
            </p>
          ) : (
            <p className="text-[11px] text-neutral-900/80">
              — {activeQuote.author}
            </p>
          )}
        </div>

        {/* Panoramic SOS CTA Card */}
        <div className="relative rounded-[22px] overflow-hidden min-h-[108px] flex items-center justify-between p-4 gap-3">
          <img
            src={SOS_HORIZON_IMAGE}
            alt="Calm mountain horizon at sunset"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/40 to-black/10"
          />
          <div className="relative z-10 max-w-[65%]">
            <h3 className="font-display text-sm font-bold text-neutral-950 leading-tight">
              Pause 5 mins when an urge hits
            </h3>
            <p className="text-[11px] font-medium text-neutral-800 mt-0.5">
              Breathing &amp; grounding
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sos')}
            className="relative z-10 min-h-[42px] px-4 rounded-full bg-white hover:bg-slate-100 text-black text-xs font-bold shadow-md transition-transform active:scale-95 whitespace-nowrap shrink-0"
          >
            Let&apos;s go!
          </button>
        </div>
      </motion.section>
    </div>
  );
}
