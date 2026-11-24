import type {
  ChallengeItem,
  DayLog,
  JournalEmotion,
  JournalEntry,
  RecoveryState,
  RelapseRecord,
  ReminderItem,
  StreakMetrics,
  TimeOfDay,
  TriggerType,
  UrgeEntry,
  UrgeOutcome,
} from '../types/recovery';

export const ALL_TRIGGERS: TriggerType[] = [
  'Boredom',
  'Loneliness',
  'Stress',
  'Late-Night Phone Use',
  'Explicit Content',
  'Fatigue',
  'Social Media',
];

export const ALL_TIMES_OF_DAY: TimeOfDay[] = [
  'Morning',
  'Afternoon',
  'Evening',
  'Late Night',
];

export const ALL_EMOTIONS: JournalEmotion[] = [
  'Calm',
  'Focused',
  'Anxious',
  'Restless',
  'Overwhelmed',
  'Proud',
];

export const MOTIVATION_QUOTES: Array<{ quote: string; author: string }> = [
  {
    quote: 'Self-discipline is choosing between what you want now and what you want most.',
    author: 'Abraham Lincoln',
  },
  {
    quote: 'Every urge you outlast weakens the habit loop and strengthens your focus.',
    author: 'Behavioral Science Principle',
  },
  {
    quote: 'You do not need a perfect past to build an unbroken future starting today.',
    author: 'Recovery Note',
  },
  {
    quote: 'Between stimulus and response there is a space. In that space lies your freedom.',
    author: 'Viktor Frankl',
  },
  {
    quote: 'Small daily disciplines compound into quiet confidence.',
    author: 'Recovery Note',
  },
  {
    quote: 'A slip is data, not a verdict. Observe the trigger, adjust the environment, and continue.',
    author: 'Compassionate Recovery',
  },
  {
    quote: 'Protect your evenings and your mornings will protect themselves.',
    author: 'Habit Architecture',
  },
];

export const DEFAULT_CHALLENGES: ChallengeItem[] = [
  {
    id: 'ch-exercise',
    title: '20-min Movement or Workout',
    category: 'Body',
    targetDetail: 'Walk, pushups, or strength session',
    active: true,
  },
  {
    id: 'ch-meditation',
    title: '10-min Mindful Breathing',
    category: 'Mind',
    targetDetail: 'Observe thoughts without acting',
    active: true,
  },
  {
    id: 'ch-reading',
    title: 'Read 15 Pages',
    category: 'Mind',
    targetDetail: 'Non-screen evening unwind',
    active: true,
  },
  {
    id: 'ch-sleep',
    title: 'Phone Outside Bedroom',
    category: 'Sleep',
    targetDetail: 'Charge device away from bed by 10:30 PM',
    active: true,
  },
  {
    id: 'ch-deepwork',
    title: '45-min Focused Block',
    category: 'Focus',
    targetDetail: 'Single-task study, work, or craft',
    active: true,
  },
];

export const DEFAULT_REMINDERS: ReminderItem[] = [
  {
    id: 'rem-morning',
    title: 'Morning Intention & Commitment',
    time: '08:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    enabled: true,
    type: 'checkin',
  },
  {
    id: 'rem-evening',
    title: 'Phone Out of Bedroom Boundary',
    time: '22:15',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    enabled: true,
    type: 'boundary',
  },
  {
    id: 'rem-afternoon',
    title: 'Midday Energy & Trigger Check',
    time: '15:30',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    enabled: false,
    type: 'habit',
  },
];

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

export function getPastDateKeys(days: number, endDateKey: string = toLocalDateKey()): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(addDaysToDateKey(endDateKey, -i));
  }
  return keys;
}

export function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getDailyMotivation(dateKey: string = toLocalDateKey()): { quote: string; author: string } {
  const sum = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return MOTIVATION_QUOTES[sum % MOTIVATION_QUOTES.length];
}

