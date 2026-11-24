import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BLUEPRINT_LIMITS,
  sanitizeChallengeFields,
  sanitizeDayLogFields,
  sanitizeId,
  sanitizeJournalFields,
  sanitizeRelapseFields,
  sanitizeReminderFields,
  sanitizeUrgeFields,
  sanitizeUserProfileFields,
} from './src/lib/payloadValidation';

const rulesContent = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8'
);

test('firestore.rules enforces all Dirty Dozen structural security gates', () => {
  // 1. Default-deny catch-all at top
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  // 2. Requires email_verified == true across ownership checks
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);

  // 3. Prevents /users listing & enumeration
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);

  // 4. Master Gate parent existence check on all subcollections
  const subcollections = [
    'dayLogs',
    'challenges',
    'urges',
    'journalEntries',
    'relapses',
    'reminders',
  ];
  for (const sub of subcollections) {
    assert.match(rulesContent, new RegExp(`match /${sub}/\\{`));
    assert.match(
      rulesContent,
      new RegExp(`match /${sub}/\\{[a-zA-Z]+\\}[\\s\\S]*userProfileExists\\(userId\\)`)
    );
    // Secure list query evaluates existing().uid == request.auth.uid without get/exists
    assert.match(
      rulesContent,
      new RegExp(`match /${sub}/\\{[a-zA-Z]+\\}[\\s\\S]*allow list: if isVerifiedOwner\\(userId\\)\\s*&& existing\\(\\)\\.uid == request\\.auth\\.uid`)
    );
  }

  // 5. Path ID & timestamp invariants
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesContent, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesContent, /isValidId\(userId\)/);
});

test('payloadValidation sanitizers clamp Dirty Dozen oversized & malformed client payloads', () => {
  // ID poisoning guard
  const poisonedId = sanitizeId('../../../etc/passwd/' + 'x'.repeat(200), 'item');
  assert.ok(poisonedId.length <= BLUEPRINT_LIMITS.UID_MAX);
  assert.match(poisonedId, BLUEPRINT_LIMITS.ID_PATTERN);

  // UserProfile clamping
  const profile = sanitizeUserProfileFields({
    uid: 'user_123',
    displayName: 'A'.repeat(200),
    activePlanText: 'P'.repeat(900),
    activePlanDateKey: 'invalid-date',
    activePlanTriggers: ['Boredom', 'Stress', 'Fatigue', 'Social Media', 'Loneliness', 'Explicit Content', 'Late-Night Phone Use', 'Boredom'],
  });
  assert.equal(profile.displayName.length, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  assert.equal(profile.activePlanText.length, BLUEPRINT_LIMITS.ACTIVE_PLAN_TEXT_MAX);
  assert.equal(profile.activePlanDateKey, '');
  assert.equal(profile.activePlanTriggers.length, BLUEPRINT_LIMITS.ACTIVE_PLAN_TRIGGERS_MAX);

  // DayLog bounds
  const dayLog = sanitizeDayLogFields({
    uid: 'user_123',
    dateKey: '2026-11-24',
    status: 'clean',
    mood: 99,
    energy: -5,
    focus: 3,
    note: 'N'.repeat(3000),
    completedChallengeIds: Array.from({ length: 80 }, (_, i) => `ch-${i}`),
  });
  assert.equal(dayLog.mood, 5);
  assert.equal(dayLog.energy, 1);
  assert.equal(dayLog.note.length, BLUEPRINT_LIMITS.DAY_NOTE_MAX);
  assert.equal(dayLog.completedChallengeIds.length, BLUEPRINT_LIMITS.DAY_CHALLENGES_MAX);

  // Journal body DoW cap
  const journal = sanitizeJournalFields({
    uid: 'user_123',
    dateKey: '2026-11-24',
    title: 'T'.repeat(500),
    emotion: 'Calm',
    body: 'B'.repeat(10000),
  });
  assert.equal(journal.title.length, BLUEPRINT_LIMITS.JOURNAL_TITLE_MAX);
  assert.equal(journal.body.length, BLUEPRINT_LIMITS.JOURNAL_BODY_MAX);

  // Urge, Challenge, Relapse, Reminder sanitization
  const urge = sanitizeUrgeFields({
    uid: 'user_123',
    dateKey: '2026-11-24',
    trigger: 'Stress',
    intensity: 25,
    timeOfDay: 'Late Night',
    outcome: 'resisted',
    actionTaken: 'A'.repeat(500),
  });
  assert.equal(urge.intensity, 10);
  assert.equal(urge.actionTaken.length, BLUEPRINT_LIMITS.ACTION_TAKEN_MAX);

  const ch = sanitizeChallengeFields({
    uid: 'user_123',
    title: 'C'.repeat(300),
    category: 'Body',
    targetDetail: 'D'.repeat(300),
    active: true,
  });
  assert.equal(ch.title.length, BLUEPRINT_LIMITS.CHALLENGE_TITLE_MAX);
  assert.equal(ch.targetDetail.length, BLUEPRINT_LIMITS.CHALLENGE_DETAIL_MAX);

  const rel = sanitizeRelapseFields({
    uid: 'user_123',
    dateKey: '2026-11-24',
    triggers: [],
    timeOfDay: 'Late Night',
    whatHappened: '   ',
    recoveryPlan: 'R'.repeat(800),
    previousStreak: -4,
  });
  assert.deepEqual(rel.triggers, ['Stress']);
  assert.ok(rel.whatHappened.length >= 1);
  assert.equal(rel.recoveryPlan.length, BLUEPRINT_LIMITS.RELAPSE_PLAN_MAX);
  assert.equal(rel.previousStreak, 0);

  const rem = sanitizeReminderFields({
    uid: 'user_123',
    title: 'Reminder',
    time: 'bad-time',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Extra'],
    enabled: true,
    type: 'checkin',
  });
  assert.match(rem.time, BLUEPRINT_LIMITS.TIME_PATTERN);
  assert.equal(rem.days.length, BLUEPRINT_LIMITS.REMINDER_DAYS_MAX);
});
