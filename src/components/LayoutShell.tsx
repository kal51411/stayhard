import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Camera,
  ChevronLeft,
  Cloud,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  SlidersHorizontal,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import type { NavTab } from '../types/recovery';
import { useOnlineStatus } from '../hooks/usePWAInstall';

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

const MOBILE_NAV: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Today', icon: LayoutDashboard },
  { id: 'tracker', label: 'Log', icon: CalendarCheck },
  { id: 'sos', label: 'SOS', icon: LifeBuoy },
  { id: 'camera', label: 'Camera', icon: Camera },
  { id: 'coach', label: 'Coach', icon: Sparkles },
];

const RECORD_SUB_NAV: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'tracker', label: 'Daily Log', icon: CalendarCheck },
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'analytics', label: 'Insights', icon: BarChart3 },
];

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'Stayhard',
  tracker: 'Daily Log',
  sos: 'Urge SOS',
  camera: 'Camera',
  coach: 'AI Coach',
  journal: 'Journal',
  analytics: 'Insights',
  settings: 'Settings',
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
  children,
}: LayoutShellProps) {
  const isOnline = useOnlineStatus();
  const isRecordsGroup =
    activeTab === 'tracker' || activeTab === 'journal' || activeTab === 'analytics';

  return (
    <div className="min-h-screen bg-[#0B0A10] text-white flex justify-center">
      {/* Centered Pure Mobile App Shell (edge-to-edge on phone, focused handset width on larger displays) */}
      <div className="w-full max-w-[460px] min-h-screen bg-[#111018] sm:border-x sm:border-white/[0.08] flex flex-col relative shadow-2xl">
        {/* Compact Sticky Mobile Top Bar (52px) */}
        <header className="sticky top-0 z-30 h-[52px] bg-[#111018]/92 backdrop-blur-md border-b border-white/[0.08] px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeTab !== 'dashboard' && (
              <button
                type="button"
                onClick={() => onSelectTab('dashboard')}
                aria-label="Back to Today"
                className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:bg-slate-100 transition-colors shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="font-display text-base font-bold text-white truncate">
              {PAGE_TITLES[activeTab]}
            </h1>
            {activeTab === 'dashboard' && (
              <span className="text-xs font-mono tabular-nums text-[#EE8408] font-semibold shrink-0">
                {currentStreak}d
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCloudSynced ? (
              <button
                type="button"
                onClick={() => onSelectTab('settings')}
                aria-label={`Cloud synced as ${accountEmail ?? 'member'}`}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-[#A297E8] transition-colors"
              >
                <Cloud className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[34px] px-3 rounded-full bg-[#776BBC] text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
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
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}

            {activeTab !== 'sos' && (
              <button
                type="button"
                onClick={() => onSelectTab('sos')}
                className="min-h-[34px] px-3 rounded-full bg-[#EE8408] hover:bg-[#f5921d] text-black text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                <span>SOS</span>
              </button>
            )}
          </div>
        </header>

        {/* Offline Mode Banner */}
        {!isOnline && (
          <div className="mx-4 mt-3 px-3.5 py-2 rounded-2xl bg-[#EE8408] text-black font-medium flex items-center gap-2 text-xs">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Offline mode active — logs save on this device.</span>
          </div>
        )}

        {/* In-App Due Reminder / Hourly Quote Banner */}
        {dueReminderText && (
          <div className="mx-4 mt-3 px-4 py-3 rounded-2xl bg-[#776BBC] text-white flex items-center justify-between gap-3">
            <p className="text-xs font-medium leading-snug">{dueReminderText}</p>
            <button
              type="button"
              onClick={onDismissDueReminder}
              className="min-h-[32px] px-3 rounded-full bg-black text-white text-xs font-medium hover:bg-neutral-900 whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Mobile Workspace */}
        <main className="flex-1 w-full px-4 pt-4 pb-24">
          {isRecordsGroup && (
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[#191724] border border-white/[0.08] mb-4">
              {RECORD_SUB_NAV.map((sub) => {
                const Icon = sub.icon;
                const active = activeTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectTab(sub.id)}
                    className={`min-h-[38px] px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#776BBC] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {children}
        </main>

        {/* Fixed Mobile Bottom Navigation Bar (62px) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-[460px] z-40 h-[62px] bg-[#161421]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center px-1"
        >
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (item.id === 'tracker' && isRecordsGroup);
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
    </div>
  );
}
