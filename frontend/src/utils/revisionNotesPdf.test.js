import assert from 'node:assert/strict';
import test from 'node:test';
import { createRevisionNotesPdf } from './revisionNotesPdf.js';

const note = {
  subject: 'Biology',
  topic: 'Cell structure',
  content: [
    '## Topic title',
    'Cell structure',
    '## Short summary',
    'The cell is the basic unit described in the source notes.',
    '## Important definitions',
    'Organelle: a specialized structure described in the source.',
    '## Key concepts',
    '- Cells contain structures with different roles.',
    '## Important formulas',
    'No formulas present in the source material.',
    '## Exam-focused revision points',
    'Review the differences stated in the notes.',
    '## Five revision questions',
    '1. Which cell structures are described?',
  ].join('\n'),
};

test('PDF contains the saved note metadata, section headings, and generated text', () => {
  const pdf = createRevisionNotesPdf(note);
  const output = pdf.output();

  assert.ok(output.startsWith('%PDF-'));
  for (const text of [
    'StudyMate AI',
    'Biology',
    'Cell structure',
    'Short summary',
    'The cell is the basic unit described in the source notes.',
    'Important definitions',
    'Organelle: a specialized structure described in the source.',
    'Key concepts',
    'Important formulas',
    'Exam-focused revision points',
    'Five revision questions',
    'Which cell structures are described?',
  ]) {
    assert.ok(output.includes(text), `Expected PDF to contain: ${text}`);
  }
});

test('PDF paginates long generated notes without dropping the ending', () => {
  const longNote = {
    ...note,
    content: `## Short summary\n${'This is real generated revision content. '.repeat(450)}\n## Five revision questions\nFinal question from the generated notes.`,
  };
  const pdf = createRevisionNotesPdf(longNote);

  assert.ok(pdf.getNumberOfPages() > 1);
  assert.ok(pdf.output().includes('Final question from the generated notes.'));
});

test('PDF generation rejects notes without generated content', () => {
  assert.throws(
    () => createRevisionNotesPdf({ ...note, content: '   ' }),
    /incomplete and cannot be downloaded/,
  );
});
