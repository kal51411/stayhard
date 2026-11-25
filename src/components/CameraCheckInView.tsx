import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CameraSnapMode,
  ProofSnap,
  RecoveryState,
} from '../types/recovery';
import { compressImageToJpegBase64 } from '../utils/cameraSnaps';
import { formatShortDate, toLocalDateKey } from '../utils/recoveryEngine';

interface CameraCheckInViewProps {
  state: RecoveryState;
  proofSnaps: ProofSnap[];
  onSaveSnap: (snap: ProofSnap) => void;
  onDeleteSnap: (id: string) => void;
  onToggleChallenge: (dateKey: string, challengeId: string) => void;
  onSaveReflectionNote: (title: string, body: string) => void;
}

const MODE_META: Record<
  CameraSnapMode,
  {
    label: string;
    promptHint: string;
    defaultCue: string;
  }
> = {
  boundary: {
    label: 'Boundary',
    promptHint: 'Snap your phone charging outside bed or your closed desk setup',
    defaultCue: 'Screen-free night boundary set',
  },
  habit: {
    label: 'Habit Proof',
    promptHint: 'Snap your workout mat, water bottle, book, or clean workspace',
    defaultCue: 'Daily discipline habit completed',
  },
  grounding: {
    label: 'Grounding',
    promptHint: 'Snap a real-world object around you to interrupt an urge loop',
    defaultCue: 'Grounded in real surroundings',
  },
};

