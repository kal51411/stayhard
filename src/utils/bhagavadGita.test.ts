import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GITA_CHAPTERS,
  OFFLINE_SAMPLE_VERSES,
  loadGitaProgress,
} from './bhagavadGita';

test('GITA_CHAPTERS covers all 18 chapters and 701 total verses matching API edition', () => {
  assert.equal(GITA_CHAPTERS.length, 18);
  const numbers = GITA_CHAPTERS.map((c) => c.chapterNumber);
  assert.deepEqual(
    numbers,
    Array.from({ length: 18 }, (_, i) => i + 1)
  );
  const totalVerses = GITA_CHAPTERS.reduce((sum, c) => sum + c.versesCount, 0);
  assert.equal(totalVerses, 701);
});

test('OFFLINE_SAMPLE_VERSES contains key Sanskrit, English, and Hindi fields', () => {
  assert.ok(OFFLINE_SAMPLE_VERSES.length >= 3);
  for (const v of OFFLINE_SAMPLE_VERSES) {
    assert.ok(v.chapter >= 1 && v.chapter <= 18);
    assert.ok(v.slok.length > 10);
    assert.ok(v.english.length > 20);
    assert.ok(v.hindi.length > 20);
  }
});

test('loadGitaProgress returns safe SSR defaults outside browser', () => {
  const progress = loadGitaProgress();
  assert.equal(progress.lastChapter, 2);
  assert.equal(progress.lastStartVerse, 1);
  assert.deepEqual(progress.bookmarks, []);
  assert.deepEqual(progress.chaptersCompleted, []);
});
