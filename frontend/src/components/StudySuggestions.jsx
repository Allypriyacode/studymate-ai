import { useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { generateStudyPlan } from '../services/api.js';
import { toDateInputValue } from '../utils/dateUtils.js';

function isDateValue(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) && toDateInputValue(date) === value;
}

function getUpcomingAssignments(assignments) {
  const today = toDateInputValue(new Date());
  return assignments
    .filter((assignment) => !assignment.done && isDateValue(assignment.dueDate) && assignment.dueDate >= today)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate));
}

function splitTopics(value) {
  return value.split(/\r?\n/).map((topic) => topic.trim()).filter(Boolean);
}

function validatePlan(plan, selectedSubjects, topics, dailyHours, durationDays) {
  if (!plan || typeof plan.recommendation !== 'string' || !plan.recommendation.trim()
    || !Array.isArray(plan.days) || plan.days.length !== durationDays) {
    throw new Error('The backend returned a plan with an unexpected structure. Please try again.');
  }

  const selectedSubjectNames = new Set(selectedSubjects.map((subject) => subject.name.toLowerCase()));
  const topicNames = new Set(topics.map((topic) => topic.toLowerCase()));
  const maxMinutes = dailyHours * 60;
  const dayNumbers = new Set();
  for (const day of plan.days) {
    const totalMinutes = day?.revisionMinutes + day?.practiceMinutes + day?.breakMinutes;
    if (!day
      || !Number.isInteger(day.dayNumber)
      || day.dayNumber < 1
      || day.dayNumber > durationDays
      || day.dayNumber !== dayNumbers.size + 1
      || dayNumbers.has(day.dayNumber)
      || typeof day.subject !== 'string'
      || !selectedSubjectNames.has(day.subject.toLowerCase())
      || typeof day.topic !== 'string'
      || !topicNames.has(day.topic.toLowerCase())
      || typeof day.revision !== 'string'
      || !day.revision.trim()
      || !Number.isInteger(day.revisionMinutes)
      || day.revisionMinutes <= 0
      || day.revisionMinutes % 5 !== 0
      || typeof day.practice !== 'string'
      || !day.practice.trim()
      || !Number.isInteger(day.practiceMinutes)
      || day.practiceMinutes <= 0
      || day.practiceMinutes % 5 !== 0
      || !Number.isInteger(day.breakMinutes)
      || day.breakMinutes < 0
      || day.breakMinutes > 60
      || !['Low', 'Medium', 'High'].includes(day.priority)
      || typeof day.reason !== 'string'
      || !day.reason.trim()
      || totalMinutes > maxMinutes) {
      throw new Error('The generated plan did not match your selected topics or daily time limit. Please try again.');
    }
    dayNumbers.add(day.dayNumber);
  }
}

function dateForDay(startDate, dayNumber) {
  const date = new Date(`${startDate}T12:00:00`);
  date.setDate(date.getDate() + dayNumber - 1);
  return toDateInputValue(date);
}

function formatPlanDate(value) {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
}

function toMinuteCount(time) {
  const match = time.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours <= 23 && minutes <= 59 ? hours * 60 + minutes : null;
}

