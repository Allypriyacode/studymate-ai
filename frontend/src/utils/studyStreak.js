import { isValidDateInput, toDateInputValue } from './dateUtils.js';

const MAX_MIGRATED_STREAK_DAYS = 36500;

export function getLocalStudyDate(date = new Date()) {
  return toDateInputValue(date);
}

export function normalizeStudyDays(studyDays) {
  if (!Array.isArray(studyDays)) return [];
  return [...new Set(studyDays.filter(isValidDateInput))].sort();
}

export function addCalendarDays(dateValue, dayOffset) {
  if (!isValidDateInput(dateValue) || !Number.isInteger(dayOffset)) {
    throw new RangeError('A valid calendar date and whole-day offset are required.');
  }
  const [year, month, day] = dateValue.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + dayOffset)).toISOString().slice(0, 10);
}

export function addStudyDay(studyDays, completedAt = new Date()) {
  const completionDate = getLocalStudyDate(completedAt);
  return isValidDateInput(completionDate)
    ? normalizeStudyDays([...normalizeStudyDays(studyDays), completionDate])
    : normalizeStudyDays(studyDays);
}

export function getStudyStreakStats(studyDays, today = getLocalStudyDate()) {
  if (!isValidDateInput(today)) {
    throw new RangeError('The current local date must be valid.');
  }

  const dates = normalizeStudyDays(studyDays).filter((date) => date <= today);
  const activeDates = new Set(dates);
  const yesterday = addCalendarDays(today, -1);
  const currentStart = activeDates.has(today) ? today : yesterday;
  let currentStreak = 0;
  let currentDate = currentStart;
  while (activeDates.has(currentDate)) {
    currentStreak += 1;
    currentDate = addCalendarDays(currentDate, -1);
  }
  if (!activeDates.has(currentStart)) currentStreak = 0;

  let longestStreak = 0;
  let runLength = 0;
  let previousDate = '';
  for (const date of dates) {
    runLength = previousDate && addCalendarDays(previousDate, 1) === date
      ? runLength + 1
      : 1;
    longestStreak = Math.max(longestStreak, runLength);
    previousDate = date;
  }

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = addCalendarDays(today, index - 6);
    return {
      date,
      active: activeDates.has(date),
      isToday: date === today,
    };
  });

  return { currentStreak, longestStreak, weeklyActivity };
}

export function migrateLegacyStudyStreak(value) {
  if (!value || !Number.isSafeInteger(value.count) || value.count < 0) return null;
  if (value.count === 0 && value.lastActiveDate === '') return [];
  if (value.count === 0 || !isValidDateInput(value.lastActiveDate)) return null;
  if (value.count > MAX_MIGRATED_STREAK_DAYS) return null;

  const firstDate = addCalendarDays(value.lastActiveDate, 1 - value.count);
  return Array.from({ length: value.count }, (_, index) => addCalendarDays(firstDate, index));
}
