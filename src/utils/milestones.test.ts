import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeWarriorRank,
  getDisciplineBadges,
  type FocusLockStats,
} from './milestones';
import { calculateStreaks, createBlankState, recordDayStatus } from './recoveryEngine';

test('computeWarriorRank returns Initiator at 0 days and progresses cleanly to Sovereign Mind', () => {
  const r0 = computeWarriorRank(0);
  assert.equal(r0.current.title, 'Initiator');
  assert.equal(r0.next?.title, 'Day One Spark');
  assert.equal(r0.daysToNext, 1);

  const r5 = computeWarriorRank(5);
  assert.equal(r5.current.title, 'Iron Will');
  assert.equal(r5.next?.title, 'Week Guardian');
  assert.equal(r5.daysToNext, 2);
  assert.equal(r5.progressPercent, 50);

  const r90 = computeWarriorRank(90);
  assert.equal(r90.current.title, 'Sovereign Mind');
  assert.equal(r90.next, null);
  assert.equal(r90.progressPercent, 100);
});

test('getDisciplineBadges unlocks achievements strictly from real user logs', () => {
  const blank = createBlankState();
  const focusEmpty: FocusLockStats = {
    totalMinutes: 0,
    sessionsCompleted: 0,
    lastDistractionLock: 'No Reels / Shorts',
  };
  const m0 = calculateStreaks(blank, '2026-11-25');
  const b0 = getDisciplineBadges(blank, m0, 0, focusEmpty);
  assert.equal(b0.filter((b) => b.unlocked).length, 0);

  const withDay1 = recordDayStatus(blank, '2026-11-25', {
    status: 'clean',
    mood: 4,
    energy: 4,
    focus: 4,
  });
  const m1 = calculateStreaks(withDay1, '2026-11-25');
  const focusDone: FocusLockStats = {
    totalMinutes: 45,
    sessionsCompleted: 1,
    lastDistractionLock: 'Single-Task Study',
  };
  const b1 = getDisciplineBadges(withDay1, m1, 1, focusDone);
  const unlockedIds = b1.filter((b) => b.unlocked).map((b) => b.id);
  assert.deepEqual(unlockedIds.sort(), ['b-camera', 'b-first-day', 'b-focus']);
});
