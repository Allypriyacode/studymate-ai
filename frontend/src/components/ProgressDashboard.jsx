import Icon from './Icon.jsx';

function ProgressDashboard({ assignments, schedule, subjects }) {
  const completedAssignments = assignments.filter((item) => item.done).length;
  const completedSessions = schedule.filter((item) => item.done).length;
  const totalTasks = assignments.length + schedule.length;
  const completedTotal = completedAssignments + completedSessions;
  const completion = totalTasks ? Math.round(completedTotal / totalTasks * 100) : 0;
  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Notice how far you’ve come</p><h1>Your progress</h1><p className="page-subtitle">A simple look at the work you’ve completed in your workspace.</p></div>
      </div>
      <div className="progress-grid">
        <section className="panel progress-card"><h2>Task completion</h2><div className="stat-big">{completion}%</div><div className="stat-caption">{completedTotal} of {totalTasks} assignments and study sessions completed</div><div className="progress-track progress-overview"><div className="progress-fill" style={{ width: `${completion}%` }} /></div></section>
        <section className="panel progress-card"><h2>Workspace overview</h2><div className="stat-big">{subjects.length}</div><div className="stat-caption">subjects in your study space</div><div className="progress-line"><span>Completed assignments</span><strong>{completedAssignments}/{assignments.length}</strong></div><div className="progress-line"><span>Completed study sessions</span><strong>{completedSessions}/{schedule.length}</strong></div></section>
        <section className="panel progress-card">
          <h2>Progress by subject</h2>
          {subjects.length === 0 ? <div className="empty-state">Add subjects to see your progress here.</div> : subjects.map((subject) => {
            const subjectTasks = [...assignments.filter((item) => item.subjectId === subject.id), ...schedule.filter((item) => item.subjectId === subject.id)];
            const done = subjectTasks.filter((item) => item.done).length;
            const percent = subjectTasks.length ? Math.round(done / subjectTasks.length * 100) : 0;
            return <div key={subject.id}><div className="progress-line"><span>{subject.name}</span><strong>{percent}%</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${percent}%` }} /></div></div>;
          })}
        </section>
        <section className="panel progress-card"><h2>Keep your momentum</h2><span className="panel-icon"><Icon name="sparkles" /></span><p className="page-subtitle progress-tip">Small, regular study sessions are a great way to build confidence. Check off your next task when you finish it.</p></section>
      </div>
    </>
  );
}

export default ProgressDashboard;
