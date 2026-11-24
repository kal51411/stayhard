import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Wind,
} from 'lucide-react';
import type { TimeOfDay, TriggerType } from '../types/recovery';
import { ALL_TRIGGERS, formatTimerSeconds } from '../utils/recoveryEngine';

interface UrgeSosViewProps {
  onOpenSanctuary3D: () => void;
  onCompleteSos: (payload: {
    trigger: TriggerType;
    intensity: number;
    timeOfDay: TimeOfDay;
    actionTaken: string;
  }) => void;
}

type BreathingMode = '4-7-8' | 'box' | 'sigh';

const BREATHING_MODES: Record<
  BreathingMode,
  {
    name: string;
    subtitle: string;
    phases: Array<{ label: string; seconds: number; scale: number }>;
  }
> = {
  '4-7-8': {
    name: '4-7-8 Calm',
    subtitle: 'Slows heart rate and calms acute nervous tension',
    phases: [
      { label: 'Inhale gently', seconds: 4, scale: 1.28 },
      { label: 'Hold breath', seconds: 7, scale: 1.28 },
      { label: 'Exhale slowly', seconds: 8, scale: 0.82 },
    ],
  },
  box: {
    name: 'Box Breathing',
    subtitle: '4-4-4-4 rhythm to restore steady focus',
    phases: [
      { label: 'Inhale', seconds: 4, scale: 1.26 },
      { label: 'Hold', seconds: 4, scale: 1.26 },
      { label: 'Exhale', seconds: 4, scale: 0.84 },
      { label: 'Hold empty', seconds: 4, scale: 0.84 },
    ],
  },
  sigh: {
    name: 'Physiological Sigh',
    subtitle: 'Double inhale + long exhale for rapid relief',
    phases: [
      { label: 'Deep inhale', seconds: 3, scale: 1.18 },
      { label: 'Top-off inhale', seconds: 2, scale: 1.32 },
      { label: 'Long exhale', seconds: 6, scale: 0.82 },
    ],
  },
};

const GROUNDING_STEPS = [
  { id: 'g5', count: 5, prompt: '5 things you can see around you right now' },
  { id: 'g4', count: 4, prompt: '4 physical textures you can touch (chair, floor, fabric)' },
  { id: 'g3', count: 3, prompt: '3 distinct sounds you can hear in the room or outside' },
  { id: 'g2', count: 2, prompt: '2 scents you can notice or take a slow breath of fresh air' },
  { id: 'g1', count: 1, prompt: '1 constructive next action you choose for the next 15 minutes' },
];

const ALTERNATIVE_ACTIVITIES = [
  {
    id: 'act-1',
    title: '20 Pushups or Squat Set',
    detail: 'Redirect nervous energy into immediate physical movement.',
    duration: '2 min',
  },
  {
    id: 'act-2',
    title: 'Cold Water Face Splash',
    detail: 'Triggers the mammalian dive reflex to rapidly lower agitation.',
    duration: '1 min',
  },
  {
    id: 'act-3',
    title: 'Leave the Room & Walk',
    detail: 'Change your physical environment immediately; leave your phone behind.',
    duration: '5 min',
  },
  {
    id: 'act-4',
    title: 'Drink a Full Glass of Water',
    detail: 'Simple physical reset while stepping away from screens.',
    duration: '1 min',
  },
  {
    id: 'act-5',
    title: 'Write One Honest Paragraph',
    detail: 'Name what emotion is actually driving the urge right now.',
    duration: '3 min',
  },
  {
    id: 'act-6',
    title: 'Listen to an Uplifting Track or Podcast',
    detail: 'Shift mental state without visual screen triggers.',
    duration: '5 min',
  },
];

const INITIAL_SECONDS = 300; // 5-minute emergency timer

