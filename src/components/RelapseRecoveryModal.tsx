import React, { useState } from 'react';
import { HeartHandshake, X } from 'lucide-react';
import type { TimeOfDay, TriggerType } from '../types/recovery';
import { ALL_TIMES_OF_DAY, ALL_TRIGGERS } from '../utils/recoveryEngine';

interface RelapseRecoveryModalProps {
  isOpen: boolean;
  currentStreak: number;
  onClose: () => void;
  onSubmit: (payload: {
    triggers: TriggerType[];
    timeOfDay: TimeOfDay;
    whatHappened: string;
    recoveryPlan: string;
  }) => void;
}

const PLAN_TEMPLATES = [
  'Charge phone outside the bedroom after 10:00 PM',
  'Go for a 15-minute walk when an evening urge hits',
  'Replace late-night scrolling with reading 10 pages',
  'Do 20 pushups and drink cold water at the first sign of restlessness',
];

export function RelapseRecoveryModal({
  isOpen,
  currentStreak,
  onClose,
  onSubmit,
}: RelapseRecoveryModalProps) {
  const [selectedTriggers, setSelectedTriggers] = useState<TriggerType[]>([
    'Late-Night Phone Use',
  ]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Late Night');
  const [whatHappened, setWhatHappened] = useState('');
  const [recoveryPlan, setRecoveryPlan] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleTrigger = (trigger: TriggerType) => {
    setSelectedTriggers((prev) =>
      prev.includes(trigger)
        ? prev.filter((t) => t !== trigger)
        : [...prev, trigger]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatHappened.trim()) {
      setErrorMsg('Briefly note what led up to the moment so you can spot the pattern.');
      return;
    }
    if (!recoveryPlan.trim()) {
      setErrorMsg('Choose or write one concrete adjustment for the next 24 hours.');
      return;
    }
    setErrorMsg(null);
    onSubmit({
      triggers: selectedTriggers.length > 0 ? selectedTriggers : ['Stress'],
      timeOfDay,
      whatHappened,
      recoveryPlan,
    });
    setWhatHappened('');
    setRecoveryPlan('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="relapse-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-xl bg-[#191724] border border-white/[0.12] rounded-t-3xl sm:rounded-[28px] max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#776BBC] flex items-center justify-center text-white shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="relapse-modal-title"
                className="font-display text-lg font-semibold text-white"
              >
                Compassionate Reset
              </h2>
              <p className="text-xs text-slate-400">
                No guilt or shame · Your {currentStreak}d progress and insights stay saved
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close relapse recovery dialog"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <p className="text-sm text-slate-300 leading-relaxed">
            A slip is information, not failure. Identifying the trigger and setting one
            clear boundary today makes your next streak stronger.
          </p>

          <div>
            <label className="block text-sm font-medium text-white mb-2.5">
              1. Which triggers were active?
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_TRIGGERS.map((trigger) => {
                const active = selectedTriggers.includes(trigger);
                return (
                  <button
                    key={trigger}
                    type="button"
                    onClick={() => toggleTrigger(trigger)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#EE8408] text-black'
                        : 'bg-[#111018] border border-white/[0.08] text-slate-300 hover:text-white'
                    }`}
                  >
                    {trigger}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-white mb-2.5">
              2. Time of day
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_TIMES_OF_DAY.map((tod) => {
                const active = timeOfDay === tod;
                return (
                  <button
                    key={tod}
                    type="button"
                    onClick={() => setTimeOfDay(tod)}
                    className={`min-h-[40px] px-3 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#776BBC] text-white'
                        : 'bg-[#111018] border border-white/[0.08] text-slate-300 hover:text-white'
                    }`}
                  >
                    {tod}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="relapse-what-happened"
              className="block text-sm font-medium text-white mb-2"
            >
              3. What happened right before?
            </label>
            <textarea
              id="relapse-what-happened"
              rows={3}
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              placeholder="e.g., Came home exhausted, scrolled in bed without a plan..."
              className="w-full rounded-2xl bg-[#111018] border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
            />
          </div>

          <div>
            <label
              htmlFor="relapse-recovery-plan"
              className="block text-sm font-medium text-white mb-2"
            >
              4. One concrete recovery plan for the next 24 hours
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {PLAN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setRecoveryPlan(tpl)}
                  className="text-left text-xs px-3 py-1.5 rounded-full bg-[#111018] hover:bg-white/[0.08] text-slate-200 border border-white/[0.06] transition-colors"
                >
                  + {tpl}
                </button>
              ))}
            </div>
            <textarea
              id="relapse-recovery-plan"
              rows={2}
              value={recoveryPlan}
              onChange={(e) => setRecoveryPlan(e.target.value)}
              placeholder="Write your next-step boundary..."
              className="w-full rounded-2xl bg-[#111018] border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-[#EE8408]">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-full bg-[#111018] hover:bg-white/[0.08] text-slate-300 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-full bg-white hover:bg-slate-100 text-black text-sm font-semibold transition-colors"
            >
              Save Plan &amp; Restart Today
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
