import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import StudyBuddy from './StudyBuddy.jsx';
import { formatDueDate, getDueLabel } from '../utils/dateUtils.js';

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

function AssignmentCard({ assignment, subjectById, onEdit, onDelete, onToggle, celebrating }) {
  const subject = subjectById[assignment.subjectId];
  const due = getDueLabel(assignment.dueDate);
  const priority = (assignment.priority || 'Medium').toLowerCase();

  function confirmDelete() {
    if (window.confirm(`Delete "${assignment.title}"? This cannot be undone.`)) {
      onDelete(assignment.id);
    }
  }

  return (
    <article className={`assignment-card priority-card-${priority}${assignment.done ? ' assignment-complete' : ''}${celebrating ? ' assignment-celebrating' : ''}`}>
      <div className="assignment-card-header">
        <button
          className={`task-check${assignment.done ? ' checked' : ''}`}
          onClick={() => onToggle(assignment)}
          aria-label={`${assignment.done ? 'Mark pending' : 'Mark completed'}: ${assignment.title}`}
          title={assignment.done ? 'Mark pending' : 'Mark completed'}
        >
          <Icon name="check" />
        </button>
        <div className="assignment-badges">
          <span className={`priority-badge priority-${(assignment.priority || 'Medium').toLowerCase()}`}>
            {assignment.priority || 'Medium'} priority
          </span>
          <span className={`due-tag${due.urgent && !assignment.done ? ' soon' : ''}`}>
            {assignment.done ? 'Completed' : due.label}
          </span>
        </div>
        <div className="assignment-actions">
          <button className="icon-button assignment-action" onClick={() => onEdit(assignment)} aria-label={`Edit ${assignment.title}`} title="Edit assignment"><Icon name="pencil" size={16} /></button>
          <button className="icon-button assignment-action delete-action" onClick={confirmDelete} aria-label={`Delete ${assignment.title}`} title="Delete assignment"><Icon name="trash" size={16} /></button>
        </div>
      </div>
      <h3 className={`assignment-title${assignment.done ? ' completed-text' : ''}${celebrating ? ' strike-animate' : ''}`}>{assignment.title}</h3>
      <p className="assignment-subject">
        <span className={`subject-mark subject-${subject?.color || 'violet'}`}>{subject?.name?.slice(0, 2).toUpperCase() || 'ST'}</span>
        <span>{subject?.name || 'Unassigned subject'}{subject?.code ? ` · ${subject.code}` : ''}</span>
      </p>
      {assignment.description && <p className="assignment-description">{assignment.description}</p>}
      <div className="assignment-due"><Icon name="calendar" size={14} /><span>Due {formatDueDate(assignment.dueDate)}</span></div>
      {celebrating && (
        <div className="assignment-confetti" aria-hidden="true">
          {Array.from({ length: 10 }, (_, index) => <i key={index} />)}
        </div>
      )}
    </article>
  );
}

function AssignmentSection({ title, caption, assignments, subjectById, onEdit, onDelete, onToggle, celebratingId }) {
  if (!assignments.length) return null;
  return (
    <section className="assignment-section">
      <div className="assignment-section-heading">
        <div><h2>{title}</h2><p>{caption}</p></div>
        <span className="section-count">{assignments.length}</span>
      </div>
      <div className="assignment-grid">
        {assignments.map((assignment) => (
          <AssignmentCard
            key={assignment.id}
            assignment={assignment}
            subjectById={subjectById}
            onEdit={onEdit}
            onDelete={onDelete}
            onToggle={onToggle}
            celebrating={celebratingId === assignment.id}
          />
        ))}
      </div>
    </section>
  );
}

