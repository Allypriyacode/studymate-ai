import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

const STUDY_TIPS = [
  'Turn the next quest into a tiny first step. Five focused minutes is a strong start.',
  'Try a 25-minute focus sprint, then give yourself a short stretch break.',
  'Put your notes in reach and silence one distraction before you begin.',
];

function BarnabyMascot({ mood }) {
  return (
    <svg className="barnaby-mascot" viewBox="0 0 96 96" aria-hidden="true">
      <ellipse cx="48" cy="87" rx="28" ry="5" fill="rgba(2, 8, 18, .32)" />
      <circle cx="23" cy="28" r="15" fill="#9b5b36" />
      <circle cx="73" cy="28" r="15" fill="#9b5b36" />
      <circle cx="23" cy="28" r="8" fill="#f3b58a" />
      <circle cx="73" cy="28" r="8" fill="#f3b58a" />
      <path d="M18 45c0-19 13-31 30-31s30 12 30 31v15c0 18-12 26-30 26S18 78 18 60z" fill="#c47a4b" stroke="#e9a36e" strokeWidth="2" />
      <path d="M29 56c0-8 7-14 19-14s19 6 19 14c0 12-8 18-19 18S29 68 29 56z" fill="#f5d6b7" />
      {mood === 'celebrate' ? (
        <g fill="none" stroke="#3b241b" strokeLinecap="round" strokeWidth="3">
          <path d="M32 39c2-3 5-3 7 0M57 39c2-3 5-3 7 0" />
        </g>
      ) : (
        <g fill="#30201b">
          <ellipse cx="36" cy="40" rx={mood === 'panic' ? 4 : 3} ry={mood === 'panic' ? 5 : 3.5} />
          <ellipse cx="60" cy="40" rx={mood === 'panic' ? 4 : 3} ry={mood === 'panic' ? 5 : 3.5} />
        </g>
      )}
      <ellipse cx="48" cy="53" rx="6" ry="4.5" fill="#4a2c25" />
      {mood === 'panic' ? (
        <>
          <ellipse cx="48" cy="64" rx="4" ry="6" fill="#6d332e" />
          <path d="M68 32c5 4 5 10 1 14" fill="none" stroke="#8be9f5" strokeLinecap="round" strokeWidth="3" />
          <path d="M71 45l3 5 3-5" fill="#8be9f5" />
        </>
      ) : (
        <path d="M42 63c3 5 9 5 12 0" fill="none" stroke="#70402f" strokeLinecap="round" strokeWidth="2.5" />
      )}
      <ellipse cx="31" cy="55" rx="4" ry="2.5" fill="#e99583" opacity=".7" />
      <ellipse cx="65" cy="55" rx="4" ry="2.5" fill="#e99583" opacity=".7" />
      <path d="M31 83c2-8 8-12 17-12s15 4 17 12" fill="#7c4c36" />
      <path d="M37 78l11 8 11-8" fill="none" stroke="#e8aa73" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function StudyBuddy({ pendingCount, overdueCount, completedCount, streakCount }) {
  const [celebrating, setCelebrating] = useState(false);
  const [tipIndex, setTipIndex] = useState(-1);
  const previousCompleted = useRef(completedCount);
  const celebrationTimer = useRef(null);
  const totalAssignments = pendingCount + completedCount;
  const progress = totalAssignments ? Math.round(completedCount / totalAssignments * 100) : 0;

  useEffect(() => {
    const completedBefore = previousCompleted.current;
    previousCompleted.current = completedCount;

    if (celebrationTimer.current) {
      window.clearTimeout(celebrationTimer.current);
      celebrationTimer.current = null;
    }

    if (completedCount > completedBefore) {
      setCelebrating(true);
      celebrationTimer.current = window.setTimeout(() => {
        setCelebrating(false);
        celebrationTimer.current = null;
      }, 1900);
    } else if (completedCount < completedBefore) {
      setCelebrating(false);
    }
  }, [completedCount]);

  useEffect(() => () => {
    if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
  }, []);

  const mood = overdueCount > 0 ? 'panic' : celebrating ? 'celebrate' : pendingCount > 0 ? 'encourage' : 'complete';
  const message = overdueCount > 0
    ? `Oh crumbs! ${overdueCount} quest${overdueCount === 1 ? ' is' : 's are'} overdue. Let's tackle the smallest one first.`
    : celebrating
      ? 'Honey jars earned! You finished a quest. I knew you could do it!'
      : pendingCount > 0
        ? `${pendingCount} quest${pendingCount === 1 ? '' : 's'} to go. One small step at a time!`
        : totalAssignments > 0
          ? 'Quest board cleared! You have earned a honey break.'
          : 'Ready for your first quest? I will cheer you on!';

  function askForTip() {
    setTipIndex((current) => (current + 1) % STUDY_TIPS.length);
  }

  return (
    <aside className={`study-buddy mood-${mood}`} aria-label="Barnaby the Study Bear study buddy">
      <div className="buddy-character">
        <button type="button" className="barnaby-button" onClick={askForTip} aria-label="Ask Barnaby for a study tip">
          <BarnabyMascot mood={mood} />
        </button>
        {celebrating && (
          <div className="buddy-celebration" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => <i key={index} />)}
            <span className="honey-jar honey-jar-one">🍯</span>
            <span className="honey-jar honey-jar-two">🍯</span>
          </div>
        )}
      </div>
      <div className="buddy-content">
        <div className="buddy-title-row">
          <span className="buddy-name"><small>AI study buddy</small><strong>Barnaby the Study Bear</strong></span>
          <span className="streak-badge"><Icon name="flame" size={13} />{streakCount} day{streakCount === 1 ? '' : 's'}</span>
        </div>
        <div className="buddy-speech" aria-live="polite">
          <span className="buddy-mood-label">{mood === 'panic' ? 'ALERT' : mood === 'celebrate' ? 'QUEST COMPLETE' : 'BARNABY SAYS'}</span>
          <p>{message}</p>
        </div>
        <div className="buddy-tip-row">
          <button type="button" className="buddy-tip-button" onClick={askForTip}>
            <Icon name="sparkles" size={13} />{tipIndex < 0 ? 'Ask for a tip' : 'Another tip'}
          </button>
          {tipIndex >= 0 && <span className="buddy-tip" role="status">{STUDY_TIPS[tipIndex]}</span>}
        </div>
      </div>
      <div className="buddy-progress">
        <div className="buddy-progress-label"><span>Quest progress</span><strong>{progress}%</strong></div>
        <div className="buddy-progress-track" role="progressbar" aria-label="Assignment completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
    </aside>
  );
}

export default StudyBuddy;
