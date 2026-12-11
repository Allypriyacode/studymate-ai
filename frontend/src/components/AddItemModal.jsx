import { useState } from 'react';
import Icon from './Icon.jsx';
import { isValidDateInput, toDateInputValue } from '../utils/dateUtils.js';

function AddItemModal({ type, subjects, assignment, onClose, onAddSubject, onSaveAssignment }) {
  const [name, setName] = useState(assignment?.title || '');
  const [code, setCode] = useState('');
  const [instructor, setInstructor] = useState('');
  const [subjectId, setSubjectId] = useState(assignment?.subjectId || '');
  const [description, setDescription] = useState(assignment?.description || '');
  const [dueDate, setDueDate] = useState(() => {
    if (assignment?.dueDate) return assignment.dueDate;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toDateInputValue(tomorrow);
  });
  const [priority, setPriority] = useState(assignment?.priority || 'Medium');
  const [color, setColor] = useState('violet');
  const isSubject = type === 'subject';
  const isEditingAssignment = !isSubject && Boolean(assignment);

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const titleInput = form.elements.namedItem('item-name');

    if (!name.trim()) {
      titleInput.setCustomValidity(isSubject ? 'Enter a subject name.' : 'Enter an assignment title.');
      form.reportValidity();
      return;
    }

    if (isSubject) {
      onAddSubject({ name: name.trim(), code: code.trim(), instructor: instructor.trim(), color });
      return;
    }

    const subjectInput = form.elements.namedItem('subject');
    const dueDateInput = form.elements.namedItem('due-date');
    if (!subjects.some((subject) => subject.id === subjectId)) {
      subjectInput.setCustomValidity('Choose one of your saved subjects.');
      form.reportValidity();
      return;
    }
    const descriptionInput = form.elements.namedItem('assignment-description');
    if (!description.trim()) {
      descriptionInput.setCustomValidity('Enter an assignment description.');
      form.reportValidity();
      return;
    }
    if (!isValidDateInput(dueDate)) {
      dueDateInput.setCustomValidity('Enter a valid due date.');
      form.reportValidity();
      return;
    }

    onSaveAssignment({
      ...(assignment ? { id: assignment.id, done: assignment.done } : {}),
      title: name.trim(),
      subjectId,
      description: description.trim(),
      dueDate,
      priority,
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <span>
            <h2 id="modal-title">
              {isSubject ? 'Add a subject' : isEditingAssignment ? 'Edit assignment' : 'Add an assignment'}
            </h2>
            <p>{isSubject ? 'Create a space for one of your classes.' : 'Keep the details and deadline in one place.'}</p>
          </span>
          <button className="icon-button modal-close" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="item-name">{isSubject ? 'Subject name' : 'Assignment title'}</label>
            <input
              id="item-name"
              name="item-name"
              autoFocus
              required
              maxLength={70}
              value={name}
              onChange={(event) => { setName(event.target.value); event.target.setCustomValidity(''); }}
              placeholder={isSubject ? 'e.g. Chemistry' : 'e.g. Chapter 4 review'}
            />
          </div>
          {isSubject ? (
            <>
              <div className="form-field">
                <label htmlFor="subject-code">Subject code <span className="optional-label">(optional)</span></label>
                <input id="subject-code" maxLength={20} value={code} onChange={(event) => setCode(event.target.value)} placeholder="e.g. CHEM 101" />
              </div>
              <div className="form-field">
                <label htmlFor="instructor">Teacher or instructor <span className="optional-label">(optional)</span></label>
                <input id="instructor" maxLength={50} value={instructor} onChange={(event) => setInstructor(event.target.value)} placeholder="e.g. Dr. Rivera" />
              </div>
              <div className="form-field">
                <span className="field-label">Choose a color</span>
                <div className="color-options" role="radiogroup" aria-label="Subject color">
                  {['violet', 'blue', 'mint', 'rose'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`color-choice ${option}${color === option ? ' selected' : ''}`}
                      aria-label={option}
                      aria-checked={color === option}
                      role="radio"
                      onClick={() => setColor(option)}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="form-field">
                <label htmlFor="subject">Subject</label>
                <select
                  id="subject"
                  name="subject"
                  value={subjectId}
                  required
                  disabled={subjects.length === 0}
                  onChange={(event) => { setSubjectId(event.target.value); event.target.setCustomValidity(''); }}
                >
                  <option value="">{subjects.length ? 'Choose a subject' : 'Add a subject first'}</option>
                  {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                </select>
                {subjects.length === 0 && <p className="form-hint">Add a subject on the Subjects page before creating an assignment.</p>}
              </div>
              <div className="form-field">
                <label htmlFor="assignment-description">Description</label>
                <textarea
                  id="assignment-description"
                  name="assignment-description"
                  value={description}
                  required
                  maxLength={500}
                  rows={3}
                  onChange={(event) => { setDescription(event.target.value); event.target.setCustomValidity(''); }}
                  placeholder="Add notes or instructions for this assignment"
                />
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="due-date">Due date</label>
                  <input
                    id="due-date"
                    name="due-date"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(event) => { setDueDate(event.target.value); event.target.setCustomValidity(''); }}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="priority">Priority</label>
                  <select id="priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
              </div>
            </>
          )}
          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button" disabled={!isSubject && subjects.length === 0}>
              {isSubject ? 'Save subject' : isEditingAssignment ? 'Save changes' : 'Save assignment'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default AddItemModal;
