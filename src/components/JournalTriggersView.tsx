import React, { useMemo, useState } from 'react';
import { BookOpen, Flame, Plus, Search, Trash2 } from 'lucide-react';
import type {
  JournalEmotion,
  RecoveryState,
  TimeOfDay,
  TriggerType,
  UrgeOutcome,
} from '../types/recovery';
import {
  ALL_EMOTIONS,
  ALL_TIMES_OF_DAY,
  ALL_TRIGGERS,
  formatShortDate,
  getTriggerBreakdown,
  toLocalDateKey,
} from '../utils/recoveryEngine';

interface JournalTriggersViewProps {
  state: RecoveryState;
  onLogUrge: (payload: {
    dateKey: string;
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    outcome: UrgeOutcome;
    actionTaken?: string;
  }) => void;
  onAddJournal: (payload: {
    dateKey: string;
    title: string;
    emotion: JournalEmotion;
    trigger?: TriggerType;
    body: string;
  }) => void;
  onDeleteJournal: (id: string) => void;
}

export function JournalTriggersView({
  state,
  onLogUrge,
  onAddJournal,
  onDeleteJournal,
}: JournalTriggersViewProps) {
  const todayKey = toLocalDateKey();
  const [activeSubTab, setActiveSubTab] = useState<'journal' | 'triggers'>('journal');

  // Journal Composer State
  const [title, setTitle] = useState('');
  const [emotion, setEmotion] = useState<JournalEmotion>('Calm');
  const [journalTrigger, setJournalTrigger] = useState<TriggerType | ''>('');
  const [body, setBody] = useState('');
  const [journalError, setJournalError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [emotionFilter, setEmotionFilter] = useState<JournalEmotion | 'All'>('All');

  // Trigger Logger State
  const [triggerType, setTriggerType] = useState<TriggerType>('Boredom');
  const [intensity, setIntensity] = useState<number>(6);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Evening');
  const [outcome, setOutcome] = useState<UrgeOutcome>('resisted');
  const [actionTaken, setActionTaken] = useState('');
  const [triggerSavedNotice, setTriggerSavedNotice] = useState(false);

  const filteredJournals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.journalEntries.filter((entry) => {
      if (emotionFilter !== 'All' && entry.emotion !== emotionFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.body.toLowerCase().includes(q) ||
        (entry.trigger ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.journalEntries, searchQuery, emotionFilter]);

  const triggerBreakdown = useMemo(
    () => getTriggerBreakdown(state.urges),
    [state.urges]
  );

  const handleCreateJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setJournalError('Please include both a short title and your reflection.');
      return;
    }
    setJournalError(null);
    onAddJournal({
      dateKey: todayKey,
      title,
      emotion,
      trigger: journalTrigger || undefined,
      body,
    });
    setTitle('');
    setBody('');
    setJournalTrigger('');
  };

  const handleLogTrigger = (e: React.FormEvent) => {
    e.preventDefault();
    onLogUrge({
      dateKey: todayKey,
      trigger: triggerType,
      intensity,
      timeOfDay,
      outcome,
      actionTaken,
    });
    setActionTaken('');
    setTriggerSavedNotice(true);
    window.setTimeout(() => setTriggerSavedNotice(false), 2500);
  };

  return (
    <div className="view-enter space-y-6">
      {/* Sub-navigation segmented bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#11141A] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveSubTab('journal')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'journal'
                ? 'bg-emerald-600/20 text-emerald-200 border border-emerald-500/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Recovery Journal</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('triggers')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'triggers'
                ? 'bg-violet-600/20 text-violet-200 border border-violet-500/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>Trigger Tracker</span>
          </button>
        </div>

        <span className="text-xs text-slate-400 tabular-nums">
          {state.journalEntries.length} reflections · {state.urges.length} trigger logs
        </span>
      </div>

      {activeSubTab === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* New Reflection Form */}
          <section className="lg:col-span-5 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
            <h2 className="font-display text-base font-semibold text-white mb-1">
              New Journal Entry
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Record thoughts, emotions, and the real needs behind urges.
            </p>

            <form onSubmit={handleCreateJournal} className="space-y-4">
              <div>
                <label
                  htmlFor="journal-title"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Title
                </label>
                <input
                  id="journal-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Evening urge after stressful meeting"
                  className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="journal-emotion"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Primary Emotion
                  </label>
                  <select
                    id="journal-emotion"
                    value={emotion}
                    onChange={(e) => setEmotion(e.target.value as JournalEmotion)}
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-white"
                  >
                    {ALL_EMOTIONS.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="journal-trigger"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Related Trigger
                  </label>
                  <select
                    id="journal-trigger"
                    value={journalTrigger}
                    onChange={(e) =>
                      setJournalTrigger(e.target.value as TriggerType | '')
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-white"
                  >
                    <option value="">None / General</option>
                    {ALL_TRIGGERS.map((tr) => (
                      <option key={tr} value={tr}>
                        {tr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="journal-body"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Reflection
                </label>
                <textarea
                  id="journal-body"
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What is going through your mind? What are you actually seeking right now (rest, comfort, connection, distraction)?"
                  className="w-full rounded-xl bg-[#090B0E] border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {journalError && (
                <p role="alert" className="text-xs text-amber-300">
                  {journalError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Save Private Entry</span>
              </button>
            </form>
          </section>

          {/* Journal Entries Feed */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search journal entries"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search reflections..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-[#11141A] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <select
                aria-label="Filter by emotion"
                value={emotionFilter}
                onChange={(e) =>
                  setEmotionFilter(e.target.value as JournalEmotion | 'All')
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-[#11141A] border border-white/[0.08] text-sm text-slate-200"
              >
                <option value="All">All Emotions</option>
                {ALL_EMOTIONS.map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
              </select>
            </div>

            {filteredJournals.length === 0 ? (
              <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-8 text-center">
                <p className="text-sm text-slate-300 font-medium">
                  No matching journal entries
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Write a reflection on the left or clear your search filter.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredJournals.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-base font-semibold text-white">
                          {entry.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          {formatShortDate(entry.dateKey)} · {entry.emotion}
                          {entry.trigger ? ` · Trigger: ${entry.trigger}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteJournal(entry.id)}
                        aria-label={`Delete journal entry '${entry.title}'`}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/[0.05] shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed mt-3 whitespace-pre-line">
                      {entry.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Log Trigger Form */}
          <section className="lg:col-span-5 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
            <h2 className="font-display text-base font-semibold text-white mb-1">
              Log Trigger Event
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Identifying triggers removes their surprise factor.
            </p>

            <form onSubmit={handleLogTrigger} className="space-y-4">
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Trigger Category
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_TRIGGERS.map((tr) => {
                    const active = triggerType === tr;
                    return (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => setTriggerType(tr)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-violet-600/25 border-violet-400 text-violet-100'
                            : 'bg-[#161A22] border-white/[0.08] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <label htmlFor="trigger-intensity-slider">Intensity</label>
                  <span className="font-mono tabular-nums text-violet-300">
                    {intensity}/10
                  </span>
                </div>
                <input
                  id="trigger-intensity-slider"
                  type="range"
                  min={1}
                  max={10}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full accent-violet-500 h-2 bg-[#161A22] rounded-lg cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="trigger-tod"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Time of Day
                  </label>
                  <select
                    id="trigger-tod"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-white"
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
                    htmlFor="trigger-outcome"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Outcome
                  </label>
                  <select
                    id="trigger-outcome"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as UrgeOutcome)}
                    className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-white"
                  >
                    <option value="resisted">Resisted</option>
                    <option value="redirected">Redirected</option>
                    <option value="slipped">Slipped</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="trigger-action-taken"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Response / Context
                </label>
                <input
                  id="trigger-action-taken"
                  type="text"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="e.g., Put phone in kitchen, took a cold shower"
                  className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              {triggerSavedNotice && (
                <p role="status" className="text-xs text-emerald-400">
                  Trigger logged and analytics updated.
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
              >
                Log Trigger
              </button>
            </form>
          </section>

          {/* Trigger History & Summary */}
          <section className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
              <h2 className="font-display text-base font-semibold text-white mb-4">
                Trigger Pattern Summary
              </h2>
              {triggerBreakdown.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No triggers recorded yet. Log your first trigger to reveal patterns.
                </p>
              ) : (
                <div className="space-y-3">
                  {triggerBreakdown.map((item) => {
                    const maxCount = triggerBreakdown[0].count;
                    const widthPct = Math.max(10, Math.round((item.count / maxCount) * 100));
                    return (
                      <div key={item.trigger} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200 font-medium">
                            {item.trigger}
                          </span>
                          <span className="font-mono tabular-nums text-slate-400">
                            {item.count} events · avg {item.avgIntensity}/10 ·{' '}
                            {item.resistedCount} overcome
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#161A22] overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full rounded-full bg-violet-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
              <h2 className="font-display text-base font-semibold text-white mb-4">
                Recent Trigger Log
              </h2>
              {state.urges.length === 0 ? (
                <p className="text-xs text-slate-400">No trigger logs yet.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {state.urges.slice(0, 12).map((u) => (
                    <div
                      key={u.id}
                      className="py-3 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100">
                          {u.trigger}
                        </p>
                        <p className="text-slate-400 mt-0.5">
                          {formatShortDate(u.dateKey)} · {u.timeOfDay} · Intensity{' '}
                          <span className="font-mono tabular-nums">{u.intensity}/10</span>
                          {u.actionTaken ? ` · ${u.actionTaken}` : ''}
                        </p>
                      </div>
                      <span
                        className={`font-medium shrink-0 ${
                          u.outcome === 'slipped'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }`}
                      >
                        {u.outcome === 'slipped'
                          ? 'Slipped'
                          : u.outcome === 'redirected'
                            ? 'Redirected'
                            : 'Resisted'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
