import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Footprints,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatTimerSeconds } from '../utils/recoveryEngine';
import { natureAudio } from '../utils/natureAudio';

interface MovementStudioModalProps {
  isOpen: boolean;
  isAlreadyCompletedToday: boolean;
  onCompleteSession: () => void;
  onClose: () => void;
}

type TrackId = 'full20' | 'hiit5' | 'walk20';
type PoseKind =
  | 'jacks'
  | 'pushup'
  | 'squat'
  | 'lunge'
  | 'plank'
  | 'boxing'
  | 'stretch'
  | 'walk';

interface ExerciseStep {
  id: string;
  name: string;
  pose: PoseKind;
  seconds: number;
  targetCue: string;
  formTip: string;
  accentColor: string;
}

interface WorkoutTrack {
  id: TrackId;
  label: string;
  subtitle: string;
  steps: ExerciseStep[];
}

const WORKOUT_TRACKS: WorkoutTrack[] = [
  {
    id: 'full20',
    label: 'Full Body 20m',
    subtitle: '8 discipline rounds · Strength & clarity',
    steps: [
      {
        id: 'fb-1',
        name: 'Jumping Jacks Warmup',
        pose: 'jacks',
        seconds: 120,
        targetCue: 'Light feet · Steady breathing',
        formTip: 'Soft knees on landing, full overhead reach to raise heart rate.',
        accentColor: '#EE8408',
      },
      {
        id: 'fb-2',
        name: 'Controlled Pushups',
        pose: 'pushup',
        seconds: 150,
        targetCue: '12–15 reps / min + rest',
        formTip: 'Keep core braced in one straight line; lower chest with control.',
        accentColor: '#776BBC',
      },
      {
        id: 'fb-3',
        name: 'Deep Bodyweight Squats',
        pose: 'squat',
        seconds: 150,
        targetCue: '15–20 reps / min + shakeout',
        formTip: 'Push hips back, keep heels rooted, drive up cleanly.',
        accentColor: '#10B981',
      },
      {
        id: 'fb-4',
        name: 'Shadow Boxing Focus',
        pose: 'boxing',
        seconds: 180,
        targetCue: 'Sharp exhales on every strike',
        formTip: 'Stay light on the balls of your feet and snap jabs cleanly.',
        accentColor: '#F59E0B',
      },
      {
        id: 'fb-5',
        name: 'Alternating Lunges',
        pose: 'lunge',
        seconds: 150,
        targetCue: '10 per leg + steady breath',
        formTip: 'Upright torso, rear knee hovers just above the floor.',
        accentColor: '#38BDF8',
      },
      {
        id: 'fb-6',
        name: 'Core Forearm Plank',
        pose: 'plank',
        seconds: 150,
        targetCue: 'Hold 40s · Rest 20s x 2.5',
        formTip: 'Tuck pelvis slightly, press elbows firmly, breathe slowly.',
        accentColor: '#A78BFA',
      },
      {
        id: 'fb-7',
        name: 'Brisk In-Place March',
        pose: 'walk',
        seconds: 180,
        targetCue: '115+ steps / min cadence',
        formTip: 'Swing arms naturally and bring heart rate into steady zone 2.',
        accentColor: '#34D399',
      },
      {
        id: 'fb-8',
        name: 'Shoulder & Spine Cooldown',
        pose: 'stretch',
        seconds: 120,
        targetCue: 'Slow nasal inhales · Release tension',
        formTip: 'Drop shoulders down from ears and lengthen the spine.',
        accentColor: '#2DD4BF',
      },
    ],
  },
  {
    id: 'hiit5',
    label: 'Urge HIIT 5m',
    subtitle: 'Rapid adrenaline reset when restless',
    steps: [
      {
        id: 'hiit-1',
        name: 'Fast Jumping Jacks',
        pose: 'jacks',
        seconds: 60,
        targetCue: 'All-out rhythm · 45s work / 15s reset',
        formTip: 'Shake loose mental tension immediately with crisp arm swings.',
        accentColor: '#EE8408',
      },
      {
        id: 'hiit-2',
        name: 'Explosive Pushups',
        pose: 'pushup',
        seconds: 60,
        targetCue: 'Max clean reps in 45s',
        formTip: 'Drop to knees only if form breaks; keep moving.',
        accentColor: '#776BBC',
      },
      {
        id: 'hiit-3',
        name: 'Tempo Squats',
        pose: 'squat',
        seconds: 60,
        targetCue: '25+ continuous squats',
        formTip: 'Burn restless lower-body energy cleanly.',
        accentColor: '#10B981',
      },
      {
        id: 'hiit-4',
        name: 'Fast Shadow Boxing',
        pose: 'boxing',
        seconds: 60,
        targetCue: 'Continuous combinations',
        formTip: 'Exhale sharply with each punch to flush cortisol.',
        accentColor: '#F59E0B',
      },
      {
        id: 'hiit-5',
        name: 'Plank + Deep Breath',
        pose: 'plank',
        seconds: 60,
        targetCue: '45s hold · 15s tall stretch',
        formTip: 'Anchor mind over physical burn before finishing.',
        accentColor: '#A78BFA',
      },
    ],
  },
  {
    id: 'walk20',
    label: 'Walk 20m',
    subtitle: 'Phone away · Outdoor or indoor stride',
    steps: [
      {
        id: 'wk-1',
        name: 'Easy Posture Warmup',
        pose: 'walk',
        seconds: 240,
        targetCue: 'Chin level · Relaxed jaw',
        formTip: 'Notice 5 physical landmarks around you as you start moving.',
        accentColor: '#34D399',
      },
      {
        id: 'wk-2',
        name: 'Brisk Aerobic Stride',
        pose: 'walk',
        seconds: 720,
        targetCue: '120 steps / min · Nose breathing',
        formTip: 'Keep pace brisk enough that full sentences take effort.',
        accentColor: '#EE8408',
      },
      {
        id: 'wk-3',
        name: 'Grounding Cool-Down Stretch',
        pose: 'stretch',
        seconds: 240,
        targetCue: 'Slow exhale · Reset state',
        formTip: 'Open chest, loosen calves, lock in clean momentum.',
        accentColor: '#2DD4BF',
      },
    ],
  },
];

