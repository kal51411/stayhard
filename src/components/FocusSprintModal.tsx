import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatTimerSeconds } from '../utils/recoveryEngine';
import { natureAudio, type NatureSoundPreset } from '../utils/natureAudio';
import type { FocusLockStats } from '../utils/milestones';

interface FocusSprintModalProps {
  isOpen: boolean;
  isAlreadyCompletedToday: boolean;
  focusStats: FocusLockStats;
  onCompleteSprint: (minutes: number, distractionLabel: string) => void;
  onClose: () => void;
}

const DURATIONS = [15, 25, 45, 60] as const;

const DISTRACTION_LOCKS = [
  'No Reels / Shorts',
  'No Late Scrolling',
  'Single-Task Study',
  'Phone-Free Reading',
] as const;

const SOUND_OPTIONS: Array<{ id: NatureSoundPreset; label: string }> = [
  { id: 'rain', label: 'Rain' },
  { id: 'forest', label: 'Forest' },
  { id: 'bowls', label: 'Bowls' },
  { id: 'mute', label: 'Mute' },
];

export function FocusSprintModal({
  isOpen,
  isAlreadyCompletedToday,
  focusStats,
  onCompleteSprint,
  onClose,
}: FocusSprintModalProps) {
  const [minutes, setMinutes] = useState<number>(45);
  const [distraction, setDistraction] = useState<string>(
    focusStats.lastDistractionLock || 'No Reels / Shorts'
  );
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [soundPreset, setSoundPreset] = useState<NatureSoundPreset>('mute');

  useEffect(() => {
    if (!isOpen) {
      setIsRunning(false);
      natureAudio.stopAmbient();
      setSoundPreset('mute');
    } else {
      setSecondsLeft(minutes * 60);
    }
  }, [isOpen, minutes]);

  useEffect(() => {
    return () => {
      natureAudio.stopAmbient();
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          natureAudio.playWorkoutCue('finish');
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate([70, 40, 70]);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, isRunning]);

  if (!isOpen) return null;

  const totalSeconds = minutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progressRatio = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;
  const ringCirc = 2 * Math.PI * 64;
  const ringOffset = ringCirc * (1 - progressRatio);

  const handleSelectDuration = (m: number) => {
    setIsRunning(false);
    setMinutes(m);
    setSecondsLeft(m * 60);
  };

  const handleSelectSound = (preset: NatureSoundPreset) => {
    setSoundPreset(preset);
    natureAudio.setPreset(preset);
  };

  const handleFinishSprint = () => {
    setIsRunning(false);
    natureAudio.stopAmbient();
    const completedMins = Math.max(1, Math.round(elapsedSeconds / 60) || minutes);
    onCompleteSprint(completedMins, distraction);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stayhard Focus Lock Timer"
      className="fixed inset-0 z-50 bg-black/82 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 28, opacity: 0.88 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        className="w-full max-w-[460px] max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#12111B] border border-white/15 text-white p-4 space-y-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-emerald-500 text-black flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                Focus Lock Sprint
              </h2>
              <p className="text-[11px] text-slate-300 font-mono tabular-nums truncate">
                {focusStats.sessionsCompleted} sprints · {focusStats.totalMinutes}m reclaimed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              natureAudio.stopAmbient();
              onClose();
            }}
            aria-label="Close Focus Lock"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Duration Selector */}
        <div className="grid grid-cols-4 gap-1.5 bg-black/45 p-1 rounded-2xl border border-white/10">
          {DURATIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleSelectDuration(m)}
              className={`min-h-[36px] rounded-xl text-xs font-bold font-mono tabular-nums transition-colors ${
                minutes === m
                  ? 'bg-emerald-500 text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {m}m
            </button>
          ))}
        </div>

        {/* Distraction Lock Tag */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-slate-300">
            Locking out distraction:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DISTRACTION_LOCKS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setDistraction(item)}
                className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold transition-colors ${
                  distraction === item
                    ? 'bg-[#776BBC] text-white'
                    : 'bg-white/[0.08] text-slate-300 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Circular Focus Ring Timer */}
        <div className="rounded-[24px] bg-[#1A1826] border border-white/10 p-5 flex flex-col items-center gap-4">
          <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 152 152" className="w-40 h-40 -rotate-90" aria-hidden="true">
              <circle
                cx="76"
                cy="76"
                r="64"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="8"
              />
              <circle
                cx="76"
                cy="76"
                r="64"
                fill="none"
                stroke="#10B981"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold tabular-nums text-white leading-none">
                {formatTimerSeconds(secondsLeft)}
              </span>
              <span className="text-[11px] text-emerald-300 mt-1.5 font-medium">
                {isRunning ? distraction : 'Ready to lock in'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="h-11 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm flex items-center gap-2 transition-transform active:scale-95"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'Pause' : 'Start Focus'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(minutes * 60);
              }}
              aria-label="Reset focus timer"
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Ambient Soundscape Bar */}
          <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span className="text-[11px] text-slate-300 flex items-center gap-1 shrink-0">
              {soundPreset === 'mute' ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              )}
              <span>Focus Sound</span>
            </span>
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              {SOUND_OPTIONS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => handleSelectSound(sp.id)}
                  className={`min-h-[28px] px-2 rounded-lg text-[11px] font-medium ${
                    soundPreset === sp.id
                      ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-400/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Complete & Log Focus Block */}
        <button
          type="button"
          onClick={handleFinishSprint}
          className="w-full min-h-[48px] rounded-2xl bg-white hover:bg-slate-100 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
        >
          <Check className="w-4 h-4" />
          <span>
            {isAlreadyCompletedToday
              ? 'Save Focus Sprint Minutes'
              : 'Finish & Mark 45m Focus Done'}
          </span>
        </button>
      </motion.div>
    </div>
  );
}
