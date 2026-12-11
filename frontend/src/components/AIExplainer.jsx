import Icon from './Icon.jsx';
import { formatDueDate } from '../utils/dateUtils.js';

function AIExplainer({ assignments, subjects }) {
  const nextAssignment = [...assignments].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">A helpful study companion</p><h1>AI study assistant</h1><p className="page-subtitle">A place for study explanations, revision plans, and helpful ideas.</p></div>
      </div>
      <div className="assistant-layout">
        <section className="panel assistant-card">
          <div className="assistant-hero"><span className="brand-mark"><Icon name="sparkles" size={23} /></span><span><h2>Your study assistant</h2><p>Connect an AI provider to start a study chat.</p></span></div>
          <div className="info-banner"><span className="panel-icon"><Icon name="brain" /></span><span><strong>AI chat isn’t connected yet</strong><p>This project’s backend does not currently have an AI service configured, so it would be misleading to show generated answers. The assistant screen is ready for an API connection.</p></span></div>
          <div className="suggestion-list">
            <div className="suggestion-card"><strong>What this can become</strong><p>Ask for a topic explanation, turn notes into revision prompts, or build a study plan around upcoming deadlines once an AI provider is connected.</p></div>
            <div className="suggestion-card"><strong>Your study context</strong><p>{subjects.length} subject{subjects.length === 1 ? '' : 's'} and {assignments.length} pending assignment{assignments.length === 1 ? '' : 's'} are saved in your workspace.</p></div>
          </div>
        </section>
        <aside className="panel assistant-card">
          <div className="panel-title-wrap"><span className="panel-icon"><Icon name="target" /></span><span><h2 className="panel-title">Start with what’s next</h2><p className="panel-caption">Your nearest pending deadline</p></span></div>
          {nextAssignment ? <div className="suggestion-list"><div className="suggestion-card"><strong>{nextAssignment.title}</strong><p>Due {formatDueDate(nextAssignment.dueDate)}. A useful first step is to spend 10 minutes outlining what you already know.</p></div></div> : <div className="empty-state">You have no pending assignments right now.</div>}
        </aside>
      </div>
    </>
  );
}

export default AIExplainer;
