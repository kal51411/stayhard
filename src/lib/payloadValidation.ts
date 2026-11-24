import type {
  ChallengeItem,
  DayStatus,
  JournalEmotion,
  RelapseRecord,
  ReminderItem,
  TimeOfDay,
  TriggerType,
  UrgeOutcome,
} from '../types/recovery';

/**
 * Verbatim limits synchronized with /firebase-blueprint.json and /firestore.rules
 */
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_KEY_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME_PATTERN: /^[0-9]{2}:[0-9]{2}$/,
  UID_MAX: 128,
  DISPLAY_NAME_MAX: 80,
  ACTIVE_PLAN_TEXT_MAX: 500,
  DATE_KEY_MAX: 16,
  ACTIVE_PLAN_TRIGGERS_MAX: 7,
  DAY_NOTE_MAX: 1000,
  DAY_CHALLENGES_MAX: 50,
  CHALLENGE_TITLE_MAX: 120,
  CHALLENGE_DETAIL_MAX: 160,
  TRIGGER_MAX: 40,
  TIME_OF_DAY_MAX: 20,
  ACTION_TAKEN_MAX: 240,
  JOURNAL_TITLE_MAX: 140,
  JOURNAL_EMOTION_MAX: 32,
  JOURNAL_BODY_MAX: 4000,
  RELAPSE_WHAT_HAPPENED_MAX: 1000,
  RELAPSE_PLAN_MAX: 500,
  REMINDER_TITLE_MAX: 140,
  REMINDER_TIME_MAX: 8,
  REMINDER_DAYS_MAX: 7,
} as const;

export function sanitizeId(id: string, fallbackPrefix = 'item'): string {
  const cleaned = id.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, BLUEPRINT_LIMITS.UID_MAX);
  return cleaned.length > 0 && BLUEPRINT_LIMITS.ID_PATTERN.test(cleaned)
    ? cleaned
    : `${fallbackPrefix}-${Date.now()}`;
}

