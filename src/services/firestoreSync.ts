import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clampDateKey,
  clampText,
  sanitizeChallengeFields,
  sanitizeDayLogFields,
  sanitizeId,
  sanitizeJournalFields,
  sanitizeRelapseFields,
  sanitizeReminderFields,
  sanitizeUrgeFields,
  sanitizeUserProfileFields,
} from '../lib/payloadValidation';
import type {
  ChallengeItem,
  DayLog,
  DayStatus,
  JournalEmotion,
  JournalEntry,
  RecoveryState,
  RelapseRecord,
  ReminderItem,
  TimeOfDay,
  TriggerType,
  UrgeEntry,
  UrgeOutcome,
} from '../types/recovery';
import {
  DEFAULT_CHALLENGES,
  DEFAULT_REMINDERS,
  createBlankState,
  toLocalDateKey,
} from '../utils/recoveryEngine';

function tsToIso(value: unknown, fallback: string): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return fallback;
}

function hasAnyPersonalLocalData(localState: RecoveryState): boolean {
  return (
    Object.keys(localState.dayLogs).length > 0 ||
    localState.urges.length > 0 ||
    localState.journalEntries.length > 0 ||
    localState.relapses.length > 0 ||
    localState.activeRecoveryPlan !== null
  );
}

async function commitOperationsInBatches(
  operations: Array<(batch: ReturnType<typeof writeBatch>) => void>
) {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = operations.slice(i, i + CHUNK_SIZE);
    for (const apply of slice) {
      apply(batch);
    }
    await batch.commit();
  }
}

/**
 * Ensures /users/{uid} exists first (required by the Master Gate rule) and seeds starter
 * challenges & reminders — or migrates existing local device logs into a new cloud account.
 */
