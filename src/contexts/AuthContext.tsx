import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth, googleProvider } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  authNotice: string | null;
  unauthorizedDomain: string | null;
  canOfferRedirectFallback: boolean;
  clearAuthMessages: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signInWithGoogleRedirect: () => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getFirebaseErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: string }).code);
  }
  const msg = error instanceof Error ? error.message : String(error);
  const match = msg.match(/auth\/[a-z0-9-]+/i);
  return match ? match[0].toLowerCase() : '';
}

function mapFirebaseAuthError(error: unknown): string {
  const code = getFirebaseErrorCode(error);
  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google Sign-In is blocked on "${currentHost}" because it is not listed under Firebase Authorized Domains yet (Project: ${firebaseConfig.projectId}). Add "${currentHost}" in Firebase Console -> Authentication -> Settings -> Authorized domains, or sign in with Email/Offline mode below.`;
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled in Firebase Console yet. Enable it under Authentication -> Sign-in method, or use Continue Offline below.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In or reset your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Double-check your credentials or reset your password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing. Tap Try Redirect Sign-In if your mobile browser closes popups.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup was already in progress. Tap Continue with Google once more.';
    case 'auth/popup-blocked':
      return 'Your mobile browser blocked the Google sign-in popup. Trying redirect sign-in or allow popups for this site.';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'This embedded mobile browser blocks Google popups or third-party storage. Open in Chrome/Safari or use Email Sign-Up / Offline mode.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using Email & Password. Sign in with your email/password instead.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching authentication servers. You can continue offline meanwhile.';
    case 'auth/internal-error':
      return 'Mobile browser blocked authentication cookies or popup window. Try opening in Chrome/Safari or use Redirect Sign-In.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [canOfferRedirectFallback, setCanOfferRedirectFallback] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });

    // Resolve any pending mobile signInWithRedirect return flow cleanly
    void getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          setUser(result.user);
          setAuthError(null);
          setUnauthorizedDomain(null);
          setCanOfferRedirectFallback(false);
        }
      })
      .catch((error) => {
        const code = getFirebaseErrorCode(error);
        if (code === 'auth/unauthorized-domain' && typeof window !== 'undefined') {
          setUnauthorizedDomain(window.location.hostname);
        }
        setAuthError(mapFirebaseAuthError(error));
      });

    return () => unsubscribe();
  }, []);

  const clearAuthMessages = () => {
    setAuthError(null);
    setAuthNotice(null);
    setUnauthorizedDomain(null);
    setCanOfferRedirectFallback(false);
  };

  const signInWithGoogleRedirect = async (): Promise<void> => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice('Redirecting to Google Sign-In...');
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (error) {
      const code = getFirebaseErrorCode(error);
      if (code === 'auth/unauthorized-domain' && typeof window !== 'undefined') {
        setUnauthorizedDomain(window.location.hostname);
      }
      setAuthNotice(null);
      setAuthError(mapFirebaseAuthError(error));
      setAuthBusy(false);
    }
  };

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    setUnauthorizedDomain(null);
    setCanOfferRedirectFallback(false);

    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (error) {
      const code = getFirebaseErrorCode(error);
      if (code === 'auth/unauthorized-domain' && typeof window !== 'undefined') {
        setUnauthorizedDomain(window.location.hostname);
        setAuthError(mapFirebaseAuthError(error));
        return false;
      }

      // Automatically recover via redirect when mobile Safari/Chrome blocks popups
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          setAuthNotice('Popup blocked on mobile — switching to Google Redirect Sign-In...');
          await signInWithRedirect(auth, googleProvider);
          return true;
        } catch (redirectErr) {
          setAuthNotice(null);
          setAuthError(mapFirebaseAuthError(redirectErr));
          return false;
        }
      }

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/internal-error' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setCanOfferRedirectFallback(true);
      }

      setAuthError(mapFirebaseAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string
  ): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    setUnauthorizedDomain(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const trimmedName = name.trim();
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName.slice(0, 80) });
      }
      await sendEmailVerification(cred.user);
      setAuthNotice(
        'Account created. Check your inbox and verify your email to unlock encrypted cloud sync.'
      );
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    setUnauthorizedDomain(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice('Verification email sent. Check your inbox and spam folder.');
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const refreshUserVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const verified = Boolean(auth.currentUser?.emailVerified);
      setUser(auth.currentUser);
      if (verified) {
        setAuthNotice('Email verified! Cloud sync is now active.');
      } else {
        setAuthNotice(
          'Still waiting for email verification click. Check your inbox and try again.'
        );
      }
      return verified;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const sendPasswordReset = async (email: string): Promise<boolean> => {
    if (!email.trim()) {
      setAuthError('Enter your email address first so we can send a reset link.');
      return false;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice('Password reset link sent to your email.');
      return true;
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const signOutUser = async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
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
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
