// npm install exceljs (already added to package.json)
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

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

/**
 * Builds an Excel (.xlsx) workbook buffer from a column spec + row objects.
 *   columns: [{ key, label, width? }]
 *   rows:    [{ [key]: value }]
 *   Returns: Promise<Buffer>
 */
const buildExcel = async ({ title, columns, rows, sheetName = 'Report' }) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SmartFood AI';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName);

  // Row 1: Title (merged across all columns)
  sheet.mergeCells(1, 1, 1, columns.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { bold: true, size: 14, color: { argb: 'FF863BFF' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 28;

  // Row 2: Generated date
  sheet.mergeCells(2, 1, 2, columns.length);
  const metaCell = sheet.getCell(2, 1);
  metaCell.value = `Generated: ${new Date().toLocaleString()} · SmartFood AI`;
  metaCell.font = { italic: true, size: 9, color: { argb: 'FF64748B' } };
  metaCell.alignment = { horizontal: 'center' };

  // Row 3: spacer
  sheet.addRow([]);

  // Row 4: Column headers
  const headerRow = sheet.addRow(columns.map((c) => c.label));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF863BFF' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FF5A2DB8' } },
    };
  });
  headerRow.height = 22;

  // Set column widths and keys
  sheet.columns = columns.map((c) => ({ key: c.key, width: c.width || 18 }));

  // Data rows (alternating light purple stripe)
  rows.forEach((row, i) => {
    const dataRow = sheet.addRow(columns.map((c) => row[c.key] ?? ''));
    if (i % 2 === 0) {
      dataRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F0FF' } };
      });
    }
    dataRow.eachCell((cell) => {
      cell.alignment = { vertical: 'middle' };
    });
  });

  // Auto-filter on header row (row 4)
  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4, column: columns.length },
  };

  // Freeze the header row
  sheet.views = [{ state: 'frozen', ySplit: 4 }];

  return workbook.xlsx.writeBuffer();
};

module.exports = { buildCsv, buildPdf, buildExcel };
