export interface CuratedQuote {
  quote: string;
  author: string;
}

export const HOURLY_QUOTES: CuratedQuote[] = [
  {
    quote: 'You are one clear decision away from keeping this entire day intact.',
    author: 'Stayhard',
  },
  {
    quote: 'Discipline is remembering what you want most instead of what pulls at you right now.',
    author: 'Daily Focus',
  },
  {
    quote: 'An urge is just weather passing across the sky—you are the sky, not the storm.',
    author: 'Mindful Recovery',
  },
  {
    quote: 'Protect your attention for the next ten minutes and the wave will lose its grip.',
    author: 'Behavioral Science',
  },
  {
    quote: 'Confidence is built quietly in the moments nobody else sees you choosing restraint.',
    author: 'Stayhard',
  },
  {
    quote: 'Do not trade tomorrow morning’s peace for five minutes of numb distraction.',
    author: 'Evening Anchor',
  },
  {
    quote: 'Move your body, drink cold water, change rooms—break the autopilot loop early.',
    author: 'Action Cue',
  },
  {
    quote: 'You do not have to win the whole month in this second. Only win this hour.',
    author: 'One Hour at a Time',
  },
  {
    quote: 'Every time you sit through restlessness without giving in, your baseline grows stronger.',
    author: 'Neuroplasticity Note',
  },
  {
    quote: 'Real freedom is being able to feel bored or stressed without needing to escape yourself.',
    author: 'Self-Mastery',
  },
  {
    quote: 'Your future self is cheering for the boundary you are holding right now.',
    author: 'Stayhard',
  },
  {
    quote: 'Put down the screen, take four slow breaths, and step back into real life.',
    author: 'Grounding Reset',
  },
  {
    quote: 'Small kept promises turn into unshakable self-respect.',
    author: 'Habit Architecture',
  },
  {
    quote: 'Fatigue and loneliness speak loudest at night—answer them with rest, not stimulation.',
    author: 'Night Boundary',
  },
  {
    quote: 'Strength is not never feeling tempted; strength is refusing to negotiate with the impulse.',
    author: 'Daily Discipline',
  },
  {
    quote: 'Notice the trigger, name it out loud, and watch how fast its power shrinks.',
    author: 'Awareness Practice',
  },
  {
    quote: 'You are rebuilding trust with yourself hour by hour. Keep going.',
    author: 'Stayhard',
  },
  {
    quote: 'Redirect the spike of energy into twenty pushups, a brisk walk, or ten clean pages.',
    author: 'Energy Channel',
  },
  {
    quote: 'Clarity feels better than relief. Stay present and keep your head clear.',
    author: 'Focus Note',
  },
  {
    quote: 'Nothing in the scroll is better than waking up proud of how you handled tonight.',
    author: 'Evening Reminder',
  },
  {
    quote: 'Stand up, open a window, and let the urge pass without opening a single tab.',
    author: 'Friction Reset',
  },
  {
    quote: 'Calm focus is a superpower in a distracted world. Guard yours.',
    author: 'Stayhard',
  },
  {
    quote: 'Progress isn’t magic—it’s showing up steady even on ordinary, tired afternoons.',
    author: 'Steady Momentum',
  },
  {
    quote: 'Respect your sleep, respect your craft, and guard the person you are becoming.',
    author: 'Daily Commitment',
  },
];

export interface HourlyQuoteSettings {
  enabled: boolean;
  quietHoursEnabled: boolean; // 23:00 -> 07:00
  lastNotifiedAt: number | null;
  lastQuoteIndex: number;
}

const STORAGE_KEY = 'stayhard.hourlyQuotes.v1';
export const ONE_HOUR_MS = 60 * 60 * 1000;

export function getDefaultHourlyQuoteSettings(): HourlyQuoteSettings {
  return {
    enabled: false,
    quietHoursEnabled: true,
    lastNotifiedAt: null,
    lastQuoteIndex: -1,
  };
}

export function loadHourlyQuoteSettings(): HourlyQuoteSettings {
  if (typeof window === 'undefined') return getDefaultHourlyQuoteSettings();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultHourlyQuoteSettings();
    const parsed = JSON.parse(raw) as Partial<HourlyQuoteSettings>;
    return {
      enabled: Boolean(parsed.enabled),
      quietHoursEnabled:
        typeof parsed.quietHoursEnabled === 'boolean' ? parsed.quietHoursEnabled : true,
      lastNotifiedAt:
        typeof parsed.lastNotifiedAt === 'number' && Number.isFinite(parsed.lastNotifiedAt)
          ? parsed.lastNotifiedAt
          : null,
      lastQuoteIndex:
        typeof parsed.lastQuoteIndex === 'number' && Number.isInteger(parsed.lastQuoteIndex)
          ? parsed.lastQuoteIndex
          : -1,
    };
  } catch {
    return getDefaultHourlyQuoteSettings();
  }
}

export function saveHourlyQuoteSettings(settings: HourlyQuoteSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

export function isWithinQuietHours(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= 23 || hour < 7;
}

export function pickNextHourlyQuote(lastIndex: number): {
  quote: CuratedQuote;
  index: number;
} {
  const total = HOURLY_QUOTES.length;
  const normalizedPrev =
    lastIndex >= 0 && lastIndex < total ? lastIndex : -1;
  const nextIndex = (normalizedPrev + 1) % total;
  return {
    quote: HOURLY_QUOTES[nextIndex],
    index: nextIndex,
  };
}

export function isHourlyQuoteDue(
  settings: HourlyQuoteSettings,
  nowMs: number = Date.now(),
  nowDate: Date = new Date(nowMs)
): boolean {
  if (!settings.enabled) return false;
  if (settings.quietHoursEnabled && isWithinQuietHours(nowDate)) {
    return false;
  }
  if (settings.lastNotifiedAt === null) {
    return true;
  }
  return nowMs - settings.lastNotifiedAt >= ONE_HOUR_MS;
}

export function minutesUntilNextQuote(
  settings: HourlyQuoteSettings,
  nowMs: number = Date.now()
): number {
  if (!settings.enabled) return 60;
  if (settings.lastNotifiedAt === null) return 0;
  const remainingMs = Math.max(0, settings.lastNotifiedAt + ONE_HOUR_MS - nowMs);
  return Math.ceil(remainingMs / 60000);
}
