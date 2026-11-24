import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Download,
  Lock,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { RecoveryState, ReminderItem } from '../types/recovery';
import {
  requestNotificationPermission,
  sendLocalNotification,
} from '../utils/notifications';
import { validateImportedState } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsRemindersViewProps {
  state: RecoveryState;
  onAddReminder: (reminder: Omit<ReminderItem, 'id'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onImportState: (next: RecoveryState) => void;
  onResetBlank: () => void;
  onShowInAppBanner: (message: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function SettingsRemindersView({
  state,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onImportState,
  onResetBlank,
  onShowInAppBanner,
}: SettingsRemindersViewProps) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('21:30');
  const [type, setType] = useState<ReminderItem['type']>('checkin');
  const [selectedDays, setSelectedDays] = useState<string[]>(WEEKDAYS);
  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'In-app reminders active (OS push unavailable in this browser).';
    }
    return `Notification permission: ${Notification.permission}`;
  });
  const [confirmClear, setConfirmClear] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddReminder({
      title: title.trim(),
      time,
      days: selectedDays.length > 0 ? selectedDays : WEEKDAYS,
      enabled: true,
      type,
    });
    setTitle('');
  };

  const handleRequestNotifications = async () => {
    const result = await requestNotificationPermission();
    if (result === 'unsupported') {
      setNotifStatus(
        'OS notifications are unsupported here; in-app reminder banners remain active.'
      );
      return;
    }
    setNotifStatus(`Notification permission: ${result}`);
    if (result === 'granted') {
      await sendLocalNotification(
        'Stayhard Notifications Active',
        'Daily check-in and boundary reminders are ready on this device.'
      );
    }
  };

  const handleTestNotification = async () => {
    onShowInAppBanner('Test Reminder: Stay focused on your daily discipline.');
    const outcome = await sendLocalNotification(
      'Stayhard Check-In',
      'Time for your quick daily check-in. Protect your streak today.'
    );
    if (outcome === 'blocked') {
      setNotifStatus(
        'In-app banner shown. Tap "Enable Alerts" to also allow OS lock-screen notifications.'
      );
    } else {
      setNotifStatus('Test notification delivered via device notification system.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stayhard-private-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setPrivacyNotice('Local JSON backup exported.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const validated = validateImportedState(text);
      if (!validated) {
        setPrivacyNotice('Invalid backup file format. No changes were made.');
        return;
      }
      onImportState(validated);
      setPrivacyNotice('Backup restored locally.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="view-enter grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Smart Reminders */}
      <section className="lg:col-span-7 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Smart Reminders &amp; Daily Check-Ins
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{notifStatus}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="min-h-[38px] px-3 rounded-lg bg-[#161A22] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5 text-violet-300" />
              <span>Enable Alerts</span>
            </button>
            <button
              type="button"
              onClick={handleTestNotification}
              className="min-h-[38px] px-3 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/35 text-xs font-medium text-violet-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Test Alert</span>
            </button>
          </div>
        </div>

        {/* Active Reminders List */}
        <div className="divide-y divide-white/[0.06]">
          {state.reminders.map((rem) => (
            <div
              key={rem.id}
              className="py-3.5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-100 truncate">
                  {rem.title}
                </p>
                <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                  {rem.time} ·{' '}
                  {rem.days.length === 7 ? 'Every day' : rem.days.join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  role="switch"
                  aria-checked={rem.enabled}
                  aria-label={`Toggle reminder ${rem.title}`}
                  onClick={() => onToggleReminder(rem.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border transition-colors ${
                    rem.enabled
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#161A22] border-white/[0.08] text-slate-400'
                  }`}
                >
                  {rem.enabled ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReminder(rem.id)}
                  aria-label={`Delete reminder ${rem.title}`}
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/[0.05]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Custom Reminder */}
        <form
          onSubmit={handleCreateReminder}
          className="pt-5 border-t border-white/[0.08] space-y-4"
        >
          <h3 className="font-display text-sm font-semibold text-white">
            Add Custom Reminder
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="rem-title"
                className="block text-xs text-slate-400 mb-1"
              >
                Reminder Label
              </label>
              <input
                id="rem-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Put phone on charger outside room"
                className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <label
                htmlFor="rem-time"
                className="block text-xs text-slate-400 mb-1"
              >
                Time
              </label>
              <input
                id="rem-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-white font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium border ${
                      active
                        ? 'bg-violet-600/25 border-violet-400/50 text-violet-100'
                        : 'bg-[#161A22] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Reminder category"
              value={type}
              onChange={(e) => setType(e.target.value as ReminderItem['type'])}
              className="min-h-[36px] rounded-lg bg-[#090B0E] border border-white/[0.1] px-2.5 text-xs text-slate-200"
            >
              <option value="checkin">Daily Check-In</option>
              <option value="boundary">Evening Boundary</option>
              <option value="habit">Habit Cue</option>
            </select>
          </div>

          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Reminder</span>
          </button>
        </form>
      </section>

      {/* Right: Mobile App Install + Local Privacy Vault */}
      <div className="lg:col-span-5 space-y-6">
        <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Download &amp; Install on Phone
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Install Stayhard directly onto your Android or iPhone home screen from
              your deployed URL—runs full-screen offline with your data stored on your
              device.
            </p>
          </div>
          <PWAInstallButton variant="card" />
        </section>

        <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400 shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Local-First Privacy Vault
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Everything you log—streaks, triggers, journal reflections, and relapse
                plans—lives strictly in your browser&apos;s local storage on this
                device. Zero accounts, zero analytics tracking, zero social feeds.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#161A22] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-slate-100 flex items-center justify-between"
            >
              <span>Export Private Backup (JSON)</span>
              <Download className="w-4 h-4 text-emerald-400" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#161A22] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-slate-100 flex items-center justify-between"
            >
              <span>Restore from JSON Backup</span>
              <Upload className="w-4 h-4 text-violet-300" />
            </button>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-200 text-sm font-medium transition-colors"
              >
                Start Fresh (Erase All Local Data)
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-3">
                <p className="text-xs text-rose-100">
                  This will erase all logs, streaks, and journal entries stored on this
                  device. Export a backup first if needed.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex-1 min-h-[38px] rounded-lg bg-[#161A22] text-xs font-medium text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetBlank();
                      setConfirmClear(false);
                      setPrivacyNotice('All local data cleared. Starting fresh today.');
                    }}
                    className="flex-1 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white"
                  >
                    Confirm Erase
                  </button>
                </div>
              </div>
            )}
          </div>

          {privacyNotice && (
            <p role="status" className="text-xs text-emerald-400">
              {privacyNotice}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
