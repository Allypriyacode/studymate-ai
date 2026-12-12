import { useState } from 'react';
import Icon from './Icon.jsx';
import { generateNotes } from '../services/api.js';

function formatNotes(text) {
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

function formatNoteDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
}

function NotesGenerator({ subjects, notes, onSaveNote }) {
  const [subjectId, setSubjectId] = useState('');
  const [topic, setTopic] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [activeNoteId, setActiveNoteId] = useState(() => notes[notes.length - 1]?.id ?? '');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [downloadMessage, setDownloadMessage] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const activeNote = isLoading ? null : notes.find((note) => note.id === activeNoteId);

  async function handleSubmit(event) {
    event.preventDefault();
    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) {
      setErrorMessage('Choose one of your saved subjects before generating revision notes.');
      return;
    }

    const requestedTopic = topic.trim();
    if (!requestedTopic) {
      setErrorMessage('Enter the topic for these revision notes.');
      return;
    }

    const material = sourceText.trim();
    if (!material) {
      setErrorMessage('Paste your class notes or source material first.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setCopyMessage('');
    setDownloadMessage('');
    try {
      const content = await generateNotes({
        text: material,
        subject: subject.name,
        topic: requestedTopic,
      });
      const savedNote = onSaveNote({
        subjectId: subject.id,
        subject: subject.name,
        topic: requestedTopic,
        content,
      });
      setActiveNoteId(savedNote.id);
    } catch (error) {
      setErrorMessage(error.message || 'Revision notes could not be generated. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeNote.content);
      setCopyMessage('Revision notes copied.');
    } catch {
      setCopyMessage('Copying is unavailable in this browser. You can select and copy the notes instead.');
    }
  }

  async function handleDownload() {
    setDownloadMessage('');
    setIsDownloading(true);
    try {
      const { downloadRevisionNotesPdf } = await import('../utils/revisionNotesPdf.js');
      await downloadRevisionNotesPdf(activeNote);
      setDownloadMessage('PDF downloaded.');
    } catch (error) {
      console.error('Could not download revision notes as a PDF.', error);
      setDownloadMessage(error instanceof Error
        ? `PDF download failed: ${error.message}`
        : 'PDF download failed. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  }

  function selectNote(noteId) {
    setActiveNoteId(noteId);
    setCopyMessage('');
    setDownloadMessage('');
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Turn class material into a study guide</p>
          <h1>AI Revision Notes Generator</h1>
          <p className="page-subtitle">Create faithful revision notes from the material you provide.</p>
        </div>
      </div>
      <div className="notes-layout">
        <section className="panel assistant-card notes-generator-card">
          <div className="assistant-hero">
            <span className="brand-mark"><Icon name="clipboard" size={23} /></span>
            <span>
              <h2>Start with your class notes</h2>
              <p>Generated notes stay grounded in your source material and are saved in this browser.</p>
            </span>
          </div>
          <form className="notes-form" onSubmit={handleSubmit}>
            <div className="notes-form-grid">
              <div className="form-field">
                <label htmlFor="revision-subject">Subject</label>
                <select
                  id="revision-subject"
                  value={subjectId}
                  onChange={(event) => setSubjectId(event.target.value)}
                  required
                  disabled={!subjects.length || isLoading}
                >
                  <option value="">{subjects.length ? 'Choose a subject' : 'Add a subject first'}</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>{subject.name}</option>
                  ))}
                </select>
                {!subjects.length && <p className="form-hint">Add a subject on the Subjects page to get started.</p>}
              </div>
              <div className="form-field">
                <label htmlFor="revision-topic">Topic</label>
                <input
                  id="revision-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="e.g. Cell structure"
                  maxLength={200}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="revision-source">Class notes or source material</label>
              <textarea
                id="revision-source"
                value={sourceText}
                onChange={(event) => setSourceText(event.target.value)}
                placeholder="Paste your class notes here. The generator will only use information in this material."
                maxLength={12000}
                rows={10}
                required
                disabled={isLoading}
              />
              <p className="form-hint">{sourceText.length.toLocaleString()} / 12,000 characters</p>
            </div>
            <button type="submit" className="primary-button" disabled={!subjects.length || isLoading}>
              {isLoading
                ? <><span className="explainer-spinner" aria-hidden="true" />Generating notes…</>
                : <><Icon name="sparkles" />Generate Revision Notes</>}
            </button>
          </form>

          {errorMessage && <div className="explainer-error" role="alert">{errorMessage}</div>}

          {isLoading && (
            <section className="notes-result" aria-live="polite" aria-busy="true">
              <p className="explainer-loading"><span className="explainer-spinner" aria-hidden="true" />Creating source-grounded revision notes…</p>
            </section>
          )}

          {activeNote && (
            <section className="notes-result" aria-live="polite" aria-label="Generated revision notes">
              <div className="notes-result-header">
                <span>
                  <h2>{activeNote.topic}</h2>
                  <p>{activeNote.subject}{formatNoteDate(activeNote.createdAt) ? ` · Saved ${formatNoteDate(activeNote.createdAt)}` : ''}</p>
                </span>
                <div className="notes-result-actions">
                  <button type="button" className="secondary-button explainer-copy-button" onClick={handleCopy}>
                    <Icon name="clipboard" />Copy notes
                  </button>
                  <button type="button" className="secondary-button explainer-copy-button" onClick={handleDownload} disabled={isDownloading}>
                    <Icon name="download" />{isDownloading ? 'Preparing PDF…' : 'Download PDF'}
                  </button>
                </div>
              </div>
              <div className="notes-answer">{formatNotes(activeNote.content)}</div>
              {copyMessage && <p className="explainer-copy-message" role="status">{copyMessage}</p>}
              {downloadMessage && (
                <p className={downloadMessage.startsWith('PDF download failed') ? 'explainer-error' : 'explainer-copy-message'} role={downloadMessage.startsWith('PDF download failed') ? 'alert' : 'status'}>
                  {downloadMessage}
                </p>
              )}
            </section>
          )}
        </section>

        <aside className="panel assistant-card notes-saved-card">
          <div className="panel-title-wrap">
            <span className="panel-icon"><Icon name="book" /></span>
            <span>
              <h2 className="panel-title">Saved revision notes</h2>
              <p className="panel-caption">{notes.length} saved {notes.length === 1 ? 'set' : 'sets'}</p>
            </span>
          </div>
          {notes.length ? (
            <div className="notes-list">
              {notes.slice().reverse().map((note) => (
                <button
                  key={note.id}
                  type="button"
                  className={`notes-list-item${note.id === activeNoteId ? ' active' : ''}`}
                  aria-pressed={note.id === activeNoteId}
                  onClick={() => selectNote(note.id)}
                >
                  <strong>{note.topic}</strong>
                  <span>{note.subject}</span>
                  {formatNoteDate(note.createdAt) && <time dateTime={note.createdAt}>{formatNoteDate(note.createdAt)}</time>}
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state">Your generated revision notes will be saved here so you can revisit them.</div>
          )}
        </aside>
      </div>
    </>
  );
}

export default NotesGenerator;