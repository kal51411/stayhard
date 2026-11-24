import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  HeartHandshake,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  ChallengeItem,
  DayStatus,
  RecoveryState,
  TimeOfDay,
  TriggerType,
  UrgeOutcome,
} from '../types/recovery';
import {
  ALL_TIMES_OF_DAY,
  ALL_TRIGGERS,
  formatShortDate,
  formatWeekdayShort,
  getPastDateKeys,
  toLocalDateKey,
} from '../utils/recoveryEngine';

interface DailyTrackerViewProps {
  state: RecoveryState;
  onSaveDayLog: (
    dateKey: string,
    payload: {
      status: Exclude<DayStatus, 'unlogged'>;
      mood: number;
      energy: number;
      focus: number;
      note: string;
    }
  ) => void;
  onToggleChallenge: (dateKey: string, challengeId: string) => void;
  onAddChallenge: (challenge: Omit<ChallengeItem, 'id' | 'active'>) => void;
  onRemoveChallenge: (challengeId: string) => void;
  onLogUrge: (payload: {
    dateKey: string;
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    outcome: UrgeOutcome;
    actionTaken?: string;
  }) => void;
  onOpenRelapseModal: () => void;
}

export function DailyTrackerView({
  state,
  onSaveDayLog,
  onToggleChallenge,
  onAddChallenge,
  onRemoveChallenge,
  onLogUrge,
  onOpenRelapseModal,
}: DailyTrackerViewProps) {
  const todayKey = toLocalDateKey();
  const dateOptions = getPastDateKeys(14, todayKey);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  const currentLog = state.dayLogs[selectedDate];
  const [status, setStatus] = useState<Exclude<DayStatus, 'unlogged'>>(
    currentLog?.status ?? 'clean'
  );
  const [mood, setMood] = useState<number>(currentLog?.mood ?? 4);
  const [energy, setEnergy] = useState<number>(currentLog?.energy ?? 4);
  const [focus, setFocus] = useState<number>(currentLog?.focus ?? 4);
  const [note, setNote] = useState<string>(currentLog?.note ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  // Quick urge form state
  const [urgeTrigger, setUrgeTrigger] = useState<TriggerType>('Boredom');
  const [urgeIntensity, setUrgeIntensity] = useState<number>(5);
  const [urgeTime, setUrgeTime] = useState<TimeOfDay>('Evening');
  const [urgeOutcome, setUrgeOutcome] = useState<UrgeOutcome>('resisted');
  const [urgeAction, setUrgeAction] = useState<string>('');
  const [urgeSaved, setUrgeSaved] = useState(false);

  // Custom challenge state
  const [showNewChallenge, setShowNewChallenge] = useState(false);
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeDetail, setNewChallengeDetail] = useState('');
  const [newChallengeCat, setNewChallengeCat] =
    useState<ChallengeItem['category']>('Body');

  useEffect(() => {
    const log = state.dayLogs[selectedDate];
    setStatus(log?.status ?? 'clean');
    setMood(log?.mood ?? 4);
    setEnergy(log?.energy ?? 4);
    setFocus(log?.focus ?? 4);
    setNote(log?.note ?? '');
    setSavedNotice(false);
  }, [selectedDate, state.dayLogs]);

  const handleSaveCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveDayLog(selectedDate, { status, mood, energy, focus, note });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleUrgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogUrge({
      dateKey: selectedDate,
      trigger: urgeTrigger,
      intensity: urgeIntensity,
      timeOfDay: urgeTime,
      outcome: urgeOutcome,
      actionTaken: urgeAction,
    });
    setUrgeAction('');
    setUrgeSaved(true);
    window.setTimeout(() => setUrgeSaved(false), 2500);
  };

  const handleCreateChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChallengeTitle.trim()) return;
    onAddChallenge({
      title: newChallengeTitle.trim(),
      targetDetail: newChallengeDetail.trim() || 'Daily discipline practice',
      category: newChallengeCat,
    });
    setNewChallengeTitle('');
    setNewChallengeDetail('');
    setShowNewChallenge(false);
  };

  const completedIds = currentLog?.completedChallengeIds ?? [];
  const urgesOnSelectedDate = state.urges.filter((u) => u.dateKey === selectedDate);

  return (
    <div className="view-enter space-y-6">
      {/* Horizontal Date Scroller */}
      <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-4 lg:p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-semibold text-slate-200">
            Select Date
          </h2>
          <span className="text-xs text-slate-400">
            {selectedDate === todayKey ? 'Today' : formatShortDate(selectedDate)}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {dateOptions.map((dk) => {
            const log = state.dayLogs[dk];
            const isSelected = dk === selectedDate;
            const isToday = dk === todayKey;

            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSelectedDate(dk)}
                className={`min-w-[54px] min-h-[58px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors shrink-0 ${
                  isSelected
                    ? 'bg-emerald-600/20 border-emerald-400 text-white'
                    : 'bg-[#161A22] border-white/[0.06] text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="text-[11px] leading-none">
                  {isToday ? 'Today' : formatWeekdayShort(dk)}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {dk.slice(8)}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    !log
                      ? 'bg-slate-700'
                      : log.status === 'relapse'
                        ? 'bg-amber-400'
                        : log.status === 'resisted'
                          ? 'bg-violet-400'
                          : 'bg-emerald-400'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Status & Check-in Form */}
        <section className="lg:col-span-7 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Personal Check-In · {formatShortDate(selectedDate)}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Record your day outcome, mindset, and reflection
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRelapseModal}
              className="min-h-[36px] px-3 rounded-lg bg-[#161A22] hover:bg-white/[0.06] border border-white/[0.08] text-xs text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <HeartHandshake className="w-3.5 h-3.5 text-violet-300" />
              <span>Compassionate Reset</span>
            </button>
          </div>

          <form onSubmit={handleSaveCheckIn} className="space-y-6">
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">
                Day Outcome
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'clean', label: 'Clean Day' },
                    { id: 'resisted', label: 'Urge Resisted' },
                    { id: 'relapse', label: 'Reset Day' },
                  ] as const
                ).map((opt) => {
                  const active = status === opt.id;
                  const activeStyle =
                    opt.id === 'clean'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : opt.id === 'resisted'
                        ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                        : 'bg-amber-500/15 border-amber-400 text-amber-200';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStatus(opt.id)}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? activeStyle
                          : 'bg-[#161A22] border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mood / Energy / Focus */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'Mood', value: mood, setter: setMood },
                { label: 'Energy', value: energy, setter: setEnergy },
                { label: 'Focus', value: focus, setter: setFocus },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl bg-[#0C0F14] border border-white/[0.06] p-3.5"
                >
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="text-slate-300 font-medium">{metric.label}</span>
                    <span className="font-mono tabular-nums text-emerald-400">
                      {metric.value}/5
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => metric.setter(n)}
                        aria-label={`${metric.label} ${n} out of 5`}
                        className={`min-h-[36px] rounded-lg text-xs font-mono font-medium transition-colors ${
                          metric.value >= n
                            ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40'
                            : 'bg-[#161A22] text-slate-500 border border-white/[0.05]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="daily-checkin-note"
                className="block text-xs font-medium text-slate-300 mb-2"
              >
                Daily Check-In Note
              </label>
              <textarea
                id="daily-checkin-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="How are you feeling today? What helped or challenged your discipline?"
                className="w-full rounded-xl bg-[#090B0E] border border-white/[0.1] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-emerald-400" role="status">
                {savedNotice ? 'Check-in saved locally.' : ''}
              </span>
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                Save Check-In
              </button>
            </div>
          </form>

          {/* Log Urge for Selected Date */}
          <div className="mt-8 pt-6 border-t border-white/[0.08]">
            <h3 className="font-display text-sm font-semibold text-white mb-1">
              Record an Urge ({formatShortDate(selectedDate)})
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Log urges quickly to spot triggers and track victories.
            </p>

            <form onSubmit={handleUrgeSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="quick-urge-trigger"
                    className="block text-xs text-slate-400 mb-1.5"
                  >
                    Trigger
                  </label>
                  <select
                    id="quick-urge-trigger"
                    value={urgeTrigger}
                    onChange={(e) => setUrgeTrigger(e.target.value as TriggerType)}
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-slate-100 focus:outline-none focus:border-violet-400"
                  >
                    {ALL_TRIGGERS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quick-urge-time"
                    className="block text-xs text-slate-400 mb-1.5"
                  >
                    Time of Day
                  </label>
                  <select
                    id="quick-urge-time"
                    value={urgeTime}
                    onChange={(e) => setUrgeTime(e.target.value as TimeOfDay)}
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-slate-100 focus:outline-none focus:border-violet-400"
                  >
                    {ALL_TIMES_OF_DAY.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quick-urge-outcome"
                    className="block text-xs text-slate-400 mb-1.5"
                  >
                    Outcome
                  </label>
                  <select
                    id="quick-urge-outcome"
                    value={urgeOutcome}
                    onChange={(e) => setUrgeOutcome(e.target.value as UrgeOutcome)}
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-slate-100 focus:outline-none focus:border-violet-400"
                  >
                    <option value="resisted">Resisted</option>
                    <option value="redirected">Redirected to Habit</option>
                    <option value="slipped">Slipped</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                    <label htmlFor="quick-urge-intensity">Intensity</label>
                    <span className="font-mono tabular-nums text-violet-300">
                      {urgeIntensity}/10
                    </span>
                  </div>
                  <input
                    id="quick-urge-intensity"
                    type="range"
                    min={1}
                    max={10}
                    value={urgeIntensity}
                    onChange={(e) => setUrgeIntensity(Number(e.target.value))}
                    className="w-full accent-violet-500 h-2 bg-[#161A22] rounded-lg cursor-pointer"
                  />
                </div>
                <div>
                  <label
                    htmlFor="quick-urge-action"
                    className="block text-xs text-slate-400 mb-1.5"
                  >
                    Action Taken (optional)
                  </label>
                  <input
                    id="quick-urge-action"
                    type="text"
                    value={urgeAction}
                    onChange={(e) => setUrgeAction(e.target.value)}
                    placeholder="e.g., 10 min walk, cold splash"
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-violet-300" role="status">
                  {urgeSaved ? 'Urge logged to timeline.' : ''}
                </span>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-violet-600/25 hover:bg-violet-600/35 border border-violet-500/40 text-violet-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Log Urge Event
                </button>
              </div>
            </form>

            {urgesOnSelectedDate.length > 0 && (
              <div className="mt-4 space-y-2">
                {urgesOnSelectedDate.map((u) => (
                  <div
                    key={u.id}
                    className="px-3.5 py-2.5 rounded-xl bg-[#0C0F14] border border-white/[0.06] flex items-center justify-between text-xs gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-slate-200 font-medium">{u.trigger}</span>
                      <span className="text-slate-500">
                        {' '}
                        · {u.timeOfDay} · {u.intensity}/10
                        {u.actionTaken ? ` · ${u.actionTaken}` : ''}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 font-medium ${
                        u.outcome === 'slipped'
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {u.outcome === 'slipped' ? 'Slipped' : 'Overcome'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Daily Discipline Challenges */}
        <section className="lg:col-span-5 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Daily Challenges
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Build positive momentum for {formatShortDate(selectedDate)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewChallenge((v) => !v)}
              className="min-h-[38px] px-3 rounded-lg bg-[#161A22] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Habit</span>
            </button>
          </div>

          {showNewChallenge && (
            <form
              onSubmit={handleCreateChallenge}
              className="mb-5 p-4 rounded-xl bg-[#0C0F14] border border-white/[0.08] space-y-3"
            >
              <div>
                <label
                  htmlFor="new-challenge-title"
                  className="block text-xs text-slate-300 mb-1"
                >
                  Challenge Title
                </label>
                <input
                  id="new-challenge-title"
                  type="text"
                  value={newChallengeTitle}
                  onChange={(e) => setNewChallengeTitle(e.target.value)}
                  placeholder="e.g., Cold shower or 30-min run"
                  className="w-full min-h-[40px] rounded-lg bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="new-challenge-cat"
                    className="block text-xs text-slate-300 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="new-challenge-cat"
                    value={newChallengeCat}
                    onChange={(e) =>
                      setNewChallengeCat(e.target.value as ChallengeItem['category'])
                    }
                    className="w-full min-h-[40px] rounded-lg bg-[#090B0E] border border-white/[0.1] px-2.5 text-sm text-white"
                  >
                    <option value="Body">Body</option>
                    <option value="Mind">Mind</option>
                    <option value="Sleep">Sleep</option>
                    <option value="Focus">Focus</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="new-challenge-detail"
                    className="block text-xs text-slate-300 mb-1"
                  >
                    Target Note
                  </label>
                  <input
                    id="new-challenge-detail"
                    type="text"
                    value={newChallengeDetail}
                    onChange={(e) => setNewChallengeDetail(e.target.value)}
                    placeholder="e.g., Before 9 AM"
                    className="w-full min-h-[40px] rounded-lg bg-[#090B0E] border border-white/[0.1] px-2.5 text-sm text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewChallenge(false)}
                  className="min-h-[36px] px-3 rounded-lg text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[36px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                >
                  Save Challenge
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-white/[0.06]">
            {state.challenges.map((ch) => {
              const done = completedIds.includes(ch.id);
              return (
                <div
                  key={ch.id}
                  className="py-3 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChallenge(selectedDate, ch.id)}
                    className="flex-1 min-h-[48px] flex items-center gap-3 text-left rounded-lg hover:bg-white/[0.02] px-1.5 -mx-1.5 transition-colors"
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-600 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          done ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ch.category} · {ch.targetDetail}
                      </p>
                    </div>
                  </button>

                  {ch.id.startsWith('custom-') && (
                    <button
                      type="button"
                      onClick={() => onRemoveChallenge(ch.id)}
                      aria-label={`Remove challenge ${ch.title}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/[0.05]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <span className="font-mono tabular-nums text-slate-200">
                {completedIds.length}/{state.challenges.length}
              </span>{' '}
              habits completed on {formatShortDate(selectedDate)}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
