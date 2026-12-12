import type { Monaco } from '@monaco-editor/react';
import type { editor, languages, Position } from 'monaco-editor';
import { INSTRUCTION_TABLE } from '@/lib/emulator/instructions/table';
import { formatAssemblyCode } from '@/lib/emulator/assembler/formatter';

export const LANGUAGE_ID = '8085-assembly';

const DISTINCT_MNEMONICS = Array.from(
  new Set(INSTRUCTION_TABLE.map((d) => d.mnemonic.toUpperCase()))
);

const DIRECTIVES = ['ORG', 'END', 'EQU', 'DB', 'DW', 'DS', 'SET'];
const REGISTERS = ['A', 'B', 'C', 'D', 'E', 'H', 'L', 'M', 'SP', 'PSW'];

/**
 * Configure Monaco Editor language, tokens, theme, and autocomplete for 8085 Assembly
 */
export function setupMonaco8085(monaco: Monaco) {
  // 1. Register language if not already registered
  if (!monaco.languages.getLanguages().some((lang: { id: string }) => lang.id === LANGUAGE_ID)) {
    monaco.languages.register({ id: LANGUAGE_ID });

    // 2. Set Monarch tokens provider for syntax highlighting
    monaco.languages.setMonarchTokensProvider(LANGUAGE_ID, {
      defaultToken: '',
      ignoreCase: true,

      keywords: DISTINCT_MNEMONICS,
      directives: DIRECTIVES,
      registers: REGISTERS,

      tokenizer: {
        root: [
          // Comments
          [/;.*$/, 'comment'],

          // Labels ending with colon
          [/^[a-zA-Z_][a-zA-Z0-9_]*:/, 'type.identifier.label'],
          [/[a-zA-Z_][a-zA-Z0-9_]*:/, 'type.identifier.label'],

          // Numbers (Hex like 05H, 0800H, 0x05, Binary 1010B, Dec 123)
          [/0[xX][0-9a-fA-F]+/, 'number'],
          [/[0-9][0-9a-fA-F]*[hH]/, 'number'],
          [/[01]+[bB]/, 'number'],
          [/\d+/, 'number'],

          // Strings
          [/'[^']*'/, 'string'],
          [/"[^"]*"/, 'string'],

          // Identifiers: Directives, Opcodes, Registers, Labels
          [
            /[a-zA-Z_][a-zA-Z0-9_]*/,
            {
              cases: {
                '@directives': 'keyword.directive',
                '@keywords': 'keyword.opcode',
                '@registers': 'variable.register',
                '@default': 'identifier',
              },
            },
          ],
        ],
      },
    });

    // 3. Register prefix-ranked Opcode Autocomplete Provider
    monaco.languages.registerCompletionItemProvider(LANGUAGE_ID, {
      provideCompletionItems: (model: editor.ITextModel, position: Position) => {
        const wordInfo = model.getWordUntilPosition(position);
        const prefix = wordInfo.word.toUpperCase();

        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: wordInfo.startColumn,
          endColumn: wordInfo.endColumn,
        };

        // Longest-prefix match ranking
        const suggestions: languages.CompletionItem[] = DISTINCT_MNEMONICS.filter((m) =>
          m.startsWith(prefix)
        )
          .sort((a, b) => {
            const aStartsWith = a.startsWith(prefix) ? 1 : 0;
            const bStartsWith = b.startsWith(prefix) ? 1 : 0;
            if (aStartsWith !== bStartsWith) return bStartsWith - aStartsWith;
            return a.length - b.length;
          })
          .map((mnemonic) => ({
            label: mnemonic,
            kind: monaco.languages.CompletionItemKind.Keyword,
            insertText: mnemonic,
            documentation: `8085 Mnemonic: ${mnemonic}`,
            range,
          }));

        return { suggestions };
      },
    });

    // 4. Register Document Formatting Provider (VS Code Shift+Alt+F / Format Document)
    monaco.languages.registerDocumentFormattingEditProvider(LANGUAGE_ID, {
      provideDocumentFormattingEdits: (model: editor.ITextModel) => {
        const formatted = formatAssemblyCode(model.getValue());
        return [
          {
            range: model.getFullModelRange(),
            text: formatted,
          },
        ];
      },
    });
  }

  // Define light and dark custom themes matching LeetCode grayish black standards & green accents
  monaco.editor.defineTheme('8085-theme-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'type.identifier.label', foreground: '2CBB5D', fontStyle: 'bold' },
      { token: 'keyword.opcode', foreground: '38BDF8', fontStyle: 'bold' },
      { token: 'variable.register', foreground: '2CBB5D', fontStyle: 'bold' },
      { token: 'keyword.directive', foreground: 'F87171', fontStyle: 'bold' },
      { token: 'comment', foreground: '737373', fontStyle: 'italic' },
      { token: 'number', foreground: '2CBB5D', fontStyle: 'bold' },
      { token: 'string', foreground: '4ADE80' },
      { token: 'identifier', foreground: 'EFF2F6' },
    ],
    colors: {
      'editor.background': '#262626',
      'editor.foreground': '#eff2f6',
      'editor.lineHighlightBackground': '#2f2f2f',
      'editorGutter.background': '#262626',
      'editorLineNumber.foreground': '#5c5c5c',
      'editorLineNumber.activeForeground': '#2cbb5d',
      'editorCursor.foreground': '#2cbb5d',
      'editor.selectionBackground': '#2cbb5d33',
      'editor.inactiveSelectionBackground': '#2cbb5d1a',
    },
  });

  monaco.editor.defineTheme('8085-theme-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'type.identifier.label', foreground: '23964A', fontStyle: 'bold' },
      { token: 'keyword.opcode', foreground: '0088CC', fontStyle: 'bold' },
      { token: 'variable.register', foreground: '23964A', fontStyle: 'bold' },
      { token: 'keyword.directive', foreground: 'EF4743', fontStyle: 'bold' },
      { token: 'comment', foreground: '8C8C8C', fontStyle: 'italic' },
      { token: 'number', foreground: '23964A', fontStyle: 'bold' },
      { token: 'string', foreground: '2CBB5D' },
      { token: 'identifier', foreground: '262626' },
    ],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#262626',
      'editor.lineHighlightBackground': '#f5f5f5',
      'editorGutter.background': '#ffffff',
      'editorLineNumber.foreground': '#bfbfbf',
      'editorLineNumber.activeForeground': '#23964a',
      'editorCursor.foreground': '#23964a',
    },
  });
}
