const PDFDocument = require('pdfkit');

// Quotes a CSV cell only when it contains characters that would otherwise
// break the format (comma, quote, newline) — RFC 4180 escaping.
const csvCell = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

/**
 * Builds a CSV string (with header row) from a column spec + row objects.
 *   columns: [{ key, label }]
 *   rows:    [{ [key]: value }]
 */
const buildCsv = (columns, rows) => {
  const header = columns.map((c) => csvCell(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => csvCell(row[c.key])).join(','));
  return [header, ...lines].join('\r\n');
};

/**
 * Streams a simple tabular PDF report (title + header row + data rows) using
 * pdfkit. Returns the PDFDocument so callers can `.pipe(res)` it directly.
 */
const buildPdf = ({ title, columns, rows }) => {
  const doc = new PDFDocument({ size: 'A4', margin: 36, layout: 'landscape' });

  doc.fontSize(18).font('Helvetica-Bold').text(title, { align: 'left' });
  doc.fontSize(9).font('Helvetica').fillColor('#64748b').text(`Generated ${new Date().toLocaleString()} · ${rows.length} record(s)`);
  doc.moveDown(1);

  const startX = doc.page.margins.left;
  const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const colWidth = usableWidth / columns.length;
  const rowHeight = 20;

  const drawHeader = (y) => {
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#0f172a');
    columns.forEach((col, i) => {
      doc.text(col.label, startX + i * colWidth, y, { width: colWidth - 6, ellipsis: true });
    });
    doc.moveTo(startX, y + 14).lineTo(startX + usableWidth, y + 14).strokeColor('#cbd5e1').stroke();
  };

  let y = doc.y;
  drawHeader(y);
  y += rowHeight;

  doc.font('Helvetica').fontSize(8.5).fillColor('#1e293b');
  rows.forEach((row) => {
    if (y > doc.page.height - doc.page.margins.bottom - rowHeight) {
      doc.addPage();
      y = doc.page.margins.top;
      drawHeader(y);
      y += rowHeight;
      doc.font('Helvetica').fontSize(8.5).fillColor('#1e293b');
    }

    columns.forEach((col, i) => {
      doc.text(String(row[col.key] ?? '—'), startX + i * colWidth, y, { width: colWidth - 6, ellipsis: true });
    });
    y += rowHeight;
  });

  doc.end();
  return doc;
};

module.exports = { buildCsv, buildPdf };
