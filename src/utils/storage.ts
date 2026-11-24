import type { RecoveryState } from '../types/recovery';
import { createBlankState, toLocalDateKey } from './recoveryEngine';

const STORAGE_KEY = 'stayhard_state_v2';

export function loadRecoveryState(): RecoveryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createBlankState(toLocalDateKey());
      saveRecoveryState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<RecoveryState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.dayLogs ||
      !Array.isArray(parsed.urges) ||
      !Array.isArray(parsed.journalEntries) ||
      !Array.isArray(parsed.challenges) ||
      !Array.isArray(parsed.reminders)
    ) {
      return createBlankState(toLocalDateKey());
    }
    return {
      version: parsed.version ?? 1,
      startedAt: parsed.startedAt ?? new Date().toISOString(),
      bestStreakOverride: parsed.bestStreakOverride ?? 0,
      dayLogs: parsed.dayLogs,
      urges: parsed.urges,
      journalEntries: parsed.journalEntries,
      challenges: parsed.challenges,
      reminders: parsed.reminders,
      relapses: Array.isArray(parsed.relapses) ? parsed.relapses : [],
      activeRecoveryPlan: parsed.activeRecoveryPlan ?? null,
    };
  } catch {
    return createBlankState(toLocalDateKey());
  }
}

export function saveRecoveryState(state: RecoveryState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetToBlankState(): RecoveryState {
  const blank = createBlankState(toLocalDateKey());
  saveRecoveryState(blank);
  return blank;
}

export function validateImportedState(rawJson: string): RecoveryState | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<RecoveryState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.dayLogs !== 'object' ||
      !Array.isArray(parsed.urges) ||
      !Array.isArray(parsed.journalEntries) ||
      !Array.isArray(parsed.challenges) ||
      !Array.isArray(parsed.reminders)
    ) {
      return null;
    }
    return {
      version: parsed.version ?? 1,
      startedAt: parsed.startedAt ?? new Date().toISOString(),
      bestStreakOverride: parsed.bestStreakOverride ?? 0,
      dayLogs: parsed.dayLogs,
      urges: parsed.urges,
      journalEntries: parsed.journalEntries,
      challenges: parsed.challenges,
      reminders: parsed.reminders,
      relapses: Array.isArray(parsed.relapses) ? parsed.relapses : [],
      activeRecoveryPlan: parsed.activeRecoveryPlan ?? null,
    };
  } catch {
    return null;
  }
}
