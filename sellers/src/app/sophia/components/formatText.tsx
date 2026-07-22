import React from 'react';
import s from '../sophia.module.css';

/**
 * Parses a plain-text AI response into React elements.
 * Handles: **bold**, line breaks, --- separators, - bullet lines, and markdown tables.
 * Strips leading ## / # headings (bold-ifies them instead).
 */
export function formatText(raw: string): React.ReactNode[] {
  // Strip raw DSML / skill / tool call XML tags if present in string output
  const cleanRaw = raw
    .replace(/<\s*\/?\s*\|\s*\|\s*DSML[\s\S]*?(?:<\s*\/\s*\|\s*\|\s*DSML[\s\S]*?>|$)/gi, '')
    .replace(/<\s*skill[^>]*>[\s\S]*?<\/skill>/gi, '')
    .replace(/<\s*\/?[^>]*skill[^>]*>/gi, '')
    .replace(/<\s*\/?[^>]*DSML[^>]*>/gi, '')
    .replace(/<\s*\/?[^>]*invoke[^>]*>/gi, '')
    .replace(/<\s*\/?[^>]*parameter[^>]*>/gi, '')
    .replace(/<\s*\/?[^>]*tool_calls[^>]*>/gi, '')
    .trim();
  if (!cleanRaw) return [];
  const lines = cleanRaw.split('\n');
  const result: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Detect markdown table: current line has |, next line is separator (|---|)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\|?\s*[-:]+[-| :]*$/.test(lines[i + 1].trim())
    ) {
      // Collect all table lines
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].includes('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      result.push(renderTable(tableLines, result.length));
      continue;
    }

    // Strip heading markers (## / #) — render as bold line
    let cleaned = line;
    if (/^#{1,3}\s/.test(cleaned)) {
      cleaned = cleaned.replace(/^#{1,3}\s*/, '');
      result.push(
        <div key={i} className={s.bubbleLine}>
          <strong>{parseBold(cleaned)}</strong>
        </div>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (cleaned.trim() === '---' || cleaned.trim() === '***') {
      result.push(<hr key={i} className={s.bubbleHr} />);
      i++;
      continue;
    }

    // Bullet list item
    if (/^\s*[-*]\s/.test(cleaned)) {
      const content = cleaned.replace(/^\s*[-*]\s/, '');
      result.push(
        <div key={i} className={s.bubbleBullet}>
          {parseBold(content)}
        </div>
      );
      i++;
      continue;
    }

    // Numbered list item
    if (/^\s*\d+\.\s/.test(cleaned)) {
      const content = cleaned.replace(/^\s*\d+\.\s/, '');
      const num = cleaned.match(/^\s*(\d+)\./)?.[1];
      result.push(
        <div key={i} className={s.bubbleNumbered}>
          <span className={s.bubbleNum}>{num}.</span>
          {parseBold(content)}
        </div>
      );
      i++;
      continue;
    }

    // Normal line
    result.push(
      <div key={i} className={s.bubbleLine}>
        {parseBold(cleaned)}
      </div>
    );
    i++;
  }

  return result;
}

/** Parse **bold** segments within a string */
function parseBold(text: string): React.ReactNode {
  if (!text.includes('**')) return text;
  const parts = text.split('**');
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
  );
}

/** Parse a set of markdown table lines into a styled <table> */
function renderTable(tableLines: string[], keyBase: number): React.ReactNode {
  const parseRow = (line: string): string[] =>
    line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(cell => cell.trim());

  const headerCells = parseRow(tableLines[0]);
  // Skip separator line (index 1)
  const bodyRows = tableLines.slice(2).map(parseRow);

  return (
    <div key={`table-${keyBase}`} className={s.inlineTableWrap}>
      <table className={s.inlineTable}>
        <thead>
          <tr>
            {headerCells.map((cell, ci) => (
              <th key={ci}>{parseBold(cell)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td key={ci}>{parseBold(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
