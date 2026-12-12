import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './components/Dashboard.jsx';
import AssignmentManager from './components/AssignmentManager.jsx';
import SubjectManager from './components/Subjectmanager.jsx';
import DailyPlanner from './components/DailyPlanner.jsx';
import StudyTaskModal from './components/StudyTaskModal.jsx';
import StudyBuddy from './components/StudyBuddy.jsx';
import AIExplainer from './components/AIExplainer.jsx';
import StudySuggestions from './components/StudySuggestions.jsx';
import NotesGenerator from './components/NotesGenerator.jsx';
import ProgressDashboard from './components/ProgressDashboard.jsx';
import AddItemModal from './components/AddItemModal.jsx';
import Icon from './components/Icon.jsx';
import { isValidDateInput, toDateInputValue } from './utils/dateUtils.js';
import { AuthContext } from './services/auth.js';
import {
  addStudyDay,
  getStudyStreakStats,
  migrateLegacyStudyStreak,
  normalizeStudyDays,
} from './utils/studyStreak.js';

const STORAGE_KEY = 'studymate-ai-dashboard-v1';
const STREAK_STORAGE_KEY = 'studymate-ai-study-streak-v1';
const THEME_STORAGE_KEY = 'studymate-ai-theme-v1';
const LEGACY_MIGRATION_PREFIX = 'studymate-ai-account-storage-migrated-v1:';
const ASSIGNMENT_PRIORITIES = ['Low', 'Medium', 'High'];
const STUDY_TASK_PRIORITIES = ['Low', 'Medium', 'High'];
const PAGE_TITLES = {
  dashboard: 'Dashboard',
  subjects: 'Subjects',
  assignments: 'Assignments',
  planner: 'Daily Planner',
  assistant: 'AI Study Assistant',
  'study-plan': 'Study Plan',
  notes: 'Revision Notes',
  progress: 'Progress',
};

function dateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function readUserStorageValue(key, userId) {
  const scopedKey = `${key}:${userId}`;
  const scopedValue = window.localStorage.getItem(scopedKey);
  if (scopedValue !== null) return scopedValue;

  const migrationKey = `${LEGACY_MIGRATION_PREFIX}${key}`;
  if (window.localStorage.getItem(migrationKey) === 'true') return null;

  const legacyValue = window.localStorage.getItem(key);
  if (legacyValue !== null) window.localStorage.setItem(scopedKey, legacyValue);
  window.localStorage.setItem(migrationKey, 'true');
  return legacyValue;
}

function readStudyStreak(userId) {
  try {
    const saved = readUserStorageValue(STREAK_STORAGE_KEY, userId);
    if (!saved) return { studyDays: [] };

    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.studyDays)) {
      if (parsed.studyDays.some((date) => !isValidDateInput(date))) {
        console.error('Could not load StudyMate study streak: invalid activity dates were ignored.');
      }
      return { studyDays: normalizeStudyDays(parsed.studyDays) };
    }

    const migratedDays = migrateLegacyStudyStreak(parsed);
    if (migratedDays !== null) return { studyDays: migratedDays };

    console.error('Could not load StudyMate study streak: saved streak data is invalid.');
    return { studyDays: [] };
  } catch (error) {
    console.error('Could not load StudyMate study streak from this browser.', error);
    return { studyDays: [] };
  }
}

function readThemePreference(userId) {
  try {
    const savedTheme = readUserStorageValue(THEME_STORAGE_KEY, userId);
    return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark';
  } catch (error) {
    console.error('Could not load StudyMate theme preference from this browser.', error);
    return 'dark';
  }
}

function isValidStudyTask(task) {
  return task
    && typeof task.id === 'string'
    && task.id.trim()
    && typeof task.title === 'string'
    && task.title.trim();
}

