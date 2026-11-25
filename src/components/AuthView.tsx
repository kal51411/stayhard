import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AuthViewProps {
  onContinueOffline: () => void;
  offlineOptionLabel?: string;
}

export function AuthView({
  onContinueOffline,
  offlineOptionLabel = 'Continue Offline (This Device Only)',
}: AuthViewProps) {
  const {
    user,
    authBusy,
    authError,
    authNotice,
    unauthorizedDomain,
    canOfferRedirectFallback,
    clearAuthMessages,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signUpWithEmail,
    signInWithEmail,
    resendVerificationEmail,
    refreshUserVerification,
    sendPasswordReset,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const handleCopyDomain = async () => {
    if (!unauthorizedDomain || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(unauthorizedDomain);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthMessages();

    if (!email.trim()) {
      setLocalError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      await signUpWithEmail(name, email, password);
    } else {
      await signInWithEmail(email, password);
    }
  };

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    setLocalError(null);
    clearAuthMessages();
  };

  // Signed in via Email/Password, awaiting email verification
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#111018] text-white flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md rounded-[28px] bg-[#191724] border border-white/[0.1] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#776BBC] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#A297E8]">
                Stayhard Cloud Vault
              </p>
              <h1 className="font-display text-xl font-bold text-white">
                Verify your email address
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            To protect your private recovery records and enable cloud sync, confirm the
            verification link sent to{' '}
            <span className="font-semibold text-white">{user.email}</span>.
          </p>

          {(authError || authNotice) && (
            <div
              role="status"
              className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                authError
                  ? 'bg-rose-500/15 border border-rose-500/30 text-rose-200'
                  : 'bg-[#776BBC]/20 border border-[#776BBC]/40 text-white'
              }`}
            >
              {authError || authNotice}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void refreshUserVerification()}
              className="w-full min-h-[46px] px-5 rounded-full bg-[#776BBC] hover:bg-[#867ad0] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${authBusy ? 'animate-spin' : ''}`} />
              <span>I Verified — Unlock Cloud Sync</span>
            </button>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void resendVerificationEmail()}
              className="w-full min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.12] text-white text-sm font-medium transition-colors"
            >
              Resend Verification Email
            </button>

            <div className="flex items-center justify-between pt-2 gap-3">
              <button
                type="button"
                onClick={onContinueOffline}
                className="text-xs text-[#EE8408] hover:underline font-medium"
              >
                Use Offline Meanwhile
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="text-xs text-slate-400 hover:text-white"
              >
                Switch Account
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0A10] text-white flex justify-center">
      <div className="w-full max-w-[460px] min-h-screen bg-[#111018] sm:border-x sm:border-white/[0.08] p-4 py-6 flex flex-col gap-5 justify-center">
        {/* Primary Above-the-Fold on Mobile: Sign In / Create Account Card */}
        <section className="rounded-[28px] bg-[#191724] border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white whitespace-nowrap">
                {mode === 'signin' ? 'Sign in to Stayhard' : 'Create your account'}
              </h2>

              <div className="inline-flex rounded-full bg-[#111018] p-1 border border-white/[0.08] shrink-0">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    mode === 'signin'
                      ? 'bg-[#776BBC] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    mode === 'signup'
                      ? 'bg-[#776BBC] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="w-full min-h-[48px] px-5 rounded-full bg-white hover:bg-slate-100 disabled:opacity-60 text-black text-sm font-semibold flex items-center justify-center gap-3 transition-colors"
            >
              <svg
                aria-hidden="true"
                className="w-4 h-4 shrink-0"
                viewBox="0 0 24 24"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-white/[0.08]" />
              <span>or use email &amp; password</span>
              <div className="h-px flex-1 bg-white/[0.08]" />
            </div>

            {(localError || authError || authNotice) && (
              <div
                role="status"
                className={`rounded-2xl p-3.5 text-xs leading-relaxed space-y-2.5 ${
                  localError || authError
                    ? 'bg-rose-500/15 border border-rose-500/30 text-rose-200'
                    : 'bg-[#776BBC]/20 border border-[#776BBC]/40 text-white'
                }`}
              >
                <p>{localError || authError || authNotice}</p>

                {unauthorizedDomain && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCopyDomain()}
                      className="min-h-[34px] px-3 rounded-full bg-white text-black text-[11px] font-semibold inline-flex items-center gap-1.5"
                    >
                      {copiedDomain ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied: {unauthorizedDomain}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Domain ({unauthorizedDomain})</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {canOfferRedirectFallback && (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void signInWithGoogleRedirect()}
                    className="min-h-[34px] px-3 rounded-full bg-white text-black text-[11px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>Try Google Redirect Sign-In</span>
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Alex"
                    maxLength={80}
                    className="w-full min-h-[44px] rounded-2xl bg-[#111018] border border-white/[0.1] px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] rounded-2xl bg-[#111018] border border-white/[0.1] px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => void sendPasswordReset(email)}
                      className="text-xs text-[#A297E8] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] rounded-2xl bg-[#111018] border border-white/[0.1] px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#776BBC]"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[48px] px-5 rounded-full bg-[#EE8408] hover:bg-[#f5921d] disabled:opacity-60 text-black text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {authBusy
                    ? 'Connecting...'
                    : mode === 'signin'
                      ? 'Sign In & Sync'
                      : 'Create Account'}
                </span>
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#776BBC] shrink-0" />
              <span>Private per-user database</span>
            </span>
            <button
              type="button"
              onClick={onContinueOffline}
              className="text-left text-slate-300 hover:text-white underline underline-offset-4 font-medium whitespace-nowrap shrink-0"
            >
              {offlineOptionLabel}
            </button>
          </div>
        </section>

        {/* Brand & Privacy Promise in Iris Violet */}
        <section className="rounded-[28px] bg-[#776BBC] text-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xl font-bold tracking-tight text-white">
              Stayhard
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider bg-black/25 px-3 py-1 rounded-full whitespace-nowrap shrink-0">
              Private Vault
            </span>
          </div>

          <h1 className="font-display text-xl font-bold leading-tight text-white">
            Your streaks and reflection logs, synced everywhere.
          </h1>

          <div className="space-y-2.5 pt-3 border-t border-white/20 text-xs">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-4 h-4 shrink-0 text-white" />
              <span>Real-time private cloud database sync</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 shrink-0 text-white" />
              <span>Strict per-user access rules—zero public profiles</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 shrink-0 text-white" />
              <span>Mobile-first installable app (Android &amp; iOS)</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
