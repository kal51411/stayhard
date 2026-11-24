import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  LayoutDashboard,
  LifeBuoy,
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
  children: React.ReactNode;
}

const DESKTOP_NAV: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tracker', label: 'Daily Tracker', icon: CalendarCheck },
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
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'tracker', label: 'Tracker', icon: CalendarCheck },
  { id: 'sos', label: 'SOS', icon: LifeBuoy },
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'analytics', label: 'Insights', icon: BarChart3 },
];

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'Dashboard',
  tracker: 'Daily Tracker & Challenges',
  sos: 'Urge SOS Protocol',
  journal: 'Triggers & Recovery Journal',
  analytics: 'Progress Analytics',
  settings: 'Reminders & Local Privacy',
};

export function LayoutShell({
  activeTab,
  onSelectTab,
  currentStreak,
  dueReminderText,
  onDismissDueReminder,
  children,
}: LayoutShellProps) {
  const isOnline = useOnlineStatus();

  return (
    <div className="min-h-screen bg-[#090B0E] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/[0.08] bg-[#0C0F14]">
        <div className="h-14 px-5 flex items-center justify-between border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
          >
            Stayhard
          </button>
          <span className="text-xs font-mono tabular-nums text-emerald-400">
            {currentStreak}d streak
          </span>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1">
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
                className={`w-full min-h-[44px] px-3 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isActive
                    ? isSos
                      ? 'bg-violet-500/15 text-violet-200 border border-violet-500/30'
                      : 'bg-white/[0.07] text-white border border-white/[0.08]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? isSos
                        ? 'text-violet-400'
                        : 'text-emerald-400'
                      : 'text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <PWAInstallButton variant="compact" />
          <div className="flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Stored 100% locally on your device. No accounts or external sync.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar (52px mobile, 56px desktop — strictly 3 zones) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-14 bg-[#090B0E]/90 backdrop-blur-md border-b border-white/[0.08] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-base font-semibold text-white whitespace-nowrap shrink-0">
              Stayhard
            </span>
            <span className="lg:hidden text-slate-600" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-sm lg:text-base font-semibold text-slate-100 truncate">
              {PAGE_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-label="Reminders and privacy settings"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            {activeTab !== 'sos' && (
              <button
                type="button"
                onClick={() => onSelectTab('sos')}
                className="min-h-[38px] lg:min-h-[40px] px-3.5 lg:px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs lg:text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <LifeBuoy className="w-4 h-4 shrink-0" />
                <span>Urge SOS</span>
              </button>
            )}
          </div>
        </header>

        {/* Offline Mode Banner */}
        {!isOnline && (
          <div className="mx-4 lg:mx-8 mt-4 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Offline mode active — all your logs continue saving locally.</span>
          </div>
        )}

        {/* Optional In-App Due Reminder Banner */}
        {dueReminderText && (
          <div className="mx-4 lg:mx-8 mt-4 px-4 py-3 rounded-xl bg-violet-500/10 border border-violet-500/25 flex items-center justify-between gap-4">
            <p className="text-sm text-violet-100">{dueReminderText}</p>
            <button
              type="button"
              onClick={onDismissDueReminder}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-violet-200 hover:bg-violet-500/20 whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 pt-6 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (64px height; 52px + 64px = 116px <= 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0C0F14]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center px-1"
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
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isActive
                  ? isSos
                    ? 'text-violet-400'
                    : 'text-emerald-400'
                  : 'text-slate-500 hover:text-slate-300'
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
