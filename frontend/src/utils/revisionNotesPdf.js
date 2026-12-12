import { jsPDF } from 'jspdf';

const PAGE_MARGIN = 18;
const FOOTER_MARGIN = 12;
const BODY_LINE_HEIGHT = 5;

function stripMarkdown(text) {
  return text.replace(/\*\*/g, '').replace(/`/g, '').trim();
}

function getHeading(line) {
  const markdownHeading = line.match(/^#{1,3}\s+(.+?)\s*#*$/);
  if (markdownHeading) return stripMarkdown(markdownHeading[1]);

  const boldHeading = line.match(/^\*\*(.+?)\*\*:?\s*$/);
  return boldHeading ? stripMarkdown(boldHeading[1]) : null;
}

function safeFilename(topic) {
  const slug = topic
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase();
  return `studymate-ai-revision-notes${slug ? `-${slug}` : ''}.pdf`;
}

export function createRevisionNotesPdf(note) {
  if (
    !note
    || typeof note.subject !== 'string'
    || typeof note.topic !== 'string'
    || typeof note.content !== 'string'
    || !note.content.trim()
  ) {
    throw new Error('These revision notes are incomplete and cannot be downloaded.');
  }

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;
  const bottomLimit = pageHeight - PAGE_MARGIN - FOOTER_MARGIN;
  let y = 27;

  pdf.setFillColor(79, 70, 229);
  pdf.rect(0, 0, pageWidth, 3, 'F');
  pdf.setTextColor(30, 41, 59);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(21);
  pdf.text('StudyMate AI', PAGE_MARGIN, y);
  y += 7;
  pdf.setTextColor(79, 70, 229);
  pdf.setFontSize(9);
  pdf.text('REVISION NOTES', PAGE_MARGIN, y);
  y += 9;

  const metadata = [
    { label: 'SUBJECT', value: note.subject },
    { label: 'TOPIC', value: note.topic },
  ].map((item) => ({
    ...item,
    lines: pdf.splitTextToSize(item.value, contentWidth - 10),
  }));
  const metadataHeight = metadata.reduce((height, item) => height + 5 + item.lines.length * 4.5, 6);
  pdf.setFillColor(245, 247, 255);
  pdf.setDrawColor(224, 231, 242);
  pdf.roundedRect(PAGE_MARGIN, y - 5, contentWidth, metadataHeight, 2, 2, 'FD');
  let metadataY = y;
  metadata.forEach((item) => {
    pdf.setFontSize(8);
    pdf.setTextColor(71, 85, 105);
    pdf.setFont('helvetica', 'bold');
    pdf.text(item.label, PAGE_MARGIN + 5, metadataY + 1);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(30, 41, 59);
    pdf.text(item.lines, PAGE_MARGIN + 5, metadataY + 5);
    metadataY += 5 + item.lines.length * 4.5;
  });
  y = metadataY + 3;

  const startNewPage = () => {
    pdf.addPage();
    y = PAGE_MARGIN;
  };
  const ensureSpace = (height) => {
    if (y + height > bottomLimit) startNewPage();
  };
  const drawHeading = (heading) => {
    ensureSpace(13);
    y += 3;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(67, 56, 202);
    pdf.text(heading, PAGE_MARGIN, y);
    y += 7;
  };
  const drawBodyLine = (text) => {
    const listItem = text.match(/^(\s*)([-*]|\d+[.)])\s+(.+)$/);
    const indent = listItem ? 5 : 0;
    const displayText = listItem
      ? `${listItem[2].match(/^\d/) ? `${listItem[2]} ` : '- '}${stripMarkdown(listItem[3])}`
      : stripMarkdown(text);
    const lines = pdf.splitTextToSize(displayText, contentWidth - indent);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(51, 65, 85);
    lines.forEach((line) => {
      ensureSpace(BODY_LINE_HEIGHT);
      pdf.text(line, PAGE_MARGIN + indent, y);
      y += BODY_LINE_HEIGHT;
    });
  };

  note.content.split(/\r?\n/).forEach((line) => {
    const heading = getHeading(line.trim());
    if (heading) {
      drawHeading(heading);
    } else if (line.trim()) {
      drawBodyLine(line);
    } else {
      ensureSpace(3);
      y += 3;
    }
  });

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      'StudyMate AI · Revision Notes',
      PAGE_MARGIN,
      pageHeight - PAGE_MARGIN,
    );
    pdf.text(
      `${page} / ${pageCount}`,
      pageWidth - PAGE_MARGIN,
      pageHeight - PAGE_MARGIN,
      { align: 'right' },
    );
  }

  return pdf;
}

export async function downloadRevisionNotesPdf(note) {
  const pdf = createRevisionNotesPdf(note);
  await pdf.save(safeFilename(note.topic), { returnPromise: true });
}
