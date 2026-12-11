import Icon from './Icon.jsx';

function SubjectManager({ subjects, assignments, schedule, onAdd, onDelete }) {
  function handleDelete(subject) {
    const linkedAssignments = assignments.filter((assignment) => assignment.subjectId === subject.id).length;
    const linkedSessions = schedule.filter((task) => task.subjectId === subject.id).length;
    const linkedItems = linkedAssignments + linkedSessions;
    const message = linkedItems
      ? `Delete ${subject.name}? Its ${linkedAssignments} assignment${linkedAssignments === 1 ? '' : 's'} and ${linkedSessions} study session${linkedSessions === 1 ? '' : 's'} will be kept without a subject.`
      : `Delete ${subject.name}?`;

    if (window.confirm(message)) onDelete(subject.id);
  }

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Your classes, all in one place</p><h1>Subjects</h1><p className="page-subtitle">Organize your subjects and see what’s on your plate.</p></div>
        <button className="primary-button" onClick={onAdd}><Icon name="plus" />Add subject</button>
      </div>
      {subjects.length === 0 ? (
        <section className="panel empty-state">No subjects yet. Add a subject to start building your study space.</section>
      ) : (
        <div className="subject-grid">
          {subjects.map((subject) => {
            const count = assignments.filter((item) => item.subjectId === subject.id && !item.done).length;
            return (
              <article className="panel subject-card" key={subject.id}>
                <div className="subject-card-top">
                  <span className={`subject-mark subject-${subject.color || 'violet'}`}><Icon name="book" size={17} /></span>
                  <button className="icon-button subject-delete" aria-label={`Delete ${subject.name}`} title={`Delete ${subject.name}`} onClick={() => handleDelete(subject)}><Icon name="trash" size={16} /></button>
                </div>
                <h3>{subject.name}</h3><p>{subject.instructor || 'Your subject'}</p>
                {subject.code && <span className="subject-code">{subject.code}</span>}
                <div className="subject-stat"><strong>{count}</strong> pending {count === 1 ? 'assignment' : 'assignments'}</div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

export default SubjectManager;
