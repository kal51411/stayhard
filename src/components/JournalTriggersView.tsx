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
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#191724] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setActiveSubTab('journal')}
            className={`min-h-[40px] px-4 rounded-full text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'journal'
                ? 'bg-[#776BBC] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Recovery Journal</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('triggers')}
            className={`min-h-[40px] px-4 rounded-full text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'triggers'
                ? 'bg-[#EE8408] text-black'
                : 'text-slate-300 hover:text-white'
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
          {/* New Reflection Form in Iris Violet */}
          <section className="lg:col-span-5 rounded-[28px] bg-[#776BBC] text-white p-6">
            <h2 className="font-display text-lg font-semibold text-white mb-1">
              New Journal Entry
            </h2>
            <p className="text-xs text-white/85 mb-5">
              Record thoughts, emotions, and the real needs behind urges.
            </p>

            <form onSubmit={handleCreateJournal} className="space-y-4">
              <div>
                <label
                  htmlFor="journal-title"
                  className="block text-xs font-semibold text-white mb-1.5"
                >
                  Title
                </label>
                <input
                  id="journal-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Evening urge after stressful meeting"
                  className="w-full min-h-[42px] rounded-2xl bg-black/30 border border-white/25 px-3.5 text-sm text-white placeholder:text-white/55 focus:outline-none focus:border-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="journal-emotion"
                    className="block text-xs font-semibold text-white mb-1.5"
                  >
                    Primary Emotion
                  </label>
                  <select
                    id="journal-emotion"
                    value={emotion}
                    onChange={(e) => setEmotion(e.target.value as JournalEmotion)}
                    className="w-full min-h-[42px] rounded-2xl bg-black/30 border border-white/25 px-3 text-sm text-white"
                  >
                    {ALL_EMOTIONS.map((em) => (
                      <option key={em} value={em} className="bg-[#191724]">
                        {em}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="journal-trigger"
                    className="block text-xs font-semibold text-white mb-1.5"
                  >
                    Related Trigger
                  </label>
                  <select
                    id="journal-trigger"
                    value={journalTrigger}
                    onChange={(e) =>
                      setJournalTrigger(e.target.value as TriggerType | '')
                    }
                    className="w-full min-h-[42px] rounded-2xl bg-black/30 border border-white/25 px-3 text-sm text-white"
                  >
                    <option value="" className="bg-[#191724]">
                      None / General
                    </option>
                    {ALL_TRIGGERS.map((tr) => (
                      <option key={tr} value={tr} className="bg-[#191724]">
                        {tr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="journal-body"
                  className="block text-xs font-semibold text-white mb-1.5"
                >
                  Reflection
                </label>
                <textarea
                  id="journal-body"
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What is going through your mind? What are you actually seeking right now (rest, comfort, connection, distraction)?"
                  className="w-full rounded-2xl bg-black/30 border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder:text-white/55 focus:outline-none focus:border-white"
                />
              </div>

              {journalError && (
                <p role="alert" className="text-xs font-semibold text-black bg-[#EE8408] px-3 py-1.5 rounded-xl">
                  {journalError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-full bg-black hover:bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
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
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search journal entries"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search reflections..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-full bg-[#191724] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
                />
              </div>
              <select
                aria-label="Filter by emotion"
                value={emotionFilter}
                onChange={(e) =>
                  setEmotionFilter(e.target.value as JournalEmotion | 'All')
                }
                className="min-h-[42px] px-4 rounded-full bg-[#191724] border border-white/[0.08] text-sm text-slate-200"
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
              <div className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-8 text-center">
                <p className="text-sm text-white font-semibold">
                  No matching journal entries
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Write a reflection on the left or clear your search filter.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredJournals.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-[24px] bg-[#191724] border border-white/[0.08] p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-base font-semibold text-white">
                          {entry.title}
                        </h3>
                        <p className="text-xs text-[#A297E8] mt-1">
                          {formatShortDate(entry.dateKey)} · {entry.emotion}
                          {entry.trigger ? ` · Trigger: ${entry.trigger}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteJournal(entry.id)}
                        aria-label={`Delete journal entry '${entry.title}'`}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed mt-3 whitespace-pre-line">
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
          {/* Log Trigger Form in Tangerine Amber */}
          <section className="lg:col-span-5 rounded-[28px] bg-[#EE8408] text-neutral-950 p-6">
            <h2 className="font-display text-lg font-bold text-neutral-950 mb-1">
              Log Trigger Event
            </h2>
            <p className="text-xs font-medium text-neutral-900/80 mb-5">
              Identifying triggers removes their surprise factor.
            </p>

            <form onSubmit={handleLogTrigger} className="space-y-4">
              <div>
                <span className="block text-xs font-bold text-neutral-950 mb-2">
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
                        className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-black text-white'
                            : 'bg-white/60 text-neutral-950 hover:bg-white'
                        }`}
                      >
                        {tr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-neutral-950 mb-1.5">
                  <label htmlFor="trigger-intensity-slider">Intensity</label>
                  <span className="font-mono tabular-nums">{intensity}/10</span>
                </div>
                <input
                  id="trigger-intensity-slider"
                  type="range"
                  min={1}
                  max={10}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full accent-black h-2 bg-black/20 rounded-lg cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="trigger-tod"
                    className="block text-xs font-bold text-neutral-950 mb-1.5"
                  >
                    Time of Day
                  </label>
                  <select
                    id="trigger-tod"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                    className="w-full min-h-[42px] rounded-2xl bg-white text-neutral-950 px-3 text-sm font-medium"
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
                    className="block text-xs font-bold text-neutral-950 mb-1.5"
                  >
                    Outcome
                  </label>
                  <select
                    id="trigger-outcome"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as UrgeOutcome)}
                    className="w-full min-h-[42px] rounded-2xl bg-white text-neutral-950 px-3 text-sm font-medium"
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
                  className="block text-xs font-bold text-neutral-950 mb-1.5"
                >
                  Response / Context
                </label>
                <input
                  id="trigger-action-taken"
                  type="text"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="e.g., Put phone in kitchen, took a cold shower"
                  className="w-full min-h-[42px] rounded-2xl bg-white text-neutral-950 px-3.5 text-sm placeholder:text-neutral-500"
                />
              </div>

              {triggerSavedNotice && (
                <p role="status" className="text-xs font-bold text-neutral-950">
                  Trigger logged and analytics updated.
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-full bg-black hover:bg-neutral-900 text-white text-sm font-semibold transition-colors"
              >
                Log Trigger
              </button>
            </form>
          </section>

          {/* Trigger History & Summary */}
          <section className="lg:col-span-7 space-y-6">
            <div className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-6">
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
                          <span className="text-white font-medium">
                            {item.trigger}
                          </span>
                          <span className="font-mono tabular-nums text-slate-400">
                            {item.count} events · avg {item.avgIntensity}/10 ·{' '}
                            {item.resistedCount} overcome
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#12101B] overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full rounded-full bg-[#EE8408]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-6">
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
                        <p className="text-sm font-medium text-white">
                          {u.trigger}
                        </p>
                        <p className="text-slate-400 mt-0.5">
                          {formatShortDate(u.dateKey)} · {u.timeOfDay} · Intensity{' '}
                          <span className="font-mono tabular-nums">{u.intensity}/10</span>
                          {u.actionTaken ? ` · ${u.actionTaken}` : ''}
                        </p>
                      </div>
                      <span
                        className={`font-semibold shrink-0 ${
                          u.outcome === 'slipped'
                            ? 'text-[#EE8408]'
                            : 'text-[#A297E8]'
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
