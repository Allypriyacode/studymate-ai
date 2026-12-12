import Icon from './Icon.jsx';
import { isValidDateInput } from '../utils/dateUtils.js';

function getDailyPlannerProgress(schedule) {
  const days = new Map();
  for (const task of schedule) {
    if (!isValidDateInput(task.date)) continue;
    const day = days.get(task.date) || { date: task.date, completed: 0, pending: 0 };
    if (task.done) day.completed += 1;
    else day.pending += 1;
    days.set(task.date, day);
  }
  return [...days.values()].sort((first, second) => first.date.localeCompare(second.date)).slice(-7);
}

function formatDay(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function WeeklyStudyActivity({ days }) {
  return (
    <div className="study-streak-week" role="list" aria-label="Study activity for the last seven local calendar days">
      {days.map((day) => {
        const date = new Date(`${day.date}T12:00:00`);
        const weekday = date.toLocaleDateString(undefined, { weekday: 'short' });
        const dateLabel = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        const activityLabel = day.active ? 'study activity recorded' : 'no study activity';
        return (
          <div
            className={`study-streak-day${day.active ? ' active' : ''}${day.isToday ? ' today' : ''}`}
            key={day.date}
            role="listitem"
            aria-label={`${dateLabel}: ${activityLabel}${day.isToday ? ', today' : ''}`}
          >
            <span className="study-streak-weekday">{weekday}</span>
            <span className="study-streak-marker" aria-hidden="true">{day.active ? <Icon name="check" size={14} /> : ''}</span>
            <span className="study-streak-date">{dateLabel}</span>
          </div>
        );
      })}
    </div>
  );
}

function DailyPlannerChart({ schedule }) {
  const days = getDailyPlannerProgress(schedule);
  if (!days.length) {
    return (
      <div className="progress-empty-state">
        <Icon name="calendar" />
        <p>No dated planner tasks yet. Add tasks in the Daily Planner to see daily completion.</p>
      </div>
    );
  }

  const width = 640;
  const height = 250;
  const left = 39;
  const right = 12;
  const top = 18;
  const bottom = 45;
  const plotHeight = height - top - bottom;
  const plotWidth = width - left - right;
  const baseline = height - bottom;
  const maxTasks = Math.max(...days.map((day) => day.completed + day.pending));
  const scale = plotHeight / maxTasks;
  const groupWidth = plotWidth / days.length;
  const barWidth = Math.min(36, groupWidth * 0.54);
  const tickValues = [...new Set([maxTasks, Math.ceil(maxTasks / 2), 0])];

  return (
    <div className="progress-chart-wrap">
      {days.length === 1 && (
        <p className="progress-chart-note">Only one scheduled date has tasks so far; add other dates to compare progress over time.</p>
      )}
      <div className="progress-chart-legend" aria-hidden="true">
        <span><i className="progress-legend-completed" />Completed</span>
        <span><i className="progress-legend-pending" />Pending</span>
      </div>
      <svg
        className="progress-daily-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Completed and pending planner tasks by scheduled date"
      >
        <title>Planner task status by scheduled date</title>
        <desc>Up to seven dates with saved planner tasks, split into completed and pending task counts.</desc>
        {tickValues.map((tick) => {
          const y = baseline - tick * scale;
          return (
            <g key={tick}>
              <line x1={left} x2={width - right} y1={y} y2={y} className="progress-chart-gridline" />
              <text x={left - 9} y={y + 3} textAnchor="end" className="progress-chart-axis-label">{tick}</text>
            </g>
          );
        })}
        <line x1={left} x2={width - right} y1={baseline} y2={baseline} className="progress-chart-axis" />
        {days.map((day, index) => {
          const total = day.completed + day.pending;
          const x = left + index * groupWidth + (groupWidth - barWidth) / 2;
          const completedHeight = day.completed * scale;
          const pendingHeight = day.pending * scale;
          const completedY = baseline - completedHeight;
          const pendingY = completedY - pendingHeight;
          const center = x + barWidth / 2;
          return (
            <g key={day.date}>
              <title>{`${formatDay(day.date)}: ${day.completed} completed, ${day.pending} pending`}</title>
              {day.completed > 0 && (
                <rect
                  x={x}
                  y={completedY}
                  width={barWidth}
                  height={completedHeight}
                  rx="4"
                  className="progress-chart-completed"
                />
              )}
              {day.pending > 0 && (
                <rect
                  x={x}
                  y={pendingY}
                  width={barWidth}
                  height={pendingHeight}
                  rx="4"
                  className="progress-chart-pending"
                />
              )}
              <text x={center} y={Math.max(top - 3, pendingY - 6)} textAnchor="middle" className="progress-chart-total">{total}</text>
              <text x={center} y={baseline + 22} textAnchor="middle" className="progress-chart-date">{formatDay(day.date)}</text>
            </g>
          );
        })}
      </svg>
      <p className="progress-chart-note">Counts use planner task status on its scheduled date, not the date a task was checked off.</p>
    </div>
  );
}

function getSubjectProgress(assignments, schedule, subjects) {
  const subjectIds = new Set(subjects.map((subject) => subject.id));
  const tasks = [...assignments, ...schedule];
  const progress = subjects.map((subject) => {
    const subjectTasks = tasks.filter((task) => task.subjectId === subject.id);
    const completed = subjectTasks.filter((task) => task.done).length;
    return {
      id: subject.id,
      name: subject.name,
      total: subjectTasks.length,
      completed,
      pending: subjectTasks.length - completed,
      assignments: assignments.filter((task) => task.subjectId === subject.id).length,
      sessions: schedule.filter((task) => task.subjectId === subject.id).length,
    };
  });
  const unassignedTasks = tasks.filter((task) => !subjectIds.has(task.subjectId));
  if (unassignedTasks.length) {
    const completed = unassignedTasks.filter((task) => task.done).length;
    progress.push({
      id: 'unassigned',
      name: 'No subject assigned',
      total: unassignedTasks.length,
      completed,
      pending: unassignedTasks.length - completed,
      assignments: assignments.filter((task) => !subjectIds.has(task.subjectId)).length,
      sessions: schedule.filter((task) => !subjectIds.has(task.subjectId)).length,
    });
  }
  return progress;
}

function SubjectProgress({ assignments, schedule, subjects }) {
  const subjectProgress = getSubjectProgress(assignments, schedule, subjects);
  if (!subjectProgress.length) {
    return (
      <div className="progress-empty-state">
        <Icon name="book" />
        <p>No saved subjects yet. Add a subject to see its assignment and planner progress.</p>
      </div>
    );
  }

  return (
    <div className="progress-subject-list">
      {subjectProgress.map((subject) => {
        const percent = subject.total ? Math.round((subject.completed / subject.total) * 100) : null;
        return (
          <div className="progress-subject-row" key={subject.id}>
            <div className="progress-line">
              <span>{subject.name}</span>
              <strong>{percent === null ? '—' : `${percent}%`}</strong>
            </div>
            {percent === null ? (
              <p className="progress-subject-empty">No assignments or planner tasks for this subject yet.</p>
            ) : (
              <>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`${subject.name} completion`}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={percent}
                >
                  <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>
                <p className="progress-subject-counts">
                  {subject.completed} completed · {subject.pending} pending
                  <span>{subject.assignments} assignments · {subject.sessions} planner tasks</span>
                </p>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ProgressDashboard({ assignments, schedule, subjects, streakStats }) {
  const completedAssignments = assignments.filter((item) => item.done).length;
  const pendingAssignments = assignments.length - completedAssignments;
  const allTasks = [...assignments, ...schedule];
  const completedTasks = allTasks.filter((task) => task.done).length;
  const totalTasks = allTasks.length;
  const pendingTasks = totalTasks - completedTasks;
  const completion = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : null;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Notice how far you’ve come</p>
          <h1>Your progress</h1>
          <p className="page-subtitle">A clear view of your saved assignments and Daily Planner tasks.</p>
        </div>
      </div>
      <div className="progress-grid">
        <section className="panel progress-card">
          <h2>Overall completion</h2>
          <div className="stat-big">{completion === null ? '—' : `${completion}%`}</div>
          {completion === null ? (
            <p className="stat-caption">Add assignments or planner tasks to track your completion.</p>
          ) : (
            <>
              <p className="stat-caption">{completedTasks} completed · {pendingTasks} pending across all tasks</p>
              <div
                className="progress-track progress-overview"
                role="progressbar"
                aria-label="Overall task completion"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={completion}
              >
                <div className="progress-fill" style={{ width: `${completion}%` }} />
              </div>
            </>
          )}
        </section>

        <section className="panel progress-card">
          <h2>Assignments</h2>
          {assignments.length ? (
            <div className="progress-assignment-counts">
              <div><strong>{completedAssignments}</strong><span>Completed</span></div>
              <div><strong>{pendingAssignments}</strong><span>Pending</span></div>
            </div>
          ) : (
            <div className="progress-empty-state">
              <Icon name="clipboard" />
              <p>No saved assignments yet.</p>
            </div>
          )}
          <p className="stat-caption">{assignments.length} saved assignment{assignments.length === 1 ? '' : 's'}</p>
        </section>

        <section className="panel progress-card progress-card-wide">
          <h2>Daily planner task completion</h2>
          <p className="progress-card-caption">Completed and pending tasks by scheduled date, using up to your latest seven dates with planner tasks.</p>
          <DailyPlannerChart schedule={schedule} />
        </section>

        <section className="panel progress-card progress-card-wide">
          <h2>Subject-wise progress</h2>
          <p className="progress-card-caption">Based on saved assignments and planner tasks linked to each subject.</p>
          <SubjectProgress assignments={assignments} schedule={schedule} subjects={subjects} />
        </section>

        <section className="panel progress-card progress-card-wide">
          <h2>Study hours by day</h2>
          <div className="progress-empty-state progress-hours-empty">
            <Icon name="clock" />
            <div>
              <strong>Actual study time is not tracked yet.</strong>
              <p>The Daily Planner stores scheduled start and end times, not hours actually studied, so no study-hour chart is shown.</p>
            </div>
          </div>
        </section>

        <section className="panel progress-card progress-card-wide study-streak-card">
          <div className="study-streak-heading">
            <div>
              <h2>Study Streak</h2>
              <p className="progress-card-caption">Study days are recorded when you complete an assignment or planner task.</p>
            </div>
            <Icon name="flame" size={23} />
          </div>
          <div className="study-streak-stats">
            <div>
              <span>Current streak</span>
              <strong>{streakStats.currentStreak} <small>day{streakStats.currentStreak === 1 ? '' : 's'}</small></strong>
            </div>
            <div>
              <span>Longest streak</span>
              <strong>{streakStats.longestStreak} <small>day{streakStats.longestStreak === 1 ? '' : 's'}</small></strong>
            </div>
          </div>
          <h3 className="study-streak-week-title">Last 7 local days</h3>
          <WeeklyStudyActivity days={streakStats.weeklyActivity} />
          <p className="study-streak-explanation">
            A day counts once when at least one valid assignment or planner task changes from pending to complete.
            We record the local date when you complete it; completing more tasks that day does not add extra streak days.
            Your current streak includes today, or ends yesterday if today is not complete yet. A missed day resets it.
          </p>
        </section>

        <section className="panel progress-card progress-card-wide">
          <h2>Keep your momentum</h2>
          <span className="panel-icon"><Icon name="sparkles" /></span>
          <p className="page-subtitle progress-tip">Small, regular study sessions are a great way to build confidence. Check off your next task when you finish it.</p>
        </section>
      </div>
    </>
  );
}

export default ProgressDashboard;