export async function ensureUserAccountInitialized(
  uid: string,
  displayName: string,
  localCandidate?: RecoveryState | null
): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      return;
    }

    const shouldMigrate = Boolean(localCandidate && hasAnyPersonalLocalData(localCandidate));
    const sourceState = shouldMigrate && localCandidate ? localCandidate : createBlankState();

    const profilePayload = sanitizeUserProfileFields({
      uid,
      displayName,
      activePlanText: sourceState.activeRecoveryPlan?.plan ?? '',
      activePlanDateKey: sourceState.activeRecoveryPlan?.createdAt
        ? sourceState.activeRecoveryPlan.createdAt.slice(0, 10)
        : '',
      activePlanTriggers: sourceState.activeRecoveryPlan?.focusTriggers ?? [],
    });

    // Step 1: Create parent /users/{uid} first so subcollection Master Gate exists() passes
    await setDoc(userRef, {
      ...profilePayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Step 2: Seed starter or migrated subcollection documents
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    const challengesToSeed =
      sourceState.challenges.length > 0 ? sourceState.challenges : DEFAULT_CHALLENGES;
    for (const ch of challengesToSeed) {
      const chId = sanitizeId(ch.id, 'ch');
      const chRef = doc(db, 'users', uid, 'challenges', chId);
      const clean = sanitizeChallengeFields({
        uid,
        title: ch.title,
        category: ch.category,
        targetDetail: ch.targetDetail,
        active: ch.active,
      });
      ops.push((batch) =>
        batch.set(chRef, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    const remindersToSeed =
      sourceState.reminders.length > 0 ? sourceState.reminders : DEFAULT_REMINDERS;
    for (const rem of remindersToSeed) {
      const remId = sanitizeId(rem.id, 'rem');
      const remRef = doc(db, 'users', uid, 'reminders', remId);
      const clean = sanitizeReminderFields({
        uid,
        title: rem.title,
        time: rem.time,
        days: rem.days,
        enabled: rem.enabled,
        type: rem.type,
      });
      ops.push((batch) =>
        batch.set(remRef, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    if (shouldMigrate) {
      for (const [rawDateKey, log] of Object.entries(sourceState.dayLogs)) {
        const clean = sanitizeDayLogFields({
          uid,
          dateKey: log.dateKey || rawDateKey,
          status: log.status,
          mood: log.mood,
          energy: log.energy,
          focus: log.focus,
          note: log.note,
          completedChallengeIds: log.completedChallengeIds,
        });
        const logRef = doc(db, 'users', uid, 'dayLogs', clean.dateKey);
        ops.push((batch) =>
          batch.set(logRef, {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const urge of sourceState.urges) {
        const uId = sanitizeId(urge.id, 'u');
        const uRef = doc(db, 'users', uid, 'urges', uId);
        const clean = sanitizeUrgeFields({
          uid,
          dateKey: urge.dateKey,
          trigger: urge.trigger,
          intensity: urge.intensity,
          timeOfDay: urge.timeOfDay,
          outcome: urge.outcome,
          actionTaken: urge.actionTaken,
        });
        ops.push((batch) =>
          batch.set(uRef, {
            ...clean,
            createdAt: serverTimestamp(),
          })
        );
      }

      for (const entry of sourceState.journalEntries) {
        const jId = sanitizeId(entry.id, 'j');
        const jRef = doc(db, 'users', uid, 'journalEntries', jId);
        const clean = sanitizeJournalFields({
          uid,
          dateKey: entry.dateKey,
          title: entry.title,
          emotion: entry.emotion,
          trigger: entry.trigger,
          body: entry.body,
        });
        ops.push((batch) =>
          batch.set(jRef, {
            ...clean,
            createdAt: serverTimestamp(),
          })
        );
      }

      for (const rel of sourceState.relapses) {
        const rId = sanitizeId(rel.id, 'rel');
        const rRef = doc(db, 'users', uid, 'relapses', rId);
        const clean = sanitizeRelapseFields({
          uid,
          dateKey: rel.dateKey,
          triggers: rel.triggers,
          timeOfDay: rel.timeOfDay,
          whatHappened: rel.whatHappened,
          recoveryPlan: rel.recoveryPlan,
          previousStreak: rel.previousStreak,
        });
        ops.push((batch) =>
          batch.set(rRef, {
            ...clean,
            createdAt: serverTimestamp(),
          })
        );
      }
    }

    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToUserRecoveryState(
  uid: string,
  onStateUpdate: (state: RecoveryState) => void,
  onSyncReady?: () => void
): () => void {
  const base = createBlankState();
  let startedAt = base.startedAt;
  let activeRecoveryPlan: RecoveryState['activeRecoveryPlan'] = null;
  let dayLogs: Record<string, DayLog> = {};
  let challenges: ChallengeItem[] = [];
  let urges: UrgeEntry[] = [];
  let journalEntries: JournalEntry[] = [];
  let relapses: RelapseRecord[] = [];
  let reminders: ReminderItem[] = [];

  let readyFlags = {
    profile: false,
    dayLogs: false,
    challenges: false,
    urges: false,
    journal: false,
    relapses: false,
    reminders: false,
  };

  const emit = () => {
    onStateUpdate({
      version: 1,
      startedAt,
      bestStreakOverride: 0,
      dayLogs,
      urges,
      journalEntries,
      challenges,
      reminders,
      relapses,
      activeRecoveryPlan,
    });
    if (
      onSyncReady &&
      readyFlags.profile &&
      readyFlags.dayLogs &&
      readyFlags.challenges &&
      readyFlags.urges &&
      readyFlags.journal &&
      readyFlags.relapses &&
      readyFlags.reminders
    ) {
      onSyncReady();
    }
  };

  const profilePath = `users/${uid}`;
  const unsubProfile = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      readyFlags.profile = true;
      if (snap.exists()) {
        const d = snap.data();
        startedAt = tsToIso(d.createdAt, startedAt);
        const planText = typeof d.activePlanText === 'string' ? d.activePlanText : '';
        if (planText.trim()) {
          activeRecoveryPlan = {
            plan: planText,
            createdAt:
              typeof d.activePlanDateKey === 'string' && d.activePlanDateKey
                ? `${d.activePlanDateKey}T12:00:00.000Z`
                : tsToIso(d.updatedAt, new Date().toISOString()),
            focusTriggers: Array.isArray(d.activePlanTriggers)
              ? (d.activePlanTriggers as TriggerType[])
              : ['Stress'],
          };
        } else {
          activeRecoveryPlan = null;
        }
      }
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.GET, profilePath)
  );

  const dayLogsPath = `users/${uid}/dayLogs`;
  const unsubDayLogs = onSnapshot(
    query(collection(db, 'users', uid, 'dayLogs'), where('uid', '==', uid)),
    (snap) => {
      readyFlags.dayLogs = true;
      const next: Record<string, DayLog> = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const dateKey = String(d.dateKey ?? docSnap.id);
        next[dateKey] = {
          dateKey,
          status: (d.status as Exclude<DayStatus, 'unlogged'>) || 'clean',
          mood: Number(d.mood ?? 4),
          energy: Number(d.energy ?? 4),
          focus: Number(d.focus ?? 4),
          note: String(d.note ?? ''),
          completedChallengeIds: Array.isArray(d.completedChallengeIds)
            ? d.completedChallengeIds.map(String)
            : [],
          updatedAt: tsToIso(d.updatedAt, new Date().toISOString()),
        };
      });
      dayLogs = next;
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, dayLogsPath)
  );

  const challengesPath = `users/${uid}/challenges`;
  const unsubChallenges = onSnapshot(
    query(collection(db, 'users', uid, 'challenges'), where('uid', '==', uid)),
    (snap) => {
      readyFlags.challenges = true;
      const items: Array<ChallengeItem & { _sort: string }> = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          title: String(d.title ?? ''),
          category: (d.category as ChallengeItem['category']) || 'Mind',
          targetDetail: String(d.targetDetail ?? ''),
          active: Boolean(d.active ?? true),
          _sort: tsToIso(d.createdAt, docSnap.id),
        });
      });
      items.sort((a, b) => a._sort.localeCompare(b._sort));
      challenges = items.map(({ _sort: _, ...rest }) => rest);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, challengesPath)
  );

  const urgesPath = `users/${uid}/urges`;
  const unsubUrges = onSnapshot(
    query(collection(db, 'users', uid, 'urges'), where('uid', '==', uid)),
    (snap) => {
      readyFlags.urges = true;
      const items: UrgeEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          dateKey: String(d.dateKey ?? ''),
          timestamp: tsToIso(d.createdAt, new Date().toISOString()),
          trigger: (d.trigger as TriggerType) || 'Stress',
          intensity: Number(d.intensity ?? 5),
          timeOfDay: (d.timeOfDay as TimeOfDay) || 'Evening',
          outcome: (d.outcome as UrgeOutcome) || 'resisted',
          actionTaken: typeof d.actionTaken === 'string' && d.actionTaken ? d.actionTaken : undefined,
        });
      });
      items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      urges = items;
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, urgesPath)
  );

  const journalPath = `users/${uid}/journalEntries`;
  const unsubJournal = onSnapshot(
    query(collection(db, 'users', uid, 'journalEntries'), where('uid', '==', uid)),
    (snap) => {
      readyFlags.journal = true;
      const items: JournalEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          dateKey: String(d.dateKey ?? ''),
          createdAt: tsToIso(d.createdAt, new Date().toISOString()),
          title: String(d.title ?? ''),
          emotion: (d.emotion as JournalEmotion) || 'Calm',
          trigger:
            typeof d.trigger === 'string' && d.trigger
              ? (d.trigger as TriggerType)
              : undefined,
          body: String(d.body ?? ''),
        });
      });
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      journalEntries = items;
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, journalPath)
  );

  const relapsesPath = `users/${uid}/relapses`;
  const unsubRelapses = onSnapshot(
    query(collection(db, 'users', uid, 'relapses'), where('uid', '==', uid)),
    (snap) => {
      readyFlags.relapses = true;
      const items: RelapseRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          dateKey: String(d.dateKey ?? ''),
          createdAt: tsToIso(d.createdAt, new Date().toISOString()),
          previousStreak: Number(d.previousStreak ?? 0),
          triggers: Array.isArray(d.triggers)
            ? (d.triggers as TriggerType[])
            : ['Stress'],
          timeOfDay: (d.timeOfDay as TimeOfDay) || 'Late Night',
          whatHappened: String(d.whatHappened ?? ''),
          recoveryPlan: String(d.recoveryPlan ?? ''),
        });
      });
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      relapses = items;
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, relapsesPath)
  );

  const remindersPath = `users/${uid}/reminders`;
  const unsubReminders = onSnapshot(
    query(collection(db, 'users', uid, 'reminders'), where('uid', '==', uid)),
    (snap) => {
      readyFlags.reminders = true;
      const items: Array<ReminderItem & { _sort: string }> = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          title: String(d.title ?? ''),
          time: String(d.time ?? '09:00'),
          days: Array.isArray(d.days) ? d.days.map(String) : ['Mon'],
          enabled: Boolean(d.enabled),
          type: (d.type as ReminderItem['type']) || 'checkin',
          _sort: tsToIso(d.createdAt, docSnap.id),
        });
      });
      items.sort((a, b) => a._sort.localeCompare(b._sort));
      reminders = items.map(({ _sort: _, ...rest }) => rest);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, remindersPath)
  );

  return () => {
    unsubProfile();
    unsubDayLogs();
    unsubChallenges();
    unsubUrges();
    unsubJournal();
    unsubRelapses();
    unsubReminders();
  };
}

