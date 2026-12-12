import { INSTRUCTION_TABLE } from '../instructions/table';

export type TokenType =
  | 'label'
  | 'opcode'
  | 'register'
  | 'immediate'
  | 'comment'
  | 'directive'
  | 'string'
  | 'unknown';

export interface Token {
  type: TokenType;
  value: string;
  column: number;
}

const DIRECTIVES = new Set(['ORG', 'END', 'EQU', 'DB', 'DW']);
const REGISTERS = new Set(['A', 'B', 'C', 'D', 'E', 'H', 'L', 'M', 'SP', 'PSW']);
const OPCODES = new Set(INSTRUCTION_TABLE.map((d) => d.mnemonic.toUpperCase()));

/**
 * Helper to parse numeric values in 8085 assembly (Hex 05H/05h/0x05, Binary 1010B, Octal 12O, Decimal 10)
 */
export function parseAssemblyNumber(str: string): number | null {
  const s = str.trim().toUpperCase();
  if (s.startsWith('0X')) {
    const val = parseInt(s.slice(2), 16);
    return isNaN(val) ? null : val;
  }
  if (s.endsWith('H')) {
    const val = parseInt(s.slice(0, -1), 16);
    return isNaN(val) ? null : val;
  }
  if (s.endsWith('B') && /^[01]+B$/.test(s)) {
    const val = parseInt(s.slice(0, -1), 2);
    return isNaN(val) ? null : val;
  }
  if (s.endsWith('O') || s.endsWith('Q')) {
    const val = parseInt(s.slice(0, -1), 8);
    return isNaN(val) ? null : val;
  }
  if (/^[0-9]+$/.test(s)) {
    const val = parseInt(s, 10);
    return isNaN(val) ? null : val;
  }
  return null;
}

/**
 * Tokenize a single line of 8085 assembly source text.
 */
export function tokenizeLine(lineText: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < lineText.length) {
    const char = lineText[i];

    // Skip whitespace
    if (/\s/.test(char!)) {
      i++;
      continue;
    }

    // Comment
    if (char === ';') {
      tokens.push({
        type: 'comment',
        value: lineText.slice(i),
        column: i + 1,
      });
      break;
    }

    // String literal
    if (char === "'" || char === '"') {
      const quote = char;
      const start = i;
      i++;
      while (i < lineText.length && lineText[i] !== quote) {
        i++;
      }
      if (i < lineText.length) i++; // consume closing quote
      const strVal = lineText.slice(start, i);
      tokens.push({
        type: 'string',
        value: strVal,
        column: start + 1,
      });
      continue;
    }

    // Comma or separator punctuation
    if (char === ',' || char === ':') {
      if (char === ':' && tokens.length > 0) {
        const lastToken = tokens[tokens.length - 1];
        if (lastToken) {
          lastToken.type = 'label';
          if (!lastToken.value.endsWith(':')) {
            lastToken.value += ':';
          }
        }
      }
      i++;
      continue;
    }

    // Identifiers or numbers
    const start = i;
    while (
      i < lineText.length &&
      !/\s/.test(lineText[i]!) &&
      lineText[i] !== ',' &&
      lineText[i] !== ':' &&
      lineText[i] !== ';'
    ) {
      i++;
    }

    const val = lineText.slice(start, i);
    const upperVal = val.toUpperCase();

    let type: TokenType = 'unknown';

    if (DIRECTIVES.has(upperVal)) {
      type = 'directive';
    } else if (REGISTERS.has(upperVal)) {
      type = 'register';
    } else if (OPCODES.has(upperVal)) {
      type = 'opcode';
    } else if (parseAssemblyNumber(val) !== null) {
      type = 'immediate';
    }

    tokens.push({
      type,
      value: val,
      column: start + 1,
    });
  }

  return tokens;
}
