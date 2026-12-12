import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addCalendarDays,
  addStudyDay,
  getLocalStudyDate,
  getStudyStreakStats,
  migrateLegacyStudyStreak,
  normalizeStudyDays,
} from './studyStreak.js';

test('an empty history starts with zero current and longest streaks', () => {
  const stats = getStudyStreakStats([], '2026-12-12');
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.longestStreak, 0);
  assert.equal(stats.weeklyActivity.length, 7);
  assert.ok(stats.weeklyActivity.every((day) => !day.active));
});

test('the first completed study day counts as a one-day streak', () => {
  const stats = getStudyStreakStats(['2026-12-12'], '2026-12-12');
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.longestStreak, 1);
  assert.equal(stats.weeklyActivity[6].date, '2026-12-12');
  assert.equal(stats.weeklyActivity[6].active, true);
});

test('yesterday keeps the current streak alive and duplicate dates count once', () => {
  const stats = getStudyStreakStats([
    '2026-12-10',
    '2026-12-11',
    '2026-12-11',
  ], '2026-12-12');
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.longestStreak, 2);
});

test('a missed day resets the current streak without losing the longest streak', () => {
  const stats = getStudyStreakStats([
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-05',
    '2026-12-06',
  ], '2026-12-12');
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.longestStreak, 3);
});

test('repeated completions on one local date add only one study day', () => {
  const completedAt = new Date(2026, 11, 12, 23, 55);
  const once = addStudyDay([], completedAt);
  const repeated = addStudyDay(once, completedAt);
  const expectedLocalDate = [
    completedAt.getFullYear(),
    String(completedAt.getMonth() + 1).padStart(2, '0'),
    String(completedAt.getDate()).padStart(2, '0'),
  ].join('-');
  assert.equal(getLocalStudyDate(completedAt), expectedLocalDate);
  assert.deepEqual(repeated, [expectedLocalDate]);
});

test('calendar arithmetic remains correct across daylight-saving boundaries', () => {
  assert.equal(addCalendarDays('2026-03-08', 1), '2026-03-09');
  assert.equal(addCalendarDays('2026-11-01', 1), '2026-11-02');
});

test('saved activity dates are validated, sorted, and deduplicated', () => {
  assert.deepEqual(
    normalizeStudyDays(['2026-12-12', '2026-12-10', '2026-12-12', '2026-02-30']),
    ['2026-12-10', '2026-12-12'],
  );
});

test('a legacy current streak migrates to its recorded consecutive dates', () => {
  assert.deepEqual(
    migrateLegacyStudyStreak({ count: 3, lastActiveDate: '2026-12-12' }),
    ['2026-12-10', '2026-12-11', '2026-12-12'],
  );
});