export async function saveDayLogInFirestore(
  uid: string,
  dateKey: string,
  payload: {
    status: Exclude<DayStatus, 'unlogged'>;
    mood: number;
    energy: number;
    focus: number;
    note: string;
  }
): Promise<void> {
  const safeDateKey = clampDateKey(dateKey, toLocalDateKey());
  const path = `users/${uid}/dayLogs/${safeDateKey}`;
  const ref = doc(db, 'users', uid, 'dayLogs', safeDateKey);

  try {
    const existing = await getDoc(ref);
    const clean = sanitizeDayLogFields({
      uid,
      dateKey: safeDateKey,
      status: payload.status,
      mood: payload.mood,
      energy: payload.energy,
      focus: payload.focus,
      note: payload.note,
      completedChallengeIds: existing.exists()
        ? (existing.data().completedChallengeIds as string[]) || []
        : [],
    });

    if (existing.exists()) {
      await updateDoc(ref, {
        status: clean.status,
        mood: clean.mood,
        energy: clean.energy,
        focus: clean.focus,
        note: clean.note,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleChallengeInFirestore(
  uid: string,
  dateKey: string,
  challengeId: string
): Promise<void> {
  const safeDateKey = clampDateKey(dateKey, toLocalDateKey());
  const safeChallengeId = sanitizeId(challengeId, 'ch');
  const path = `users/${uid}/dayLogs/${safeDateKey}`;
  const ref = doc(db, 'users', uid, 'dayLogs', safeDateKey);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const currentIds: string[] = Array.isArray(existing.data().completedChallengeIds)
        ? existing.data().completedChallengeIds.map(String)
        : [];
      const nextIds = currentIds.includes(safeChallengeId)
        ? currentIds.filter((id) => id !== safeChallengeId)
        : [...currentIds, safeChallengeId].slice(0, 50);

      await updateDoc(ref, {
        completedChallengeIds: nextIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      const clean = sanitizeDayLogFields({
        uid,
        dateKey: safeDateKey,
        status: 'clean',
        mood: 4,
        energy: 4,
        focus: 4,
        note: '',
        completedChallengeIds: [safeChallengeId],
      });
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addChallengeInFirestore(
  uid: string,
  challenge: Omit<ChallengeItem, 'id' | 'active'>
): Promise<void> {
  const id = sanitizeId(`custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'ch');
  const path = `users/${uid}/challenges/${id}`;
  try {
    const clean = sanitizeChallengeFields({
      uid,
      title: challenge.title,
      category: challenge.category,
      targetDetail: challenge.targetDetail,
      active: true,
    });
    await setDoc(doc(db, 'users', uid, 'challenges', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChallengeInFirestore(
  uid: string,
  challengeId: string
): Promise<void> {
  const safeId = sanitizeId(challengeId, 'ch');
  const path = `users/${uid}/challenges/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'challenges', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function logUrgeInFirestore(
  uid: string,
  input: {
    dateKey: string;
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    outcome: UrgeOutcome;
    actionTaken?: string;
  }
): Promise<void> {
  const id = sanitizeId(`u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'u');
  const path = `users/${uid}/urges/${id}`;
  try {
    const clean = sanitizeUrgeFields({
      uid,
      dateKey: input.dateKey,
      trigger: input.trigger,
      intensity: input.intensity,
      timeOfDay: input.timeOfDay,
      outcome: input.outcome,
      actionTaken: input.actionTaken,
    });
    await setDoc(doc(db, 'users', uid, 'urges', id), {
      ...clean,
      createdAt: serverTimestamp(),
    });

    if (input.outcome === 'resisted' || input.outcome === 'redirected') {
      const dayRef = doc(db, 'users', uid, 'dayLogs', clean.dateKey);
      const daySnap = await getDoc(dayRef);
      if (!daySnap.exists()) {
        const cleanDay = sanitizeDayLogFields({
          uid,
          dateKey: clean.dateKey,
          status: 'resisted',
          mood: 4,
          energy: 4,
          focus: 4,
          note: '',
          completedChallengeIds: [],
        });
        await setDoc(dayRef, {
          ...cleanDay,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addJournalInFirestore(
  uid: string,
  input: {
    dateKey: string;
    title: string;
    emotion: JournalEmotion;
    trigger?: TriggerType;
    body: string;
  }
): Promise<void> {
  const id = sanitizeId(`j-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'j');
  const path = `users/${uid}/journalEntries/${id}`;
  try {
    const clean = sanitizeJournalFields({
      uid,
      dateKey: input.dateKey,
      title: input.title,
      emotion: input.emotion,
      trigger: input.trigger,
      body: input.body,
    });
    await setDoc(doc(db, 'users', uid, 'journalEntries', id), {
      ...clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteJournalInFirestore(
  uid: string,
  entryId: string
): Promise<void> {
  const safeId = sanitizeId(entryId, 'j');
  const path = `users/${uid}/journalEntries/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'journalEntries', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordRelapseInFirestore(
  uid: string,
  input: {
    dateKey: string;
    previousStreak: number;
    triggers: TriggerType[];
    timeOfDay: TimeOfDay;
    whatHappened: string;
    recoveryPlan: string;
  }
): Promise<void> {
  const safeDateKey = clampDateKey(input.dateKey, toLocalDateKey());
  const relId = sanitizeId(`rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'rel');
  const urgeId = sanitizeId(`u-rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'u');
  const path = `users/${uid}/relapses/${relId}`;

  try {
    const cleanRelapse = sanitizeRelapseFields({
      uid,
      dateKey: safeDateKey,
      triggers: input.triggers,
      timeOfDay: input.timeOfDay,
      whatHappened: input.whatHappened,
      recoveryPlan: input.recoveryPlan,
      previousStreak: input.previousStreak,
    });

    const cleanUrge = sanitizeUrgeFields({
      uid,
      dateKey: safeDateKey,
      trigger: (cleanRelapse.triggers[0] as TriggerType) || 'Stress',
      intensity: 8,
      timeOfDay: input.timeOfDay,
      outcome: 'slipped',
      actionTaken: 'Created compassionate recovery plan',
    });

    const dayRef = doc(db, 'users', uid, 'dayLogs', safeDateKey);
    const existingDay = await getDoc(dayRef);

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'relapses', relId), {
      ...cleanRelapse,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'urges', urgeId), {
      ...cleanUrge,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', uid), {
      activePlanText: clampText(cleanRelapse.recoveryPlan, 500, ''),
      activePlanDateKey: safeDateKey,
      activePlanTriggers: cleanRelapse.triggers,
      updatedAt: serverTimestamp(),
    });

    if (existingDay.exists()) {
      batch.update(dayRef, {
        status: 'relapse',
        note: cleanRelapse.whatHappened,
        updatedAt: serverTimestamp(),
      });
    } else {
      const cleanDay = sanitizeDayLogFields({
        uid,
        dateKey: safeDateKey,
        status: 'relapse',
        mood: 2,
        energy: 2,
        focus: 2,
        note: cleanRelapse.whatHappened,
        completedChallengeIds: [],
      });
      batch.set(dayRef, {
        ...cleanDay,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addReminderInFirestore(
  uid: string,
  reminder: Omit<ReminderItem, 'id'>
): Promise<void> {
  const id = sanitizeId(`rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'rem');
  const path = `users/${uid}/reminders/${id}`;
  try {
    const clean = sanitizeReminderFields({
      uid,
      title: reminder.title,
      time: reminder.time,
      days: reminder.days,
      enabled: reminder.enabled,
      type: reminder.type,
    });
    await setDoc(doc(db, 'users', uid, 'reminders', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleReminderInFirestore(
  uid: string,
  reminderId: string,
  nextEnabled: boolean
): Promise<void> {
  const safeId = sanitizeId(reminderId, 'rem');
  const path = `users/${uid}/reminders/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'reminders', safeId), {
      enabled: Boolean(nextEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReminderInFirestore(
  uid: string,
  reminderId: string
): Promise<void> {
  const safeId = sanitizeId(reminderId, 'rem');
  const path = `users/${uid}/reminders/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reminders', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function clearSubcollection(uid: string, subName: string) {
  const path = `users/${uid}/${subName}`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, subName), where('uid', '==', uid))
    );
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    snap.forEach((d) => {
      ops.push((batch) => batch.delete(d.ref));
    });
    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function eraseAllCloudUserData(
  uid: string,
  displayName: string
): Promise<void> {
  try {
    await Promise.all([
      clearSubcollection(uid, 'dayLogs'),
      clearSubcollection(uid, 'challenges'),
      clearSubcollection(uid, 'urges'),
      clearSubcollection(uid, 'journalEntries'),
      clearSubcollection(uid, 'relapses'),
      clearSubcollection(uid, 'reminders'),
    ]);

    await updateDoc(doc(db, 'users', uid), {
      activePlanText: '',
      activePlanDateKey: '',
      activePlanTriggers: [],
      updatedAt: serverTimestamp(),
    });

    // Re-seed clean default challenges and reminders (zero streaks/logs)
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    for (const ch of DEFAULT_CHALLENGES) {
      const chId = sanitizeId(ch.id, 'ch');
      const clean = sanitizeChallengeFields({
        uid,
        title: ch.title,
        category: ch.category,
        targetDetail: ch.targetDetail,
        active: ch.active,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'challenges', chId), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
    for (const rem of DEFAULT_REMINDERS) {
      const remId = sanitizeId(rem.id, 'rem');
      const clean = sanitizeReminderFields({
        uid,
        title: rem.title,
        time: rem.time,
        days: rem.days,
        enabled: rem.enabled,
        type: rem.type,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'reminders', remId), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
    await commitOperationsInBatches(ops);
    void displayName;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function importBackupToFirestore(
  uid: string,
  backup: RecoveryState
): Promise<void> {
  try {
    await Promise.all([
      clearSubcollection(uid, 'dayLogs'),
      clearSubcollection(uid, 'challenges'),
      clearSubcollection(uid, 'urges'),
      clearSubcollection(uid, 'journalEntries'),
      clearSubcollection(uid, 'relapses'),
      clearSubcollection(uid, 'reminders'),
    ]);

    await updateDoc(doc(db, 'users', uid), {
      activePlanText: clampText(backup.activeRecoveryPlan?.plan ?? '', 500, ''),
      activePlanDateKey: backup.activeRecoveryPlan?.createdAt
        ? clampDateKey(backup.activeRecoveryPlan.createdAt.slice(0, 10), '')
        : '',
      activePlanTriggers: (backup.activeRecoveryPlan?.focusTriggers ?? [])
        .slice(0, 7)
        .map((t) => clampText(t, 40, 'Stress')),
      updatedAt: serverTimestamp(),
    });

    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    const challenges =
      backup.challenges.length > 0 ? backup.challenges : DEFAULT_CHALLENGES;
    for (const ch of challenges) {
      const chId = sanitizeId(ch.id, 'ch');
      const clean = sanitizeChallengeFields({
        uid,
        title: ch.title,
        category: ch.category,
        targetDetail: ch.targetDetail,
        active: ch.active,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'challenges', chId), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    const reminders =
      backup.reminders.length > 0 ? backup.reminders : DEFAULT_REMINDERS;
    for (const rem of reminders) {
      const remId = sanitizeId(rem.id, 'rem');
      const clean = sanitizeReminderFields({
        uid,
        title: rem.title,
        time: rem.time,
        days: rem.days,
        enabled: rem.enabled,
        type: rem.type,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'reminders', remId), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    for (const [rawDk, log] of Object.entries(backup.dayLogs)) {
      const clean = sanitizeDayLogFields({
        uid,
        dateKey: log.dateKey || rawDk,
        status: log.status,
        mood: log.mood,
        energy: log.energy,
        focus: log.focus,
        note: log.note,
        completedChallengeIds: log.completedChallengeIds,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'dayLogs', clean.dateKey), {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    for (const urge of backup.urges) {
      const uId = sanitizeId(urge.id, 'u');
      const clean = sanitizeUrgeFields({
        uid,
        dateKey: urge.dateKey,
        trigger: urge.trigger,
        intensity: urge.intensity,
        timeOfDay: urge.timeOfDay,
        outcome: urge.outcome,
        actionTaken: urge.actionTaken,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'urges', uId), {
          ...clean,
          createdAt: serverTimestamp(),
        })
      );
    }

    for (const entry of backup.journalEntries) {
      const jId = sanitizeId(entry.id, 'j');
      const clean = sanitizeJournalFields({
        uid,
        dateKey: entry.dateKey,
        title: entry.title,
        emotion: entry.emotion,
        trigger: entry.trigger,
        body: entry.body,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'journalEntries', jId), {
          ...clean,
          createdAt: serverTimestamp(),
        })
      );
    }

    for (const rel of backup.relapses) {
      const rId = sanitizeId(rel.id, 'rel');
      const clean = sanitizeRelapseFields({
        uid,
        dateKey: rel.dateKey,
        triggers: rel.triggers,
        timeOfDay: rel.timeOfDay,
        whatHappened: rel.whatHappened,
        recoveryPlan: rel.recoveryPlan,
        previousStreak: rel.previousStreak,
      });
      ops.push((batch) =>
        batch.set(doc(db, 'users', uid, 'relapses', rId), {
          ...clean,
          createdAt: serverTimestamp(),
        })
      );
    }

    await commitOperationsInBatches(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}
