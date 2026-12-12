import { useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { formatTime, isValidDateInput, toDateInputValue } from '../utils/dateUtils.js';

function DailyPlanner({ schedule, subjectById, onAdd, onEdit, onDelete, onToggle }) {
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(new Date()));
  const dayTasks = useMemo(
    () => schedule
      .filter((task) => task.date === selectedDate)
      .sort((a, b) => a.start.localeCompare(b.start)),
    [schedule, selectedDate],
  );
  const completedCount = dayTasks.filter((task) => task.done).length;
  const pendingCount = dayTasks.length - completedCount;
  const totalMinutes = dayTasks.reduce((total, task) => {
    const [sh, sm] = task.start.split(':').map(Number);
    const [eh, em] = task.end.split(':').map(Number);
    return total + eh * 60 + em - sh * 60 - sm;
  }, 0);
  const hours = totalMinutes / 60;
  const selectedDayLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  function deleteTask(task) {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) onDelete(task.id);
  }

  return (
    <>
      <div className="page-heading planner-page-heading">
        <div>
          <p className="eyebrow">Make space for focused study</p>
          <h1>Daily planner</h1>
          <p className="page-subtitle">Plan study sessions, track your progress, and make time for breaks.</p>
        </div>
        <button type="button" className="primary-button" onClick={() => onAdd(selectedDate)}><Icon name="plus" />Add study task</button>
      </div>
      <div className="planner-summary" aria-label="Task summary for selected day">
        <div className="planner-summary-card"><span>Completed</span><strong>{completedCount}</strong></div>
        <div className="planner-summary-card"><span>Pending</span><strong>{pendingCount}</strong></div>
        <div className="planner-summary-card"><span>Planned time</span><strong>{hours % 1 ? hours.toFixed(1) : hours}h</strong></div>
      </div>
      <section className="panel planner-panel">
        <div className="planner-day">
          <span><strong>Daily plan</strong><span className="planner-day-label">{selectedDayLabel}</span></span>
          <label className="planner-date-field">
            <span>View date</span>
            <input
              type="date"
              aria-label="View planner date"
              value={selectedDate}
              onChange={(event) => {
                if (isValidDateInput(event.target.value)) setSelectedDate(event.target.value);
              }}
            />
          </label>
        </div>
        {dayTasks.length === 0 ? (
          <div className="planner-empty">
            <span className="planner-empty-icon"><Icon name="calendar" size={23} /></span>
            <strong>No study tasks for this day</strong>
            <p>Add a task to build a focused plan for {selectedDayLabel}.</p>
            <button type="button" className="secondary-button" onClick={() => onAdd(selectedDate)}><Icon name="plus" />Add your first task</button>
          </div>
        ) : (
          <div className="planner-items">
            {dayTasks.map((task) => (
              <div className={`planner-entry${task.done ? ' done' : ''}`} key={task.id}>
                <span className="planner-time">{formatTime(task.start)} – {formatTime(task.end)}</span>
                <span className="schedule-dot" />
                <span className="planner-entry-copy">
                  <span className={`planner-task-title${task.done ? ' completed-text' : ''}`}>{task.title}</span>
                  <span className="planner-task-meta">{subjectById[task.subjectId]?.name || 'No subject'} · {task.done ? 'Completed' : 'Pending'}</span>
                </span>
                <span className={`priority-badge priority-${(task.priority || 'Medium').toLowerCase()}`}>{task.priority || 'Medium'}</span>
                <div className="planner-entry-actions">
                  <button
                    type="button"
                    className={`task-check${task.done ? ' checked' : ''}`}
                    onClick={() => onToggle(task.id)}
                    aria-label={`${task.done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                  ><Icon name="check" /></button>
                  <button type="button" className="icon-button assignment-action" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}><Icon name="pencil" size={15} /></button>
                  <button type="button" className="icon-button assignment-action delete-action" onClick={() => deleteTask(task)} aria-label={`Delete ${task.title}`}><Icon name="trash" size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="info-banner planner-note">
        <span className="panel-icon"><Icon name="target" /></span>
        <span><strong>Keep it balanced</strong><p>Break longer study blocks into focused sessions, and remember to leave room for rest.</p></span>
      </div>
    </>
  );
}

export default DailyPlanner;