function toTimeValue(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function findPlannerSlot(schedule, date, duration, preferredStart) {
  const dayTasks = schedule
    .filter((task) => task.date === date)
    .map((task) => ({ start: toMinuteCount(task.start), end: toMinuteCount(task.end) }))
    .filter((task) => task.start !== null && task.end !== null && task.end > task.start)
    .sort((first, second) => first.start - second.start);
  const latestEnd = 22 * 60;
  let cursor = preferredStart;

  for (const task of dayTasks) {
    if (task.end <= cursor) continue;
    if (task.start - cursor >= duration) return cursor;
    cursor = Math.max(cursor, task.end);
  }
  return cursor + duration <= latestEnd ? cursor : null;
}

function taskTitle(label, description) {
  const title = `${label}: ${description}`;
  return title.length <= 90 ? title : `${title.slice(0, 87)}...`;
}

function buildPlannerTasks(plan, startDate, subjects, schedule, preferredStart) {
  const tasks = [];
  for (const day of plan.days) {
    const subject = subjects.find((item) => item.name.toLowerCase() === day.subject.toLowerCase());
    if (!subject) {
      throw new Error(`The plan refers to a subject that is no longer available: ${day.subject}.`);
    }

    const date = dateForDay(startDate, day.dayNumber);
    const totalMinutes = day.revisionMinutes + day.practiceMinutes + day.breakMinutes;
    const start = findPlannerSlot(schedule, date, totalMinutes, preferredStart);
    if (start === null) {
      throw new Error(`There is no free planner time on ${formatPlanDate(date)} for the full ${formatMinutes(totalMinutes)} plan. Adjust the existing schedule and try again.`);
    }

    const revisionEnd = start + day.revisionMinutes;
    const practiceStart = revisionEnd + day.breakMinutes;
    tasks.push(
      {
        title: taskTitle('Revision', day.revision),
        subjectId: subject.id,
        date,
        start: toTimeValue(start),
        end: toTimeValue(revisionEnd),
        priority: day.priority,
      },
      {
        title: taskTitle('Practice', day.practice),
        subjectId: subject.id,
        date,
        start: toTimeValue(practiceStart),
        end: toTimeValue(practiceStart + day.practiceMinutes),
        priority: day.priority,
      },
    );
  }
  return tasks;
}

function planAsText(plan, startDate) {
  return [
    'Study Plan',
    plan.recommendation,
    ...plan.days.flatMap((day) => {
      const date = formatPlanDate(dateForDay(startDate, day.dayNumber));
      return [
        '',
        `Day ${day.dayNumber} - ${date}`,
        `Subject: ${day.subject}`,
        `Topic: ${day.topic}`,
        `Priority: ${day.priority}`,
        `Revision (${formatMinutes(day.revisionMinutes)}): ${day.revision}`,
        `Practice (${formatMinutes(day.practiceMinutes)}): ${day.practice}`,
        `Break: ${formatMinutes(day.breakMinutes)}`,
        `Why: ${day.reason}`,
      ];
    }),
  ].join('\n');
}

function StudySuggestions({ subjects, assignments, schedule, subjectById, onAddTasks }) {
  const upcomingAssignments = useMemo(() => getUpcomingAssignments(assignments), [assignments]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);
  const [selectedDeadlineIds, setSelectedDeadlineIds] = useState(
    () => new Set(getUpcomingAssignments(assignments).map((assignment) => assignment.id)),
  );
  const [topicsInput, setTopicsInput] = useState('');
  const [difficultTopicsInput, setDifficultTopicsInput] = useState('');
  const [dailyHoursInput, setDailyHoursInput] = useState('2');
  const [durationDaysInput, setDurationDaysInput] = useState('7');
  const [examDate, setExamDate] = useState('');
  const [plannerStartTime, setPlannerStartTime] = useState('09:00');
  const [plan, setPlan] = useState(null);
  const [planStartDate, setPlanStartDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [hasAddedToPlanner, setHasAddedToPlanner] = useState(false);

  function toggleSubject(subjectId) {
    setSelectedSubjectIds((current) => current.includes(subjectId)
      ? current.filter((id) => id !== subjectId)
      : [...current, subjectId]);
  }

  function toggleDeadline(assignmentId) {
    setSelectedDeadlineIds((current) => {
      const next = new Set(current);
      if (next.has(assignmentId)) next.delete(assignmentId);
      else next.add(assignmentId);
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const selectedSubjects = subjects.filter((subject) => selectedSubjectIds.includes(subject.id));
    const topics = splitTopics(topicsInput);
    const difficultTopics = splitTopics(difficultTopicsInput);
    const dailyHours = Number(dailyHoursInput);
    const durationDays = Number(durationDaysInput);
    const plannerStart = toMinuteCount(plannerStartTime);

    if (!selectedSubjects.length) {
      setErrorMessage('Select at least one subject for your study plan.');
      return;
    }
    if (!topics.length) {
      setErrorMessage('Enter at least one topic to study, with one topic per line.');
      return;
    }
    if (!Number.isFinite(dailyHours) || dailyHours <= 0 || dailyHours > 16) {
      setErrorMessage('Daily study availability must be greater than 0 and no more than 16 hours.');
      return;
    }
    if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 30) {
      setErrorMessage('Choose a plan length from 1 to 30 days.');
      return;
    }
    if (examDate && !isDateValue(examDate)) {
      setErrorMessage('Enter a valid exam date, or leave it blank if it is not known.');
      return;
    }
    if (examDate && examDate < toDateInputValue(new Date())) {
      setErrorMessage('The exam date must be today or later, or leave it blank if it is not known.');
      return;
    }
    if (plannerStart === null || plannerStart >= 22 * 60) {
      setErrorMessage('Choose a Daily Planner start time before 10:00 PM.');
      return;
    }

    const selectedDeadlines = upcomingAssignments.filter((assignment) => selectedDeadlineIds.has(assignment.id));
    const goals = [
      `Selected subjects: ${selectedSubjects.map((subject) => subject.name).join(', ')}`,
      'Topics to study:',
      ...topics.map((topic) => `- ${topic}`),
    ].join('\n');
    const context = [
      `Difficult topics: ${difficultTopics.length ? difficultTopics.join(', ') : 'None specified.'}`,
      `Exam date: ${examDate || 'Not provided. Do not invent one.'}`,
      'Selected upcoming assignment deadlines:',
      ...(selectedDeadlines.length
        ? selectedDeadlines.map((assignment) => {
          const subject = subjects.find((item) => item.id === assignment.subjectId);
          return `- ${assignment.title} | Subject: ${subject?.name || 'Not specified'} | Due date: ${assignment.dueDate}`;
        })
        : ['- None selected. Do not invent deadlines.']),
    ].join('\n');

    setIsLoading(true);
    setErrorMessage('');
    setActionMessage('');
    setPlan(null);
    setHasAddedToPlanner(false);
    try {
      const generatedPlan = await generateStudyPlan({
        goals,
        context,
        availableHoursPerDay: dailyHours,
        durationDays,
      });
      validatePlan(generatedPlan, selectedSubjects, topics, dailyHours, durationDays);
      setPlan(generatedPlan);
      setPlanStartDate(toDateInputValue(new Date()));
    } catch (error) {
      setErrorMessage(error.message || 'The study plan could not be generated. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function copyPlan() {
    try {
      await navigator.clipboard.writeText(planAsText(plan, planStartDate));
      setActionMessage('Study plan copied to clipboard.');
    } catch {
      setActionMessage('Could not access the clipboard. Check your browser permissions and try again.');
    }
  }

  function addPlanToPlanner() {
    try {
      const tasks = buildPlannerTasks(plan, planStartDate, subjects, schedule, toMinuteCount(plannerStartTime));
      onAddTasks(tasks);
      setHasAddedToPlanner(true);
      setActionMessage(`${tasks.length} revision and practice sessions added to the Daily Planner.`);
    } catch (error) {
      setActionMessage(error.message || 'The plan could not be added to the Daily Planner.');
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Plan with purpose</p>
          <h1>AI Study Plan</h1>
          <p className="page-subtitle">Build a realistic day-wise plan around your topics, availability, and real deadlines.</p>
        </div>
      </div>

      <div className="study-plan-layout">
        <form className="panel study-plan-form" onSubmit={handleSubmit}>
          <div className="study-plan-form-heading">
            <span className="panel-icon"><Icon name="target" /></span>
            <div>
              <h2 className="panel-title">Your study goals</h2>
              <p className="panel-caption">Your plan is generated by the StudyMate AI service.</p>
            </div>
          </div>

          <fieldset className="study-plan-fieldset">
            <legend>Subjects</legend>
            {subjects.length ? (
              <div className="study-plan-subjects">
                {subjects.map((subject) => (
                  <label className="study-plan-check" key={subject.id}>
                    <input
                      type="checkbox"
                      checked={selectedSubjectIds.includes(subject.id)}
                      onChange={() => toggleSubject(subject.id)}
                    />
                    <span>{subject.name}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="study-plan-hint">Add a subject in Subjects before creating a plan.</p>
            )}
          </fieldset>

          <label className="study-plan-label" htmlFor="study-plan-topics">Topics to study</label>
          <textarea
            id="study-plan-topics"
            className="study-plan-textarea"
            value={topicsInput}
            onChange={(event) => setTopicsInput(event.target.value)}
            placeholder={'One topic per line, for example:\nNewton’s laws\nLinear equations'}
            rows={4}
            maxLength={4000}
          />

          <div className="study-plan-input-grid">
            <label className="study-plan-label" htmlFor="study-plan-hours">
              Available study hours per day
              <input
                id="study-plan-hours"
                type="number"
                min="0.25"
                max="16"
                step="0.25"
                value={dailyHoursInput}
                onChange={(event) => setDailyHoursInput(event.target.value)}
              />
            </label>
            <label className="study-plan-label" htmlFor="study-plan-days">
              Plan length (days)
              <input
                id="study-plan-days"
                type="number"
                min="1"
                max="30"
                step="1"
                value={durationDaysInput}
                onChange={(event) => setDurationDaysInput(event.target.value)}
              />
            </label>
            <label className="study-plan-label" htmlFor="study-plan-start-time">
              Planner start time
              <input
                id="study-plan-start-time"
                type="time"
                value={plannerStartTime}
                onChange={(event) => setPlannerStartTime(event.target.value)}
              />
            </label>
            <label className="study-plan-label" htmlFor="study-plan-exam-date">
              Exam date <span className="study-plan-optional">(optional)</span>
              <input
                id="study-plan-exam-date"
                type="date"
                value={examDate}
                onChange={(event) => setExamDate(event.target.value)}
              />
            </label>
          </div>

          <label className="study-plan-label" htmlFor="study-plan-difficult-topics">
            Difficult topics <span className="study-plan-optional">(optional; one per line)</span>
          </label>
          <textarea
            id="study-plan-difficult-topics"
            className="study-plan-textarea"
            value={difficultTopicsInput}
            onChange={(event) => setDifficultTopicsInput(event.target.value)}
            placeholder="List topics that need extra attention"
            rows={2}
            maxLength={2000}
          />

          <fieldset className="study-plan-fieldset">
            <legend>Upcoming assignment deadlines</legend>
            {upcomingAssignments.length ? (
              <div className="study-plan-deadlines">
                {upcomingAssignments.map((assignment) => (
                  <label className="study-plan-deadline" key={assignment.id}>
                    <input
                      type="checkbox"
                      checked={selectedDeadlineIds.has(assignment.id)}
                      onChange={() => toggleDeadline(assignment.id)}
                    />
                    <span className="study-plan-deadline-copy">
                      <strong>{assignment.title}</strong>
                      <small>{subjectById[assignment.subjectId]?.name || 'Subject not set'} · Due {formatPlanDate(assignment.dueDate)}</small>
                    </span>
                    <span className={`priority-badge priority-${assignment.priority.toLowerCase()}`}>{assignment.priority}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="study-plan-hint">No saved upcoming assignments with due dates. You can still create a plan without them.</p>
            )}
          </fieldset>

          {errorMessage && <p className="study-plan-error" role="alert">{errorMessage}</p>}
          <button className="primary-button study-plan-submit" type="submit" disabled={isLoading || !subjects.length}>
            {isLoading ? <span className="study-plan-spinner" aria-hidden="true" /> : <Icon name="sparkles" />}
            {isLoading ? 'Building your plan...' : 'Create Study Plan'}
          </button>
        </form>

        {plan ? (
          <section className="study-plan-result panel" aria-live="polite" aria-busy={isLoading}>
            <div className="study-plan-result-header">
              <div>
                <p className="eyebrow">Your personalized schedule</p>
                <h2>Recommended study plan</h2>
              </div>
              <div className="study-plan-actions">
                <button className="secondary-button" type="button" onClick={copyPlan}>
                  <Icon name="clipboard" /> Copy plan
                </button>
                <button className="primary-button" type="button" onClick={addPlanToPlanner} disabled={hasAddedToPlanner}>
                  <Icon name="calendar" /> {hasAddedToPlanner ? 'Added to Planner' : 'Add to Daily Planner'}
                </button>
              </div>
            </div>
            <p className="study-plan-recommendation">{plan.recommendation}</p>
            <p className="study-plan-date-note">Day dates are shown from today; the AI does not invent exam or assignment dates.</p>
            <div className="study-plan-days">
              {plan.days.map((day) => {
                const dayDate = formatPlanDate(dateForDay(planStartDate, day.dayNumber));
                const studyMinutes = day.revisionMinutes + day.practiceMinutes;
                return (
                  <article className="study-plan-day" key={day.dayNumber}>
                    <div className="study-plan-day-header">
                      <div>
                        <span className="study-plan-day-label">Day {day.dayNumber} · {dayDate}</span>
                        <h3>{day.topic}</h3>
                        <p>{day.subject}</p>
                      </div>
                      <span className={`priority-badge priority-${day.priority.toLowerCase()}`}>{day.priority} priority</span>
                    </div>
                    <div className="study-plan-sessions">
                      <div>
                        <strong>Revision · {formatMinutes(day.revisionMinutes)}</strong>
                        <p>{day.revision}</p>
                      </div>
                      <div>
                        <strong>Practice · {formatMinutes(day.practiceMinutes)}</strong>
                        <p>{day.practice}</p>
                      </div>
                      <div className="study-plan-break">
                        <strong>Break · {formatMinutes(day.breakMinutes)}</strong>
                        <p>Scheduled between revision and practice.</p>
                      </div>
                    </div>
                    <div className="study-plan-day-footer">
                      <span>Total including breaks: {formatMinutes(studyMinutes + day.breakMinutes)}</span>
                      <p><strong>Why this day:</strong> {day.reason}</p>
                    </div>
                  </article>
                );
              })}
            </div>
            {actionMessage && <p className="study-plan-action-message" role="status">{actionMessage}</p>}
          </section>
        ) : (
          <aside className="study-plan-empty panel">
            <span className="study-plan-empty-icon"><Icon name="calendar" size={23} /></span>
            <h2>Your plan will appear here</h2>
            <p>Choose your subjects, topics, and available time. StudyMate will build a real plan and check each day against your time limit.</p>
            {isLoading && <p className="study-plan-loading" role="status">Waiting for the AI study planner...</p>}
          </aside>
        )}
      </div>
    </>
  );
}

export default StudySuggestions;