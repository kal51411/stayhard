import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  Cloud,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import type { NavTab } from '../types/recovery';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { PWAInstallButton } from './PWAInstallButton';

interface LayoutShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  currentStreak: number;
  dueReminderText: string | null;
  onDismissDueReminder: () => void;
  accountEmail: string | null;
  isCloudSynced: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const DESKTOP_NAV: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'My Tracker', icon: LayoutDashboard },
  { id: 'tracker', label: 'Daily Log', icon: CalendarCheck },
  { id: 'sos', label: 'Urge SOS', icon: LifeBuoy },
  { id: 'journal', label: 'Triggers & Journal', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Reminders & Privacy', icon: SlidersHorizontal },
];

const MOBILE_NAV: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Tracker', icon: LayoutDashboard },
  { id: 'tracker', label: 'Daily Log', icon: CalendarCheck },
  { id: 'sos', label: 'SOS', icon: LifeBuoy },
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'analytics', label: 'Insights', icon: BarChart3 },
];

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'My Tracker',
  tracker: 'Daily Log & Habits',
  sos: 'Urge SOS Protocol',
  journal: 'Triggers & Journal',
  analytics: 'Progress Analytics',
  settings: 'Reminders & Privacy',
};

export function LayoutShell({
  activeTab,
  onSelectTab,
  currentStreak,
  dueReminderText,
  onDismissDueReminder,
  accountEmail,
  isCloudSynced,
  onOpenAuth,
  onSignOut,
  children,
}: LayoutShellProps) {
  const isOnline = useOnlineStatus();

  return (
    <div className="min-h-screen bg-[#111018] text-white flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/[0.08] bg-[#161421]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#776BBC] rounded-md"
          >
            Stayhard
          </button>
          <span className="text-xs font-mono tabular-nums text-[#EE8408] font-semibold">
            {currentStreak}d streak
          </span>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1.5">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isSos = item.id === 'sos';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#776BBC] ${
                  isActive
                    ? isSos
                      ? 'bg-[#EE8408] text-black font-semibold'
                      : 'bg-[#776BBC] text-white font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? isSos
                        ? 'text-black'
                        : 'text-white'
                      : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <PWAInstallButton variant="compact" />
          {isCloudSynced ? (
            <div className="rounded-2xl bg-[#111018] border border-white/[0.08] p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-white font-medium min-w-0">
                <Cloud className="w-3.5 h-3.5 text-[#A297E8] shrink-0" />
                <span className="truncate">{accountEmail || 'Cloud Sync Active'}</span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[34px] px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs text-slate-300 hover:text-white font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full min-h-[40px] px-3.5 rounded-full bg-[#776BBC] hover:bg-[#867ad0] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Sign In to Cloud Sync</span>
            </button>
          )}
          <div className="flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-[#776BBC] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isCloudSynced
                ? 'Private cloud vault synced strictly for your account.'
                : 'Offline local mode active. Sign in anytime to sync across devices.'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar (52px mobile, 60px desktop — strictly 3 zones) */}
        <header className="sticky top-0 z-30 h-[54px] lg:h-16 bg-[#111018]/92 backdrop-blur-md border-b border-white/[0.08] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {activeTab !== 'dashboard' ? (
              <button
                type="button"
                onClick={() => onSelectTab('dashboard')}
                aria-label="Back to My Tracker"
                className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:bg-slate-100 transition-colors shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <span className="lg:hidden font-display text-base font-bold text-white whitespace-nowrap shrink-0">
                Stayhard
              </span>
            )}
            <h1 className="font-display text-base lg:text-lg font-semibold text-white truncate">
              {PAGE_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isCloudSynced && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="lg:hidden min-h-[36px] px-3 rounded-full bg-[#776BBC] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
            {activeTab !== 'settings' && (
              <button
                type="button"
                onClick={() => onSelectTab('settings')}
                aria-label="Reminders and privacy settings"
                className="lg:hidden w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}
            {activeTab !== 'sos' && (
              <button
                type="button"
                onClick={() => onSelectTab('sos')}
                className="min-h-[38px] lg:min-h-[40px] px-4 rounded-full bg-[#EE8408] hover:bg-[#f5921d] text-black text-xs lg:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <LifeBuoy className="w-4 h-4 shrink-0" />
                <span>Urge SOS</span>
              </button>
            )}
          </div>
        </header>

        {/* Offline Mode Banner */}
        {!isOnline && (
          <div className="mx-4 lg:mx-8 mt-4 px-4 py-2.5 rounded-2xl bg-[#EE8408] text-black font-medium flex items-center gap-2.5 text-xs">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Offline mode active — all your logs continue saving locally.</span>
          </div>
        )}

        {/* In-App Due Reminder Banner */}
        {dueReminderText && (
          <div className="mx-4 lg:mx-8 mt-4 px-4 py-3 rounded-2xl bg-[#776BBC] text-white flex items-center justify-between gap-4">
            <p className="text-sm font-medium">{dueReminderText}</p>
            <button
              type="button"
              onClick={onDismissDueReminder}
              className="min-h-[36px] px-3.5 rounded-full bg-black text-white text-xs font-medium hover:bg-neutral-900 whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 pt-5 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (64px height; 54px + 64px = 118px <= 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#161421]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center px-1"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const isSos = item.id === 'sos';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                isActive
                  ? isSos
                    ? 'text-[#EE8408]'
                    : 'text-[#A297E8]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
