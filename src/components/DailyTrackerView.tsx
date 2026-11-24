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
import { getChallengeVisual } from '../utils/visualAssets';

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
      {/* Horizontal Date Scroller in Iris Violet Card */}
      <section className="rounded-[28px] bg-[#776BBC] text-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-white">
            Select Date
          </h2>
          <span className="px-3.5 py-1 rounded-full bg-black text-white text-xs font-medium">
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
                className={`min-w-[56px] min-h-[60px] px-2.5 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors shrink-0 ${
                  isSelected
                    ? 'bg-black text-white shadow-md'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                <span className="text-[11px] leading-none opacity-90">
                  {isToday ? 'Today' : formatWeekdayShort(dk)}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums">
                  {dk.slice(8)}
                </span>
                <span className="text-[10px] leading-none opacity-85">
                  {!log
                    ? '—'
                    : log.status === 'relapse'
                      ? 'Reset'
                      : 'Done'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Status & Check-in Form */}
        <section className="lg:col-span-7 rounded-[28px] bg-[#191724] border border-white/[0.08] p-6">
          <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Personal Check-In · {formatShortDate(selectedDate)}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Record your day outcome, mindset, and reflection
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRelapseModal}
              className="min-h-[38px] px-4 rounded-full bg-[#EE8408] hover:bg-[#f5921d] text-black text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <HeartHandshake className="w-3.5 h-3.5" />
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
                      ? 'bg-[#776BBC] text-white border-[#9B8FE0]'
                      : opt.id === 'resisted'
                        ? 'bg-white text-black border-white font-semibold'
                        : 'bg-[#EE8408] text-black border-[#EE8408] font-semibold';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStatus(opt.id)}
                      className={`min-h-[44px] px-3 rounded-2xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? activeStyle
                          : 'bg-[#221F30] border-white/[0.08] text-slate-300 hover:text-white'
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
                  className="rounded-2xl bg-[#12101B] border border-white/[0.06] p-3.5"
                >
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="text-slate-200 font-medium">{metric.label}</span>
                    <span className="font-mono tabular-nums text-[#A297E8] font-semibold">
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
                        className={`min-h-[36px] rounded-xl text-xs font-mono font-semibold transition-colors ${
                          metric.value >= n
                            ? 'bg-[#776BBC] text-white'
                            : 'bg-[#221F30] text-slate-400'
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
                className="w-full rounded-2xl bg-[#12101B] border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-[#A297E8]" role="status">
                {savedNotice ? 'Check-in saved locally.' : ''}
              </span>
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-full bg-white text-black hover:bg-slate-100 text-sm font-semibold transition-colors whitespace-nowrap"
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
                    className="w-full min-h-[42px] rounded-2xl bg-[#12101B] border border-white/[0.1] px-3 text-sm text-white focus:outline-none focus:border-[#EE8408]"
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
                    className="w-full min-h-[42px] rounded-2xl bg-[#12101B] border border-white/[0.1] px-3 text-sm text-white focus:outline-none focus:border-[#EE8408]"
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
                    className="w-full min-h-[42px] rounded-2xl bg-[#12101B] border border-white/[0.1] px-3 text-sm text-white focus:outline-none focus:border-[#EE8408]"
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
                    <span className="font-mono tabular-nums text-[#EE8408]">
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
                    className="w-full accent-[#EE8408] h-2 bg-[#221F30] rounded-lg cursor-pointer"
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
                    className="w-full min-h-[42px] rounded-2xl bg-[#12101B] border border-white/[0.1] px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#EE8408]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-[#EE8408]" role="status">
                  {urgeSaved ? 'Urge logged to timeline.' : ''}
                </span>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-full bg-[#EE8408] hover:bg-[#f5921d] text-black text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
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
                    className="px-3.5 py-2.5 rounded-2xl bg-[#12101B] border border-white/[0.06] flex items-center justify-between text-xs gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-white font-medium">{u.trigger}</span>
                      <span className="text-slate-400">
                        {' '}
                        · {u.timeOfDay} · {u.intensity}/10
                        {u.actionTaken ? ` · ${u.actionTaken}` : ''}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 font-semibold ${
                        u.outcome === 'slipped' ? 'text-[#EE8408]' : 'text-[#A297E8]'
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

        {/* Right: Daily Discipline Challenges in Violet Card */}
        <section className="lg:col-span-5 rounded-[28px] bg-[#776BBC] text-white p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Daily Challenges
              </h2>
              <p className="text-xs text-white/85 mt-0.5">
                Build positive momentum for {formatShortDate(selectedDate)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewChallenge((v) => !v)}
              className="min-h-[38px] px-4 rounded-full bg-black text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-neutral-900"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Habit</span>
            </button>
          </div>

          {showNewChallenge && (
            <form
              onSubmit={handleCreateChallenge}
              className="mb-5 p-4 rounded-2xl bg-black/30 border border-white/20 space-y-3"
            >
              <div>
                <label
                  htmlFor="new-challenge-title"
                  className="block text-xs text-white/90 mb-1"
                >
                  Challenge Title
                </label>
                <input
                  id="new-challenge-title"
                  type="text"
                  value={newChallengeTitle}
                  onChange={(e) => setNewChallengeTitle(e.target.value)}
                  placeholder="e.g., Cold shower or 30-min run"
                  className="w-full min-h-[40px] rounded-xl bg-black/50 border border-white/20 px-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="new-challenge-cat"
                    className="block text-xs text-white/90 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="new-challenge-cat"
                    value={newChallengeCat}
                    onChange={(e) =>
                      setNewChallengeCat(e.target.value as ChallengeItem['category'])
                    }
                    className="w-full min-h-[40px] rounded-xl bg-black/50 border border-white/20 px-2.5 text-sm text-white"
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
                    className="block text-xs text-white/90 mb-1"
                  >
                    Target Note
                  </label>
                  <input
                    id="new-challenge-detail"
                    type="text"
                    value={newChallengeDetail}
                    onChange={(e) => setNewChallengeDetail(e.target.value)}
                    placeholder="e.g., Before 9 AM"
                    className="w-full min-h-[40px] rounded-xl bg-black/50 border border-white/20 px-2.5 text-sm text-white placeholder:text-white/50"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewChallenge(false)}
                  className="min-h-[36px] px-3 rounded-full text-xs text-white/80 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[36px] px-4 rounded-full bg-white text-black text-xs font-semibold"
                >
                  Save Challenge
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {state.challenges.map((ch) => {
              const done = completedIds.includes(ch.id);
              const thumb = getChallengeVisual(ch);
              return (
                <div
                  key={ch.id}
                  className="rounded-2xl bg-white/18 p-2.5 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChallenge(selectedDate, ch.id)}
                    className="flex-1 min-h-[48px] flex items-center gap-3 text-left rounded-xl hover:bg-white/10 px-1.5 transition-colors"
                  >
                    <img
                      src={thumb}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          done ? 'text-white/70 line-through' : 'text-white'
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="text-xs text-white/80 truncate">
                        {ch.category} · {ch.targetDetail}
                      </p>
                    </div>
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-black fill-white shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-white/60 shrink-0" />
                    )}
                  </button>

                  {ch.id.startsWith('custom-') && (
                    <button
                      type="button"
                      onClick={() => onRemoveChallenge(ch.id)}
                      aria-label={`Remove challenge ${ch.title}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-white/20 flex items-center gap-2 text-xs text-white/90">
            <ShieldCheck className="w-4 h-4 text-white shrink-0" />
            <span>
              <span className="font-mono tabular-nums font-bold">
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
