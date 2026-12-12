import Icon from './Icon.jsx';

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'subjects', label: 'Subjects', icon: 'book' },
  { id: 'assignments', label: 'Assignments', icon: 'clipboard' },
  { id: 'planner', label: 'Daily Planner', icon: 'calendar' },
  { id: 'assistant', label: 'AI Study Assistant', icon: 'sparkles' },
  { id: 'study-plan', label: 'Study Plan', icon: 'target' },
  { id: 'notes', label: 'Revision Notes', icon: 'clipboard' },
  { id: 'progress', label: 'Progress', icon: 'chart' },
];

function Sidebar({ activePage, onNavigate, isOpen, currentStreak = 0 }) {
  return (
    <aside className={`sidebar${isOpen ? ' open' : ''}`}>
      <div className="brand">
        <span className="brand-mark"><Icon name="brain" size={21} /></span>
        <span><span className="brand-name">StudyMate AI</span><span className="brand-caption">Your study space</span></span>
      </div>
      <p className="nav-label">Menu</p>
      <nav id="main-navigation" className="nav-list" aria-label="Main navigation">
        {navigation.map((item) => (
          <button key={item.id} className={`nav-item${activePage === item.id ? ' active' : ''}`} onClick={() => onNavigate(item.id)} aria-label={item.label} title={item.label} aria-current={activePage === item.id ? 'page' : undefined}>
            <Icon name={item.icon} /><span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <div className="sidebar-tip-top">
            <span className="tip-icon"><Icon name="sparkles" size={15} /></span>
            <span className="sidebar-streak" aria-label={`${currentStreak} day current study streak`}>
              <Icon name="flame" size={14} />{currentStreak} day{currentStreak === 1 ? '' : 's'}
            </span>
          </div>
          <div className="study-tip-illustration" aria-hidden="true">
            <svg viewBox="0 0 180 104" fill="none">
              <ellipse cx="92" cy="88" rx="60" ry="9" fill="#312E81" fillOpacity=".13" />
              <path d="M32 44c16-9 33-9 51 0v34c-18-9-35-9-51 0V44Z" fill="url(#studybook-left)" />
              <path d="M83 44c18-9 35-9 51 0v34c-16-9-33-9-51 0V44Z" fill="url(#studybook-right)" />
              <path d="M83 44v34" stroke="#C4B5FD" strokeWidth="2" />
              <path d="M43 54c11-4 22-4 32 0M43 62c11-4 22-4 32 0" stroke="#fff" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
              <path d="M94 54c10-4 21-4 31 0M94 62c10-4 21-4 31 0" stroke="#fff" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
              <rect x="101" y="12" width="29" height="43" rx="5" transform="rotate(12 101 12)" fill="#fff" />
              <rect x="106" y="17" width="18" height="3" rx="1.5" transform="rotate(12 106 17)" fill="#F9A8D4" />
              <path d="m137 24 6 2-2 7-6-2 2-7Z" fill="#FBBF24" />
              <path d="m34 25 3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1 3-6Z" fill="#FDE68A" />
              <defs>
                <linearGradient id="studybook-left" x1="33" y1="39" x2="75" y2="84" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#C4B5FD" /><stop offset="1" stopColor="#818CF8" />
                </linearGradient>
                <linearGradient id="studybook-right" x1="83" y1="40" x2="135" y2="82" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#A5B4FC" /><stop offset="1" stopColor="#6366F1" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <strong>Small steps add up</strong>
          <p>A little focused study each day goes a long way. Keep your momentum going.</p>
        </div>
        <div className="sidebar-footer">
          <span className="user-avatar">S</span>
          <span><span className="user-name">Student</span><span className="user-role">My workspace</span></span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
