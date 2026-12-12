/**
 * Uppercases assembly code tokens while preserving string literals ('...' and "...")
 */
export function uppercaseCodeSegment(input: string): string {
  let result = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;

  for (const char of input) {
    if (char === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      result += char;
    } else if (char === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      result += char;
    } else if (!inSingleQuote && !inDoubleQuote) {
      result += char.toUpperCase();
    } else {
      result += char;
    }
  }

  return result;
}

/**
 * Pure 8085 Assembly Code Formatter
 * Formats assembly code into cleanly aligned columns:
 *   Column 1: Labels (e.g. START:)
 *   Column 2: Opcode & Operands (e.g. MVI A, 05H)
 *   Column 3: Comments (e.g. ; Initialize accumulator)
 * Automatically converts opcodes, registers, operands, labels, and hex numbers to uppercase
 * while preserving string literals and comments.
 */
export function formatAssemblyCode(sourceCode: string): string {
  const lines = sourceCode.split('\n');

  interface ParsedLine {
    original: string;
    isBlank: boolean;
    label: string;
    code: string;
    comment: string;
  }

  const parsedLines: ParsedLine[] = [];
  let maxLabelLength = 0;
  let maxCodeLength = 0;

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) {
      parsedLines.push({ original: '', isBlank: true, label: '', code: '', comment: '' });
      continue;
    }

    let work = line;
    let comment = '';

    // 1. Extract comment (anything after ';') - preserved as-is
    const commentIdx = work.indexOf(';');
    if (commentIdx !== -1) {
      comment = work.slice(commentIdx).trim();
      work = work.slice(0, commentIdx);
    }

    let label = '';
    let code = '';

    // 2. Extract label (word before ':')
    const colonIdx = work.indexOf(':');
    if (colonIdx !== -1) {
      const rawLabel = work.slice(0, colonIdx).trim();
      label = rawLabel ? `${uppercaseCodeSegment(rawLabel)}:` : '';
      code = uppercaseCodeSegment(work.slice(colonIdx + 1).trim());
    } else {
      code = uppercaseCodeSegment(work.trim());
    }

    if (label.length > maxLabelLength) maxLabelLength = label.length;
    if (code.length > maxCodeLength) maxCodeLength = code.length;

    parsedLines.push({
      original: line,
      isBlank: false,
      label,
      code,
      comment,
    });
  }

  // Tight, ergonomic column widths (2 spaces gap)
  const labelColWidth = maxLabelLength > 0 ? maxLabelLength + 2 : 0;
  const codeColWidth = maxCodeLength > 0 ? maxCodeLength + 2 : 0;

  const formattedLines = parsedLines.map((p) => {
    if (p.isBlank) return '';

    // Standalone comment line (no label, no code)
    if (!p.label && !p.code && p.comment) {
      return labelColWidth > 0 ? ''.padEnd(labelColWidth) + p.comment : p.comment;
    }

    // Label only line (e.g. "START:")
    if (p.label && !p.code && !p.comment) {
      return p.label;
    }

    let result = '';

    // Col 1: Label
    if (labelColWidth > 0) {
      result += p.label.padEnd(labelColWidth);
    }

    // Col 2: Code (Opcode + Operands)
    if (p.comment && p.code) {
      result += p.code.padEnd(codeColWidth);
    } else {
      result += p.code;
    }

    // Col 3: Comment
    if (p.comment) {
      if (!p.code && labelColWidth > 0) {
        // Comment on a line with just a label
        result += ''.padEnd(codeColWidth);
      }
      result += p.comment;
    }

    return result.trimEnd();
  });

  return formattedLines.join('\n');
}