function createStarterData() {
  return {
    isSample: true,
    revisionNotes: [],
    subjects: [
      { id: 'subject-physics', name: 'Physics', color: 'violet', instructor: 'Dr. Morgan' },
      { id: 'subject-math', name: 'Mathematics', color: 'blue', instructor: 'Prof. Chen' },
      { id: 'subject-biology', name: 'Biology', color: 'mint', instructor: 'Dr. Patel' },
    ],
    assignments: [
      { id: 'assignment-lab', title: 'Lab report: motion & forces', subjectId: 'subject-physics', description: 'Write up the experiment results and explain the relationship between force and acceleration.', dueDate: dateAfter(1), priority: 'High', done: false },
      { id: 'assignment-calculus', title: 'Problem set 06 — Integrals', subjectId: 'subject-math', description: 'Complete the assigned integration problems and show your work.', dueDate: dateAfter(2), priority: 'Medium', done: false },
      { id: 'assignment-cell', title: 'Cell structure revision notes', subjectId: 'subject-biology', description: 'Review the key organelles and prepare concise revision notes.', dueDate: dateAfter(4), priority: 'Low', done: true },
      { id: 'assignment-quiz', title: 'Prepare for weekly quiz', subjectId: 'subject-physics', description: 'Review this week’s lecture notes and practice problems.', dueDate: dateAfter(6), priority: 'Medium', done: false },
    ],
    schedule: [
      { id: 'study-1', title: 'Review Newton’s laws', subjectId: 'subject-physics', date: dateAfter(0), start: '09:00', end: '10:00', priority: 'Medium', done: true },
      { id: 'study-2', title: 'Calculus practice', subjectId: 'subject-math', date: dateAfter(0), start: '10:30', end: '12:00', priority: 'High', done: false },
      { id: 'study-3', title: 'Read chapter 8', subjectId: 'subject-biology', date: dateAfter(0), start: '13:30', end: '14:30', priority: 'Low', done: false },
      { id: 'study-4', title: 'Work on lab report', subjectId: 'subject-physics', date: dateAfter(0), start: '15:00', end: '16:00', priority: 'Medium', done: false },
    ],
  };
}

function readSavedData(userId) {
  try {
    const saved = readUserStorageValue(STORAGE_KEY, userId);
    if (!saved) return createStarterData();

    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return createStarterData();
    return {
      ...parsed,
      revisionNotes: Array.isArray(parsed.revisionNotes)
        ? parsed.revisionNotes.filter((note) => (
          note
          && typeof note === 'object'
          && typeof note.id === 'string'
          && typeof note.subjectId === 'string'
          && typeof note.subject === 'string'
          && typeof note.topic === 'string'
          && typeof note.content === 'string'
          && typeof note.createdAt === 'string'
        ))
        : [],
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      assignments: Array.isArray(parsed.assignments)
        ? parsed.assignments.map((assignment) => ({
          ...assignment,
          description: assignment.description || '',
          priority: ASSIGNMENT_PRIORITIES.includes(assignment.priority) ? assignment.priority : 'Medium',
          done: Boolean(assignment.done),
        }))
        : [],
      schedule: Array.isArray(parsed.schedule)
        ? parsed.schedule.map((task) => ({
          ...task,
          date: typeof task.date === 'string' ? task.date : toDateInputValue(new Date()),
          priority: STUDY_TASK_PRIORITIES.includes(task.priority) ? task.priority : 'Medium',
          done: Boolean(task.done),
        }))
        : [],
    };
  } catch (error) {
    console.error('Could not load StudyMate data from this browser.', error);
    return createStarterData();
  }
}

