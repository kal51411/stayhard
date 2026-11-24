import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HOURLY_QUOTES,
  ONE_HOUR_MS,
  getDefaultHourlyQuoteSettings,
  isHourlyQuoteDue,
  isWithinQuietHours,
  minutesUntilNextQuote,
  pickNextHourlyQuote,
} from './hourlyQuotes';

test('pickNextHourlyQuote rotates through all 24 curated quotes without consecutive repeats', () => {
  assert.ok(HOURLY_QUOTES.length >= 24);
  let idx = -1;
  const seen = new Set<number>();

  for (let i = 0; i < HOURLY_QUOTES.length; i++) {
    const next = pickNextHourlyQuote(idx);
    assert.notEqual(next.index, idx);
    assert.ok(next.quote.quote.length > 10);
    seen.add(next.index);
    idx = next.index;
  }

  assert.equal(seen.size, HOURLY_QUOTES.length);
  const wrapped = pickNextHourlyQuote(HOURLY_QUOTES.length - 1);
  assert.equal(wrapped.index, 0);
});

test('isHourlyQuoteDue respects enabled flag, 60-minute interval, and quiet hours', () => {
  const baseTime = new Date(2026, 10, 24, 14, 0, 0).getTime(); // 2:00 PM local
  const disabled = getDefaultHourlyQuoteSettings();
  assert.equal(isHourlyQuoteDue(disabled, baseTime), false);

  const enabledFresh = { ...disabled, enabled: true, lastNotifiedAt: null };
  assert.equal(isHourlyQuoteDue(enabledFresh, baseTime), true);

  const justNotified = { ...enabledFresh, lastNotifiedAt: baseTime };
  assert.equal(isHourlyQuoteDue(justNotified, baseTime + 30 * 60 * 1000), false);
  assert.equal(minutesUntilNextQuote(justNotified, baseTime + 15 * 60 * 1000), 45);
  assert.equal(isHourlyQuoteDue(justNotified, baseTime + ONE_HOUR_MS), true);

  const lateNight = new Date(2026, 10, 24, 23, 30, 0); // 11:30 PM
  assert.equal(isWithinQuietHours(lateNight), true);
  assert.equal(
    isHourlyQuoteDue(justNotified, lateNight.getTime(), lateNight),
    false
  );
});