export function createSeedState(todayKey: string = toLocalDateKey()): RecoveryState {
  const dayLogs: Record<string, DayLog> = {};
  const historyPattern: Array<{
    offset: number;
    status: 'clean' | 'resisted' | 'relapse';
    mood: number;
    energy: number;
    focus: number;
    challenges: string[];
    note: string;
  }> = [
    { offset: -13, status: 'clean', mood: 3, energy: 3, focus: 3, challenges: ['ch-exercise', 'ch-reading'], note: 'Started tracking triggers carefully.' },
    { offset: -12, status: 'resisted', mood: 3, energy: 4, focus: 3, challenges: ['ch-exercise', 'ch-meditation', 'ch-sleep'], note: 'Evening urge passed after a brisk walk.' },
    { offset: -11, status: 'clean', mood: 4, energy: 4, focus: 4, challenges: ['ch-exercise', 'ch-meditation', 'ch-reading', 'ch-sleep'], note: 'Strong momentum today.' },
    { offset: -10, status: 'relapse', mood: 2, energy: 2, focus: 2, challenges: ['ch-deepwork'], note: 'Scrolled late at night when stressed. Reset with clear bedtime boundary.' },
    { offset: -9, status: 'clean', mood: 3, energy: 3, focus: 3, challenges: ['ch-sleep', 'ch-meditation'], note: 'Left phone in kitchen before bed.' },
    { offset: -8, status: 'resisted', mood: 4, energy: 3, focus: 4, challenges: ['ch-exercise', 'ch-sleep', 'ch-deepwork'], note: 'Redirected afternoon boredom into study.' },
    { offset: -7, status: 'clean', mood: 4, energy: 4, focus: 4, challenges: ['ch-exercise', 'ch-meditation', 'ch-reading', 'ch-sleep'], note: 'Feeling calmer and clearer.' },
    { offset: -6, status: 'clean', mood: 4, energy: 4, focus: 5, challenges: ['ch-exercise', 'ch-deepwork', 'ch-sleep'], note: 'Deep focus session helped a lot.' },
    { offset: -5, status: 'resisted', mood: 3, energy: 4, focus: 4, challenges: ['ch-meditation', 'ch-reading', 'ch-sleep'], note: 'Used 4-7-8 breathing when restless.' },
    { offset: -4, status: 'clean', mood: 4, energy: 5, focus: 4, challenges: ['ch-exercise', 'ch-meditation', 'ch-deepwork', 'ch-sleep'], note: 'Energy noticeably steadier.' },
    { offset: -3, status: 'clean', mood: 5, energy: 4, focus: 5, challenges: ['ch-exercise', 'ch-reading', 'ch-sleep'], note: 'No urges all day.' },
    { offset: -2, status: 'resisted', mood: 4, energy: 4, focus: 4, challenges: ['ch-meditation', 'ch-exercise', 'ch-sleep', 'ch-deepwork'], note: 'Stress spike after work, handled with pushups.' },
    { offset: -1, status: 'clean', mood: 5, energy: 5, focus: 4, challenges: ['ch-exercise', 'ch-meditation', 'ch-reading', 'ch-sleep'], note: 'Consistent evening wind-down.' },
  ];

  for (const item of historyPattern) {
    const dk = addDaysToDateKey(todayKey, item.offset);
    dayLogs[dk] = {
      dateKey: dk,
      status: item.status,
      mood: item.mood,
      energy: item.energy,
      focus: item.focus,
      note: item.note,
      completedChallengeIds: item.challenges,
      updatedAt: `${dk}T21:00:00.000Z`,
    };
  }

  const urges: UrgeEntry[] = [
    {
      id: 'u-1',
      dateKey: addDaysToDateKey(todayKey, -12),
      timestamp: `${addDaysToDateKey(todayKey, -12)}T21:30:00.000Z`,
      trigger: 'Boredom',
      intensity: 6,
      timeOfDay: 'Evening',
      outcome: 'redirected',
      actionTaken: '15-minute walk outside',
    },
    {
      id: 'u-2',
      dateKey: addDaysToDateKey(todayKey, -10),
      timestamp: `${addDaysToDateKey(todayKey, -10)}T23:40:00.000Z`,
      trigger: 'Late-Night Phone Use',
      intensity: 8,
      timeOfDay: 'Late Night',
      outcome: 'slipped',
      actionTaken: 'Relapse reset plan created',
    },
    {
      id: 'u-3',
      dateKey: addDaysToDateKey(todayKey, -8),
      timestamp: `${addDaysToDateKey(todayKey, -8)}T15:15:00.000Z`,
      trigger: 'Boredom',
      intensity: 5,
      timeOfDay: 'Afternoon',
      outcome: 'resisted',
      actionTaken: 'Deep work sprint',
    },
    {
      id: 'u-4',
      dateKey: addDaysToDateKey(todayKey, -5),
      timestamp: `${addDaysToDateKey(todayKey, -5)}T22:10:00.000Z`,
      trigger: 'Loneliness',
      intensity: 7,
      timeOfDay: 'Late Night',
      outcome: 'resisted',
      actionTaken: '5-minute SOS breathing',
    },
    {
      id: 'u-5',
      dateKey: addDaysToDateKey(todayKey, -2),
      timestamp: `${addDaysToDateKey(todayKey, -2)}T19:45:00.000Z`,
      trigger: 'Stress',
      intensity: 6,
      timeOfDay: 'Evening',
      outcome: 'redirected',
      actionTaken: 'Cold water & 20 pushups',
    },
  ];

  const journalEntries: JournalEntry[] = [
    {
      id: 'j-1',
      dateKey: addDaysToDateKey(todayKey, -10),
      createdAt: `${addDaysToDateKey(todayKey, -10)}T23:55:00.000Z`,
      title: 'What I learned from tonight',
      emotion: 'Anxious',
      trigger: 'Late-Night Phone Use',
      body: 'Bringing my phone into bed when tired is my biggest vulnerability. Moving the charger to the hallway removes the friction-free loop.',
    },
    {
      id: 'j-2',
      dateKey: addDaysToDateKey(todayKey, -5),
      createdAt: `${addDaysToDateKey(todayKey, -5)}T22:25:00.000Z`,
      title: 'Urges peak and fade within 10 minutes',
      emotion: 'Calm',
      trigger: 'Loneliness',
      body: 'Sitting through the 5-minute SOS timer proved the wave drops sharply if I do not feed it with scrolling.',
    },
    {
      id: 'j-3',
      dateKey: addDaysToDateKey(todayKey, -1),
      createdAt: `${addDaysToDateKey(todayKey, -1)}T20:45:00.000Z`,
      title: 'Nine days of steady mornings',
      emotion: 'Proud',
      body: 'Waking up rested without guilt makes studying and training feel effortless. Keep protecting the evening routine.',
    },
  ];

  const relapses: RelapseRecord[] = [
    {
      id: 'rel-1',
      dateKey: addDaysToDateKey(todayKey, -10),
      createdAt: `${addDaysToDateKey(todayKey, -10)}T23:50:00.000Z`,
      previousStreak: 3,
      triggers: ['Late-Night Phone Use', 'Stress'],
      timeOfDay: 'Late Night',
      whatHappened: 'Kept scrolling short videos in bed past 11:30 PM while exhausted.',
      recoveryPlan: 'Charge phone outside the bedroom at 10:15 PM and read 15 pages instead.',
    },
  ];

  return {
    version: 1,
    startedAt: `${addDaysToDateKey(todayKey, -13)}T08:00:00.000Z`,
    bestStreakOverride: 0,
    dayLogs,
    urges,
    journalEntries,
    challenges: DEFAULT_CHALLENGES,
    reminders: DEFAULT_REMINDERS,
    relapses,
    activeRecoveryPlan: {
      plan: 'Charge phone outside the bedroom at 10:15 PM and read 15 pages instead.',
      createdAt: `${addDaysToDateKey(todayKey, -10)}T23:50:00.000Z`,
      focusTriggers: ['Late-Night Phone Use', 'Stress'],
    },
  };
}

