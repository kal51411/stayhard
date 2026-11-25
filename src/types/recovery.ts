export type NavTab =
  | 'dashboard'
  | 'tracker'
  | 'sos'
  | 'camera'
  | 'coach'
  | 'journal'
  | 'analytics'
  | 'settings';

export type DayStatus = 'clean' | 'resisted' | 'relapse' | 'unlogged';

export type TriggerType =
  | 'Boredom'
  | 'Loneliness'
  | 'Stress'
  | 'Late-Night Phone Use'
  | 'Explicit Content'
  | 'Fatigue'
  | 'Social Media';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Late Night';

export type UrgeOutcome = 'resisted' | 'redirected' | 'slipped';

export type JournalEmotion =
  | 'Calm'
  | 'Focused'
  | 'Anxious'
  | 'Restless'
  | 'Overwhelmed'
  | 'Proud';

export interface UrgeEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  timestamp: string; // ISO
  trigger: TriggerType;
  intensity: number; // 1 - 10
  timeOfDay: TimeOfDay;
  outcome: UrgeOutcome;
  actionTaken?: string;
}

export interface DayLog {
  dateKey: string; // YYYY-MM-DD
  status: Exclude<DayStatus, 'unlogged'>;
  mood: number; // 1 - 5
  energy: number; // 1 - 5
  focus: number; // 1 - 5
  note: string;
  completedChallengeIds: string[];
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  dateKey: string;
  createdAt: string;
  title: string;
  emotion: JournalEmotion;
  trigger?: TriggerType;
  body: string;
}

export interface ChallengeItem {
  id: string;
  title: string;
  category: 'Body' | 'Mind' | 'Sleep' | 'Focus';
  targetDetail: string;
  active: boolean;
}

export interface ReminderItem {
  id: string;
  title: string;
  time: string; // HH:mm
  days: string[]; // ['Mon', 'Tue', ...]
  enabled: boolean;
  type: 'checkin' | 'boundary' | 'habit';
}

export interface RelapseRecord {
  id: string;
  dateKey: string;
  createdAt: string;
  previousStreak: number;
  triggers: TriggerType[];
  timeOfDay: TimeOfDay;
  whatHappened: string;
  recoveryPlan: string;
}

export interface RecoveryState {
  version: number;
  startedAt: string; // ISO date of recovery start
  bestStreakOverride: number;
  dayLogs: Record<string, DayLog>;
  urges: UrgeEntry[];
  journalEntries: JournalEntry[];
  challenges: ChallengeItem[];
  reminders: ReminderItem[];
  relapses: RelapseRecord[];
  activeRecoveryPlan: {
    plan: string;
    createdAt: string;
    focusTriggers: TriggerType[];
  } | null;
}

export interface StreakMetrics {
  currentStreak: number;
  longestStreak: number;
  totalCleanDays: number;
  totalLoggedDays: number;
  totalResistedUrges: number;
  cleanRatePercent: number;
  sosCompletions: number;
}

export type CameraSnapMode = 'boundary' | 'habit' | 'grounding';

export interface ProofSnap {
  id: string;
  dateKey: string;
  createdAt: string;
  mode: CameraSnapMode;
  imageDataUrl: string;
  recognizedCue: string;
  coachFeedback: string;
  linkedChallengeId?: string;
}

export interface AiCoachAnalysis {
  headline: string;
  riskWindow: string;
  strengthPattern: string;
  todaysFocusAction: string;
  suggestedAdjustments: string[];
  recommendedChallengeId?: string;
  recommendedSosMode: '4-7-8' | 'box' | 'sigh';
}
