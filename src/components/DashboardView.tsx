import React, { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Flame,
  HeartHandshake,
  LifeBuoy,
  Plus,
  RefreshCw,
  Settings,
  Shield,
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
import { SOS_HORIZON_IMAGE, getChallengeVisual } from '../utils/visualAssets';

interface DashboardViewProps {
  state: RecoveryState;
  metrics: StreakMetrics;
  onNavigate: (tab: NavTab) => void;
  onToggleChallenge: (challengeId: string) => void;
  onQuickMarkCleanToday: () => void;
  onOpenRelapseModal: () => void;
}

const QUICK_TOOL_RINGS: Array<{
  id: string;
  label: string;
  target: NavTab | 'reset';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 't-sos', label: 'Urge SOS', target: 'sos', icon: LifeBuoy },
  { id: 't-breathe', label: 'Breathe', target: 'sos', icon: Wind },
  { id: 't-trigger', label: 'Triggers', target: 'journal', icon: Flame },
  { id: 't-plan', label: '24h Plan', target: 'reset', icon: HeartHandshake },
  { id: 't-stats', label: 'Progress', target: 'analytics', icon: Shield },
];

export function DashboardView({
  state,
  metrics,
  onNavigate,
  onToggleChallenge,
  onQuickMarkCleanToday,
  onOpenRelapseModal,
}: DashboardViewProps) {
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
    : activeChallenges.slice(0, 6);

  const formattedFullDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="view-enter space-y-6">
      {/* Dual-Canvas Bento Grid matching Purrweb Iris Violet + Tangerine Amber Concept */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* LEFT PANEL: Iris Violet (#776BBC) — "My Tracker" & Visual Habit Tiles */}
        <section className="xl:col-span-6 rounded-[32px] bg-[#776BBC] text-white p-5 sm:p-6 flex flex-col justify-between gap-5">
          {/* Welcome / Streak Hero Band */}
          <div className="space-y-4">
            <div className="rounded-[24px] bg-white/20 px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold italic tracking-tight text-white">
                  Stayhard
                </p>
                <p className="text-xs text-white/90 mt-0.5">
                  {todayCheckedIn
                    ? todayLog.status === 'relapse'
                      ? 'Compassionate reset saved · Keep moving forward'
                      : 'Checked in today · Heading towards your goal'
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
                <p className="text-xs font-medium text-white/90 mt-1">
                  {metrics.currentStreak === 1 ? 'Day Clean' : 'Days Clean'}
                </p>
              </div>
            </div>

            {/* Black Date Capsule Strip (Dribbble signature control row) */}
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
                className="flex-1 min-w-0 min-h-[44px] px-3 sm:px-4 rounded-full bg-black text-white text-xs sm:text-sm font-medium flex items-center justify-center hover:bg-neutral-900 transition-colors"
              >
                <span className="truncate">{formattedFullDate}</span>
              </button>

              {!todayCheckedIn ? (
                <button
                  type="button"
                  onClick={onQuickMarkCleanToday}
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-full bg-white text-black hover:bg-slate-100 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {metrics.totalLoggedDays === 0
                      ? 'Start Day 1 Clean'
                      : 'Mark Clean'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  aria-label="Update today's check-in"
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-full bg-white text-black hover:bg-slate-100 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Update Today</span>
                </button>
              )}
            </div>
          </div>

          {/* "My Plan" 3-Column Photo-Backed Habit Tile Grid */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  My Plan
                </h2>
                <p className="text-xs text-white/85 tabular-nums">
                  {completedTodayIds.length} of {activeChallenges.length} completed today
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAllHabits((v) => !v)}
                  className="min-h-[36px] px-4 rounded-full bg-black text-white text-xs font-medium hover:bg-neutral-900 transition-colors whitespace-nowrap"
                >
                  {showAllHabits ? 'Show less' : 'Open all'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  aria-label="Customize daily habits"
                  className="w-9 h-9 rounded-full border border-white/40 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {displayedChallenges.map((ch) => {
                const done = completedTodayIds.includes(ch.id);
                const imgSrc = getChallengeVisual(ch);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onToggleChallenge(ch.id)}
                    aria-pressed={done}
                    className={`group relative aspect-square rounded-[22px] overflow-hidden text-left transition-transform active:scale-[0.98] ${
                      done ? 'ring-2 ring-black shadow-lg' : 'ring-1 ring-white/25'
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={ch.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {/* Light airy top wash matching Dribbble photo tile readability */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-b from-white/95 via-white/70 to-black/15"
                    />

                    <div className="relative z-10 h-full p-3.5 flex flex-col justify-between">
                      <div>
                        <p className="font-display text-sm font-semibold text-neutral-950 leading-tight line-clamp-2">
                          {ch.title}
                        </p>
                        <p className="text-[11px] font-medium text-neutral-700 mt-1 line-clamp-1">
                          {ch.category} · {ch.targetDetail}
                        </p>
                      </div>

                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                            done
                              ? 'bg-black text-white'
                              : 'bg-white/90 text-neutral-900'
                          }`}
                        >
                          {done ? 'Done' : 'Tap to log'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Frosted Progress & Quick Check-In Card (mirrors Nutrition card) */}
          <div className="rounded-[24px] bg-white/20 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1.5">
                {past7Keys.slice(-4).map((dk) => {
                  const log = state.dayLogs[dk];
                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => onNavigate('tracker')}
                      title={formatShortDate(dk)}
                      className={`w-10 h-12 rounded-2xl flex flex-col items-center justify-center text-[10px] font-mono tabular-nums transition-colors ${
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
                  className="w-12 h-12 rounded-2xl bg-white/85 hover:bg-white text-[#776BBC] flex items-center justify-center transition-colors shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="w-16 h-16 rounded-full bg-white/25 flex flex-col items-center justify-center text-center shrink-0">
              <span className="font-display text-sm font-bold tabular-nums text-white leading-none">
                {metrics.cleanRatePercent}%
              </span>
              <span className="text-[10px] text-white/90 mt-0.5 tabular-nums">
                {metrics.totalCleanDays}/{metrics.totalLoggedDays}d
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Tangerine Amber (#EE8408) — Quick Recovery & Urge Defense */}
        <section className="xl:col-span-6 rounded-[32px] bg-[#EE8408] text-neutral-950 p-5 sm:p-6 flex flex-col justify-between gap-5">
          {/* Header + Circular Action Shortcuts */}
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-neutral-950">
                  Daily Discipline
                </h2>
                <p className="text-xs font-medium text-neutral-900/80 mt-0.5">
                  Private local tools · Best streak:{' '}
                  <span className="font-mono tabular-nums font-bold">
                    {metrics.longestStreak}{' '}
                    {metrics.longestStreak === 1 ? 'day' : 'days'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenRelapseModal}
                className="min-h-[38px] px-4 rounded-full bg-black text-white text-xs font-medium hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0"
              >
                Reset Gently
              </button>
            </div>

            {/* Circular Quick-Action Icons */}
            <div className="grid grid-cols-5 gap-2">
              {QUICK_TOOL_RINGS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() =>
                      tool.target === 'reset'
                        ? onOpenRelapseModal()
                        : onNavigate(tool.target)
                    }
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <span className="w-12 h-12 rounded-full bg-white text-neutral-950 border-2 border-white shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold text-neutral-950 whitespace-nowrap">
                      {tool.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Card Row: Private Metrics & Trigger Shortcuts (mirrors "Add habits" 3-card row) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-bold text-neutral-950">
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
                className="w-9 h-9 rounded-full bg-white text-black hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="rounded-[22px] bg-white/30 hover:bg-white/40 p-3.5 text-left transition-colors flex flex-col justify-between min-h-[124px]"
              >
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white text-neutral-950 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                    {metrics.currentStreak}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/80 text-black flex items-center justify-center">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="font-display text-xs font-bold text-neutral-950">
                    Current Streak
                  </p>
                  <p className="text-[11px] text-neutral-900/80 font-mono tabular-nums mt-0.5">
                    {metrics.currentStreak}{' '}
                    {metrics.currentStreak === 1 ? 'day' : 'days'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="rounded-[22px] bg-white/30 hover:bg-white/40 p-3.5 text-left transition-colors flex flex-col justify-between min-h-[124px]"
              >
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white text-neutral-950 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                    {metrics.totalResistedUrges}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/80 text-black flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="font-display text-xs font-bold text-neutral-950">
                    Urges Overcome
                  </p>
                  <p className="text-[11px] text-neutral-900/80 mt-0.5">
                    Logged &amp; redirected
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="rounded-[22px] bg-white/30 hover:bg-white/40 p-3.5 text-left transition-colors flex flex-col justify-between min-h-[124px]"
              >
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white text-neutral-950 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                    {state.journalEntries.length}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/80 text-black flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="font-display text-xs font-bold text-neutral-950">
                    Journal Notes
                  </p>
                  <p className="text-[11px] text-neutral-900/80 mt-0.5">
                    {triggerStats.length > 0
                      ? `Top: ${triggerStats[0].trigger}`
                      : 'Private reflections'}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Grounding Thought + Top Triggers Card */}
          <div className="rounded-[22px] bg-white/28 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-neutral-950">
                Daily Grounding Thought
              </span>
              <button
                type="button"
                onClick={cycleQuote}
                aria-label="Next motivation quote"
                className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center hover:bg-neutral-900 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            <blockquote className="text-sm font-medium text-neutral-950 leading-snug">
              &ldquo;{activeQuote.quote}&rdquo;
            </blockquote>
            {state.activeRecoveryPlan ? (
              <p className="text-xs font-medium text-neutral-900 pt-1 border-t border-black/10">
                24h Boundary: {state.activeRecoveryPlan.plan}
              </p>
            ) : (
              <p className="text-xs text-neutral-900/80">
                — {activeQuote.author}
              </p>
            )}
          </div>

          {/* Bottom Sunset Panoramic CTA Card (mirrors "Organize a challenge... Let's go!") */}
          <div className="relative rounded-[24px] overflow-hidden min-h-[126px] flex items-center justify-between p-5 gap-4">
            <img
              src={SOS_HORIZON_IMAGE}
              alt="Calm mountain horizon at sunset"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-white/75 via-white/35 to-black/10"
            />
            <div className="relative z-10 max-w-[65%]">
              <h3 className="font-display text-base sm:text-lg font-bold text-neutral-950 leading-tight">
                Pause for 5 minutes when an urge hits
              </h3>
              <p className="text-xs font-medium text-neutral-800 mt-1">
                Guided breathing &amp; grounding
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sos')}
              className="relative z-10 min-h-[44px] px-5 rounded-full bg-white hover:bg-slate-100 text-black text-xs sm:text-sm font-bold shadow-md transition-transform active:scale-95 whitespace-nowrap shrink-0"
            >
              Let&apos;s go!
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
