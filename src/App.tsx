import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChallengeItem,
  DayStatus,
  JournalEmotion,
  NavTab,
  ProofSnap,
  RecoveryState,
  ReminderItem,
  TimeOfDay,
  TriggerType,
  UrgeOutcome,
} from './types/recovery';
import {
  addJournalEntry,
  calculateStreaks,
  createBlankState,
  deleteJournalEntry,
  logUrgeEvent,
  recordDayStatus,
  recordRelapseWithPlan,
  toLocalDateKey,
  toggleChallengeForDate,
} from './utils/recoveryEngine';
import {
  loadRecoveryState,
  resetToBlankState,
  saveRecoveryState,
} from './utils/storage';
import { sendLocalNotification } from './utils/notifications';
import {
  isHourlyQuoteDue,
  loadHourlyQuoteSettings,
  pickNextHourlyQuote,
  saveHourlyQuoteSettings,
  type HourlyQuoteSettings,
} from './utils/hourlyQuotes';
import { useAuth } from './contexts/AuthContext';
import {
  addChallengeInFirestore,
  addJournalInFirestore,
  addReminderInFirestore,
  deleteChallengeInFirestore,
  deleteJournalInFirestore,
  deleteReminderInFirestore,
  ensureUserAccountInitialized,
  eraseAllCloudUserData,
  importBackupToFirestore,
  logUrgeInFirestore,
  recordRelapseInFirestore,
  saveDayLogInFirestore,
  subscribeToUserRecoveryState,
  toggleChallengeInFirestore,
  toggleReminderInFirestore,
} from './services/firestoreSync';
import { loadProofSnaps, saveProofSnaps } from './utils/cameraSnaps';
import {
  loadFocusLockStats,
  recordFocusSprintComplete,
  type FocusLockStats,
} from './utils/milestones';
import { AuthView } from './components/AuthView';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { DailyTrackerView } from './components/DailyTrackerView';
import { UrgeSosView } from './components/UrgeSosView';
import { CameraCheckInView } from './components/CameraCheckInView';
import { AiCoachView } from './components/AiCoachView';
import { JournalTriggersView } from './components/JournalTriggersView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsRemindersView } from './components/SettingsRemindersView';
import { RelapseRecoveryModal } from './components/RelapseRecoveryModal';
import { FocusSanctuary3D } from './components/FocusSanctuary3D';
import { MovementStudioModal } from './components/MovementStudioModal';
import { BhagavadGitaModal } from './components/BhagavadGitaModal';
import { FocusSprintModal } from './components/FocusSprintModal';
import { StreakMilestonesModal } from './components/StreakMilestonesModal';

