import type { RecoveryState, StreakMetrics } from '../types/recovery';
import {
  getPastDateKeys,
  getTimeOfDayPatterns,
  getTriggerBreakdown,
  toLocalDateKey,
} from './recoveryEngine';

export interface CoachRecordSummary {
  todayKey: string;
  currentStreak: number;
  longestStreak: number;
  totalCleanDays: number;
  totalLoggedDays: number;
  cleanRatePercent: number;
  totalResistedUrges: number;
  sosCompletions: number;
  recentDays: Array<{
    dateKey: string;
    status: string;
    mood: number;
    energy: number;
    focus: number;
    completedChallenges: number;
    note?: string;
  }>;
  triggerStats: Array<{
    trigger: string;
    count: number;
    resistedCount: number;
    avgIntensity: number;
  }>;
  timePatterns: Array<{
    timeOfDay: string;
    count: number;
    percent: number;
  }>;
  recentJournals: Array<{
    dateKey: string;
    emotion: string;
    trigger?: string;
    title: string;
    snippet: string;
  }>;
  recentRelapses: Array<{
    dateKey: string;
    triggers: string[];
    timeOfDay: string;
    recoveryPlan: string;
  }>;
  activeChallenges: Array<{
    id: string;
    title: string;
    category: string;
  }>;
  activeBoundaryPlan: string | null;
  proofSnapsCount: number;
}

export function buildCoachRecordSummary(
  state: RecoveryState,
  metrics: StreakMetrics,
  proofSnapsCount: number,
  todayKey: string = toLocalDateKey()
): CoachRecordSummary {
  const recentKeys = getPastDateKeys(14, todayKey);
  const recentDays = recentKeys
    .map((dk) => state.dayLogs[dk])
    .filter((log): log is NonNullable<typeof log> => Boolean(log))
    .map((log) => ({
      dateKey: log.dateKey,
      status: log.status,
      mood: log.mood,
      energy: log.energy,
      focus: log.focus,
      completedChallenges: log.completedChallengeIds.length,
      note: log.note ? log.note.slice(0, 140) : undefined,
    }));

  const triggerStats = getTriggerBreakdown(state.urges).slice(0, 7);
  const timePatterns = getTimeOfDayPatterns(state.urges);

  const recentJournals = state.journalEntries.slice(0, 6).map((j) => ({
    dateKey: j.dateKey,
    emotion: j.emotion,
    trigger: j.trigger,
    title: j.title.slice(0, 80),
    snippet: j.body.slice(0, 180),
  }));

  const recentRelapses = state.relapses.slice(0, 4).map((r) => ({
    dateKey: r.dateKey,
    triggers: r.triggers,
    timeOfDay: r.timeOfDay,
    recoveryPlan: r.recoveryPlan.slice(0, 180),
  }));

  const activeChallenges = state.challenges
    .filter((c) => c.active)
    .map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
    }));

  return {
    todayKey,
    currentStreak: metrics.currentStreak,
    longestStreak: metrics.longestStreak,
    totalCleanDays: metrics.totalCleanDays,
    totalLoggedDays: metrics.totalLoggedDays,
    cleanRatePercent: metrics.cleanRatePercent,
    totalResistedUrges: metrics.totalResistedUrges,
    sosCompletions: metrics.sosCompletions,
    recentDays,
    triggerStats,
    timePatterns,
    recentJournals,
    recentRelapses,
    activeChallenges,
    activeBoundaryPlan: state.activeRecoveryPlan?.plan ?? null,
    proofSnapsCount,
  };
}