export function clampText(value: string | undefined | null, maxLength: number, fallback = ''): string {
  const trimmed = (value ?? '').trim();
  const base = trimmed.length > 0 ? trimmed : fallback;
  return base.slice(0, maxLength);
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function clampDateKey(dateKey: string, fallback: string): string {
  const clean = dateKey.trim().slice(0, BLUEPRINT_LIMITS.DATE_KEY_MAX);
  return BLUEPRINT_LIMITS.DATE_KEY_PATTERN.test(clean) ? clean : fallback;
}

export function clampTimeHHMM(time: string): string {
  const clean = time.trim().slice(0, BLUEPRINT_LIMITS.REMINDER_TIME_MAX);
  return BLUEPRINT_LIMITS.TIME_PATTERN.test(clean) ? clean : '09:00';
}

export function sanitizeUserProfileFields(input: {
  uid: string;
  displayName?: string | null;
  activePlanText?: string;
  activePlanDateKey?: string;
  activePlanTriggers?: TriggerType[];
}) {
  return {
    uid: sanitizeId(input.uid, 'user'),
    displayName: clampText(input.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Stayhard Member'),
    activePlanText: clampText(input.activePlanText, BLUEPRINT_LIMITS.ACTIVE_PLAN_TEXT_MAX, ''),
    activePlanDateKey: input.activePlanDateKey
      ? clampDateKey(input.activePlanDateKey, '')
      : '',
    activePlanTriggers: (input.activePlanTriggers ?? [])
      .slice(0, BLUEPRINT_LIMITS.ACTIVE_PLAN_TRIGGERS_MAX)
      .map((t) => clampText(t, BLUEPRINT_LIMITS.TRIGGER_MAX, 'Stress')),
  };
}

export function sanitizeDayLogFields(input: {
  uid: string;
  dateKey: string;
  status: Exclude<DayStatus, 'unlogged'>;
  mood: number;
  energy: number;
  focus: number;
  note?: string;
  completedChallengeIds?: string[];
}) {
  const allowedStatuses: Array<Exclude<DayStatus, 'unlogged'>> = ['clean', 'resisted', 'relapse'];
  const status = allowedStatuses.includes(input.status) ? input.status : 'clean';

  return {
    uid: sanitizeId(input.uid, 'user'),
    dateKey: clampDateKey(input.dateKey, new Date().toISOString().slice(0, 10)),
    status,
    mood: clampNumber(input.mood, 1, 5, 4),
    energy: clampNumber(input.energy, 1, 5, 4),
    focus: clampNumber(input.focus, 1, 5, 4),
    note: clampText(input.note, BLUEPRINT_LIMITS.DAY_NOTE_MAX, ''),
    completedChallengeIds: (input.completedChallengeIds ?? [])
      .slice(0, BLUEPRINT_LIMITS.DAY_CHALLENGES_MAX)
      .map((id) => sanitizeId(id, 'ch')),
  };
}

export function sanitizeChallengeFields(input: {
  uid: string;
  title: string;
  category: ChallengeItem['category'];
  targetDetail: string;
  active: boolean;
}) {
  const allowedCategories: Array<ChallengeItem['category']> = ['Body', 'Mind', 'Sleep', 'Focus'];
  return {
    uid: sanitizeId(input.uid, 'user'),
    title: clampText(input.title, BLUEPRINT_LIMITS.CHALLENGE_TITLE_MAX, 'Daily Habit'),
    category: allowedCategories.includes(input.category) ? input.category : 'Mind',
    targetDetail: clampText(input.targetDetail, BLUEPRINT_LIMITS.CHALLENGE_DETAIL_MAX, ''),
    active: Boolean(input.active),
  };
}

export function sanitizeUrgeFields(input: {
  uid: string;
  dateKey: string;
  trigger: TriggerType;
  intensity: number;
  timeOfDay: TimeOfDay;
  outcome: UrgeOutcome;
  actionTaken?: string;
}) {
  const allowedOutcomes: UrgeOutcome[] = ['resisted', 'redirected', 'slipped'];
  return {
    uid: sanitizeId(input.uid, 'user'),
    dateKey: clampDateKey(input.dateKey, new Date().toISOString().slice(0, 10)),
    trigger: clampText(input.trigger, BLUEPRINT_LIMITS.TRIGGER_MAX, 'Stress'),
    intensity: clampNumber(input.intensity, 1, 10, 5),
    timeOfDay: clampText(input.timeOfDay, BLUEPRINT_LIMITS.TIME_OF_DAY_MAX, 'Evening'),
    outcome: allowedOutcomes.includes(input.outcome) ? input.outcome : 'resisted',
    actionTaken: clampText(input.actionTaken, BLUEPRINT_LIMITS.ACTION_TAKEN_MAX, ''),
  };
}

export function sanitizeJournalFields(input: {
  uid: string;
  dateKey: string;
  title: string;
  emotion: JournalEmotion;
  trigger?: TriggerType;
  body: string;
}) {
  return {
    uid: sanitizeId(input.uid, 'user'),
    dateKey: clampDateKey(input.dateKey, new Date().toISOString().slice(0, 10)),
    title: clampText(input.title, BLUEPRINT_LIMITS.JOURNAL_TITLE_MAX, 'Reflection'),
    emotion: clampText(input.emotion, BLUEPRINT_LIMITS.JOURNAL_EMOTION_MAX, 'Calm'),
    trigger: clampText(input.trigger, BLUEPRINT_LIMITS.TRIGGER_MAX, ''),
    body: clampText(input.body, BLUEPRINT_LIMITS.JOURNAL_BODY_MAX, 'Reflection saved.'),
  };
}

export function sanitizeRelapseFields(input: {
  uid: string;
  dateKey: string;
  triggers: TriggerType[];
  timeOfDay: TimeOfDay;
  whatHappened: string;
  recoveryPlan: string;
  previousStreak: number;
}) {
  const normalizedTriggers = (input.triggers.length > 0 ? input.triggers : (['Stress'] as TriggerType[]))
    .slice(0, BLUEPRINT_LIMITS.ACTIVE_PLAN_TRIGGERS_MAX)
    .map((t) => clampText(t, BLUEPRINT_LIMITS.TRIGGER_MAX, 'Stress'));

  return {
    uid: sanitizeId(input.uid, 'user'),
    dateKey: clampDateKey(input.dateKey, new Date().toISOString().slice(0, 10)),
    triggers: normalizedTriggers,
    timeOfDay: clampText(input.timeOfDay, BLUEPRINT_LIMITS.TIME_OF_DAY_MAX, 'Late Night'),
    whatHappened: clampText(
      input.whatHappened,
      BLUEPRINT_LIMITS.RELAPSE_WHAT_HAPPENED_MAX,
      'Logged an unexpected slip and reset cleanly.'
    ),
    recoveryPlan: clampText(
      input.recoveryPlan,
      BLUEPRINT_LIMITS.RELAPSE_PLAN_MAX,
      'Keep devices outside the bedroom tonight.'
    ),
    previousStreak: clampNumber(input.previousStreak, 0, 36500, 0),
  };
}

export function sanitizeReminderFields(input: {
  uid: string;
  title: string;
  time: string;
  days: string[];
  enabled: boolean;
  type: ReminderItem['type'];
}) {
  const allowedTypes: Array<ReminderItem['type']> = ['checkin', 'boundary', 'habit'];
  const sanitizedDays = (input.days.length > 0 ? input.days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    .slice(0, BLUEPRINT_LIMITS.REMINDER_DAYS_MAX)
    .map((d) => clampText(d, 8, 'Mon'));

  return {
    uid: sanitizeId(input.uid, 'user'),
    title: clampText(input.title, BLUEPRINT_LIMITS.REMINDER_TITLE_MAX, 'Daily Check-In'),
    time: clampTimeHHMM(input.time),
    days: sanitizedDays,
    enabled: Boolean(input.enabled),
    type: allowedTypes.includes(input.type) ? input.type : 'checkin',
  };
}