function App() {
  const userId = useContext(AuthContext);
  const [data, setData] = useState(() => readSavedData(userId));
  const [studyStreak, setStudyStreak] = useState(() => readStudyStreak(userId));
  const [theme, setTheme] = useState(() => readThemePreference(userId));
  const streakStats = getStudyStreakStats(studyStreak.studyDays);
  const [activePage, setActivePage] = useState('dashboard');
  const [modalType, setModalType] = useState(null);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [editingStudyTask, setEditingStudyTask] = useState(null);
  const [studyTaskDefaultDate, setStudyTaskDefaultDate] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.matchMedia('(max-width: 800px)').matches);
  const [profileOpen, setProfileOpen] = useState(false);
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState('all');
  const [storageErrors, setStorageErrors] = useState({});
  const profileMenuRef = useRef(null);

  function persistLocalValue(key, value, message) {
    try {
      window.localStorage.setItem(key, value);
      setStorageErrors((current) => {
        if (!current[key]) return current;
        const next = { ...current };
        delete next[key];
        return next;
      });
    } catch (error) {
      console.error(message, error);
      setStorageErrors((current) => ({ ...current, [key]: message }));
    }
  }

  useEffect(() => {
    persistLocalValue(
      `${STORAGE_KEY}:${userId}`,
      JSON.stringify(data),
      'StudyMate could not save your dashboard, subjects, assignments, planner tasks, or notes in this browser.',
    );
  }, [data]);

  useEffect(() => {
    persistLocalValue(
      `${STREAK_STORAGE_KEY}:${userId}`,
      JSON.stringify(studyStreak),
      'StudyMate could not save your study streak in this browser.',
    );
  }, [studyStreak]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    persistLocalValue(
      `${THEME_STORAGE_KEY}:${userId}`,
      theme,
      'StudyMate could not save your theme preference in this browser.',
    );
  }, [theme]);

  useEffect(() => {
    if (!profileOpen) return undefined;
    function closeProfileOnOutsideClick(event) {
      if (!profileMenuRef.current?.contains(event.target)) setProfileOpen(false);
    }
    function closeProfileOnEscape(event) {
      if (event.key === 'Escape') setProfileOpen(false);
    }
    document.addEventListener('pointerdown', closeProfileOnOutsideClick);
    document.addEventListener('keydown', closeProfileOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeProfileOnOutsideClick);
      document.removeEventListener('keydown', closeProfileOnEscape);
    };
  }, [profileOpen]);

  useEffect(() => {
    function updateViewport() {
      const mobile = window.matchMedia('(max-width: 800px)').matches;
      setIsMobileViewport(mobile);
      if (mobile) setSidebarCollapsed(false);
    }
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  const subjectById = useMemo(
    () => Object.fromEntries(data.subjects.map((subject) => [subject.id, subject])),
    [data.subjects],
  );
  const pendingAssignments = data.assignments.filter((assignment) => !assignment.done);
  const pendingTasks = pendingAssignments.length + data.schedule.filter((task) => !task.done).length;
  const completedTasks = data.assignments.filter((assignment) => assignment.done).length
    + data.schedule.filter((task) => task.done).length;
  const todaySchedule = data.schedule
    .filter((task) => task.date === toDateInputValue(new Date()))
    .sort((a, b) => a.start.localeCompare(b.start));
  const studyHours = todaySchedule.reduce((total, task) => {
    const [startHour, startMinute] = task.start.split(':').map(Number);
    const [endHour, endMinute] = task.end.split(':').map(Number);
    return total + (endHour * 60 + endMinute - startHour * 60 - startMinute) / 60;
  }, 0);

  function updateData(updater) {
    setData((current) => ({ ...updater(current), isSample: false }));
  }

  function recordStudyActivity() {
    const completedAt = new Date();
    setStudyStreak((current) => ({
      studyDays: addStudyDay(current.studyDays, completedAt),
    }));
  }

  function addSubject(subject) {
    updateData((current) => ({
      ...current,
      subjects: [...current.subjects, { ...subject, id: `subject-${Date.now()}` }],
    }));
    setModalType(null);
  }

  function deleteSubject(subjectId) {
    updateData((current) => ({
      ...current,
      subjects: current.subjects.filter((subject) => subject.id !== subjectId),
      assignments: current.assignments.map((assignment) => (
        assignment.subjectId === subjectId ? { ...assignment, subjectId: '' } : assignment
      )),
      schedule: current.schedule.map((task) => (
        task.subjectId === subjectId ? { ...task, subjectId: '' } : task
      )),
    }));
  }

  function saveAssignment(assignment) {
    updateData((current) => ({
      ...current,
      assignments: assignment.id
        ? current.assignments.map((item) => item.id === assignment.id ? { ...item, ...assignment } : item)
        : [...current.assignments, { ...assignment, id: `assignment-${Date.now()}`, done: false }],
    }));
    setModalType(null);
    setEditingAssignment(null);
  }

  function deleteAssignment(assignmentId) {
    updateData((current) => ({
      ...current,
      assignments: current.assignments.filter((assignment) => assignment.id !== assignmentId),
    }));
  }

  function openAssignmentForm(assignment = null) {
    setEditingAssignment(assignment);
    setModalType('assignment');
  }

  function toggleAssignment(id) {
    const assignment = data.assignments.find((item) => item.id === id);
    if (isValidStudyTask(assignment) && !assignment.done) recordStudyActivity();
    updateData((current) => ({
      ...current,
      assignments: current.assignments.map((item) => item.id === id ? { ...item, done: !item.done } : item),
    }));
  }

  function toggleScheduleTask(id) {
    const task = data.schedule.find((item) => item.id === id);
    if (isValidStudyTask(task) && !task.done) recordStudyActivity();
    updateData((current) => ({
      ...current,
      schedule: current.schedule.map((item) => item.id === id ? { ...item, done: !item.done } : item),
    }));
  }

  function saveStudyTask(task) {
    updateData((current) => ({
      ...current,
      schedule: task.id
        ? current.schedule.map((item) => item.id === task.id ? { ...item, ...task } : item)
        : [...current.schedule, { ...task, id: `study-${Date.now()}`, done: false }],
    }));
    setModalType(null);
    setEditingStudyTask(null);
  }

  function saveRevisionNote(note) {
    const savedNote = {
      ...note,
      id: `revision-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    };
    updateData((current) => ({
      ...current,
      revisionNotes: [...current.revisionNotes, savedNote],
    }));
    return savedNote;
  }

  function addStudyPlanTasks(tasks) {
    const createdAt = Date.now();
    const newTasks = tasks.map((task, index) => ({
      ...task,
      id: `study-${createdAt}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      done: false,
    }));
    updateData((current) => ({
      ...current,
      schedule: [...current.schedule, ...newTasks],
    }));
  }

  function deleteStudyTask(taskId) {
    updateData((current) => ({
      ...current,
      schedule: current.schedule.filter((task) => task.id !== taskId),
    }));
  }

  function openStudyTaskForm(task = null, defaultDate = dateAfter(0)) {
    setEditingStudyTask(task);
    setStudyTaskDefaultDate(defaultDate);
    setModalType('study-task');
  }

  function openPage(page) {
    setActivePage(page);
    setSidebarOpen(false);
    setProfileOpen(false);
  }

  function openAssignments(statusFilter = 'all') {
    setAssignmentStatusFilter(statusFilter);
    openPage('assignments');
  }

  function toggleNavigation() {
    if (isMobileViewport) {
      setSidebarOpen((open) => !open);
      return;
    }
    setSidebarCollapsed((collapsed) => !collapsed);
  }

  function renderPage() {
    const commonProps = { subjects: data.subjects, subjectById };
    switch (activePage) {
      case 'subjects':
        return <SubjectManager {...commonProps} assignments={data.assignments} schedule={data.schedule} onAdd={() => setModalType('subject')} onDelete={deleteSubject} />;
      case 'assignments':
        return (
          <AssignmentManager
            {...commonProps}
            assignments={data.assignments}
            studyStreak={streakStats.currentStreak}
            initialStatusFilter={assignmentStatusFilter}
            onAdd={() => openAssignmentForm()}
            onEdit={openAssignmentForm}
            onDelete={deleteAssignment}
            onToggle={toggleAssignment}
          />
        );
      case 'planner':
        return (
          <DailyPlanner
            {...commonProps}
            schedule={data.schedule}
            onAdd={(date) => openStudyTaskForm(null, date)}
            onEdit={openStudyTaskForm}
            onDelete={deleteStudyTask}
            onToggle={toggleScheduleTask}
          />
        );
      case 'assistant':
        return <AIExplainer assignments={pendingAssignments} subjects={data.subjects} />;
      case 'study-plan':
        return (
          <StudySuggestions
            subjects={data.subjects}
            assignments={data.assignments}
            schedule={data.schedule}
            subjectById={subjectById}
            onAddTasks={addStudyPlanTasks}
          />
        );
      case 'notes':
        return (
          <NotesGenerator
            subjects={data.subjects}
            notes={data.revisionNotes}
            onSaveNote={saveRevisionNote}
          />
        );
      case 'progress':
        return (
          <ProgressDashboard
            assignments={data.assignments}
            schedule={data.schedule}
            subjects={data.subjects}
            streakStats={streakStats}
          />
        );
      default:
        return (
          <Dashboard
            {...commonProps}
            assignments={data.assignments}
            schedule={todaySchedule}
            subjectCount={data.subjects.length}
            pendingCount={pendingTasks}
            pendingAssignmentCount={pendingAssignments.length}
            completedCount={completedTasks}
            studyHours={studyHours}
            isSample={data.isSample}
            onAddSubject={() => setModalType('subject')}
            onAddAssignment={() => openAssignmentForm()}
            onOpenAssistant={() => openPage('assistant')}
            onToggleSchedule={toggleScheduleTask}
            onOpenAssignments={() => openAssignments()}
            onOpenPendingAssignments={() => openAssignments('pending')}
            onOpenCompletedTasks={() => openPage('progress')}
            onOpenSubjects={() => openPage('subjects')}
            onOpenPlanner={() => openPage('planner')}
          />
        );
    }
  }

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}${sidebarOpen ? ' sidebar-open' : ''}`}>
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <Sidebar
        activePage={activePage}
        currentStreak={streakStats.currentStreak}
        onNavigate={(page) => {
          if (page === 'assignments') setAssignmentStatusFilter('all');
          openPage(page);
        }}
        isOpen={sidebarOpen}
      />
      <main className="main-area">
        {Object.values(storageErrors).length > 0 && (
          <div className="explainer-error storage-warning" role="alert">
            {Object.values(storageErrors).join(' ')} Changes may be lost when you refresh or close this browser.
          </div>
        )}
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label={isMobileViewport
              ? sidebarOpen ? 'Close navigation' : 'Open navigation'
              : sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            aria-expanded={isMobileViewport ? sidebarOpen : !sidebarCollapsed}
            aria-controls="main-navigation"
            onClick={toggleNavigation}
          >
            <Icon name="menu" />
          </button>
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" /><strong>{PAGE_TITLES[activePage]}</strong></div>
          <div className="topbar-right">
            {data.isSample && <span className="sample-label">Sample workspace</span>}
            <button
              type="button"
              className="theme-toggle"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-pressed={theme === 'light'}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
            <div className="profile-menu-anchor" ref={profileMenuRef}>
              <button
                type="button"
                className="avatar"
                aria-label="Open student profile menu"
                aria-haspopup="dialog"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((open) => !open)}
              >
                S
              </button>
              {profileOpen && (
                <div className="profile-menu" role="dialog" aria-label="Student profile">
                  <div className="profile-menu-heading">
                    <span className="profile-menu-avatar">S</span>
                    <span><strong>Student</strong><small>My workspace</small></span>
                  </div>
                  <p>Your study data is saved in this browser.</p>
                  <button type="button" className="profile-menu-close" onClick={() => setProfileOpen(false)}>Close menu</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <section className="page-content" key={activePage}>
          {renderPage()}
        </section>
      </main>
      {modalType && (
        modalType === 'study-task' ? (
          <StudyTaskModal
            subjects={data.subjects}
            schedule={data.schedule}
            task={editingStudyTask}
            defaultDate={studyTaskDefaultDate}
            onClose={() => { setModalType(null); setEditingStudyTask(null); }}
            onSave={saveStudyTask}
          />
        ) : (
          <AddItemModal
            type={modalType}
            subjects={data.subjects}
            assignment={editingAssignment}
            onClose={() => { setModalType(null); setEditingAssignment(null); }}
            onAddSubject={addSubject}
            onSaveAssignment={saveAssignment}
          />
        )
      )}
    </div>
  );
}

export default App;