export function createBlankState(todayKey: string = toLocalDateKey()): RecoveryState {
  return {
    version: 1,
    startedAt: `${todayKey}T08:00:00.000Z`,
    bestStreakOverride: 0,
    dayLogs: {},
    urges: [],
    journalEntries: [],
    challenges: DEFAULT_CHALLENGES,
    reminders: DEFAULT_REMINDERS,
    relapses: [],
    activeRecoveryPlan: null,
  };
}

export function calculateStreaks(
  state: RecoveryState,
  todayKey: string = toLocalDateKey()
): StreakMetrics {
  const sortedKeys = Object.keys(state.dayLogs).sort();
  let totalCleanDays = 0;
  let longestRun = 0;
  let running = 0;

  if (sortedKeys.length > 0) {
    const firstKey = sortedKeys[0];
    let cursor = firstKey;
    // Walk chronologically through logged dates up to todayKey
    while (cursor <= todayKey) {
      const log = state.dayLogs[cursor];
      if (log && (log.status === 'clean' || log.status === 'resisted')) {
        totalCleanDays += 1;
        running += 1;
        if (running > longestRun) longestRun = running;
      } else if (log && log.status === 'relapse') {
        running = 0;
      } else if (cursor < todayKey) {
        // Unlogged past day breaks consecutive logged streak unless no logs existed yet
        running = 0;
      }
      cursor = addDaysToDateKey(cursor, 1);
    }
  }

  // Current streak: count backwards from today (if today is logged clean/resisted)
  // or from yesterday if today hasn't been logged yet!
  let currentStreak = 0;
  const todayLog = state.dayLogs[todayKey];
  let checkCursor =
    todayLog && (todayLog.status === 'clean' || todayLog.status === 'resisted')
      ? todayKey
      : todayLog && todayLog.status === 'relapse'
        ? null
        : addDaysToDateKey(todayKey, -1);

  while (checkCursor) {
    const log = state.dayLogs[checkCursor];
    if (log && (log.status === 'clean' || log.status === 'resisted')) {
      currentStreak += 1;
      checkCursor = addDaysToDateKey(checkCursor, -1);
    } else {
      break;
    }
  }

  const totalLoggedDays = sortedKeys.length;
  const longestStreak = Math.max(
    longestRun,
    currentStreak,
    state.bestStreakOverride || 0
  );
  const totalResistedUrges = state.urges.filter(
    (u) => u.outcome === 'resisted' || u.outcome === 'redirected'
  ).length;
  const sosCompletions = state.urges.filter((u) =>
    (u.actionTaken || '').toLowerCase().includes('sos')
  ).length;
  const cleanRatePercent =
    totalLoggedDays > 0 ? Math.round((totalCleanDays / totalLoggedDays) * 100) : 100;

  return {
    currentStreak,
    longestStreak,
    totalCleanDays,
    totalLoggedDays,
    totalResistedUrges,
    cleanRatePercent,
    sosCompletions,
  };
}

