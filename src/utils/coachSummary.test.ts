import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCoachRecordSummary } from './coachSummary';
import {
  calculateStreaks,
  createBlankState,
  logUrgeEvent,
  recordDayStatus,
} from './recoveryEngine';

test('buildCoachRecordSummary aggregates real records accurately with zero fabricated data', () => {
  const todayKey = '2026-11-25';
  let state = createBlankState(todayKey);

  // Blank start should produce 0 metrics and empty arrays
  const blankMetrics = calculateStreaks(state, todayKey);
  const blankSummary = buildCoachRecordSummary(state, blankMetrics, 0, todayKey);
  assert.equal(blankSummary.currentStreak, 0);
  assert.equal(blankSummary.recentDays.length, 0);
  assert.equal(blankSummary.triggerStats.length, 0);
  assert.equal(blankSummary.proofSnapsCount, 0);

  // Add real logs and urges
  state = recordDayStatus(state, '2026-11-24', {
    status: 'clean',
    mood: 4,
    energy: 3,
    focus: 4,
    note: 'Kept phone outside bedroom',
  });
  state = recordDayStatus(state, todayKey, {
    status: 'resisted',
    mood: 5,
    energy: 4,
    focus: 5,
    note: 'Walked outside when stressed',
  });
  state = logUrgeEvent(state, {
    dateKey: todayKey,
    trigger: 'Stress',
    intensity: 7,
    timeOfDay: 'Evening',
    outcome: 'resisted',
    actionTaken: 'SOS 5-min breathing',
  });

  const metrics = calculateStreaks(state, todayKey);
  const summary = buildCoachRecordSummary(state, metrics, 2, todayKey);
  assert.equal(summary.currentStreak, 2);
  assert.equal(summary.recentDays.length, 2);
  assert.equal(summary.triggerStats[0]?.trigger, 'Stress');
  assert.equal(summary.sosCompletions, 1);
  assert.equal(summary.proofSnapsCount, 2);
});
