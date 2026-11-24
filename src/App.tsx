import React, { useEffect, useMemo, useState } from 'react';
import type {
  ChallengeItem,
  DayStatus,
  JournalEmotion,
  NavTab,
  RecoveryState,
  ReminderItem,
  TimeOfDay,
  TriggerType,
  UrgeOutcome,
} from './types/recovery';
import {
  addJournalEntry,
  calculateStreaks,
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
  resetToDemoState,
  saveRecoveryState,
} from './utils/storage';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { DailyTrackerView } from './components/DailyTrackerView';
import { UrgeSosView } from './components/UrgeSosView';
import { JournalTriggersView } from './components/JournalTriggersView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsRemindersView } from './components/SettingsRemindersView';
import { RelapseRecoveryModal } from './components/RelapseRecoveryModal';
import { FocusSanctuary3D } from './components/FocusSanctuary3D';

export default function App() {
  const [state, setState] = useState<RecoveryState>(() => loadRecoveryState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [relapseModalOpen, setRelapseModalOpen] = useState<boolean>(false);
  const [sanctuary3DOpen, setSanctuary3DOpen] = useState<boolean>(false);
  const [dueReminderText, setDueReminderText] = useState<string | null>(null);
  const [lastTriggeredMinute, setLastTriggeredMinute] = useState<string>('');

  useEffect(() => {
    saveRecoveryState(state);
  }, [state]);

  // Check enabled smart reminders every 30s while app is open
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      if (hhmm === lastTriggeredMinute) return;
      const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
      const due = state.reminders.find(
        (r) => r.enabled && r.time === hhmm && r.days.includes(weekday)
      );
      if (due) {
        setLastTriggeredMinute(hhmm);
        setDueReminderText(`Reminder (${due.time}): ${due.title}`);
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Stayhard Reminder', { body: due.title });
          } catch {
            // Fallback to in-app banner already set
          }
        }
      }
    };
    checkReminders();
    const id = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(id);
  }, [state.reminders, lastTriggeredMinute]);

  const todayKey = toLocalDateKey();
  const metrics = useMemo(() => calculateStreaks(state, todayKey), [state, todayKey]);

  const handleQuickMarkCleanToday = () => {
    setState((prev) =>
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
    setState((prev) => recordDayStatus(prev, dateKey, payload));
  };

  const handleToggleChallenge = (dateKey: string, challengeId: string) => {
    setState((prev) => toggleChallengeForDate(prev, dateKey, challengeId));
  };

  const handleAddChallenge = (challenge: Omit<ChallengeItem, 'id' | 'active'>) => {
    const item: ChallengeItem = {
      ...challenge,
      id: `custom-${Date.now()}`,
      active: true,
    };
    setState((prev) => ({
      ...prev,
      challenges: [...prev.challenges, item],
    }));
  };

  const handleRemoveChallenge = (challengeId: string) => {
    setState((prev) => ({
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
    setState((prev) => logUrgeEvent(prev, payload));
  };

  const handleCompleteSos = (payload: {
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    actionTaken: string;
  }) => {
    setState((prev) =>
      logUrgeEvent(prev, {
        dateKey: todayKey,
        trigger: payload.trigger,
        intensity: payload.intensity,
        timeOfDay: payload.timeOfDay,
        outcome: 'resisted',
        actionTaken: payload.actionTaken,
      })
    );
  };

  const handleAddJournal = (payload: {
    dateKey: string;
    title: string;
    emotion: JournalEmotion;
    trigger?: TriggerType;
    body: string;
  }) => {
    setState((prev) => addJournalEntry(prev, payload));
  };

  const handleDeleteJournal = (id: string) => {
    setState((prev) => deleteJournalEntry(prev, id));
  };

  const handleRelapseSubmit = (payload: {
    triggers: TriggerType[];
    timeOfDay: TimeOfDay;
    whatHappened: string;
    recoveryPlan: string;
  }) => {
    setState((prev) =>
      recordRelapseWithPlan(prev, {
        dateKey: todayKey,
        ...payload,
      })
    );
  };

  const handleAddReminder = (reminder: Omit<ReminderItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      reminders: [
        ...prev.reminders,
        { ...reminder, id: `rem-${Date.now()}` },
      ],
    }));
  };

  const handleToggleReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  return (
    <>
      <LayoutShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        currentStreak={metrics.currentStreak}
        dueReminderText={dueReminderText}
        onDismissDueReminder={() => setDueReminderText(null)}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            state={state}
            metrics={metrics}
            onNavigate={setActiveTab}
            onToggleChallenge={(id) => handleToggleChallenge(todayKey, id)}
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
            onOpenSanctuary3D={() => setSanctuary3DOpen(true)}
            onCompleteSos={handleCompleteSos}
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
            onAddReminder={handleAddReminder}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
            onImportState={(next) => setState(next)}
            onResetBlank={() => setState(resetToBlankState())}
            onResetDemo={() => setState(resetToDemoState())}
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
        isOpen={sanctuary3DOpen}
        currentStreak={metrics.currentStreak}
        onClose={() => setSanctuary3DOpen(false)}
      />
    </>
  );
}
