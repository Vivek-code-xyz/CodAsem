'use client';

import { useEffect, useRef, useCallback } from 'react';
import Editor, { OnMount, Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useFilesStore } from '@/stores/filesStore';
import { useUIStore } from '@/stores/uiStore';
import { useErrorLogStore } from '@/stores/errorLogStore';
import { useCpuStore } from '@/stores/cpuStore';
import { assemble } from '@/lib/emulator/assembler';
import { formatAssemblyCode, uppercaseCodeSegment } from '@/lib/emulator/assembler/formatter';
import { setupMonaco8085, LANGUAGE_ID } from './monacoSetup';

interface AssemblyEditorProps {
  onMountExecutingLineRef?: (
    fn: (lineNumber: number | null) => void
  ) => void;
}

export function AssemblyEditor({ onMountExecutingLineRef }: AssemblyEditorProps) {
  const { files, activeTabId, updateFileContent } = useFilesStore();
  const theme = useUIStore((state) => state.theme);
  const addEntries = useErrorLogStore((state) => state.addEntries);
  const clearErrorLog = useErrorLogStore((state) => state.clear);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsRef = useRef<string[]>([]);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTransformingUppercaseRef = useRef(false);

  const activeFile = activeTabId ? files[activeTabId] : null;
  const content = activeFile?.content ?? '';

  const updateExecutingLineDecoration = useCallback((lineNumber: number | null) => {
    if (!editorRef.current || !monacoRef.current) return;
    const currentEditor = editorRef.current;

    if (lineNumber === null) {
      decorationsRef.current = currentEditor.deltaDecorations(
        decorationsRef.current,
        []
      );
    } else {
      decorationsRef.current = currentEditor.deltaDecorations(
        decorationsRef.current,
        [
          {
            range: new monacoRef.current.Range(
              lineNumber,
              1,
              lineNumber,
              1
            ),
            options: {
              isWholeLine: true,
              className: 'bg-[var(--syntax-opcode)]/20 border-l-4 border-[var(--syntax-opcode)]',
              glyphMarginClassName: 'bg-[var(--syntax-opcode)] rounded-[var(--radius-sm)] w-2 h-2 mt-1',
            },
          },
        ]
      );
      currentEditor.revealLineInCenter(lineNumber);
    }
  }, []);

  // Wire executing line callback with useCpuStore
  useEffect(() => {
    useCpuStore.getState().setExecutingLineCallback(updateExecutingLineDecoration);
    return () => {
      useCpuStore.getState().setExecutingLineCallback(null);
    };
  }, [updateExecutingLineDecoration]);

  // 1. Live Assembly Validation with Debounce
  const runLiveValidation = useCallback(
    (sourceCode: string) => {
      if (!monacoRef.current || !editorRef.current) return;
      const monaco = monacoRef.current;
      const model = editorRef.current.getModel();
      if (!model) return;

      const result = assemble(sourceCode);

      if (result.success) {
        monaco.editor.setModelMarkers(model, '8085-assembler', []);
        clearErrorLog('assembler');
      } else {
        const markers: editor.IMarkerData[] = result.errors.map((err) => ({
          startLineNumber: err.line,
          startColumn: 1,
          endLineNumber: err.line,
          endColumn: model.getLineMaxColumn(err.line),
          message: err.message,
          severity: monaco.MarkerSeverity.Error,
        }));
        monaco.editor.setModelMarkers(model, '8085-assembler', markers);

        // Feed error log store
        clearErrorLog('assembler');
        addEntries(
          result.errors.map((e) => ({
            severity: 'error',
            message: e.message,
            line: e.line,
            source: 'assembler',
          }))
        );
      }
    },
    [addEntries, clearErrorLog]
  );

  // 2. Editor Mount Callback
  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    setupMonaco8085(monaco);

    // Initial validation
    runLiveValidation(editor.getValue());

    // Register on-the-fly uppercase conversion for typed letters (preserving comments & strings)
    editor.onDidChangeModelContent((e) => {
      if (isTransformingUppercaseRef.current || e.isFlush) return;

      const model = editor.getModel();
      if (!model) return;

      const edits: editor.IIdentifiedSingleEditOperation[] = [];

      for (const change of e.changes) {
        if (!change.text || !/[a-z]/.test(change.text)) continue;

        if (change.text.includes('\n')) {
          // Multi-line input/paste
          const lines = change.text.split('\n');
          const transformedLines = lines.map((l) => {
            const commentIdx = l.indexOf(';');
            if (commentIdx !== -1) {
              const codePart = l.slice(0, commentIdx);
              const commentPart = l.slice(commentIdx);
              return uppercaseCodeSegment(codePart) + commentPart;
            }
            return uppercaseCodeSegment(l);
          });
          const newText = transformedLines.join('\n');
          if (newText !== change.text) {
            const startLine = change.range.startLineNumber;
            const startCol = change.range.startColumn;
            const lineCountDelta = lines.length - 1;
            const endLine = startLine + lineCountDelta;
            const endCol =
              lineCountDelta === 0
                ? startCol + change.text.length
                : (lines[lines.length - 1]?.length ?? 0) + 1;

            edits.push({
              range: new monaco.Range(startLine, startCol, endLine, endCol),
              text: newText,
              forceMoveMarkers: true,
            });
          }
        } else {
          const lineNumber = change.range.startLineNumber;
          const lineContent = model.getLineContent(lineNumber);
          const startCol = change.range.startColumn;

          // If inside a comment (after ';'), preserve casing as typed
          const commentIdx = lineContent.indexOf(';');
          if (commentIdx !== -1 && startCol > commentIdx + 1) {
            continue;
          }

          // If inside single or double quotes, preserve casing
          const textBefore = lineContent.slice(0, Math.max(0, startCol - 1));
          const singleQuotes = (textBefore.match(/'/g) || []).length;
          const doubleQuotes = (textBefore.match(/"/g) || []).length;
          if (singleQuotes % 2 === 1 || doubleQuotes % 2 === 1) {
            continue;
          }

          const uppercased = uppercaseCodeSegment(change.text);
          if (uppercased !== change.text) {
            edits.push({
              range: new monaco.Range(
                lineNumber,
                startCol,
                lineNumber,
                startCol + change.text.length
              ),
              text: uppercased,
              forceMoveMarkers: true,
            });
          }
        }
      }

      if (edits.length > 0) {
        isTransformingUppercaseRef.current = true;
        editor.executeEdits('auto-uppercase', edits);
        isTransformingUppercaseRef.current = false;
      }
    });

    // Register Format 8085 Code Action (Ctrl + Alt + F & Shift + Alt + F)
    editor.addAction({
      id: 'format-8085-code',
      label: 'Format Assembly Code (Ctrl+Alt+F)',
      keybindings: [
        monaco.KeyMod.CtrlCmd | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
        monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
      ],
      run: (ed) => {
        const model = ed.getModel();
        if (!model) return;
        const val = ed.getValue();
        const formatted = formatAssemblyCode(val);
        if (formatted !== val) {
          ed.pushUndoStop();
          ed.executeEdits('formatter', [
            {
              range: model.getFullModelRange(),
              text: formatted,
            },
          ]);
          ed.pushUndoStop();
        }
      },
    });

    if (onMountExecutingLineRef) {
      onMountExecutingLineRef(updateExecutingLineDecoration);
    }
  };

  const monacoThemeName = theme === 'dark' ? '8085-theme-dark' : '8085-theme-light';

  // Synchronize theme on theme changes
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(monacoThemeName);
    }
  }, [monacoThemeName]);

  // 3. Handle Content Changes (Smooth 60fps update without re-tokenization blinking)
  const handleContentChange = (newVal: string | undefined) => {
    if (!activeTabId || newVal === undefined) return;

    if (newVal !== activeFile?.content) {
      updateFileContent(activeTabId, newVal);
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      runLiveValidation(newVal);
    }, 300);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  return (
    <div className="h-full w-full relative select-none bg-[var(--bg-panel)]">
      <Editor
        height="100%"
        width="100%"
        language={LANGUAGE_ID}
        theme={monacoThemeName}
        beforeMount={setupMonaco8085}
        value={content}
        onChange={handleContentChange}
        onMount={handleEditorMount}
        options={{
          fontSize: 15,
          lineHeight: 22,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
          fontWeight: '600',
          tabSize: 8,
          insertSpaces: false,
          automaticLayout: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          glyphMargin: true,
          lineNumbersMinChars: 3,
          padding: { top: 9, bottom: 9 },
          suggestOnTriggerCharacters: true,
          renderLineHighlight: 'line',
        }}
      />
    </div>
  );
}
