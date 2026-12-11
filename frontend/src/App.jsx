import { useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './components/Dashboard.jsx';
import AssignmentManager from './components/AssignmentManager.jsx';
import SubjectManager from './components/Subjectmanager.jsx';
import DailyPlanner from './components/DailyPlanner.jsx';
import StudyBuddy from './components/StudyBuddy.jsx';
import AIExplainer from './components/AIExplainer.jsx';
import ProgressDashboard from './components/ProgressDashboard.jsx';
import AddItemModal from './components/AddItemModal.jsx';
import Icon from './components/Icon.jsx';
import { toDateInputValue } from './utils/dateUtils.js';

const STORAGE_KEY = 'studymate-ai-dashboard-v1';
const STREAK_STORAGE_KEY = 'studymate-ai-study-streak-v1';
const ASSIGNMENT_PRIORITIES = ['Low', 'Medium', 'High'];
const PAGE_TITLES = {
  dashboard: 'Dashboard',
  subjects: 'Subjects',
  assignments: 'Assignments',
  planner: 'Daily Planner',
  assistant: 'AI Study Assistant',
  progress: 'Progress',
};

function dateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function readStudyStreak() {
  try {
    const saved = window.localStorage.getItem(STREAK_STORAGE_KEY);
    if (!saved) return { count: 0, lastActiveDate: '' };

    const parsed = JSON.parse(saved);
    const validDate = typeof parsed?.lastActiveDate === 'string'
      && (parsed.lastActiveDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastActiveDate));
    if (Number.isSafeInteger(parsed?.count) && parsed.count >= 0 && validDate) {
      return { count: parsed.count, lastActiveDate: parsed.lastActiveDate };
    }

    console.error('Could not load StudyMate study streak: saved streak data is invalid.');
    return { count: 0, lastActiveDate: '' };
  } catch (error) {
    console.error('Could not load StudyMate study streak from this browser.', error);
    return { count: 0, lastActiveDate: '' };
  }
}

function getCurrentStudyStreak(studyStreak) {
  const today = toDateInputValue(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayValue = toDateInputValue(yesterday);
  return studyStreak.lastActiveDate === today || studyStreak.lastActiveDate === yesterdayValue
    ? studyStreak.count
    : 0;
}

function createStarterData() {
  return {
    isSample: true,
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
      { id: 'study-1', title: 'Review Newton’s laws', subjectId: 'subject-physics', start: '09:00', end: '10:00', done: true },
      { id: 'study-2', title: 'Calculus practice', subjectId: 'subject-math', start: '10:30', end: '12:00', done: false },
      { id: 'study-3', title: 'Read chapter 8', subjectId: 'subject-biology', start: '13:30', end: '14:30', done: false },
      { id: 'study-4', title: 'Work on lab report', subjectId: 'subject-physics', start: '15:00', end: '16:00', done: false },
    ],
  };
}

function readSavedData() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return createStarterData();

    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return createStarterData();
    return {
      ...parsed,
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      assignments: Array.isArray(parsed.assignments)
        ? parsed.assignments.map((assignment) => ({
          ...assignment,
          description: assignment.description || '',
          priority: ASSIGNMENT_PRIORITIES.includes(assignment.priority) ? assignment.priority : 'Medium',
          done: Boolean(assignment.done),
        }))
        : [],
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
    };
  } catch (error) {
    console.error('Could not load StudyMate data from this browser.', error);
    return createStarterData();
  }
}

function App() {
  const [data, setData] = useState(readSavedData);
  const [studyStreak, setStudyStreak] = useState(readStudyStreak);
  const [activePage, setActivePage] = useState('dashboard');
  const [modalType, setModalType] = useState(null);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.matchMedia('(max-width: 800px)').matches);
  const [profileOpen, setProfileOpen] = useState(false);
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState('all');
  const profileMenuRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Could not save StudyMate data in this browser.', error);
    }
  }, [data]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(studyStreak));
    } catch (error) {
      console.error('Could not save StudyMate study streak in this browser.', error);
    }
  }, [studyStreak]);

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
  const studyHours = data.schedule.reduce((total, task) => {
    const [startHour, startMinute] = task.start.split(':').map(Number);
    const [endHour, endMinute] = task.end.split(':').map(Number);
    return total + (endHour * 60 + endMinute - startHour * 60 - startMinute) / 60;
  }, 0);

  function updateData(updater) {
    setData((current) => ({ ...updater(current), isSample: false }));
  }

  function recordStudyActivity() {
    const today = toDateInputValue(new Date());
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayValue = toDateInputValue(yesterday);

    setStudyStreak((current) => {
      if (current.lastActiveDate === today) return current;
      return {
        count: current.lastActiveDate === yesterdayValue ? current.count + 1 : 1,
        lastActiveDate: today,
      };
    });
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
    if (assignment && !assignment.done) recordStudyActivity();
    updateData((current) => ({
      ...current,
      assignments: current.assignments.map((item) => item.id === id ? { ...item, done: !item.done } : item),
    }));
  }

  function toggleScheduleTask(id) {
    const task = data.schedule.find((item) => item.id === id);
    if (task && !task.done) recordStudyActivity();
    updateData((current) => ({
      ...current,
      schedule: current.schedule.map((item) => item.id === id ? { ...item, done: !item.done } : item),
    }));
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
            studyStreak={getCurrentStudyStreak(studyStreak)}
            initialStatusFilter={assignmentStatusFilter}
            onAdd={() => openAssignmentForm()}
            onEdit={openAssignmentForm}
            onDelete={deleteAssignment}
            onToggle={toggleAssignment}
          />
        );
      case 'planner':
        return <DailyPlanner {...commonProps} schedule={data.schedule} onToggle={toggleScheduleTask} />;
      case 'assistant':
        return <AIExplainer assignments={pendingAssignments} subjects={data.subjects} />;
      case 'progress':
        return <ProgressDashboard assignments={data.assignments} schedule={data.schedule} subjects={data.subjects} />;
      default:
        return (
          <Dashboard
            {...commonProps}
            assignments={data.assignments}
            schedule={data.schedule}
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
            onOpenCompletedTasks={() => openAssignments('completed')}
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
        onNavigate={(page) => {
          if (page === 'assignments') setAssignmentStatusFilter('all');
          openPage(page);
        }}
        isOpen={sidebarOpen}
      />
      <main className="main-area">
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
        <AddItemModal
          type={modalType}
          subjects={data.subjects}
          assignment={editingAssignment}
          onClose={() => { setModalType(null); setEditingAssignment(null); }}
          onAddSubject={addSubject}
          onSaveAssignment={saveAssignment}
        />
      )}
    </div>
  );
}

export default App;
