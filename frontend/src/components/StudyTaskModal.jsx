import { useState } from 'react';
import Icon from './Icon.jsx';
import { isValidDateInput, toDateInputValue } from '../utils/dateUtils.js';

const priorities = ['Low', 'Medium', 'High'];

function StudyTaskModal({ subjects, schedule, task, defaultDate, onClose, onSave }) {
  const [title, setTitle] = useState(task?.title || '');
  const [subjectId, setSubjectId] = useState(task?.subjectId || '');
  const [date, setDate] = useState(task?.date || defaultDate || toDateInputValue(new Date()));
  const [start, setStart] = useState(task?.start || '09:00');
  const [end, setEnd] = useState(task?.end || '10:00');
  const [priority, setPriority] = useState(task?.priority || 'Medium');

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const titleInput = form.elements.namedItem('study-task-title');
    const subjectInput = form.elements.namedItem('study-task-subject');
    const dateInput = form.elements.namedItem('study-task-date');
    const startInput = form.elements.namedItem('study-task-start');
    const endInput = form.elements.namedItem('study-task-end');

    if (!title.trim()) {
      titleInput.setCustomValidity('Enter a study task title.');
      form.reportValidity();
      return;
    }
    if (!subjects.some((subject) => subject.id === subjectId)) {
      subjectInput.setCustomValidity('Choose one of your saved subjects.');
      form.reportValidity();
      return;
    }
    if (!isValidDateInput(date)) {
      dateInput.setCustomValidity('Enter a valid date.');
      form.reportValidity();
      return;
    }
    if (!start || !end || end <= start) {
      endInput.setCustomValidity('End time must be after start time.');
      form.reportValidity();
      return;
    }
    const startMinutes = toMinuteOfDay(start);
    const endMinutes = toMinuteOfDay(end);
    const overlapsExistingTask = schedule.some((item) => {
      if (item.id === task?.id || item.date !== date) return false;
      const taskStart = toMinuteOfDay(item.start);
      const taskEnd = toMinuteOfDay(item.end);
      return taskStart !== null
        && taskEnd !== null
        && startMinutes < taskEnd
        && endMinutes > taskStart;
    });
    if (overlapsExistingTask) {
      endInput.setCustomValidity('This time overlaps an existing study task.');
      form.reportValidity();
      return;
    }

    onSave({
      ...(task ? { id: task.id, done: task.done } : {}),
      title: title.trim(),
      subjectId,
      date,
      start,
      end,
      priority,
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="study-task-modal-title">
        <div className="modal-header">
          <span>
            <h2 id="study-task-modal-title">{task ? 'Edit study task' : 'Add a study task'}</h2>
            <p>Set a subject, time, and priority for your study session.</p>
          </span>
          <button type="button" className="icon-button modal-close" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="study-task-title">Task</label>
            <input
              id="study-task-title"
              name="study-task-title"
              autoFocus
              required
              maxLength={70}
              value={title}
              onChange={(event) => { setTitle(event.target.value); event.target.setCustomValidity(''); }}
              placeholder="e.g. Review chapter 4"
            />
          </div>
          <div className="form-field">
            <label htmlFor="study-task-subject">Subject</label>
            <select
              id="study-task-subject"
              name="study-task-subject"
              required
              value={subjectId}
              disabled={!subjects.length}
              onChange={(event) => { setSubjectId(event.target.value); event.target.setCustomValidity(''); }}
            >
              <option value="">{subjects.length ? 'Choose a subject' : 'Add a subject first'}</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
            {!subjects.length && <p className="form-hint">Add a subject on the Subjects page before creating a study task.</p>}
          </div>
          <div className="form-field">
            <label htmlFor="study-task-date">Date</label>
            <input
              id="study-task-date"
              name="study-task-date"
              type="date"
              required
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                event.target.setCustomValidity('');
                formClearEndValidity(event);
              }}
            />
          </div>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="study-task-start">Start time</label>
              <input
                id="study-task-start"
                name="study-task-start"
                type="time"
                required
                value={start}
                onChange={(event) => {
                  setStart(event.target.value);
                  formClearEndValidity(event);
                }}
              />
            </div>
            <div className="form-field">
              <label htmlFor="study-task-end">End time</label>
              <input
                id="study-task-end"
                name="study-task-end"
                type="time"
                required
                value={end}
                onChange={(event) => { setEnd(event.target.value); event.target.setCustomValidity(''); }}
              />
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="study-task-priority">Priority</label>
            <select id="study-task-priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
              {priorities.map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button" disabled={!subjects.length}>{task ? 'Save changes' : 'Save task'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function toMinuteOfDay(value) {
  const match = typeof value === 'string' && value.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours <= 23 && minutes <= 59 ? hours * 60 + minutes : null;
}

function formClearEndValidity(event) {
  const form = event.currentTarget.form;
  form.elements.namedItem('study-task-end').setCustomValidity('');
}

export default StudyTaskModal;