function PoseIllustration({
  pose,
  isRunning,
  accentColor,
}: {
  pose: PoseKind;
  isRunning: boolean;
  accentColor: string;
}) {
  return (
    <svg
      viewBox="0 0 180 140"
      className="w-40 h-32 mx-auto overflow-visible"
      aria-hidden="true"
    >
      {/* Subtle ground shadow */}
      <ellipse cx="90" cy="126" rx="48" ry="6" fill="rgba(255,255,255,0.08)" />

      {pose === 'jacks' && (
        <motion.g
          initial={{ y: 0 }}
          animate={isRunning ? { y: [0, -8, 0] } : { y: 0 }}
          transition={{ duration: 0.75, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="90" cy="30" r="10" fill={accentColor} />
          <line x1="90" y1="42" x2="90" y2="82" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          {/* Left arm rotating upward */}
          <motion.g
            style={{ transformOrigin: '90px 50px' }}
            initial={{ rotate: 0 }}
            animate={isRunning ? { rotate: [0, 82, 0] } : { rotate: 0 }}
            transition={{ duration: 0.75, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
          >
            <line x1="90" y1="50" x2="64" y2="72" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          </motion.g>
          {/* Right arm rotating upward */}
          <motion.g
            style={{ transformOrigin: '90px 50px' }}
            initial={{ rotate: 0 }}
            animate={isRunning ? { rotate: [0, -82, 0] } : { rotate: 0 }}
            transition={{ duration: 0.75, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
          >
            <line x1="90" y1="50" x2="116" y2="72" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          </motion.g>
          {/* Left leg spreading */}
          <motion.g
            style={{ transformOrigin: '90px 82px' }}
            initial={{ rotate: 0 }}
            animate={isRunning ? { rotate: [0, 22, 0] } : { rotate: 0 }}
            transition={{ duration: 0.75, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
          >
            <line x1="90" y1="82" x2="82" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
          </motion.g>
          {/* Right leg spreading */}
          <motion.g
            style={{ transformOrigin: '90px 82px' }}
            initial={{ rotate: 0 }}
            animate={isRunning ? { rotate: [0, -22, 0] } : { rotate: 0 }}
            transition={{ duration: 0.75, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
          >
            <line x1="90" y1="82" x2="98" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
          </motion.g>
        </motion.g>
      )}

      {pose === 'squat' && (
        <motion.g
          initial={{ y: 0 }}
          animate={isRunning ? { y: [0, 18, 0] } : { y: 0 }}
          transition={{ duration: 1.5, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="90" cy="32" r="10" fill={accentColor} />
          <line x1="90" y1="43" x2="86" y2="76" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <line x1="88" y1="50" x2="118" y2="54" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          <path
            d="M86 76 L104 96 L94 120"
            fill="none"
            stroke={accentColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M86 76 L72 98 L76 120"
            fill="none"
            stroke={accentColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.g>
      )}

      {pose === 'pushup' && (
        <motion.g
          initial={{ y: 0 }}
          animate={isRunning ? { y: [0, 12, 0] } : { y: 0 }}
          transition={{ duration: 1.4, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="132" cy="72" r="9" fill={accentColor} />
          <line x1="50" y1="100" x2="124" y2="78" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <line x1="118" y1="81" x2="122" y2="118" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
          <line x1="50" y1="100" x2="40" y2="118" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
        </motion.g>
      )}

      {pose === 'plank' && (
        <motion.g
          initial={{ scale: 1 }}
          animate={isRunning ? { scale: [1, 1.02, 1] } : { scale: 1 }}
          transition={{ duration: 2.2, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="134" cy="84" r="9" fill={accentColor} />
          <line x1="48" y1="104" x2="124" y2="90" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <path d="M118 92 L120 116 L134 116" fill="none" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
          <line x1="48" y1="104" x2="42" y2="116" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
        </motion.g>
      )}

      {pose === 'boxing' && (
        <motion.g
          initial={{ x: 0 }}
          animate={isRunning ? { x: [-4, 5, -4] } : { x: 0 }}
          transition={{ duration: 0.65, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="86" cy="30" r="10" fill={accentColor} />
          <line x1="86" y1="42" x2="84" y2="82" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <motion.g
            initial={{ x: 0 }}
            animate={isRunning ? { x: [0, 16, 0] } : { x: 0 }}
            transition={{ duration: 0.45, repeat: isRunning ? Infinity : 0 }}
          >
            <line x1="88" y1="52" x2="120" y2="46" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
          </motion.g>
          <line x1="82" y1="54" x2="104" y2="62" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          <line x1="84" y1="82" x2="70" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
          <line x1="84" y1="82" x2="102" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
        </motion.g>
      )}

      {pose === 'lunge' && (
        <motion.g
          initial={{ y: 0 }}
          animate={isRunning ? { y: [0, 10, 0] } : { y: 0 }}
          transition={{ duration: 1.4, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="90" cy="30" r="10" fill={accentColor} />
          <line x1="90" y1="42" x2="90" y2="80" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          <line x1="90" y1="52" x2="72" y2="68" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          <line x1="90" y1="52" x2="108" y2="68" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
          <path d="M90 80 L114 96 L112 120" fill="none" stroke={accentColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M90 80 L66 106 L58 120" fill="none" stroke={accentColor} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      )}

      {(pose === 'walk' || pose === 'stretch') && (
        <motion.g
          initial={{ y: 0, rotate: 0 }}
          animate={
            isRunning
              ? pose === 'walk'
                ? { y: [0, -5, 0] }
                : { rotate: [-4, 4, -4] }
              : { y: 0, rotate: 0 }
          }
          transition={{ duration: pose === 'walk' ? 0.65 : 2.6, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <circle cx="90" cy="30" r="10" fill={accentColor} />
          <line x1="90" y1="42" x2="90" y2="82" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          {pose === 'stretch' ? (
            <>
              <line x1="90" y1="50" x2="74" y2="20" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="90" y1="50" x2="106" y2="20" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="90" y1="82" x2="80" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
              <line x1="90" y1="82" x2="100" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <motion.g
                style={{ transformOrigin: '90px 52px' }}
                initial={{ rotate: 0 }}
                animate={isRunning ? { rotate: [-28, 28, -28] } : { rotate: 0 }}
                transition={{ duration: 0.9, repeat: isRunning ? Infinity : 0 }}
              >
                <line x1="90" y1="52" x2="112" y2="68" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              </motion.g>
              <motion.g
                style={{ transformOrigin: '90px 82px' }}
                initial={{ rotate: 0 }}
                animate={isRunning ? { rotate: [-24, 24, -24] } : { rotate: 0 }}
                transition={{ duration: 0.9, repeat: isRunning ? Infinity : 0 }}
              >
                <line x1="90" y1="82" x2="74" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
              </motion.g>
              <motion.g
                style={{ transformOrigin: '90px 82px' }}
                initial={{ rotate: 0 }}
                animate={isRunning ? { rotate: [24, -24, 24] } : { rotate: 0 }}
                transition={{ duration: 0.9, repeat: isRunning ? Infinity : 0 }}
              >
                <line x1="90" y1="82" x2="106" y2="120" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
              </motion.g>
            </>
          )}
        </motion.g>
      )}
    </svg>
  );
}

export function MovementStudioModal({
  isOpen,
  isAlreadyCompletedToday,
  onCompleteSession,
  onClose,
}: MovementStudioModalProps) {
  const [trackId, setTrackId] = useState<TrackId>('full20');
  const [stepIndex, setStepIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [reps, setReps] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const track = useMemo(
    () => WORKOUT_TRACKS.find((t) => t.id === trackId) ?? WORKOUT_TRACKS[0],
    [trackId]
  );
  const currentStep = track.steps[stepIndex] ?? track.steps[0];
  const [secondsLeft, setSecondsLeft] = useState(currentStep.seconds);
  const [completedDone, setCompletedDone] = useState(false);

  // Sync step duration whenever track or step changes
  useEffect(() => {
    setSecondsLeft(currentStep.seconds);
  }, [currentStep]);

  useEffect(() => {
    if (!isOpen) {
      setIsRunning(false);
    } else {
      setCompletedDone(false);
    }
  }, [isOpen]);

  // Countdown tick with round progression & Web Audio cues
  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (stepIndex + 1 < track.steps.length) {
            if (soundEnabled) natureAudio.playWorkoutCue('start');
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate([45, 35, 45]);
            }
            setStepIndex((idx) => idx + 1);
            return track.steps[stepIndex + 1].seconds;
          }
          setIsRunning(false);
          if (soundEnabled) natureAudio.playWorkoutCue('finish');
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate([80, 40, 80]);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, isRunning, stepIndex, track.steps, soundEnabled]);

  if (!isOpen) return null;

  const totalTrackSeconds = track.steps.reduce((acc, s) => acc + s.seconds, 0);
  const elapsedBeforeCurrent = track.steps
    .slice(0, stepIndex)
    .reduce((acc, s) => acc + s.seconds, 0);
  const totalElapsed = elapsedBeforeCurrent + (currentStep.seconds - secondsLeft);
  const totalRemaining = Math.max(0, totalTrackSeconds - totalElapsed);
  const stepProgress =
    currentStep.seconds > 0
      ? Math.min(1, Math.max(0, (currentStep.seconds - secondsLeft) / currentStep.seconds))
      : 1;
  const totalProgressPct =
    totalTrackSeconds > 0 ? Math.round((totalElapsed / totalTrackSeconds) * 100) : 0;

  const ringCircumference = 2 * Math.PI * 56;
  const ringDashOffset = ringCircumference * (1 - stepProgress);

  const handleTogglePlay = () => {
    setIsRunning((prev) => {
      const next = !prev;
      if (next && soundEnabled) {
        natureAudio.playWorkoutCue('start');
      }
      return next;
    });
  };

  const handleSwitchTrack = (nextId: TrackId) => {
    setTrackId(nextId);
    setStepIndex(0);
    setIsRunning(false);
    setReps(0);
  };

  const handleMarkComplete = () => {
    setIsRunning(false);
    setCompletedDone(true);
    if (soundEnabled) natureAudio.playWorkoutCue('finish');
    onCompleteSession();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stayhard Movement Studio"
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 28, opacity: 0.85 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        className="w-full max-w-[460px] max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#13121C] border border-white/15 text-white p-4 space-y-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#EE8408] text-black flex items-center justify-center shrink-0">
              {trackId === 'walk20' ? (
                <Footprints className="w-5 h-5" />
              ) : trackId === 'hiit5' ? (
                <Flame className="w-5 h-5" />
              ) : (
                <Dumbbell className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                Movement Studio
              </h2>
              <p className="text-[11px] text-slate-300 truncate">{track.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Mute workout cues' : 'Unmute workout cues'}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Movement Studio"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Track Switcher */}
        <div className="grid grid-cols-3 gap-1.5 bg-black/45 p-1 rounded-2xl border border-white/10">
          {WORKOUT_TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSwitchTrack(t.id)}
              className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-colors ${
                trackId === t.id
                  ? 'bg-[#EE8408] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Animated Exercise Stage */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep.id}
            initial={{ opacity: 0.5, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.5, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="rounded-[24px] bg-[#1C1A28] border border-white/10 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-slate-300 tabular-nums">
                Round {stepIndex + 1} / {track.steps.length}
              </span>
              <span className="font-mono text-emerald-300 tabular-nums">
                Total left {formatTimerSeconds(totalRemaining)}
              </span>
            </div>

            {/* Centerpiece Animated Athlete Silhouette + Dual Ring Timer */}
            <div className="relative flex flex-col items-center justify-center py-1">
              <div className="relative flex items-center justify-center">
                <svg
                  viewBox="0 0 132 132"
                  className="w-36 h-36 -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="66"
                    cy="66"
                    r="56"
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="66"
                    cy="66"
                    r="56"
                    fill="none"
                    stroke={currentStep.accentColor}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl font-bold tabular-nums text-white leading-none">
                    {formatTimerSeconds(secondsLeft)}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-300 mt-1">
                    {isRunning ? 'Active' : 'Ready'}
                  </span>
                </div>
              </div>

              <div className="mt-1">
                <PoseIllustration
                  pose={currentStep.pose}
                  isRunning={isRunning}
                  accentColor={currentStep.accentColor}
                />
              </div>
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-display text-lg font-bold text-white">
                {currentStep.name}
              </h3>
              <p className="text-xs font-medium text-[#EE8408]">
                {currentStep.targetCue}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentStep.formTip}
              </p>
            </div>

            {/* Session Progress Bar */}
            <div className="space-y-1 pt-1">
              <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                <span>Session Progress</span>
                <span>{totalProgressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#EE8408] transition-all duration-300"
                  style={{ width: `${totalProgressPct}%` }}
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Playback + Rep Counter */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              disabled={stepIndex === 0}
              aria-label="Previous exercise"
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/15 disabled:opacity-35 text-white flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isRunning ? 'Pause movement timer' : 'Start movement timer'}
              className="h-11 px-5 rounded-2xl bg-[#EE8408] hover:bg-[#f59729] text-black font-bold text-sm flex items-center gap-2 transition-transform active:scale-95"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setStepIndex((i) => Math.min(track.steps.length - 1, i + 1))
              }
              disabled={stepIndex >= track.steps.length - 1}
              aria-label="Next exercise"
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/15 disabled:opacity-35 text-white flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReps((r) => r + 1)}
              className="h-11 px-3 rounded-2xl bg-[#776BBC]/30 hover:bg-[#776BBC]/45 border border-[#776BBC]/60 text-white text-xs font-bold flex items-center gap-1 font-mono tabular-nums active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{reps} Reps</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(currentStep.seconds);
              }}
              aria-label="Reset round timer"
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Complete Session CTA */}
        <button
          type="button"
          onClick={handleMarkComplete}
          className="w-full min-h-[48px] rounded-2xl bg-white hover:bg-slate-100 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
        >
          <Check className="w-4 h-4" />
          <span>
            {completedDone || isAlreadyCompletedToday
              ? 'Movement Logged for Today'
              : 'Complete & Mark Movement Done'}
          </span>
        </button>
      </motion.div>
    </div>
  );
}
