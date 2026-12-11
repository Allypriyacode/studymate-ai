import SummaryCard from './SummaryCard.jsx';
import Icon from './Icon.jsx';
import { formatDueDate, formatTime, getDueLabel } from '../utils/dateUtils.js';

function PanelHeading({ icon, title, caption, action, onAction }) {
  return (
    <div className="panel-header">
      <div className="panel-title-wrap">
        <span className="panel-icon"><Icon name={icon} /></span>
        <span><h2 className="panel-title">{title}</h2><p className="panel-caption">{caption}</p></span>
      </div>
      {action && <button className="text-button" onClick={onAction}>{action}<Icon name="arrow" size={13} /></button>}
    </div>
  );
}

function Dashboard({
  subjects, subjectById, assignments, schedule, subjectCount, pendingCount, pendingAssignmentCount, completedCount,
  studyHours, isSample, onAddSubject, onAddAssignment, onOpenAssistant, onToggleSchedule,
  onOpenAssignments, onOpenPendingAssignments, onOpenCompletedTasks, onOpenSubjects, onOpenPlanner,
}) {
  const dueSoon = assignments
    .filter((item) => !item.done && !getDueLabel(item.dueDate).overdue)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);
  const hoursText = Number.isInteger(studyHours) ? `${studyHours}h` : `${studyHours.toFixed(1)}h`;
  const totalTasks = pendingCount + completedCount;
  const completionProgress = totalTasks ? Math.round(completedCount / totalTasks * 100) : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <div className="hero-status"><span className="hero-status-signal" />{pendingAssignmentCount} missions in queue</div>
          <p className="eyebrow">Your learning overview</p>
          <h1>{greeting}, Student <span aria-hidden="true">☀️</span></h1>
          <p className="page-subtitle">A little progress each day adds up to big results. Here’s your study snapshot.</p>
          <button className="hero-action" onClick={onAddAssignment}><Icon name="plus" size={17} />Add Assignment</button>
        </div>
        <div className="dashboard-hero-meta">
          <button type="button" className="date-pill hero-date-button" onClick={onOpenPlanner} aria-label="Open today's study schedule">
            <Icon name="calendar" size={15} />{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </button>
          <div className="hero-illustration" aria-hidden="true">
            <span className="hero-orbit hero-orbit-one" />
            <span className="hero-orbit hero-orbit-two" />
            <span className="hero-spark hero-spark-one"><Icon name="sparkles" size={19} /></span>
            <span className="hero-spark hero-spark-two"><Icon name="check" size={16} /></span>
            <span className="hero-brain"><Icon name="brain" size={64} /></span>
          </div>
        </div>
      </section>
      <div className="metrics-grid">
        <SummaryCard label="Total subjects" value={subjectCount} note="Keep your classes organized" icon="book" tint="blue" onClick={onOpenSubjects} />
        <SummaryCard label="Pending assignments" value={pendingAssignmentCount} note={pendingAssignmentCount ? 'You’ve got this!' : 'You’re all caught up'} icon="clipboard" tint="orange" onClick={onOpenPendingAssignments} />
        <SummaryCard label="Completed tasks" value={completedCount} note="Assignments and study sessions" icon="check" tint="mint" progress={completionProgress} onClick={onOpenCompletedTasks} />
        <SummaryCard label="Today’s study hours" value={hoursText} note="Planned for today" icon="clock" tint="violet" trend onClick={onOpenPlanner} />
      </div>
      <div className="dashboard-grid">
        <div className="column-stack">
          <section className="panel">
            <PanelHeading icon="target" title="Upcoming deadlines" caption="Stay one step ahead" action="All assignments" onAction={onOpenAssignments} />
            <div className="deadline-list">
              {dueSoon.length === 0 ? <div className="empty-state">No upcoming deadlines. Enjoy the breathing room, or add an assignment.</div> : dueSoon.map((assignment) => {
                const subject = subjectById[assignment.subjectId];
                const due = getDueLabel(assignment.dueDate);
                return (
                  <div className="deadline-item" key={assignment.id}>
                    <span className={`subject-mark subject-${subject?.color || 'violet'}`}>{subject?.name?.slice(0, 2).toUpperCase() || 'ST'}</span>
                    <span><span className="item-title">{assignment.title}</span><span className="item-subtitle">{subject?.name || 'No subject'} · {formatDueDate(assignment.dueDate)}</span></span>
                    <span className={`due-tag${due.urgent ? ' soon' : ''}`}>{due.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="panel">
            <PanelHeading icon="calendar" title="Today’s study schedule" caption={`${schedule.length} planned sessions`} action="Open planner" onAction={onOpenPlanner} />
            {schedule.length === 0 ? <div className="empty-state">Your day is open. Add a study session in the Daily Planner.</div> : (
              <div className="schedule-list">
                {schedule.map((task) => (
                  <div className={`schedule-item${task.done ? ' done' : ''}`} key={task.id}>
                    <span className="schedule-time">{formatTime(task.start)}</span><span className="schedule-dot" />
                    <span><span className={`schedule-name${task.done ? ' completed-text' : ''}`}>{task.title}</span><span className="schedule-subject">{subjectById[task.subjectId]?.name || 'Independent study'} · {formatTime(task.start)}–{formatTime(task.end)}</span></span>
                    <button className={`task-check${task.done ? ' checked' : ''}`} onClick={() => onToggleSchedule(task.id)} aria-label={`${task.done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}><Icon name="check" size={12} /></button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        <div className="column-stack">
          <section className="panel quick-actions">
            <h2>Quick actions</h2><p>Make your next study step happen.</p>
            <div className="action-grid">
              <button className="action-card" onClick={onAddSubject}><span className="action-icon"><Icon name="plus" /></span><span>Add a subject</span></button>
              <button className="action-card" onClick={onAddAssignment}><span className="action-icon"><Icon name="clipboard" /></span><span>Add assignment</span></button>
              <button className="action-card" onClick={onOpenAssistant}><span className="action-icon"><Icon name="sparkles" /></span><span>Open AI assistant</span></button>
            </div>
          </section>
          <section className="panel">
            <PanelHeading icon="clock" title="A good day starts here" caption="Your study rhythm" />
            <div className="quick-actions">
              <div className="info-banner"><span className="panel-icon"><Icon name="sparkles" /></span><span><strong>{isSample ? 'Make this space yours' : 'You’re building a great habit'}</strong><p>{isSample ? 'These are sample subjects and tasks. Add your own to make the dashboard personal.' : `${subjects.length} subjects, ${pendingCount} pending tasks. Keep your next step small and focused.`}</p></span></div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