export function CameraCheckInView({
  state,
  proofSnaps,
  onSaveSnap,
  onDeleteSnap,
  onToggleChallenge,
  onSaveReflectionNote,
}: CameraCheckInViewProps) {
  const todayKey = toLocalDateKey();
  const activeChallenges = state.challenges.filter((c) => c.active);
  const completedTodayIds = state.dayLogs[todayKey]?.completedChallengeIds ?? [];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<CameraSnapMode>('habit');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<
    'starting' | 'live' | 'unavailable'
  >('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [draftImage, setDraftImage] = useState<{
    dataUrl: string;
    base64: string;
  } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [recognizedCue, setRecognizedCue] = useState('');
  const [coachFeedback, setCoachFeedback] = useState('');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('');
  const [saveJournalAlso, setSaveJournalAlso] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [inspectSnap, setInspectSnap] = useState<ProofSnap | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (draftImage) {
      stopCameraStream();
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (!cancelled) {
          setCameraState('unavailable');
          setCameraError(
            'Live viewfinder is unavailable in this browser. Use Take / Upload Photo below.'
          );
        }
        return;
      }

      setCameraState('starting');
      setCameraError(null);
      stopCameraStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraState('live');
      } catch {
        if (!cancelled) {
          setCameraState('unavailable');
          setCameraError(
            'Camera permission not granted yet. You can still tap Take / Upload Photo below.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [facingMode, draftImage]);

  const runAiPhotoAnalysis = async (base64: string, snapMode: CameraSnapMode) => {
    setAnalyzing(true);
    setAiError(null);
    setRecognizedCue(MODE_META[snapMode].defaultCue);
    setCoachFeedback('');

    const fallbackChallenge =
      activeChallenges.find((c) => !completedTodayIds.includes(c.id))?.id ?? '';
    setSelectedChallengeId(fallbackChallenge);

    try {
      const resp = await fetch('/api/coach/camera-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
          mode: snapMode,
          activeChallenges: activeChallenges.map((c) => ({
            id: c.id,
            title: c.title,
            category: c.category,
          })),
        }),
      });
      const data = (await resp.json()) as {
        result?: {
          recognizedCue?: string;
          coachFeedback?: string;
          suggestedChallengeId?: string;
        };
        error?: string;
      };

      if (!resp.ok || !data.result) {
        setAiError(data.error || 'Could not analyze snap with AI Coach right now.');
        return;
      }

      if (data.result.recognizedCue) {
        setRecognizedCue(data.result.recognizedCue);
      }
      if (data.result.coachFeedback) {
        setCoachFeedback(data.result.coachFeedback);
      }
      if (
        data.result.suggestedChallengeId &&
        activeChallenges.some((c) => c.id === data.result?.suggestedChallengeId)
      ) {
        setSelectedChallengeId(data.result.suggestedChallengeId);
      }
    } catch {
      setAiError('Offline or unreachable AI Coach — you can still save this proof snap locally.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCaptureLive = () => {
    if (!videoRef.current) return;
    try {
      const compressed = compressImageToJpegBase64(videoRef.current, 640, 0.76);
      setDraftImage(compressed);
      setStatusBanner(null);
      void runAiPhotoAnalysis(compressed.base64, mode);
    } catch {
      setCameraError('Could not capture frame. Try Take / Upload Photo.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const compressed = compressImageToJpegBase64(img, 640, 0.76);
        setDraftImage(compressed);
        setStatusBanner(null);
        void runAiPhotoAnalysis(compressed.base64, mode);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setCameraError('Could not read selected image file.');
    };
    img.src = url;
  };

  const handleConfirmSave = () => {
    if (!draftImage) return;
    const finalCue = recognizedCue.trim() || MODE_META[mode].defaultCue;
    const finalFeedback =
      coachFeedback.trim() || 'Private proof snap saved on this device.';

    const snap: ProofSnap = {
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateKey: todayKey,
      createdAt: new Date().toISOString(),
      mode,
      imageDataUrl: draftImage.dataUrl,
      recognizedCue: finalCue,
      coachFeedback: finalFeedback,
      linkedChallengeId: selectedChallengeId || undefined,
    };

    onSaveSnap(snap);

    if (
      selectedChallengeId &&
      !completedTodayIds.includes(selectedChallengeId)
    ) {
      onToggleChallenge(todayKey, selectedChallengeId);
    }

    if (saveJournalAlso) {
      onSaveReflectionNote(
        `Photo Check-In: ${finalCue}`,
        `${finalFeedback} (Mode: ${MODE_META[mode].label})`
      );
    }

    setDraftImage(null);
    setSaveJournalAlso(false);
    setStatusBanner(
      selectedChallengeId
        ? 'Proof snap saved & habit marked done for today.'
        : 'Private proof snap saved on this device.'
    );
  };

  return (
    <div className="view-enter space-y-5">
      {statusBanner && (
        <div
          role="status"
          className="rounded-2xl bg-[#776BBC] text-white px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <p className="text-xs font-semibold">{statusBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs px-2.5 py-1 rounded-full bg-black text-white shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* Mode Selector Card */}
      <section className="rounded-[28px] bg-[#776BBC] text-white p-4 space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Proof Snap &amp; Grounding Camera
          </h2>
          <p className="text-xs text-white/85 mt-0.5">
            {MODE_META[mode].promptHint}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-black/25">
          {(Object.keys(MODE_META) as CameraSnapMode[]).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`min-h-[38px] px-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-black'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                {MODE_META[m].label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Viewfinder OR Captured Review */}
      {!draftImage ? (
        <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-4 space-y-4">
          <div className="relative aspect-[4/3] w-full rounded-[22px] overflow-hidden bg-[#0E0D15] border border-white/[0.08] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraState === 'live' ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {cameraState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
                <Loader2 className="w-7 h-7 text-[#A297E8] animate-spin" />
                <p className="text-xs text-slate-300">Opening camera...</p>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-[#776BBC]/25 flex items-center justify-center text-[#A297E8]">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
                  {cameraError ||
                    'Tap Take / Upload Photo below to snap from your phone camera.'}
                </p>
              </div>
            )}

            {/* Top Floating Flip Camera Button */}
            {cameraState === 'live' && (
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === 'environment' ? 'user' : 'environment'
                  )
                }
                aria-label="Switch front or back camera"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/65 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/85 transition-colors"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>
            )}

            {/* Mode Badge */}
            <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-[11px] font-medium text-white">
              {MODE_META[mode].label} Mode
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={cameraState !== 'live'}
              onClick={handleCaptureLive}
              className="min-h-[48px] px-4 rounded-full bg-[#EE8408] hover:bg-[#f5921d] disabled:opacity-45 text-black text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>Capture</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-4 rounded-full bg-white text-black hover:bg-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span>Upload Photo</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-4 space-y-4">
          <div className="relative aspect-[4/3] w-full rounded-[22px] overflow-hidden bg-black">
            <img
              src={draftImage.dataUrl}
              alt="Captured check-in proof"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setDraftImage(null)}
              aria-label="Retake photo"
              className="absolute top-3 right-3 min-h-[36px] px-3 rounded-full bg-black/75 text-white text-xs font-medium flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retake</span>
            </button>
          </div>

          {analyzing ? (
            <div className="rounded-2xl bg-[#111018] border border-[#776BBC]/30 p-4 flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-[#A297E8] animate-spin shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">
                  AI Coach is checking your snap...
                </p>
                <p className="text-[11px] text-slate-400">
                  Matching environmental cues to your active daily habits
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#111018] border border-white/[0.08] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A297E8]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{recognizedCue}</span>
              </div>
              {coachFeedback && (
                <p className="text-xs text-slate-200 leading-relaxed">
                  {coachFeedback}
                </p>
              )}
              {aiError && (
                <p className="text-[11px] text-[#EE8408]">{aiError}</p>
              )}
            </div>
          )}

          {/* Optional Challenge Link */}
          {activeChallenges.length > 0 && (
            <div>
              <label
                htmlFor="snap-link-challenge"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Mark a Habit Done with This Snap (Optional)
              </label>
              <select
                id="snap-link-challenge"
                value={selectedChallengeId}
                onChange={(e) => setSelectedChallengeId(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#111018] border border-white/[0.1] px-3 text-sm text-white"
              >
                <option value="">Save snap without marking a habit</option>
                {activeChallenges.map((ch) => {
                  const already = completedTodayIds.includes(ch.id);
                  return (
                    <option key={ch.id} value={ch.id}>
                      {ch.title} {already ? '(Already Done Today)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={saveJournalAlso}
              onChange={(e) => setSaveJournalAlso(e.target.checked)}
              className="w-4 h-4 accent-[#776BBC] rounded"
            />
            <span>Also save this cue to my Recovery Journal</span>
          </label>

          <button
            type="button"
            onClick={handleConfirmSave}
            className="w-full min-h-[48px] px-5 rounded-full bg-[#EE8408] hover:bg-[#f5921d] text-black text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>
              {selectedChallengeId ? 'Save Snap & Complete Habit' : 'Save Private Snap'}
            </span>
          </button>
        </section>
      )}

      {/* Device Privacy Note + Recent Proof Gallery */}
      <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Recent Proof Snaps ({proofSnaps.length})
            </h3>
            <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#776BBC] shrink-0" />
              <span>Photos stay strictly on this device</span>
            </p>
          </div>
        </div>

        {proofSnaps.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            No snaps saved yet. Capture your phone charging station, workout, or grounding environment.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {proofSnaps.map((snap) => (
              <div
                key={snap.id}
                className="relative aspect-square rounded-2xl overflow-hidden bg-[#111018] border border-white/[0.08] group"
              >
                <button
                  type="button"
                  onClick={() => setInspectSnap(snap)}
                  className="w-full h-full text-left"
                >
                  <img
                    src={snap.imageDataUrl}
                    alt={snap.recognizedCue}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent">
                    <p className="text-[10px] font-semibold text-white truncate">
                      {snap.recognizedCue}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSnap(snap.id)}
                  aria-label={`Delete snap ${snap.recognizedCue}`}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal to inspect an existing snap */}
      {inspectSnap && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-[420px] rounded-[28px] bg-[#191724] border border-white/[0.12] overflow-hidden">
            <div className="relative aspect-[4/3] bg-black">
              <img
                src={inspectSnap.imageDataUrl}
                alt={inspectSnap.recognizedCue}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setInspectSnap(null)}
                aria-label="Close snap detail"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#A297E8]">
                <span className="font-semibold">{MODE_META[inspectSnap.mode].label}</span>
                <span>{formatShortDate(inspectSnap.dateKey)}</span>
              </div>
              <p className="font-display text-sm font-bold text-white">
                {inspectSnap.recognizedCue}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {inspectSnap.coachFeedback}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
