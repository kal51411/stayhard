import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Flame,
  HeartHandshake,
  LifeBuoy,
  RefreshCw,
  Shield,
  Trophy,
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

interface DashboardViewProps {
  state: RecoveryState;
  metrics: StreakMetrics;
  onNavigate: (tab: NavTab) => void;
  onToggleChallenge: (challengeId: string) => void;
  onQuickMarkCleanToday: () => void;
  onOpenRelapseModal: () => void;
}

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
  const triggerStats = getTriggerBreakdown(state.urges).slice(0, 3);

  const defaultQuote = getDailyMotivation(todayKey);
  const [quoteIdx, setQuoteIdx] = useState<number>(() =>
    MOTIVATION_QUOTES.findIndex((q) => q.quote === defaultQuote.quote)
  );
  const activeQuote = MOTIVATION_QUOTES[quoteIdx >= 0 ? quoteIdx : 0];

  const cycleQuote = () => {
    setQuoteIdx((prev) => (prev + 1) % MOTIVATION_QUOTES.length);
  };

  const todayCheckedIn = Boolean(todayLog);
  const challengeCompletionPct =
    activeChallenges.length > 0
      ? Math.round((completedTodayIds.length / activeChallenges.length) * 100)
      : 0;

  return (
    <div className="view-enter space-y-8">
      {/* Hero Streak & Primary Action Section */}
      <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Today · {formatShortDate(todayKey)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {todayCheckedIn
                  ? todayLog.status === 'relapse'
                    ? 'Compassionate reset logged'
                    : 'Checked in for today'
                  : 'Daily check-in pending'}
              </span>
            </div>

            <div className="flex items-baseline gap-4">
              <span
                data-testid="current-streak-value"
                className="font-display text-5xl lg:text-6xl font-bold tracking-tight text-white tabular-nums"
              >
                {metrics.currentStreak}
              </span>
              <div>
                <p className="font-display text-lg font-semibold text-emerald-400">
                  {metrics.currentStreak === 1 ? 'Day Clean' : 'Days Clean'}
                </p>
                <p className="text-sm text-slate-400">
                  Longest streak:{' '}
                  <span className="font-mono tabular-nums text-slate-200">
                    {metrics.longestStreak}{' '}
                    {metrics.longestStreak === 1 ? 'day' : 'days'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
            {!todayCheckedIn ? (
              <button
                type="button"
                onClick={onQuickMarkCleanToday}
                className="col-span-2 sm:col-span-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {metrics.totalLoggedDays === 0
                    ? 'Start Day 1 Clean'
                    : 'Mark Today Clean'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="col-span-2 sm:col-span-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.11] text-white text-sm font-medium flex items-center justify-center gap-2 border border-white/[0.08] transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Update Today&apos;s Check-In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('sos')}
              className="min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/35 text-violet-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <LifeBuoy className="w-4 h-4 text-violet-300 shrink-0" />
              <span>5-Min Urge SOS</span>
            </button>

            <button
              type="button"
              onClick={onOpenRelapseModal}
              className="min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#161A22] hover:bg-white/[0.06] border border-white/[0.08] text-slate-300 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <HeartHandshake className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Reset Gently</span>
            </button>
          </div>
        </div>

        {/* 14-Day Momentum Strip */}
        <div className="mt-7 pt-6 border-t border-white/[0.07]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">
              14-Day Momentum
            </span>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 whitespace-nowrap"
            >
              <span>Full Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
            {past14Keys.map((dk) => {
              const log = state.dayLogs[dk];
              const isToday = dk === todayKey;
              let cellColor = 'bg-[#161A22] border-white/[0.06] text-slate-500';
              let statusLabel = 'Not logged';

              if (log?.status === 'clean') {
                cellColor = 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300';
                statusLabel = 'Clean day';
              } else if (log?.status === 'resisted') {
                cellColor = 'bg-violet-500/20 border-violet-500/40 text-violet-200';
                statusLabel = 'Urge resisted';
              } else if (log?.status === 'relapse') {
                cellColor = 'bg-amber-500/15 border-amber-500/35 text-amber-300';
                statusLabel = 'Reset day';
              }

              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  title={`${formatShortDate(dk)}: ${statusLabel}`}
                  className={`min-h-[48px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors ${cellColor} ${
                    isToday ? 'ring-1 ring-white/40' : ''
                  }`}
                >
                  <span className="text-[10px] leading-none opacity-75">
                    {formatWeekdayShort(dk).slice(0, 2)}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {dk.slice(8)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Current Streak</span>
            <Flame className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {metrics.currentStreak}{' '}
            {metrics.currentStreak === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-slate-400 mt-1">Consecutive clean days</p>
        </div>

        <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Longest Streak</span>
            <Trophy className="w-4 h-4 text-violet-400" />
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {metrics.longestStreak}{' '}
            {metrics.longestStreak === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-slate-400 mt-1">Personal best record</p>
        </div>

        <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Progress</span>
            <Shield className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {metrics.cleanRatePercent}%
          </p>
          <p className="text-xs text-slate-400 mt-1 tabular-nums">
            {metrics.totalCleanDays} of {metrics.totalLoggedDays} days clean
          </p>
        </div>

        <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Urges Overcome</span>
            <LifeBuoy className="w-4 h-4 text-violet-400" />
          </div>
          <p className="font-display text-2xl font-bold text-white tabular-nums">
            {metrics.totalResistedUrges}
          </p>
          <p className="text-xs text-slate-400 mt-1">Logged &amp; redirected</p>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Daily Challenges Checklist */}
        <section className="lg:col-span-7 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Today&apos;s Discipline Challenges
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                {completedTodayIds.length} of {activeChallenges.length} completed ·{' '}
                {challengeCompletionPct}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-[#161A22] border border-white/[0.08] whitespace-nowrap shrink-0"
            >
              Manage All
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {activeChallenges.map((ch) => {
              const done = completedTodayIds.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onToggleChallenge(ch.id)}
                  className="w-full min-h-[56px] py-3 flex items-center justify-between gap-4 text-left group transition-colors hover:bg-white/[0.02] px-2 -mx-2 rounded-lg"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-600 group-hover:text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          done ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {ch.category} · {ch.targetDetail}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      done ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {done ? 'Done' : 'Mark'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Daily Motivation + Active Recovery Plan + Top Triggers */}
        <div className="lg:col-span-5 space-y-6">
          {/* Daily Motivation */}
          <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="font-display text-sm font-semibold text-slate-200">
                Daily Grounding Thought
              </h2>
              <button
                type="button"
                onClick={cycleQuote}
                aria-label="Next motivation quote"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <blockquote className="text-sm text-slate-200 leading-relaxed">
              &ldquo;{activeQuote.quote}&rdquo;
            </blockquote>
            <p className="text-xs text-slate-500 mt-2.5">— {activeQuote.author}</p>
          </section>

          {/* Active Recovery Plan */}
          {state.activeRecoveryPlan && (
            <section className="rounded-2xl bg-[#11141A] border border-violet-500/25 p-6">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h2 className="font-display text-sm font-semibold text-violet-200">
                  Active 24-Hour Boundary Plan
                </h2>
                <button
                  type="button"
                  onClick={onOpenRelapseModal}
                  className="text-xs text-violet-300 hover:text-violet-200 whitespace-nowrap"
                >
                  Update
                </button>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {state.activeRecoveryPlan.plan}
              </p>
              <p className="text-xs text-slate-400 mt-2.5">
                Watchlist triggers: {state.activeRecoveryPlan.focusTriggers.join(' · ')}
              </p>
            </section>
          )}

          {/* Top Trigger Snapshot */}
          <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-sm font-semibold text-white">
                Top Observed Triggers
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="text-xs font-medium text-violet-300 hover:text-violet-200 whitespace-nowrap"
              >
                Log Trigger
              </button>
            </div>
            {triggerStats.length === 0 ? (
              <p className="text-xs text-slate-400">
                No triggers logged yet. Logging triggers reveals high-risk patterns.
              </p>
            ) : (
              <div className="space-y-3">
                {triggerStats.map((item) => (
                  <div
                    key={item.trigger}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-200 font-medium">{item.trigger}</span>
                    <span className="text-slate-400 font-mono tabular-nums">
                      {item.count}x · avg {item.avgIntensity}/10
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
