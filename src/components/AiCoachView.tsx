import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  LifeBuoy,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  AiCoachAnalysis,
  NavTab,
  ProofSnap,
  RecoveryState,
  StreakMetrics,
} from '../types/recovery';
import { buildCoachRecordSummary } from '../utils/coachSummary';
import { toLocalDateKey } from '../utils/recoveryEngine';

interface AiCoachViewProps {
  state: RecoveryState;
  metrics: StreakMetrics;
  proofSnaps: ProofSnap[];
  onNavigate: (tab: NavTab) => void;
  onToggleChallenge: (challengeId: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
}

const CACHE_KEY = 'stayhard.aiCoachCache.v1';

const QUICK_PROMPTS = [
  'Analyze my biggest trigger',
  'Plan tonight before sleep',
  'How should I beat a sudden urge?',
  'Review my week honestly',
];

export function AiCoachView({
  state,
  metrics,
  proofSnaps,
  onNavigate,
  onToggleChallenge,
}: AiCoachViewProps) {
  const todayKey = toLocalDateKey();
  const summary = useMemo(
    () => buildCoachRecordSummary(state, metrics, proofSnaps.length, todayKey),
    [state, metrics, proofSnaps.length, todayKey]
  );

  const summarySignature = useMemo(
    () =>
      JSON.stringify({
        todayKey: summary.todayKey,
        streak: summary.currentStreak,
        days: summary.totalLoggedDays,
        urges: state.urges.length,
        journals: state.journalEntries.length,
        snaps: proofSnaps.length,
        relapses: state.relapses.length,
      }),
    [summary, state.urges.length, state.journalEntries.length, proofSnaps.length, state.relapses.length]
  );

  const [analysis, setAnalysis] = useState<AiCoachAnalysis | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        sig?: string;
        analysis?: AiCoachAnalysis;
      };
      if (parsed.sig === summarySignature && parsed.analysis) {
        return parsed.analysis;
      }
    } catch {
      return null;
    }
    return null;
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const fetchAnalysis = async () => {
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const resp = await fetch('/api/coach/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary }),
      });
      const data = (await resp.json()) as {
        analysis?: AiCoachAnalysis;
        error?: string;
      };
      if (!resp.ok || !data.analysis) {
        setAnalyzeError(
          data.error || 'Could not load AI Coach guidance right now.'
        );
        return;
      }
      setAnalysis(data.analysis);
      try {
        window.sessionStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ sig: summarySignature, analysis: data.analysis })
        );
      } catch {
        // ignore quota issues
      }
    } catch {
      setAnalyzeError(
        'Cannot reach Stayhard AI Coach right now. Check your connection and try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    if (!analysis && !analyzing && !analyzeError) {
      void fetchAnalysis();
    }
    // Only auto-fetch on initial mount if uncached
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendChatMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || chatBusy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...chatHistory, userMsg];
    setChatHistory(nextHistory);
    setChatInput('');
    setChatBusy(true);
    setChatError(null);

    try {
      const resp = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary,
          message: trimmed,
          history: nextHistory.slice(-8),
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setChatError(data.error || 'AI Coach could not answer right now.');
        return;
      }
      setChatHistory((prev) => [
        ...prev,
        { id: `c-${Date.now()}`, role: 'coach', text: data.reply as string },
      ]);
    } catch {
      setChatError('Connection error while contacting AI Coach.');
    } finally {
      setChatBusy(false);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendChatMessage(chatInput);
  };

  const todayCompletedIds = state.dayLogs[todayKey]?.completedChallengeIds ?? [];
  const recommendedChallenge = analysis?.recommendedChallengeId
    ? state.challenges.find((c) => c.id === analysis.recommendedChallengeId)
    : undefined;
  const recommendedDone = recommendedChallenge
    ? todayCompletedIds.includes(recommendedChallenge.id)
    : false;

  return (
    <div className="view-enter space-y-5">
      {/* AI Coach Live Record Banner (Iris Violet) */}
      <section className="rounded-[28px] bg-[#776BBC] text-white p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#EE8408]" />
              <h2 className="font-display text-lg font-bold text-white">
                Stayhard AI Coach
              </h2>
            </div>
            <p className="text-xs text-white/85 mt-0.5">
              Reads your streaks, urges, mood, journal &amp; snaps to suggest your next move
            </p>
          </div>
          <button
            type="button"
            disabled={analyzing}
            onClick={() => void fetchAnalysis()}
            aria-label="Refresh AI analysis"
            className="min-h-[38px] px-3.5 rounded-full bg-black text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-neutral-900 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            <span>{analyzing ? 'Analyzing' : 'Refresh'}</span>
          </button>
        </div>

        {/* Tracked Records Summary Strip */}
        <div className="grid grid-cols-4 gap-2 rounded-2xl bg-black/25 p-2.5 text-center">
          <div>
            <p className="font-mono text-sm font-bold tabular-nums text-white">
              {metrics.currentStreak}d
            </p>
            <p className="text-[10px] text-white/75">Streak</p>
          </div>
          <div>
            <p className="font-mono text-sm font-bold tabular-nums text-white">
              {metrics.cleanRatePercent}%
            </p>
            <p className="text-[10px] text-white/75">Clean</p>
          </div>
          <div>
            <p className="font-mono text-sm font-bold tabular-nums text-white">
              {state.urges.length}
            </p>
            <p className="text-[10px] text-white/75">Urges</p>
          </div>
          <div>
            <p className="font-mono text-sm font-bold tabular-nums text-white">
              {state.journalEntries.length + proofSnaps.length}
            </p>
            <p className="text-[10px] text-white/75">Notes/Snaps</p>
          </div>
        </div>
      </section>

      {/* AI Analysis Output */}
      {analyzing && !analysis && (
        <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-6 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-[#A297E8] animate-spin shrink-0" />
          <div>
            <p className="text-sm font-semibold text-white">
              Analyzing your recovery records...
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Checking trigger patterns, timing windows, and habit streaks
            </p>
          </div>
        </section>
      )}

      {analyzeError && (
        <section
          role="alert"
          className="rounded-[24px] bg-[#191724] border border-[#EE8408]/40 p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-[#EE8408] shrink-0 mt-0.5" />
            <span>{analyzeError}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchAnalysis()}
            className="min-h-[38px] px-4 rounded-full bg-[#EE8408] text-black text-xs font-bold"
          >
            Try Again
          </button>
        </section>
      )}

      {analysis && (
        <div className="space-y-4">
          {/* Today's Focus Action (Amber Highlight) */}
          <section className="rounded-[28px] bg-[#EE8408] text-neutral-950 p-5 space-y-3">
            <p className="font-display text-lg font-bold text-neutral-950 leading-snug">
              {analysis.headline}
            </p>

            <div className="rounded-2xl bg-white/40 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-950">
                <Target className="w-3.5 h-3.5 shrink-0" />
                <span>Do This Next</span>
              </div>
              <p className="text-sm font-medium text-neutral-950 leading-snug">
                {analysis.todaysFocusAction}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {recommendedChallenge && (
                <button
                  type="button"
                  onClick={() => onToggleChallenge(recommendedChallenge.id)}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    recommendedDone
                      ? 'bg-white text-black'
                      : 'bg-black text-white hover:bg-neutral-900'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {recommendedDone
                      ? `${recommendedChallenge.title} Done`
                      : `Complete: ${recommendedChallenge.title}`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('sos')}
                className="min-h-[40px] px-4 rounded-full bg-white text-black hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5"
              >
                <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                <span>SOS ({analysis.recommendedSosMode})</span>
              </button>
            </div>
          </section>

          {/* Patterns & Adjustments */}
          <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-5 space-y-4">
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#111018] border border-white/[0.06] p-3.5">
                <p className="text-[11px] font-semibold text-[#EE8408] mb-1">
                  Watch-Out Pattern
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {analysis.riskWindow}
                </p>
              </div>

              <div className="rounded-2xl bg-[#111018] border border-white/[0.06] p-3.5">
                <p className="text-[11px] font-semibold text-[#A297E8] mb-1 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Strength Working For You</span>
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {analysis.strengthPattern}
                </p>
              </div>
            </div>

            {analysis.suggestedAdjustments?.length > 0 && (
              <div className="space-y-2 pt-1">
                <h3 className="font-display text-xs font-semibold text-slate-300">
                  Suggested Adjustments
                </h3>
                <ul className="space-y-2">
                  {analysis.suggestedAdjustments.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-2xl bg-[#111018] border border-white/[0.06] px-3.5 py-2.5 text-xs text-slate-200 flex items-start gap-2.5"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#776BBC] text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Ask Stayhard Coach Chat */}
      <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-4 space-y-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-white">
            Ask Your AI Coach
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Grounded directly in your logged history — zero judgment
          </p>
        </div>

        {/* Tap-Friendly Starter Chips */}
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={chatBusy}
              onClick={() => void sendChatMessage(q)}
              className="min-h-[34px] px-3 rounded-full bg-[#111018] hover:bg-[#776BBC]/30 border border-white/[0.08] text-xs text-slate-200 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {chatHistory.length > 0 && (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#776BBC] text-white ml-8'
                    : 'bg-[#111018] border border-white/[0.08] text-slate-200 mr-4'
                }`}
              >
                {msg.text}
              </div>
            ))}
            {chatBusy && (
              <div className="rounded-2xl bg-[#111018] border border-white/[0.08] px-3.5 py-2.5 text-xs text-slate-400 flex items-center gap-2 mr-8">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A297E8]" />
                <span>Coach is thinking...</span>
              </div>
            )}
          </div>
        )}

        {chatError && (
          <p role="alert" className="text-xs text-[#EE8408]">
            {chatError}
          </p>
        )}

        <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Ask Stayhard AI Coach"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask your coach anything..."
            className="flex-1 min-w-0 min-h-[44px] rounded-full bg-[#111018] border border-white/[0.1] px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
          />
          <button
            type="submit"
            disabled={chatBusy || !chatInput.trim()}
            aria-label="Send message to AI Coach"
            className="w-11 h-11 rounded-full bg-[#EE8408] hover:bg-[#f5921d] disabled:opacity-45 text-black flex items-center justify-center shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </section>
    </div>
  );
}