function AssignmentManager({ assignments, subjects, subjectById, studyStreak = 0, onAdd, onEdit, onDelete, onToggle, initialStatusFilter = 'all' }) {
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [sortBy, setSortBy] = useState('due-asc');
  const [celebratingId, setCelebratingId] = useState(null);
  const celebrationTimer = useRef(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => () => {
    if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
  }, []);

  function toggleAssignment(assignment) {
    if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
    if (!assignment.done) {
      setCelebratingId(assignment.id);
      celebrationTimer.current = window.setTimeout(() => {
        setCelebratingId(null);
        celebrationTimer.current = null;
      }, 900);
    } else {
      setCelebratingId(null);
      celebrationTimer.current = null;
    }
    onToggle(assignment.id);
  }

  const filteredAssignments = useMemo(() => {
    const filtered = assignments.filter((assignment) => {
      const matchesSubject = subjectFilter === 'all' || assignment.subjectId === subjectFilter;
      const matchesPriority = priorityFilter === 'all' || (assignment.priority || 'Medium') === priorityFilter;
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'completed' ? assignment.done : !assignment.done);
      return matchesSubject && matchesPriority && matchesStatus;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'due-desc') return b.dueDate.localeCompare(a.dueDate);
      if (sortBy === 'priority') return PRIORITY_ORDER[a.priority || 'Medium'] - PRIORITY_ORDER[b.priority || 'Medium']
        || a.dueDate.localeCompare(b.dueDate);
      if (sortBy === 'subject') return (subjectById[a.subjectId]?.name || '').localeCompare(subjectById[b.subjectId]?.name || '')
        || a.dueDate.localeCompare(b.dueDate);
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [assignments, priorityFilter, sortBy, statusFilter, subjectById, subjectFilter]);

  const overdue = filteredAssignments.filter((assignment) => !assignment.done && getDueLabel(assignment.dueDate).overdue);
  const upcoming = filteredAssignments.filter((assignment) => !assignment.done && !getDueLabel(assignment.dueDate).overdue);
  const completed = filteredAssignments.filter((assignment) => assignment.done);
  const overdueCount = assignments.filter((assignment) => !assignment.done && getDueLabel(assignment.dueDate).overdue).length;
  const pendingCount = assignments.filter((assignment) => !assignment.done).length;
  const completedCount = assignments.length - pendingCount;
  const assignmentLayout = [
    overdue.length > 0 && 'overdue',
    upcoming.length > 0 && 'upcoming',
    completed.length > 0 && 'completed',
  ].filter(Boolean).join('-');
  return (
    <>
      <div className="page-heading assignments-page-heading">
        <div className="assignment-heading-copy">
          <p className="eyebrow">Stay on top of your work</p>
          <h1><span className="gradient-heading-text">Assignments</span></h1>
          <p className="page-subtitle">Keep track of what’s due and celebrate what you finish.</p>
        </div>
        <StudyBuddy
          pendingCount={pendingCount}
          overdueCount={overdueCount}
          completedCount={completedCount}
          streakCount={studyStreak}
        />
        <button className="primary-button quest-cta" onClick={onAdd}><Icon name="plus" />Add New Quest</button>
      </div>

      <div className="assignment-summary">
        <article className="panel assignment-summary-card pending-summary">
          <div className="summary-card-label"><span className="summary-card-icon"><Icon name="clipboard" size={16} /></span><span className="summary-card-copy"><span className="summary-card-title">Pending</span><small>Open quests</small></span></div>
          <div className="summary-card-total"><AnimatedCount value={pendingCount} /><span>quests</span></div>
        </article>
        <article className="panel assignment-summary-card overdue-summary">
          <div className="summary-card-label"><span className="summary-card-icon"><Icon name="calendar" size={16} /></span><span className="summary-card-copy"><span className="summary-card-title">Overdue</span><small>Needs attention</small></span></div>
          <div className="summary-card-total"><AnimatedCount value={overdueCount} /><span>quests</span></div>
        </article>
        <article className="panel assignment-summary-card completed-summary">
          <div className="summary-card-label"><span className="summary-card-icon"><Icon name="check" size={16} /></span><span className="summary-card-copy"><span className="summary-card-title">Completed</span><small>Honey earned</small></span></div>
          <div className="summary-card-total"><AnimatedCount value={completedCount} /><span>quests</span></div>
        </article>
      </div>

      <section className="panel list-panel assignment-list-panel">
        <div className="assignment-toolbar">
          <div className="panel-title-wrap">
            <span className="panel-icon"><Icon name="clipboard" /></span>
            <span><h2 className="panel-title">Your assignments</h2><p className="panel-caption">{filteredAssignments.length} of {assignments.length} assignments shown</p></span>
          </div>
          <div className="assignment-filters" aria-label="Filter and sort assignments">
            <label className="filter-field"><span>Subject</span><select aria-label="Filter by subject" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="all">All subjects</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
            <label className="filter-field"><span>Priority</span><select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="all">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select></label>
            <label className="filter-field"><span>Status</span><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="completed">Completed</option></select></label>
            <label className="filter-field"><span>Sort by</span><select aria-label="Sort assignments" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="due-asc">Due date (soonest)</option><option value="due-desc">Due date (latest)</option><option value="priority">Priority</option><option value="subject">Subject</option></select></label>
          </div>
        </div>

        {assignments.length === 0 ? (
          <div className="empty-state">No assignments yet. Add one to start organizing your deadlines.</div>
        ) : filteredAssignments.length === 0 ? (
          <div className="empty-state">No assignments match these filters. Try changing or clearing a filter.</div>
        ) : (
          <div className={`assignment-groups layout-${assignmentLayout}`}>
            <AssignmentSection title="Overdue" caption="Past-due assignments that still need attention" assignments={overdue} subjectById={subjectById} onEdit={onEdit} onDelete={onDelete} onToggle={toggleAssignment} celebratingId={celebratingId} />
            <AssignmentSection title="Upcoming deadlines" caption="Due today or coming up soon" assignments={upcoming} subjectById={subjectById} onEdit={onEdit} onDelete={onDelete} onToggle={toggleAssignment} celebratingId={celebratingId} />
            <AssignmentSection title="Completed" caption="Work you’ve checked off" assignments={completed} subjectById={subjectById} onEdit={onEdit} onDelete={onDelete} onToggle={toggleAssignment} celebratingId={celebratingId} />
          </div>
        )}
      </section>
    </>
  );
}

function AnimatedCount({ value }) {
  return <strong key={value} className="assignment-count-number" aria-live="polite">{value}</strong>;
}

export default AssignmentManager;
