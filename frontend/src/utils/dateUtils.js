export function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDueDate(value) {
  if (!isValidDateInput(value)) return 'Invalid date';
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function isValidDateInput(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isOverdueDate(value) {
  if (!isValidDateInput(value)) return false;
  const today = toDateInputValue(new Date());
  return new Date(`${value}T00:00:00.000Z`) < new Date(`${today}T00:00:00.000Z`);
}

export function getDueLabel(value) {
  if (!isValidDateInput(value)) return { label: 'Invalid date', urgent: true, overdue: false };
  const today = toDateInputValue(new Date());
  const difference = (new Date(`${value}T00:00:00.000Z`) - new Date(`${today}T00:00:00.000Z`)) / 86400000;
  if (difference < 0) return { label: 'Overdue', urgent: true, overdue: true };
  if (difference === 0) return { label: 'Today', urgent: true, overdue: false };
  if (difference === 1) return { label: 'Tomorrow', urgent: true, overdue: false };
  return { label: `In ${difference} days`, urgent: false, overdue: false };
}

export function formatTime(value) {
  const [hour, minute] = value.split(':').map(Number);
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