export function getStreakHistory(
  state: RecoveryState,
  todayKey: string = toLocalDateKey()
): Array<{ startDate: string; endDate: string; days: number; active: boolean }> {
  const sortedKeys = Object.keys(state.dayLogs).sort();
  if (sortedKeys.length === 0) return [];

  const segments: Array<{ startDate: string; endDate: string; days: number; active: boolean }> = [];
  let segStart: string | null = null;
  let segEnd: string | null = null;
  let count = 0;

  let cursor = sortedKeys[0];
  while (cursor <= todayKey) {
    const log = state.dayLogs[cursor];
    if (log && (log.status === 'clean' || log.status === 'resisted')) {
      if (!segStart) segStart = cursor;
      segEnd = cursor;
      count += 1;
    } else if (cursor < todayKey || (log && log.status === 'relapse')) {
      if (segStart && segEnd && count > 0) {
        segments.push({ startDate: segStart, endDate: segEnd, days: count, active: false });
      }
      segStart = null;
      segEnd = null;
      count = 0;
    }
    cursor = addDaysToDateKey(cursor, 1);
  }

  if (segStart && segEnd && count > 0) {
    const yesterday = addDaysToDateKey(todayKey, -1);
    const active = segEnd === todayKey || segEnd === yesterday;
    segments.push({ startDate: segStart, endDate: segEnd, days: count, active });
  }

  return segments.reverse();
}

