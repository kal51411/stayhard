import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addJournalEntry,
  calculateStreaks,
  createBlankState,
  createSeedState,
  deleteJournalEntry,
  formatTimerSeconds,
  getDailyTrendData,
  getTriggerBreakdown,
  logUrgeEvent,
  recordDayStatus,
  recordRelapseWithPlan,
  toggleChallengeForDate,
} from './recoveryEngine';

test('calculateStreaks computes current, longest, and clean rate from seed state', () => {
  const todayKey = '2026-11-24';
  const seed = createSeedState(todayKey);
  const metrics = calculateStreaks(seed, todayKey);

  // Days -9 through -1 are 9 consecutive clean/resisted days; today (-0) is unlogged yet
  assert.equal(metrics.currentStreak, 9);
  assert.equal(metrics.longestStreak, 9);
  assert.equal(metrics.totalCleanDays, 12);
  assert.equal(metrics.totalLoggedDays, 13);
  assert.equal(metrics.totalResistedUrges, 4);
});

test('marking today clean increments current streak and updates longest streak', () => {
  const todayKey = '2026-11-24';
  const seed = createSeedState(todayKey);
  const updated = recordDayStatus(seed, todayKey, { status: 'clean', mood: 5 });
  const metrics = calculateStreaks(updated, todayKey);

  assert.equal(metrics.currentStreak, 10);
  assert.equal(metrics.longestStreak, 10);
});

test('relapse recovery preserves longest streak and resets current streak to 0', () => {
  const todayKey = '2026-11-24';
  const seed = createSeedState(todayKey);
  const next = recordRelapseWithPlan(seed, {
    dateKey: todayKey,
    triggers: ['Late-Night Phone Use', 'Fatigue'],
    timeOfDay: 'Late Night',
    whatHappened: 'Fatigue led to mindless scrolling.',
    recoveryPlan: 'Enable bedtime lock at 10 PM and leave phone in living room.',
  });

  const metrics = calculateStreaks(next, todayKey);
  assert.equal(metrics.currentStreak, 0);
  assert.equal(metrics.longestStreak, 9);
  assert.equal(next.relapses.length, 2);
  assert.equal(
    next.activeRecoveryPlan?.plan,
    'Enable bedtime lock at 10 PM and leave phone in living room.'
  );
});

test('toggleChallengeForDate toggles challenge IDs cleanly without duplicates', () => {
  const todayKey = '2026-11-24';
  let state = createBlankState(todayKey);
  state = toggleChallengeForDate(state, todayKey, 'ch-exercise');
  assert.deepEqual(state.dayLogs[todayKey].completedChallengeIds, ['ch-exercise']);

  state = toggleChallengeForDate(state, todayKey, 'ch-meditation');
  assert.deepEqual(state.dayLogs[todayKey].completedChallengeIds, [
    'ch-exercise',
    'ch-meditation',
  ]);

  state = toggleChallengeForDate(state, todayKey, 'ch-exercise');
  assert.deepEqual(state.dayLogs[todayKey].completedChallengeIds, ['ch-meditation']);
});

test('logUrgeEvent records urge and updates trigger analytics', () => {
  const todayKey = '2026-11-24';
  let state = createBlankState(todayKey);
  state = logUrgeEvent(state, {
    dateKey: todayKey,
    trigger: 'Stress',
    intensity: 7,
    timeOfDay: 'Evening',
    outcome: 'resisted',
    actionTaken: 'Completed 5-minute SOS protocol',
  });

  const breakdown = getTriggerBreakdown(state.urges);
  assert.equal(breakdown.length, 1);
  assert.equal(breakdown[0].trigger, 'Stress');
  assert.equal(breakdown[0].resistedCount, 1);
  assert.equal(state.dayLogs[todayKey].status, 'resisted');
});

test('journal entry creation and deletion works cleanly', () => {
  const todayKey = '2026-11-24';
  let state = createBlankState(todayKey);
  state = addJournalEntry(state, {
    dateKey: todayKey,
    title: 'Clear evening',
    emotion: 'Calm',
    body: 'Stayed off social media after dinner.',
  });
  assert.equal(state.journalEntries.length, 1);
  const id = state.journalEntries[0].id;
  state = deleteJournalEntry(state, id);
  assert.equal(state.journalEntries.length, 0);
});

test('getDailyTrendData returns exact requested window length and formatTimerSeconds pads correctly', () => {
  const todayKey = '2026-11-24';
  const seed = createSeedState(todayKey);
  assert.equal(getDailyTrendData(seed, 7, todayKey).length, 7);
  assert.equal(getDailyTrendData(seed, 30, todayKey).length, 30);
  assert.equal(formatTimerSeconds(300), '05:00');
  assert.equal(formatTimerSeconds(65), '01:05');
  assert.equal(formatTimerSeconds(0), '00:00');
});

test('first-time blank state starts at zero and increments on Day 1 check-in', () => {
  const todayKey = '2026-11-24';
  const blank = createBlankState(todayKey);
  const initialMetrics = calculateStreaks(blank, todayKey);
  assert.equal(initialMetrics.currentStreak, 0);
  assert.equal(initialMetrics.longestStreak, 0);
  assert.equal(initialMetrics.totalCleanDays, 0);
  assert.equal(initialMetrics.cleanRatePercent, 0);

  const afterDayOne = recordDayStatus(blank, todayKey, { status: 'clean', mood: 5 });
  const nextMetrics = calculateStreaks(afterDayOne, todayKey);
  assert.equal(nextMetrics.currentStreak, 1);
  assert.equal(nextMetrics.longestStreak, 1);
  assert.equal(nextMetrics.totalCleanDays, 1);
  assert.equal(nextMetrics.cleanRatePercent, 100);
});
