import React, { useMemo, useState } from 'react';
import { BarChart3, Clock, Flame, History, Trophy } from 'lucide-react';
import type { RecoveryState, StreakMetrics } from '../types/recovery';
import {
  formatShortDate,
  getDailyTrendData,
  getStreakHistory,
  getTimeOfDayPatterns,
  getTriggerBreakdown,
  toLocalDateKey,
} from '../utils/recoveryEngine';

interface AnalyticsViewProps {
  state: RecoveryState;
  metrics: StreakMetrics;
}

export function AnalyticsView({ state, metrics }: AnalyticsViewProps) {
  const todayKey = toLocalDateKey();
  const [windowDays, setWindowDays] = useState<7 | 30>(7);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const trendData = useMemo(
    () => getDailyTrendData(state, windowDays, todayKey),
    [state, windowDays, todayKey]
  );

  const triggerBreakdown = useMemo(
    () => getTriggerBreakdown(state.urges),
    [state.urges]
  );

  const timePatterns = useMemo(
    () => getTimeOfDayPatterns(state.urges),
    [state.urges]
  );

  const streakHistory = useMemo(
    () => getStreakHistory(state, todayKey),
    [state, todayKey]
  );

  const chartWidth = 680;
  const chartHeight = 200;
  const padX = 20;
  const padY = 20;
  const usableW = chartWidth - padX * 2;
  const usableH = chartHeight - padY * 2;

  const maxUrges = Math.max(2, ...trendData.map((d) => d.urgeCount));
  const barSlotW = usableW / trendData.length;
  const barW = Math.max(6, Math.min(28, barSlotW * 0.56));

  const linePoints = trendData
    .map((pt, i) => {
      const x = padX + i * barSlotW + barSlotW / 2;
      const y = padY + usableH - pt.challengeRatio * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const activeHover = hoveredIdx !== null ? trendData[hoveredIdx] : null;

  return (
    <div className="view-enter space-y-6">
      {/* Top Summary Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[24px] bg-[#776BBC] text-white p-5">
          <span className="text-xs font-medium text-white/85">Clean Rate</span>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
            {metrics.cleanRatePercent}%
          </p>
          <p className="text-xs text-white/85 mt-1 tabular-nums">
            {metrics.totalCleanDays} clean days logged
          </p>
        </div>

        <div className="rounded-[24px] bg-[#EE8408] text-neutral-950 p-5">
          <span className="text-xs font-semibold text-neutral-950/80">
            Urge Resistance
          </span>
          <p className="font-display text-3xl font-bold text-neutral-950 tabular-nums mt-1">
            {state.urges.length > 0
              ? `${Math.round((metrics.totalResistedUrges / state.urges.length) * 100)}%`
              : '—'}
          </p>
          <p className="text-xs font-medium text-neutral-950/80 mt-1 tabular-nums">
            {metrics.totalResistedUrges} of {state.urges.length} urges overcome
          </p>
        </div>

        <div className="rounded-[24px] bg-[#191724] border border-white/[0.08] p-5">
          <span className="text-xs text-slate-400">Current Streak</span>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
            {metrics.currentStreak}d
          </p>
          <p className="text-xs text-slate-400 mt-1 tabular-nums">
            Best: {metrics.longestStreak}d
          </p>
        </div>

        <div className="rounded-[24px] bg-[#191724] border border-white/[0.08] p-5">
          <span className="text-xs text-slate-400">Reflections</span>
          <p className="font-display text-3xl font-bold text-white tabular-nums mt-1">
            {state.journalEntries.length}
          </p>
          <p className="text-xs text-slate-400 mt-1">Private journal entries</p>
        </div>
      </section>

      {/* Weekly / Monthly Recovery & Challenge Chart */}
      <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#A297E8]" />
              <h2 className="font-display text-base font-semibold text-white">
                Clean Days, Urges &amp; Habit Consistency
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Bars show daily status &amp; urges; line tracks challenge completion ratio
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#111018] border border-white/[0.08] self-start">
            <button
              type="button"
              onClick={() => setWindowDays(7)}
              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                windowDays === 7
                  ? 'bg-[#776BBC] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Weekly (7D)
            </button>
            <button
              type="button"
              onClick={() => setWindowDays(30)}
              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                windowDays === 30
                  ? 'bg-[#776BBC] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Monthly (30D)
            </button>
          </div>
        </div>

        {/* Legend & Hover Readout */}
        <div className="min-h-[28px] mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-4 text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#776BBC]" />
              Clean Day
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#EE8408]" />
              Urges Logged
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-white" />
              Habit Consistency
            </span>
          </div>

          {activeHover && (
            <div className="font-mono tabular-nums text-white">
              {activeHover.label}:{' '}
              {activeHover.cleanScore === 1
                ? 'Clean'
                : activeHover.cleanScore === 0
                  ? 'Reset'
                  : 'Unlogged'}{' '}
              · {activeHover.urgeCount} urges ·{' '}
              {Math.round(activeHover.challengeRatio * 100)}% habits
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight + 28}`}
            className="w-full min-w-[460px] h-auto select-none"
            role="img"
            aria-label={`${windowDays}-day clean days, urges, and habit completion chart`}
          >
            {[0, 0.5, 1].map((frac) => {
              const y = padY + usableH * (1 - frac);
              return (
                <line
                  key={frac}
                  x1={padX}
                  x2={chartWidth - padX}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                />
              );
            })}

            {trendData.map((pt, idx) => {
              const slotX = padX + idx * barSlotW;
              const centerX = slotX + barSlotW / 2;
              const barX = centerX - barW / 2;

              const statusColor =
                pt.cleanScore === 1
                  ? 'rgba(119, 107, 188, 0.65)'
                  : pt.cleanScore === 0
                    ? 'rgba(238, 132, 8, 0.45)'
                    : 'rgba(255, 255, 255, 0.08)';
              const statusH = pt.cleanScore === -1 ? 10 : usableH * 0.85;
              const statusY = padY + usableH - statusH;

              const urgeH =
                pt.urgeCount > 0 ? Math.max(10, (pt.urgeCount / maxUrges) * usableH * 0.7) : 0;
              const urgeY = padY + usableH - urgeH;

              const showLabel =
                windowDays === 7 || idx === 0 || idx === trendData.length - 1 || idx % 5 === 0;

              return (
                <g
                  key={pt.dateKey}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={slotX}
                    y={padY}
                    width={barSlotW}
                    height={usableH}
                    fill={hoveredIdx === idx ? 'rgba(255,255,255,0.03)' : 'transparent'}
                  />
                  <rect
                    x={barX}
                    y={statusY}
                    width={barW}
                    height={statusH}
                    rx={6}
                    fill={statusColor}
                  />
                  {urgeH > 0 && (
                    <rect
                      x={barX + barW * 0.2}
                      y={urgeY}
                      width={barW * 0.6}
                      height={urgeH}
                      rx={4}
                      fill="#EE8408"
                    />
                  )}
                  {showLabel && (
                    <text
                      x={centerX}
                      y={chartHeight + 18}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {pt.label}
                    </text>
                  )}
                </g>
              );
            })}

            <polyline
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={linePoints}
            />
            {trendData.map((pt, idx) => {
              const cx = padX + idx * barSlotW + barSlotW / 2;
              const cy = padY + usableH - pt.challengeRatio * usableH;
              return (
                <circle
                  key={`dot-${pt.dateKey}`}
                  cx={cx}
                  cy={cy}
                  r={windowDays === 7 ? 3.5 : 2.2}
                  fill="#EE8408"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>
        </div>
      </section>

      {/* Bottom Grid: Trigger Patterns & Streak History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-[28px] bg-[#191724] border border-white/[0.08] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Flame className="w-4 h-4 text-[#EE8408]" />
            <h2 className="font-display text-base font-semibold text-white">
              Trigger Breakdown
            </h2>
          </div>

          {triggerBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400">
              No triggers logged yet. Log urges or triggers to see pattern frequency.
            </p>
          ) : (
            <div className="space-y-3.5">
              {triggerBreakdown.map((item) => {
                const max = triggerBreakdown[0].count;
                const pct = Math.max(8, Math.round((item.count / max) * 100));
                return (
                  <div key={item.trigger} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white font-medium">
                        {item.trigger}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {item.count}x · {item.avgIntensity}/10
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#111018] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[#EE8408]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-white/[0.08]">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[#A297E8]" />
              <h3 className="font-display text-sm font-semibold text-white">
                High-Risk Time Windows
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {timePatterns.map((tp) => (
                <div
                  key={tp.timeOfDay}
                  className="rounded-2xl bg-[#111018] border border-white/[0.06] px-3 py-2.5 flex items-center justify-between text-xs"
                >
                  <span className="text-slate-300">{tp.timeOfDay}</span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {tp.percent}% ({tp.count})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-[28px] bg-[#191724] border border-white/[0.08] p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#A297E8]" />
              <h2 className="font-display text-base font-semibold text-white">
                Streak History
              </h2>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {streakHistory.length} streak runs recorded
            </span>
          </div>

          {streakHistory.length === 0 ? (
            <p className="text-xs text-slate-400">
              Start logging clean days in the Daily Tracker to build your streak history.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {streakHistory.map((seg, i) => {
                const maxDays = Math.max(...streakHistory.map((s) => s.days), 1);
                const widthPct = Math.max(12, Math.round((seg.days / maxDays) * 100));
                return (
                  <div key={`${seg.startDate}-${i}`} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {seg.active && (
                          <Trophy className="w-3.5 h-3.5 text-[#EE8408] shrink-0" />
                        )}
                        <span className="text-white font-medium">
                          {formatShortDate(seg.startDate)} – {formatShortDate(seg.endDate)}
                        </span>
                        {seg.active && (
                          <span className="text-[#A297E8] font-medium">· Active</span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-white font-semibold">
                        {seg.days} {seg.days === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#111018] overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={`h-full rounded-full ${
                          seg.active ? 'bg-[#776BBC]' : 'bg-slate-500'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {state.relapses.length > 0 && (
            <div className="mt-6 pt-5 border-t border-white/[0.08]">
              <h3 className="font-display text-sm font-semibold text-white mb-3">
                Past Recovery Plans &amp; Lessons
              </h3>
              <div className="space-y-2.5">
                {state.relapses.slice(0, 4).map((rel) => (
                  <div
                    key={rel.id}
                    className="rounded-2xl bg-[#111018] border border-white/[0.06] p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-slate-400">
                      <span>
                        {formatShortDate(rel.dateKey)} · {rel.triggers.join(', ')}
                      </span>
                      <span className="font-mono tabular-nums">
                        Prev streak: {rel.previousStreak}d
                      </span>
                    </div>
                    <p className="text-white font-medium">
                      Plan: {rel.recoveryPlan}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
