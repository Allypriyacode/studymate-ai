import { useState } from 'react';
import Icon from './Icon.jsx';
import { formatDueDate } from '../utils/dateUtils.js';
import { explainTopic } from '../services/api.js';

const EXPLANATION_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

function formatExplanation(text) {
  const elements = [];
  let paragraph = [];
  let listItems = [];
  let listType = '';

  function flushParagraph() {
    if (!paragraph.length) return;
    elements.push(<p key={`paragraph-${elements.length}`}>{paragraph.join('\n')}</p>);
    paragraph = [];
  }

  function flushList() {
    if (!listItems.length) return;
    const List = listType === 'ordered' ? 'ol' : 'ul';
    elements.push(
      <List key={`list-${elements.length}`}>
        {listItems.map((item) => <li key={item.key}>{item.text}</li>)}
      </List>,
    );
    listItems = [];
    listType = '';
  }

  text.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim();
    const heading = trimmed.match(/^#{1,3}\s+(.+?)\s*#*$/)
      || trimmed.match(/^\*\*(.+?)\*\*:?\s*$/);
    const orderedItem = trimmed.match(/^\d+[.)]\s+(.+)$/);
    const unorderedItem = trimmed.match(/^[-*]\s+(.+)$/);

    if (!trimmed) {
      flushParagraph();
      flushList();
      return;
    }

    if (heading) {
      flushParagraph();
      flushList();
      elements.push(<h3 key={`heading-${index}`}>{heading[1].replace(/\*\*/g, '')}</h3>);
      return;
    }

    const item = orderedItem || unorderedItem;
    if (item) {
      flushParagraph();
      const nextListType = orderedItem ? 'ordered' : 'unordered';
      if (listType && listType !== nextListType) flushList();
      listType = nextListType;
      listItems.push({ key: index, text: item[1] });
      return;
    }

    flushList();
    paragraph.push(line);
  });

  flushParagraph();
  flushList();
  return elements;
}

function AIExplainer({ assignments, subjects }) {
  const nextAssignment = [...assignments].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const [subjectId, setSubjectId] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [topic, setTopic] = useState('');
  const [explanation, setExplanation] = useState('');
  const [explanationRequest, setExplanationRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) {
      setErrorMessage('Choose one of your saved subjects before requesting an explanation.');
      return;
    }
    const requestedTopic = topic.trim();
    if (!requestedTopic) {
      setErrorMessage('Enter a topic to explain.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setCopyMessage('');
    setExplanation('');
    setExplanationRequest(null);
    try {
      const result = await explainTopic({
        subject: subject.name,
        topic: requestedTopic,
        level,
      });
      setExplanation(result);
      setExplanationRequest({ subject: subject.name, topic: requestedTopic, level });
    } catch (error) {
      setErrorMessage(error.message || 'The explanation could not be generated. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(explanation);
      setCopyMessage('Explanation copied.');
    } catch {
      setCopyMessage('Copying is unavailable in this browser. You can select and copy the text instead.');
    }
  }

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">A helpful study companion</p><h1>AI Topic Explainer</h1><p className="page-subtitle">Get a clear explanation tailored to your subject and learning level.</p></div>
      </div>
      <div className="assistant-layout">
        <section className="panel assistant-card">
          <div className="assistant-hero"><span className="brand-mark"><Icon name="sparkles" size={23} /></span><span><h2>What would you like to understand?</h2><p>Your answer is generated for the topic, subject, and level you choose.</p></span></div>
          <form className="explainer-form" onSubmit={handleSubmit}>
            <div className="explainer-form-grid">
              <div className="form-field">
                <label htmlFor="explainer-subject">Subject</label>
                <select
                  id="explainer-subject"
                  value={subjectId}
                  onChange={(event) => setSubjectId(event.target.value)}
                  required
                  disabled={!subjects.length || isLoading}
                >
                  <option value="">{subjects.length ? 'Choose a subject' : 'Add a subject first'}</option>
                  {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                </select>
                {!subjects.length && <p className="form-hint">Add a subject on the Subjects page to get started.</p>}
              </div>
              <div className="form-field">
                <label htmlFor="explainer-level">Explanation level</label>
                <select
                  id="explainer-level"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  disabled={isLoading}
                >
                  {EXPLANATION_LEVELS.map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="explainer-topic">Topic</label>
              <input
                id="explainer-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. Newton’s laws of motion"
                maxLength={4000}
                required
                disabled={isLoading}
              />
            </div>
            <button type="submit" className="primary-button" disabled={!subjects.length || isLoading}>
              {isLoading ? <><span className="explainer-spinner" aria-hidden="true" />Explaining topic…</> : <><Icon name="sparkles" />Explain Topic</>}
            </button>
          </form>

          {errorMessage && <div className="explainer-error" role="alert">{errorMessage}</div>}

          {(isLoading || explanation) && (
            <section className="explainer-result" aria-live="polite" aria-busy={isLoading} aria-label="Topic explanation">
              {isLoading ? (
                <p className="explainer-loading"><span className="explainer-spinner" aria-hidden="true" />Generating your explanation. This may take a moment…</p>
              ) : (
                <>
                  <div className="explainer-result-header">
                    <span>
                      <h2>Explanation</h2>
                      {explanationRequest && (
                        <p className="explainer-result-meta">
                          {explanationRequest.topic} · {explanationRequest.subject} · {explanationRequest.level}
                        </p>
                      )}
                    </span>
                    <button type="button" className="secondary-button explainer-copy-button" onClick={handleCopy}>
                      <Icon name="clipboard" />Copy explanation
                    </button>
                  </div>
                  <div className="explainer-answer">{formatExplanation(explanation)}</div>
                  {copyMessage && <p className="explainer-copy-message" role="status">{copyMessage}</p>}
                </>
              )}
            </section>
          )}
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