export function UrgeSosView({
  onOpenSanctuary3D,
  onCompleteSos,
}: UrgeSosViewProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(INITIAL_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [breathingMode, setBreathingMode] = useState<BreathingMode>('4-7-8');
  const [phaseIdx, setPhaseIdx] = useState<number>(0);
  const [phaseElapsed, setPhaseElapsed] = useState<number>(0);
  const [checkedGrounding, setCheckedGrounding] = useState<string[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<string>(
    ALTERNATIVE_ACTIVITIES[0].title
  );
  const [activityOffset, setActivityOffset] = useState<number>(0);
  const [sosTrigger, setSosTrigger] = useState<TriggerType>('Stress');
  const [sosIntensity, setSosIntensity] = useState<number>(7);
  const [completedMessage, setCompletedMessage] = useState<string | null>(null);

  // Main 1-second timer + breathing cycle tick
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });

      setPhaseElapsed((prevElapsed) => {
        const phases = BREATHING_MODES[breathingMode].phases;
        const currentPhase = phases[phaseIdx % phases.length];
        if (prevElapsed + 1 >= currentPhase.seconds) {
          setPhaseIdx((p) => (p + 1) % phases.length);
          return 0;
        }
        return prevElapsed + 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [isRunning, breathingMode, phaseIdx]);

  const handleModeChange = (mode: BreathingMode) => {
    setBreathingMode(mode);
    setPhaseIdx(0);
    setPhaseElapsed(0);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(INITIAL_SECONDS);
    setPhaseIdx(0);
    setPhaseElapsed(0);
  };

  const toggleGroundingStep = (id: string) => {
    setCheckedGrounding((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const getCurrentTimeOfDay = (): TimeOfDay => {
    const h = new Date().getHours();
    if (h < 12) return 'Morning';
    if (h < 17) return 'Afternoon';
    if (h < 22) return 'Evening';
    return 'Late Night';
  };

  const handleFinishVictory = () => {
    setIsRunning(false);
    onCompleteSos({
      trigger: sosTrigger,
      intensity: sosIntensity,
      timeOfDay: getCurrentTimeOfDay(),
      actionTaken: `SOS 5-min timer + ${selectedActivity}`,
    });
    setCompletedMessage(
      'Victory logged. You rode out the wave and strengthened your self-control.'
    );
    setSecondsLeft(INITIAL_SECONDS);
    setCheckedGrounding([]);
  };

  const activeConfig = BREATHING_MODES[breathingMode];
  const currentPhase = activeConfig.phases[phaseIdx % activeConfig.phases.length];
  const phaseRemaining = Math.max(1, currentPhase.seconds - phaseElapsed);

  const progressRatio = (INITIAL_SECONDS - secondsLeft) / INITIAL_SECONDS;
  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progressRatio);

  const visibleActivities = [
    ALTERNATIVE_ACTIVITIES[activityOffset % ALTERNATIVE_ACTIVITIES.length],
    ALTERNATIVE_ACTIVITIES[(activityOffset + 1) % ALTERNATIVE_ACTIVITIES.length],
    ALTERNATIVE_ACTIVITIES[(activityOffset + 2) % ALTERNATIVE_ACTIVITIES.length],
    ALTERNATIVE_ACTIVITIES[(activityOffset + 3) % ALTERNATIVE_ACTIVITIES.length],
  ];

  return (
    <div className="view-enter space-y-6">
      {completedMessage && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/15 border border-emerald-500/35 px-5 py-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-sm text-emerald-100">{completedMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setCompletedMessage(null)}
            className="text-xs text-emerald-300 hover:text-white whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 5-Minute Emergency Timer & Breathing Visualizer */}
        <section className="lg:col-span-7 rounded-2xl bg-[#11141A] border border-white/[0.08] p-6 lg:p-8">
          <div className="space-y-4 mb-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                5-Minute Urge Surf Timer
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Urges peak quickly and fade when you pause for 5 minutes.
              </p>
            </div>

            {/* Breathing Pattern Selector */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#090B0E] border border-white/[0.08]">
              {(Object.keys(BREATHING_MODES) as BreathingMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeChange(mode)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    breathingMode === mode
                      ? 'bg-violet-600/30 text-violet-100 border border-violet-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {BREATHING_MODES[mode].name}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Countdown & Breathing Ring */}
          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative w-56 h-56 flex items-center justify-center">
              {/* Outer 5-minute progress ring */}
              <svg
                className="w-56 h-56 -rotate-90"
                viewBox="0 0 200 200"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="8"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={ringRadius}
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>

              {/* Inner animated breathing circle */}
              <div
                style={{
                  transform: `scale(${isRunning ? currentPhase.scale : 1})`,
                }}
                className="absolute w-32 h-32 rounded-full bg-emerald-500/12 border border-emerald-400/35 flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out"
              >
                <span
                  data-testid="sos-timer-display"
                  className="font-mono text-3xl font-semibold text-white tabular-nums"
                >
                  {formatTimerSeconds(secondsLeft)}
                </span>
                <span className="text-[11px] font-medium text-emerald-300 mt-1">
                  {isRunning ? `${currentPhase.label} (${phaseRemaining}s)` : 'Ready'}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-3 text-center">
              {activeConfig.subtitle}
            </p>

            {/* Primary Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="min-h-[46px] px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pause Timer</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>{secondsLeft < INITIAL_SECONDS ? 'Resume SOS' : 'Start SOS Timer'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetTimer}
                className="min-h-[46px] px-4 rounded-xl bg-[#161A22] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={onOpenSanctuary3D}
                className="min-h-[46px] px-4 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/35 text-emerald-200 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Wind className="w-4 h-4" />
                <span>3D Calm Sanctuary</span>
              </button>
            </div>
          </div>

          {/* Complete & Log Victory Section */}
          <div className="mt-6 pt-6 border-t border-white/[0.08] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="sos-trigger-select"
                  className="block text-xs text-slate-400 mb-1.5"
                >
                  What triggered this urge?
                </label>
                <select
                  id="sos-trigger-select"
                  value={sosTrigger}
                  onChange={(e) => setSosTrigger(e.target.value as TriggerType)}
                  className="w-full min-h-[42px] rounded-xl bg-[#090B0E] border border-white/[0.1] px-3 text-sm text-slate-100"
                >
                  {ALL_TRIGGERS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                  <label htmlFor="sos-intensity-range">Urge Intensity</label>
                  <span className="font-mono tabular-nums text-violet-300">
                    {sosIntensity}/10
                  </span>
                </div>
                <input
                  id="sos-intensity-range"
                  type="range"
                  min={1}
                  max={10}
                  value={sosIntensity}
                  onChange={(e) => setSosIntensity(Number(e.target.value))}
                  className="w-full accent-violet-500 h-2 bg-[#161A22] rounded-lg cursor-pointer mt-2.5"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishVictory}
              className="w-full min-h-[46px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>I Resisted This Urge — Log Victory</span>
            </button>
          </div>
        </section>

        {/* Right: 5-4-3-2-1 Grounding & Immediate Alternatives */}
        <div className="lg:col-span-5 space-y-6">
          {/* 5-4-3-2-1 Grounding */}
          <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  5-4-3-2-1 Grounding
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Anchor your attention back in your physical surroundings
                </p>
              </div>
              <Wind className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>

            <div className="divide-y divide-white/[0.06]">
              {GROUNDING_STEPS.map((step) => {
                const checked = checkedGrounding.includes(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleGroundingStep(step.id)}
                    className="w-full min-h-[48px] py-2.5 flex items-start gap-3 text-left hover:bg-white/[0.02] px-1.5 -mx-1.5 rounded-lg transition-colors"
                  >
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-sm leading-snug ${
                        checked ? 'text-slate-400 line-through' : 'text-slate-200'
                      }`}
                    >
                      {step.prompt}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Immediate Alternative Activities */}
          <section className="rounded-2xl bg-[#11141A] border border-white/[0.08] p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Immediate Redirects
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pick one physical shift to break the loop right now
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivityOffset((o) => o + 2)}
                aria-label="Shuffle alternative activities"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#161A22] border border-white/[0.08] text-slate-300 hover:text-white"
              >
                <Shuffle className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {visibleActivities.map((act) => {
                const selected = selectedActivity === act.title;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedActivity(act.title)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-emerald-500/12 border-emerald-500/40'
                        : 'bg-[#0C0F14] border-white/[0.06] hover:border-white/[0.14]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-100">
                        {act.title}
                      </span>
                      <span className="font-mono text-xs text-slate-400 shrink-0">
                        {act.duration}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{act.detail}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
