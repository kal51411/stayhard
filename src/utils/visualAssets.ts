import type { ChallengeItem } from '../types/recovery';

export const HABIT_IMAGES: Record<ChallengeItem['category'] | 'reading', string> = {
  Body: '/src/assets/images/habit_workout_1795540927216.jpg',
  Mind: '/src/assets/images/habit_mindful_1795540926593.jpg',
  Sleep: '/src/assets/images/habit_sleep_1795540927273.jpg',
  Focus: '/src/assets/images/habit_focus_1795540928016.jpg',
  reading: '/src/assets/images/habit_reading_1795540926720.jpg',
};

export const SOS_HORIZON_IMAGE =
  '/src/assets/images/sos_horizon_banner_1795540927651.jpg';

export function getChallengeVisual(ch: ChallengeItem): string {
  const lower = ch.title.toLowerCase();
  if (lower.includes('read') || lower.includes('book') || lower.includes('page')) {
    return HABIT_IMAGES.reading;
  }
  return HABIT_IMAGES[ch.category] ?? HABIT_IMAGES.Focus;
}
