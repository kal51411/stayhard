import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Cloud,
  Download,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { RecoveryState, ReminderItem } from '../types/recovery';
import {
  requestNotificationPermission,
  sendLocalNotification,
} from '../utils/notifications';
import {
  HOURLY_QUOTES,
  minutesUntilNextQuote,
  type HourlyQuoteSettings,
} from '../utils/hourlyQuotes';
import { validateImportedState } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsRemindersViewProps {
  state: RecoveryState;
  accountEmail: string | null;
  accountName: string | null;
  isCloudSynced: boolean;
  hourlyQuotes: HourlyQuoteSettings;
  onToggleHourlyQuotes: (enabled: boolean) => void;
  onToggleQuietHours: () => void;
  onTriggerHourlyQuoteNow: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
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
  accountEmail,
  accountName,
  isCloudSynced,
  hourlyQuotes,
  onToggleHourlyQuotes,
  onToggleQuietHours,
  onTriggerHourlyQuoteNow,
  onOpenAuth,
  onSignOut,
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
      {/* Left: Smart Reminders in Iris Violet */}
      <section className="lg:col-span-7 rounded-[28px] bg-[#776BBC] text-white p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Smart Reminders &amp; Daily Check-Ins
            </h2>
            <p className="text-xs text-white/85 mt-0.5">{notifStatus}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="min-h-[38px] px-4 rounded-full bg-black text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap hover:bg-neutral-900"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Alerts</span>
            </button>
            <button
              type="button"
              onClick={handleTestNotification}
              className="min-h-[38px] px-4 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap hover:bg-slate-100"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Test Alert</span>
            </button>
          </div>
        </div>

        {/* Hourly Quote Notifications */}
        <div className="rounded-2xl bg-black/25 border border-white/15 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#EE8408] text-black flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold text-white">
                  Hourly Mindset Quotes
                </h3>
                <p className="text-xs text-white/80 mt-0.5 leading-relaxed">
                  {hourlyQuotes.enabled
                    ? `Active — next fresh quote in ~${minutesUntilNextQuote(hourlyQuotes)} min (or whenever you reopen Stayhard after an hour).`
                    : 'Sends a fresh discipline & clarity quote notification every 60 minutes while Stayhard is active or reopened.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={hourlyQuotes.enabled}
              aria-label="Toggle hourly quote notifications"
              onClick={async () => {
                if (!hourlyQuotes.enabled && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                  const res = await requestNotificationPermission();
                  setNotifStatus(`Notification permission: ${res}`);
                }
                onToggleHourlyQuotes(!hourlyQuotes.enabled);
              }}
              className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                hourlyQuotes.enabled
                  ? 'bg-[#EE8408] text-black'
                  : 'bg-white/25 text-white'
              }`}
            >
              {hourlyQuotes.enabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="rounded-xl bg-black/25 px-3.5 py-2.5 text-xs text-white/90 italic leading-relaxed">
            &ldquo;
            {HOURLY_QUOTES[
              hourlyQuotes.lastQuoteIndex >= 0 &&
              hourlyQuotes.lastQuoteIndex < HOURLY_QUOTES.length
                ? hourlyQuotes.lastQuoteIndex
                : 0
            ].quote}
            &rdquo;
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onToggleQuietHours}
              aria-pressed={hourlyQuotes.quietHoursEnabled}
              className={`min-h-[34px] px-3 rounded-full text-xs font-medium transition-colors ${
                hourlyQuotes.quietHoursEnabled
                  ? 'bg-black text-white'
                  : 'bg-white/20 text-white'
              }`}
            >
              {hourlyQuotes.quietHoursEnabled
                ? 'Quiet Hours: On (11 PM – 7 AM)'
                : 'Quiet Hours: Off (24/7)'}
            </button>

            <button
              type="button"
              onClick={async () => {
                if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                  const res = await requestNotificationPermission();
                  setNotifStatus(`Notification permission: ${res}`);
                }
                onTriggerHourlyQuoteNow();
              }}
              className="min-h-[34px] px-3.5 rounded-full bg-white text-black hover:bg-slate-100 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Send Quote Now
            </button>
          </div>
        </div>

        {/* Active Reminders List */}
        <div className="space-y-2.5">
          {state.reminders.map((rem) => (
            <div
              key={rem.id}
              className="rounded-2xl bg-white/18 px-4 py-3 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {rem.title}
                </p>
                <p className="text-xs text-white/80 mt-0.5 font-mono tabular-nums">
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
                  className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold transition-colors ${
                    rem.enabled
                      ? 'bg-black text-white'
                      : 'bg-white/25 text-white'
                  }`}
                >
                  {rem.enabled ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReminder(rem.id)}
                  aria-label={`Delete reminder ${rem.title}`}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/45"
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
          className="pt-5 border-t border-white/20 space-y-4"
        >
          <h3 className="font-display text-sm font-semibold text-white">
            Add Custom Reminder
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="rem-title"
                className="block text-xs text-white/90 mb-1"
              >
                Reminder Label
              </label>
              <input
                id="rem-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Put phone on charger outside room"
                className="w-full min-h-[42px] rounded-2xl bg-black/30 border border-white/25 px-3.5 text-sm text-white placeholder:text-white/55"
              />
            </div>
            <div>
              <label
                htmlFor="rem-time"
                className="block text-xs text-white/90 mb-1"
              >
                Time
              </label>
              <input
                id="rem-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[42px] rounded-2xl bg-black/30 border border-white/25 px-3 text-sm text-white font-mono"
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
                    className={`min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-black text-white'
                        : 'bg-white/20 text-white hover:bg-white/30'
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
              className="min-h-[36px] rounded-full bg-black/35 border border-white/25 px-3 text-xs text-white"
            >
              <option value="checkin" className="bg-[#191724]">
                Daily Check-In
              </option>
              <option value="boundary" className="bg-[#191724]">
                Evening Boundary
              </option>
              <option value="habit" className="bg-[#191724]">
                Habit Cue
              </option>
            </select>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-full bg-white text-black hover:bg-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Reminder</span>
          </button>
        </form>
      </section>

      {/* Right: Cloud Account + Mobile App Install (Amber) + Privacy Vault */}
      <div className="lg:col-span-5 space-y-6">
        <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#776BBC] flex items-center justify-center text-white shrink-0">
              <Cloud className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-white">
                {isCloudSynced ? 'Cloud Sync Active' : 'Back Up with an Account'}
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed break-all">
                {isCloudSynced
                  ? `Signed in as ${accountName ? `${accountName} · ` : ''}${accountEmail ?? 'Verified User'}. Your streaks, urges, and journal are saved to your private cloud database.`
                  : 'Currently saving on this device only. Sign in with Google or Email to preserve your records across devices.'}
              </p>
            </div>
          </div>

          {isCloudSynced ? (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full min-h-[44px] px-4 rounded-full bg-[#111018] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-white flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4 text-slate-300" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full min-h-[44px] px-4 rounded-full bg-[#776BBC] hover:bg-[#867ad0] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In or Create Account</span>
            </button>
          )}
        </section>

        <section className="rounded-[28px] bg-[#EE8408] text-neutral-950 p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Download &amp; Install on Phone
            </h2>
            <p className="text-xs font-medium text-neutral-900/85 mt-1 leading-relaxed">
              Install Stayhard directly onto your Android or iPhone home screen from
              your deployed URL—runs full-screen offline and syncs automatically when
              signed in.
            </p>
          </div>
          <PWAInstallButton variant="card" />
        </section>

        <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#776BBC] flex items-center justify-center text-white shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Private Data Vault
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Zero public profiles, zero social feeds. Everything you log belongs
                exclusively to you and can be exported or erased anytime.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="w-full min-h-[44px] px-4 rounded-full bg-[#111018] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-white flex items-center justify-between"
            >
              <span>Export Private Backup (JSON)</span>
              <Download className="w-4 h-4 text-[#A297E8]" />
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
              className="w-full min-h-[44px] px-4 rounded-full bg-[#111018] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-white flex items-center justify-between"
            >
              <span>Restore from JSON Backup</span>
              <Upload className="w-4 h-4 text-[#EE8408]" />
            </button>
          </div>

          <div className="pt-4 border-t border-white/[0.08]">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[44px] px-4 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-sm font-medium transition-colors"
              >
                {isCloudSynced
                  ? 'Start Fresh (Erase All Cloud & Local Data)'
                  : 'Start Fresh (Erase All Local Data)'}
              </button>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-3">
                <p className="text-xs text-rose-100">
                  This will erase all logs, streaks, and journal entries
                  {isCloudSynced ? ' from your cloud vault and this device' : ' stored on this device'}. Export a backup first if needed.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex-1 min-h-[38px] rounded-full bg-[#111018] text-xs font-medium text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetBlank();
                      setConfirmClear(false);
                      setPrivacyNotice('All data cleared. Starting fresh today.');
                    }}
                    className="flex-1 min-h-[38px] rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                  >
                    Confirm Erase
                  </button>
                </div>
              </div>
            )}
          </div>

          {privacyNotice && (
            <p role="status" className="text-xs text-[#A297E8]">
              {privacyNotice}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
