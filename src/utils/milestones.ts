import type { RecoveryState, StreakMetrics } from '../types/recovery';

export interface WarriorRank {
  id: string;
  title: string;
  minDays: number;
  tagline: string;
  accentHex: string;
}

export const WARRIOR_RANKS: WarriorRank[] = [
  {
    id: 'initiator',
    title: 'Initiator',
    minDays: 0,
    tagline: 'Day 0 — Choosing awareness over impulse.',
    accentHex: '#94A3B8',
  },
  {
    id: 'spark',
    title: 'Day One Spark',
    minDays: 1,
    tagline: 'First clean victory logged.',
    accentHex: '#EE8408',
  },
  {
    id: 'iron-will',
    title: 'Iron Will',
    minDays: 3,
    tagline: 'Breaking the 72-hour craving loop.',
    accentHex: '#38BDF8',
  },
  {
    id: 'guardian',
    title: 'Week Guardian',
    minDays: 7,
    tagline: '7 days of steady self-command.',
    accentHex: '#10B981',
  },
  {
    id: 'fortnight',
    title: 'Fortnight Warrior',
    minDays: 14,
    tagline: 'Two full weeks re-wiring daily habits.',
    accentHex: '#A855F7',
  },
  {
    id: 'lunar',
    title: 'Lunar Master',
    minDays: 30,
    tagline: '30-day momentum milestone.',
    accentHex: '#F59E0B',
  },
  {
    id: 'titan',
    title: 'Unbroken Titan',
    minDays: 60,
    tagline: 'Sixty days of calm composure.',
    accentHex: '#2DD4BF',
  },
  {
    id: 'sovereign',
    title: 'Sovereign Mind',
    minDays: 90,
    tagline: '90-day neural reset achieved.',
    accentHex: '#776BBC',
  },
];

export interface DisciplineBadge {
  id: string;
  title: string;
  requirement: string;
  unlocked: boolean;
}

export interface FocusLockStats {
  totalMinutes: number;
  sessionsCompleted: number;
  lastDistractionLock: string;
}

const FOCUS_LOCK_KEY = 'stayhard.focusLockStats.v1';

export function computeWarriorRank(streakDays: number): {
  current: WarriorRank;
  next: WarriorRank | null;
  progressPercent: number;
  daysToNext: number;
} {
  const days = Math.max(0, Math.floor(streakDays));
  let currentIdx = 0;
  for (let i = 0; i < WARRIOR_RANKS.length; i++) {
    if (days >= WARRIOR_RANKS[i].minDays) {
      currentIdx = i;
    }
  }
  const current = WARRIOR_RANKS[currentIdx];
  const next = WARRIOR_RANKS[currentIdx + 1] ?? null;

  if (!next) {
    return { current, next: null, progressPercent: 100, daysToNext: 0 };
  }

  const span = Math.max(1, next.minDays - current.minDays);
  const earned = Math.max(0, days - current.minDays);
  const progressPercent = Math.min(100, Math.round((earned / span) * 100));
  const daysToNext = Math.max(0, next.minDays - days);

  return { current, next, progressPercent, daysToNext };
}

export function getDisciplineBadges(
  state: RecoveryState,
  metrics: StreakMetrics,
  proofSnapsCount: number,
  focusStats: FocusLockStats
): DisciplineBadge[] {
  return [
    {
      id: 'b-first-day',
      title: 'Day 1 Victory',
      requirement: 'Log 1 clean day',
      unlocked: metrics.totalCleanDays >= 1,
    },
    {
      id: 'b-urge-defender',
      title: 'Urge Defender',
      requirement: 'Outlast 1 urge event',
      unlocked: metrics.totalResistedUrges >= 1,
    },
    {
      id: 'b-journal',
      title: 'Self-Observer',
      requirement: 'Write 1 journal note',
      unlocked: state.journalEntries.length >= 1,
    },
    {
      id: 'b-camera',
      title: 'Proof Taker',
      requirement: 'Save 1 camera proof snap',
      unlocked: proofSnapsCount >= 1,
    },
    {
      id: 'b-focus',
      title: 'Deep Focus',
      requirement: 'Finish 1 Focus Lock sprint',
      unlocked: focusStats.sessionsCompleted >= 1,
    },
    {
      id: 'b-week',
      title: '7-Day Unbroken',
      requirement: 'Reach a 7-day streak',
      unlocked: metrics.longestStreak >= 7,
    },
    {
      id: 'b-month',
      title: '30-Day Mastery',
      requirement: 'Reach a 30-day streak',
      unlocked: metrics.longestStreak >= 30,
    },
  ];
}

export function loadFocusLockStats(): FocusLockStats {
  if (typeof window === 'undefined') {
    return {
      totalMinutes: 0,
      sessionsCompleted: 0,
      lastDistractionLock: 'No Reels / Shorts',
    };
  }
  try {
    const raw = window.localStorage.getItem(FOCUS_LOCK_KEY);
    if (!raw) {
      return {
        totalMinutes: 0,
        sessionsCompleted: 0,
        lastDistractionLock: 'No Reels / Shorts',
      };
    }
    const parsed = JSON.parse(raw) as Partial<FocusLockStats>;
    return {
      totalMinutes:
        typeof parsed.totalMinutes === 'number' ? parsed.totalMinutes : 0,
      sessionsCompleted:
        typeof parsed.sessionsCompleted === 'number'
          ? parsed.sessionsCompleted
          : 0,
      lastDistractionLock:
        typeof parsed.lastDistractionLock === 'string'
          ? parsed.lastDistractionLock
          : 'No Reels / Shorts',
    };
  } catch {
    return {
      totalMinutes: 0,
      sessionsCompleted: 0,
      lastDistractionLock: 'No Reels / Shorts',
    };
  }
}

export function recordFocusSprintComplete(
  minutes: number,
  distractionLabel: string
): FocusLockStats {
  const prev = loadFocusLockStats();
  const next: FocusLockStats = {
    totalMinutes: prev.totalMinutes + Math.max(1, Math.round(minutes)),
    sessionsCompleted: prev.sessionsCompleted + 1,
    lastDistractionLock: distractionLabel,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(FOCUS_LOCK_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}
