import Icon from './Icon.jsx';
import { formatTime } from '../utils/dateUtils.js';

function DailyPlanner({ schedule, subjectById, onToggle }) {
  const totalMinutes = schedule.reduce((total, task) => {
    const [sh, sm] = task.start.split(':').map(Number);
    const [eh, em] = task.end.split(':').map(Number);
    return total + eh * 60 + em - sh * 60 - sm;
  }, 0);
  const hours = totalMinutes / 60;
  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Make space for focused study</p><h1>Daily planner</h1><p className="page-subtitle">A clear plan makes it easier to get started and take breaks.</p></div>
        <span className="date-pill"><Icon name="clock" size={15} />{hours % 1 ? hours.toFixed(1) : hours} planned hours</span>
      </div>
      <section className="panel planner-panel">
        <div className="planner-day"><strong>Today’s plan</strong><span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
        {schedule.length === 0 ? <div className="empty-state">Nothing planned yet. Your schedule will appear here when you add study sessions.</div> : (
          <div className="planner-items">
            {schedule.map((task) => (
              <div className={`planner-entry${task.done ? ' done' : ''}`} key={task.id}>
                <span className="planner-time">{formatTime(task.start)} – {formatTime(task.end)}</span><span className="schedule-dot" />
                <span><span className={`planner-task-title${task.done ? ' completed-text' : ''}`}>{task.title}</span><span className="planner-task-meta">{subjectById[task.subjectId]?.name || 'Independent study'} · {task.done ? 'Completed' : 'Planned'}</span></span>
                <button className={`task-check${task.done ? ' checked' : ''}`} onClick={() => onToggle(task.id)} aria-label={`${task.done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}><Icon name="check" /></button>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="info-banner planner-note">
        <span className="panel-icon"><Icon name="target" /></span><span><strong>Keep it balanced</strong><p>Break longer study blocks into focused sessions, and remember to leave room for rest.</p></span>
      </div>
    </>
  );
}

export default DailyPlanner;