export default function App() {
  const { user, authReady, signOutUser } = useAuth();

  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [localState, setLocalState] = useState<RecoveryState>(() => loadRecoveryState());
  const [cloudState, setCloudState] = useState<RecoveryState>(() => createBlankState());
  const [cloudLoading, setCloudLoading] = useState<boolean>(false);
  const [fatalSyncError, setFatalSyncError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [relapseModalOpen, setRelapseModalOpen] = useState<boolean>(false);
  const [movementStudioOpen, setMovementStudioOpen] = useState<boolean>(false);
  const [gitaReaderOpen, setGitaReaderOpen] = useState<boolean>(false);
  const [focusLockOpen, setFocusLockOpen] = useState<boolean>(false);
  const [milestonesOpen, setMilestonesOpen] = useState<boolean>(false);
  const [sanctuaryConfig, setSanctuaryConfig] = useState<{
    open: boolean;
    initialMinutes: number;
    modeTitle: string;
    completeChallengeOnFinish: boolean;
  }>({
    open: false,
    initialMinutes: 5,
    modeTitle: '3D Nature Sanctuary',
    completeChallengeOnFinish: false,
  });
  const [dueReminderText, setDueReminderText] = useState<string | null>(null);
  const [lastTriggeredMinute, setLastTriggeredMinute] = useState<string>('');
  const [hourlyQuotes, setHourlyQuotes] = useState<HourlyQuoteSettings>(() =>
    loadHourlyQuoteSettings()
  );
  const [proofSnaps, setProofSnaps] = useState<ProofSnap[]>(() =>
    loadProofSnaps()
  );
  const [focusStats, setFocusStats] = useState<FocusLockStats>(() =>
    loadFocusLockStats()
  );

  const initializedUidRef = useRef<string | null>(null);

  useEffect(() => {
    saveHourlyQuoteSettings(hourlyQuotes);
  }, [hourlyQuotes]);

  useEffect(() => {
    saveProofSnaps(proofSnaps);
  }, [proofSnaps]);

  // Throw fatal Firestore permission/validation errors cleanly to ErrorBoundary
  if (fatalSyncError) {
    throw fatalSyncError;
  }

  const isCloudActive = Boolean(authReady && user && user.emailVerified);
  const state = isCloudActive ? cloudState : localState;

  // Persist offline/device-only logs locally when not running on live Cloud Vault
  useEffect(() => {
    if (!isCloudActive) {
      saveRecoveryState(localState);
    }
  }, [localState, isCloudActive]);

  // Initialize profile & subscribe to real-time Firestore collections when verified user logs in
  useEffect(() => {
    if (!isCloudActive || !user) {
      initializedUidRef.current = null;
      setCloudLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    setOfflineMode(false);
    setCloudLoading(true);

    const bootCloud = async () => {
      try {
        if (initializedUidRef.current !== user.uid) {
          const displayName =
            user.displayName || user.email?.split('@')[0] || 'Stayhard Member';
          const localSnapshot = loadRecoveryState();
          await ensureUserAccountInitialized(user.uid, displayName, localSnapshot);
          if (!cancelled) {
            initializedUidRef.current = user.uid;
            // Clear local backup copy once migrated so another account won't inherit it on sign-out
            setLocalState(resetToBlankState());
          }
        }

        if (cancelled) return;

        unsubscribe = subscribeToUserRecoveryState(
          user.uid,
          (nextCloudState) => {
            if (!cancelled) {
              setCloudState(nextCloudState);
            }
          },
          () => {
            if (!cancelled) {
              setCloudLoading(false);
            }
          }
        );
      } catch (err) {
        if (!cancelled) {
          setCloudLoading(false);
          setFatalSyncError(
            err instanceof Error ? err : new Error(String(err))
          );
        }
      }
    };

    void bootCloud();

    return () => {
      cancelled = true;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [isCloudActive, user]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  // Check enabled smart reminders every 20s while app is open (with 5-min catch-up window)
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const todayStr = toLocalDateKey(now);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });

      const due = state.reminders.find((r) => {
        if (!r.enabled || !r.days.includes(weekday)) return false;
        const [hh, mm] = r.time.split(':').map(Number);
        const remMinutes = hh * 60 + mm;
        const key = `${todayStr}:${r.id}:${r.time}`;
        if (lastTriggeredMinute === key) return false;
        return nowMinutes >= remMinutes && nowMinutes <= remMinutes + 5;
      });

      if (due) {
        const key = `${todayStr}:${due.id}:${due.time}`;
        setLastTriggeredMinute(key);
        setDueReminderText(`Reminder (${due.time}): ${due.title}`);
        void sendLocalNotification('Stayhard Reminder', due.title);
      }
    };
    checkReminders();
    const id = window.setInterval(checkReminders, 20000);
    return () => window.clearInterval(id);
  }, [state.reminders, lastTriggeredMinute]);

  // Fire hourly curated quotes via mobile/desktop notifications every 60 minutes & on app foreground resume
  useEffect(() => {
    const checkHourlyQuote = () => {
      const nowMs = Date.now();
      if (!isHourlyQuoteDue(hourlyQuotes, nowMs)) return;

      const { quote, index } = pickNextHourlyQuote(hourlyQuotes.lastQuoteIndex);
      setHourlyQuotes((prev) => ({
        ...prev,
        lastNotifiedAt: nowMs,
        lastQuoteIndex: index,
      }));
      setDueReminderText(`Hourly Quote: "${quote.quote}" — ${quote.author}`);
      void sendLocalNotification(
        'Stayhard · Hourly Quote',
        `"${quote.quote}" — ${quote.author}`,
        { tag: 'stayhard-hourly-quote', renotify: true }
      );
    };

    checkHourlyQuote();
    const intervalId = window.setInterval(checkHourlyQuote, 20000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        checkHourlyQuote();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [hourlyQuotes]);

  const todayKey = toLocalDateKey();
  const metrics = useMemo(() => calculateStreaks(state, todayKey), [state, todayKey]);

  const runCloudWrite = (task: Promise<void>) => {
    void task.catch((err) => {
      setFatalSyncError(err instanceof Error ? err : new Error(String(err)));
    });
  };

  const handleQuickMarkCleanToday = () => {
    if (isCloudActive && user) {
      runCloudWrite(
        saveDayLogInFirestore(user.uid, todayKey, {
          status: 'clean',
          mood: 4,
          energy: 4,
          focus: 4,
          note: state.dayLogs[todayKey]?.note ?? '',
        })
      );
      return;
    }
    setLocalState((prev) =>
      recordDayStatus(prev, todayKey, {
        status: 'clean',
        mood: 4,
        energy: 4,
        focus: 4,
      })
    );
  };

  const handleSaveDayLog = (
    dateKey: string,
    payload: {
      status: Exclude<DayStatus, 'unlogged'>;
      mood: number;
      energy: number;
      focus: number;
      note: string;
    }
  ) => {
    if (isCloudActive && user) {
      runCloudWrite(saveDayLogInFirestore(user.uid, dateKey, payload));
      return;
    }
    setLocalState((prev) => recordDayStatus(prev, dateKey, payload));
  };

  const handleToggleChallenge = (dateKey: string, challengeId: string) => {
    if (isCloudActive && user) {
      runCloudWrite(toggleChallengeInFirestore(user.uid, dateKey, challengeId));
      return;
    }
    setLocalState((prev) => toggleChallengeForDate(prev, dateKey, challengeId));
  };

  const handleMarkChallengeDoneToday = (challengeId: string, label: string) => {
    const alreadyDone =
      state.dayLogs[todayKey]?.completedChallengeIds?.includes(challengeId) ?? false;
    if (!alreadyDone) {
      handleToggleChallenge(todayKey, challengeId);
    }
    setDueReminderText(`Completed today: ${label}`);
  };

  const handleAddChallenge = (challenge: Omit<ChallengeItem, 'id' | 'active'>) => {
    if (isCloudActive && user) {
      runCloudWrite(addChallengeInFirestore(user.uid, challenge));
      return;
    }
    const item: ChallengeItem = {
      ...challenge,
      id: `custom-${Date.now()}`,
      active: true,
    };
    setLocalState((prev) => ({
      ...prev,
      challenges: [...prev.challenges, item],
    }));
  };

  const handleRemoveChallenge = (challengeId: string) => {
    if (isCloudActive && user) {
      runCloudWrite(deleteChallengeInFirestore(user.uid, challengeId));
      return;
    }
    setLocalState((prev) => ({
      ...prev,
      challenges: prev.challenges.filter((c) => c.id !== challengeId),
    }));
  };

  const handleLogUrge = (payload: {
    dateKey: string;
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    outcome: UrgeOutcome;
    actionTaken?: string;
  }) => {
    if (isCloudActive && user) {
      runCloudWrite(logUrgeInFirestore(user.uid, payload));
      return;
    }
    setLocalState((prev) => logUrgeEvent(prev, payload));
  };

  const handleCompleteSos = (payload: {
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    actionTaken: string;
  }) => {
    const urgePayload = {
      dateKey: todayKey,
      trigger: payload.trigger,
      intensity: payload.intensity,
      timeOfDay: payload.timeOfDay,
      outcome: 'resisted' as const,
      actionTaken: payload.actionTaken,
    };
    if (isCloudActive && user) {
      runCloudWrite(logUrgeInFirestore(user.uid, urgePayload));
      return;
    }
    setLocalState((prev) => logUrgeEvent(prev, urgePayload));
  };

  const handleAddJournal = (payload: {
    dateKey: string;
    title: string;
    emotion: JournalEmotion;
    trigger?: TriggerType;
    body: string;
  }) => {
    if (isCloudActive && user) {
      runCloudWrite(addJournalInFirestore(user.uid, payload));
      return;
    }
    setLocalState((prev) => addJournalEntry(prev, payload));
  };

  const handleDeleteJournal = (id: string) => {
    if (isCloudActive && user) {
      runCloudWrite(deleteJournalInFirestore(user.uid, id));
      return;
    }
    setLocalState((prev) => deleteJournalEntry(prev, id));
  };

  const handleRelapseSubmit = (payload: {
    triggers: TriggerType[];
    timeOfDay: TimeOfDay;
    whatHappened: string;
    recoveryPlan: string;
  }) => {
    if (isCloudActive && user) {
      runCloudWrite(
        recordRelapseInFirestore(user.uid, {
          dateKey: todayKey,
          previousStreak: metrics.currentStreak,
          ...payload,
        })
      );
      return;
    }
    setLocalState((prev) =>
      recordRelapseWithPlan(prev, {
        dateKey: todayKey,
        ...payload,
      })
    );
  };

  const handleAddReminder = (reminder: Omit<ReminderItem, 'id'>) => {
    if (isCloudActive && user) {
      runCloudWrite(addReminderInFirestore(user.uid, reminder));
      return;
    }
    setLocalState((prev) => ({
      ...prev,
      reminders: [
        ...prev.reminders,
        { ...reminder, id: `rem-${Date.now()}` },
      ],
    }));
  };

  const handleToggleReminder = (id: string) => {
    if (isCloudActive && user) {
      const target = state.reminders.find((r) => r.id === id);
      if (!target) return;
      runCloudWrite(toggleReminderInFirestore(user.uid, id, !target.enabled));
      return;
    }
    setLocalState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    if (isCloudActive && user) {
      runCloudWrite(deleteReminderInFirestore(user.uid, id));
      return;
    }
    setLocalState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  const handleImportState = (next: RecoveryState) => {
    if (isCloudActive && user) {
      runCloudWrite(importBackupToFirestore(user.uid, next));
      return;
    }
    setLocalState(next);
  };

  const handleResetBlank = () => {
    setProofSnaps([]);
    if (isCloudActive && user) {
      const displayName =
        user.displayName || user.email?.split('@')[0] || 'Stayhard Member';
      runCloudWrite(eraseAllCloudUserData(user.uid, displayName));
      return;
    }
    setLocalState(resetToBlankState());
  };

  const handleOpenAuth = () => {
    setOfflineMode(false);
  };

  const handleTriggerHourlyQuoteNow = () => {
    const nowMs = Date.now();
    const { quote, index } = pickNextHourlyQuote(hourlyQuotes.lastQuoteIndex);
    setHourlyQuotes((prev) => ({
      ...prev,
      lastNotifiedAt: nowMs,
      lastQuoteIndex: index,
    }));
    setDueReminderText(`Hourly Quote: "${quote.quote}" — ${quote.author}`);
    void sendLocalNotification(
      'Stayhard · Hourly Quote',
      `"${quote.quote}" — ${quote.author}`,
      { tag: 'stayhard-hourly-quote', renotify: true }
    );
  };

  const handleToggleHourlyQuotes = (nextEnabled: boolean) => {
    if (!nextEnabled) {
      setHourlyQuotes((prev) => ({ ...prev, enabled: false }));
      return;
    }
    const nowMs = Date.now();
    const { quote, index } = pickNextHourlyQuote(hourlyQuotes.lastQuoteIndex);
    setHourlyQuotes((prev) => ({
      ...prev,
      enabled: true,
      lastNotifiedAt: nowMs,
      lastQuoteIndex: index,
    }));
    setDueReminderText(`Hourly Quotes On: "${quote.quote}" — ${quote.author}`);
    void sendLocalNotification(
      'Stayhard · Hourly Quote',
      `"${quote.quote}" — ${quote.author}`,
      { tag: 'stayhard-hourly-quote', renotify: true }
    );
  };

  const handleToggleQuietHours = () => {
    setHourlyQuotes((prev) => ({
      ...prev,
      quietHoursEnabled: !prev.quietHoursEnabled,
    }));
  };

  const handleSignOut = async () => {
    setOfflineMode(false);
    setCloudState(createBlankState());
    setActiveTab('dashboard');
    await signOutUser();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#111018] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-2 border-[#776BBC] border-t-transparent animate-spin" />
          <p className="text-sm text-slate-300 font-medium">Opening Stayhard...</p>
        </div>
      </div>
    );
  }

  if (!isCloudActive && !offlineMode) {
    return (
      <AuthView
        onContinueOffline={() => setOfflineMode(true)}
        offlineOptionLabel={
          user && !user.emailVerified
            ? 'Use Offline Meanwhile'
            : 'Continue Offline (This Device Only)'
        }
      />
    );
  }

  if (isCloudActive && cloudLoading) {
    return (
      <div className="min-h-screen bg-[#111018] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-2 border-[#776BBC] border-t-transparent animate-spin" />
          <p className="text-sm text-slate-300 font-medium">
            Syncing your private recovery vault...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <LayoutShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentStreak={metrics.currentStreak}
        dueReminderText={dueReminderText}
        onDismissDueReminder={() => setDueReminderText(null)}
        accountEmail={user?.email ?? null}
        isCloudSynced={isCloudActive}
        onOpenAuth={handleOpenAuth}
        onSignOut={() => void handleSignOut()}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            state={state}
            metrics={metrics}
            proofSnapsCount={proofSnaps.length}
            focusStats={focusStats}
            onNavigate={setActiveTab}
            onToggleChallenge={(id) => handleToggleChallenge(todayKey, id)}
            onOpenMovementStudio={() => setMovementStudioOpen(true)}
            onOpenBreathingStudio={() =>
              setSanctuaryConfig({
                open: true,
                initialMinutes: 10,
                modeTitle: '10-Min Nature Breathing',
                completeChallengeOnFinish: true,
              })
            }
            onOpenGitaReader={() => setGitaReaderOpen(true)}
            onOpenFocusLock={() => setFocusLockOpen(true)}
            onOpenMilestones={() => setMilestonesOpen(true)}
            onQuickMarkCleanToday={handleQuickMarkCleanToday}
            onOpenRelapseModal={() => setRelapseModalOpen(true)}
          />
        )}

        {activeTab === 'tracker' && (
          <DailyTrackerView
            state={state}
            onSaveDayLog={handleSaveDayLog}
            onToggleChallenge={handleToggleChallenge}
            onAddChallenge={handleAddChallenge}
            onRemoveChallenge={handleRemoveChallenge}
            onLogUrge={handleLogUrge}
            onOpenRelapseModal={() => setRelapseModalOpen(true)}
          />
        )}

        {activeTab === 'sos' && (
          <UrgeSosView
            onOpenSanctuary3D={() =>
              setSanctuaryConfig({
                open: true,
                initialMinutes: 5,
                modeTitle: '5-Min SOS Sanctuary',
                completeChallengeOnFinish: false,
              })
            }
            onOpenCamera={() => setActiveTab('camera')}
            onCompleteSos={handleCompleteSos}
          />
        )}

        {activeTab === 'camera' && (
          <CameraCheckInView
            state={state}
            proofSnaps={proofSnaps}
            onSaveSnap={(snap) => setProofSnaps((prev) => [snap, ...prev].slice(0, 15))}
            onDeleteSnap={(id) =>
              setProofSnaps((prev) => prev.filter((s) => s.id !== id))
            }
            onToggleChallenge={handleToggleChallenge}
            onSaveReflectionNote={(title, body) =>
              handleAddJournal({
                dateKey: todayKey,
                title,
                emotion: 'Focused',
                body,
              })
            }
          />
        )}

        {activeTab === 'coach' && (
          <AiCoachView
            state={state}
            metrics={metrics}
            proofSnaps={proofSnaps}
            onNavigate={setActiveTab}
            onToggleChallenge={(id) => handleToggleChallenge(todayKey, id)}
          />
        )}

        {activeTab === 'journal' && (
          <JournalTriggersView
            state={state}
            onLogUrge={handleLogUrge}
            onAddJournal={handleAddJournal}
            onDeleteJournal={handleDeleteJournal}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView state={state} metrics={metrics} />
        )}

        {activeTab === 'settings' && (
          <SettingsRemindersView
            state={state}
            accountEmail={user?.email ?? null}
            accountName={user?.displayName ?? null}
            isCloudSynced={isCloudActive}
            hourlyQuotes={hourlyQuotes}
            onToggleHourlyQuotes={handleToggleHourlyQuotes}
            onToggleQuietHours={handleToggleQuietHours}
            onTriggerHourlyQuoteNow={handleTriggerHourlyQuoteNow}
            onOpenAuth={handleOpenAuth}
            onSignOut={() => void handleSignOut()}
            onAddReminder={handleAddReminder}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
            onImportState={handleImportState}
            onResetBlank={handleResetBlank}
            onShowInAppBanner={(msg) => setDueReminderText(msg)}
          />
        )}
      </LayoutShell>

      <RelapseRecoveryModal
        isOpen={relapseModalOpen}
        currentStreak={metrics.currentStreak}
        onClose={() => setRelapseModalOpen(false)}
        onSubmit={handleRelapseSubmit}
      />

      <FocusSanctuary3D
        isOpen={sanctuaryConfig.open}
        currentStreak={metrics.currentStreak}
        initialMinutes={sanctuaryConfig.initialMinutes}
        modeTitle={sanctuaryConfig.modeTitle}
        onCompleteSession={
          sanctuaryConfig.completeChallengeOnFinish
            ? () =>
                handleMarkChallengeDoneToday(
                  'ch-meditation',
                  '10-min Mindful Breathing'
                )
            : undefined
        }
        onClose={() =>
          setSanctuaryConfig((prev) => ({ ...prev, open: false }))
        }
      />

      <MovementStudioModal
        isOpen={movementStudioOpen}
        isAlreadyCompletedToday={
          state.dayLogs[todayKey]?.completedChallengeIds?.includes('ch-exercise') ??
          false
        }
        onCompleteSession={() =>
          handleMarkChallengeDoneToday(
            'ch-exercise',
            '20-min Movement or Workout'
          )
        }
        onClose={() => setMovementStudioOpen(false)}
      />

      <BhagavadGitaModal
        isOpen={gitaReaderOpen}
        isAlreadyCompletedToday={
          state.dayLogs[todayKey]?.completedChallengeIds?.includes('ch-reading') ??
          false
        }
        onCompleteSession={() =>
          handleMarkChallengeDoneToday(
            'ch-reading',
            'Bhagavad Gita · 15 Verses'
          )
        }
        onClose={() => setGitaReaderOpen(false)}
      />

      <FocusSprintModal
        isOpen={focusLockOpen}
        isAlreadyCompletedToday={
          state.dayLogs[todayKey]?.completedChallengeIds?.includes('ch-deepwork') ??
          false
        }
        focusStats={focusStats}
        onCompleteSprint={(minutes, distractionLabel) => {
          const nextStats = recordFocusSprintComplete(minutes, distractionLabel);
          setFocusStats(nextStats);
          handleMarkChallengeDoneToday(
            'ch-deepwork',
            `Focus Lock (${minutes}m · ${distractionLabel})`
          );
        }}
        onClose={() => setFocusLockOpen(false)}
      />

      <StreakMilestonesModal
        isOpen={milestonesOpen}
        state={state}
        metrics={metrics}
        proofSnapsCount={proofSnaps.length}
        focusStats={focusStats}
        onClose={() => setMilestonesOpen(false)}
      />
    </>
  );
}