export interface DailyTrendPoint {
  dateKey: string;
  label: string;
  cleanScore: number; // 1 for clean/resisted, 0 for relapse, -1 for unlogged
  urgeCount: number;
  challengeRatio: number; // 0 to 1
  mood: number;
}

export function getDailyTrendData(
  state: RecoveryState,
  days: number,
  todayKey: string = toLocalDateKey()
): DailyTrendPoint[] {
  const keys = getPastDateKeys(days, todayKey);
  const activeChallengeCount = Math.max(
    1,
    state.challenges.filter((c) => c.active).length
  );

  return keys.map((dk) => {
    const log = state.dayLogs[dk];
    const urgesForDay = state.urges.filter((u) => u.dateKey === dk).length;
    const cleanScore = !log
      ? -1
      : log.status === 'relapse'
        ? 0
        : 1;
    const challengeRatio = log
      ? Math.min(1, log.completedChallengeIds.length / activeChallengeCount)
      : 0;

    return {
      dateKey: dk,
      label: formatShortDate(dk),
      cleanScore,
      urgeCount: urgesForDay,
      challengeRatio,
      mood: log ? log.mood : 0,
    };
  });
}

export function getTriggerBreakdown(
  urges: UrgeEntry[]
): Array<{ trigger: TriggerType; count: number; resistedCount: number; avgIntensity: number }> {
  const map = new Map<
    TriggerType,
    { count: number; resistedCount: number; intensitySum: number }
  >();

  for (const urge of urges) {
    const current = map.get(urge.trigger) ?? {
      count: 0,
      resistedCount: 0,
      intensitySum: 0,
    };
    current.count += 1;
    if (urge.outcome === 'resisted' || urge.outcome === 'redirected') {
      current.resistedCount += 1;
    }
    current.intensitySum += urge.intensity;
    map.set(urge.trigger, current);
  }

  return Array.from(map.entries())
    .map(([trigger, data]) => ({
      trigger,
      count: data.count,
      resistedCount: data.resistedCount,
      avgIntensity: Number((data.intensitySum / data.count).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);
}

export function getTimeOfDayPatterns(
  urges: UrgeEntry[]
): Array<{ timeOfDay: TimeOfDay; count: number; percent: number }> {
  const total = urges.length;
  return ALL_TIMES_OF_DAY.map((timeOfDay) => {
    const count = urges.filter((u) => u.timeOfDay === timeOfDay).length;
    return {
      timeOfDay,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });
}

// Pure state transition functions
export function recordDayStatus(
  state: RecoveryState,
  dateKey: string,
  payload: {
    status: Exclude<DayLog['status'], never>;
    mood?: number;
    energy?: number;
    focus?: number;
    note?: string;
  }
): RecoveryState {
  const existing = state.dayLogs[dateKey];
  const updated: DayLog = {
    dateKey,
    status: payload.status,
    mood: payload.mood ?? existing?.mood ?? 4,
    energy: payload.energy ?? existing?.energy ?? 4,
    focus: payload.focus ?? existing?.focus ?? 4,
    note: payload.note ?? existing?.note ?? '',
    completedChallengeIds: existing?.completedChallengeIds ?? [],
    updatedAt: new Date().toISOString(),
  };

  return {
    ...state,
    dayLogs: {
      ...state.dayLogs,
      [dateKey]: updated,
    },
  };
}

export function toggleChallengeForDate(
  state: RecoveryState,
  dateKey: string,
  challengeId: string
): RecoveryState {
  const existing = state.dayLogs[dateKey] ?? {
    dateKey,
    status: 'clean' as const,
    mood: 4,
    energy: 4,
    focus: 4,
    note: '',
    completedChallengeIds: [],
    updatedAt: new Date().toISOString(),
  };

  const has = existing.completedChallengeIds.includes(challengeId);
  const nextIds = has
    ? existing.completedChallengeIds.filter((id) => id !== challengeId)
    : [...existing.completedChallengeIds, challengeId];

  return {
    ...state,
    dayLogs: {
      ...state.dayLogs,
      [dateKey]: {
        ...existing,
        completedChallengeIds: nextIds,
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function logUrgeEvent(
  state: RecoveryState,
  input: {
    dateKey: string;
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    outcome: UrgeOutcome;
    actionTaken?: string;
  }
): RecoveryState {
  const entry: UrgeEntry = {
    id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dateKey: input.dateKey,
    timestamp: new Date().toISOString(),
    trigger: input.trigger,
    intensity: Math.min(10, Math.max(1, Math.round(input.intensity))),
    timeOfDay: input.timeOfDay,
    outcome: input.outcome,
    actionTaken: input.actionTaken?.trim() || undefined,
  };

  const existingDay = state.dayLogs[input.dateKey];
  const nextDayLogs = { ...state.dayLogs };

  if (!existingDay && (input.outcome === 'resisted' || input.outcome === 'redirected')) {
    nextDayLogs[input.dateKey] = {
      dateKey: input.dateKey,
      status: 'resisted',
      mood: 4,
      energy: 4,
      focus: 4,
      note: '',
      completedChallengeIds: [],
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    ...state,
    urges: [entry, ...state.urges],
    dayLogs: nextDayLogs,
  };
}

export function addJournalEntry(
  state: RecoveryState,
  input: {
    dateKey: string;
    title: string;
    emotion: JournalEmotion;
    trigger?: TriggerType;
    body: string;
  }
): RecoveryState {
  const entry: JournalEntry = {
    id: `j-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dateKey: input.dateKey,
    createdAt: new Date().toISOString(),
    title: input.title.trim(),
    emotion: input.emotion,
    trigger: input.trigger,
    body: input.body.trim(),
  };

  return {
    ...state,
    journalEntries: [entry, ...state.journalEntries],
  };
}

export function deleteJournalEntry(state: RecoveryState, id: string): RecoveryState {
  return {
    ...state,
    journalEntries: state.journalEntries.filter((e) => e.id !== id),
  };
}

export function recordRelapseWithPlan(
  state: RecoveryState,
  input: {
    dateKey: string;
    triggers: TriggerType[];
    timeOfDay: TimeOfDay;
    whatHappened: string;
    recoveryPlan: string;
  }
): RecoveryState {
  const metricsBefore = calculateStreaks(state, input.dateKey);
  const relapseRecord: RelapseRecord = {
    id: `rel-${Date.now()}`,
    dateKey: input.dateKey,
    createdAt: new Date().toISOString(),
    previousStreak: metricsBefore.currentStreak,
    triggers: input.triggers.length > 0 ? input.triggers : ['Stress'],
    timeOfDay: input.timeOfDay,
    whatHappened: input.whatHappened.trim(),
    recoveryPlan: input.recoveryPlan.trim(),
  };

  const existingDay = state.dayLogs[input.dateKey];
  const updatedDay: DayLog = {
    dateKey: input.dateKey,
    status: 'relapse',
    mood: existingDay?.mood ?? 2,
    energy: existingDay?.energy ?? 2,
    focus: existingDay?.focus ?? 2,
    note: input.whatHappened.trim() || existingDay?.note || 'Compassionate reset logged.',
    completedChallengeIds: existingDay?.completedChallengeIds ?? [],
    updatedAt: new Date().toISOString(),
  };

  const urgeFromRelapse: UrgeEntry = {
    id: `u-rel-${Date.now()}`,
    dateKey: input.dateKey,
    timestamp: new Date().toISOString(),
    trigger: relapseRecord.triggers[0],
    intensity: 8,
    timeOfDay: input.timeOfDay,
    outcome: 'slipped',
    actionTaken: 'Created compassionate recovery plan',
  };

  return {
    ...state,
    bestStreakOverride: Math.max(state.bestStreakOverride, metricsBefore.longestStreak),
    dayLogs: {
      ...state.dayLogs,
      [input.dateKey]: updatedDay,
    },
    urges: [urgeFromRelapse, ...state.urges],
    relapses: [relapseRecord, ...state.relapses],
    activeRecoveryPlan: {
      plan: input.recoveryPlan.trim(),
      createdAt: new Date().toISOString(),
      focusTriggers: relapseRecord.triggers,
    },
  };
}
