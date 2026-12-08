import { useEffect, useRef } from "react";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import {
  bracketMatching,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import {
  Compartment,
  EditorState,
  RangeSetBuilder,
  StateEffect,
  StateField,
} from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder as placeholderText,
} from "@codemirror/view";
import type { DecorationSet } from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import type { ProgrammingLanguage } from "../../types";
import { MAX_CODE_LENGTH } from "../../utils/code";

// Each language's parser is fetched only when it is first used, so the
// editor does not download all six up front.
const languageLoaders: Record<ProgrammingLanguage, () => Promise<Extension>> = {
  python: () => import("@codemirror/lang-python").then((m) => m.python()),
  java: () => import("@codemirror/lang-java").then((m) => m.java()),
  cpp: () => import("@codemirror/lang-cpp").then((m) => m.cpp()),
  javascript: () =>
    import("@codemirror/lang-javascript").then((m) => m.javascript()),
  html: () => import("@codemirror/lang-html").then((m) => m.html()),
  css: () => import("@codemirror/lang-css").then((m) => m.css()),
};

// A line the student asked to see, for example from a feedback item.
const setFlashLine = StateEffect.define<number | null>();

const flashLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    // The highlight goes away as soon as the student edits the code.
    let next = transaction.docChanged ? Decoration.none : decorations;
    for (const effect of transaction.effects) {
      if (!effect.is(setFlashLine)) continue;
      const builder = new RangeSetBuilder<Decoration>();
      const lineNumber = effect.value;
      if (lineNumber !== null && lineNumber <= transaction.state.doc.lines) {
        const line = transaction.state.doc.line(lineNumber);
        builder.add(
          line.from,
          line.from,
          Decoration.line({ class: "cm-flashLine" }),
        );
      }
      next = builder.finish();
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

// Colors come from CSS custom properties (App.css), so the editor follows
// the app's palette and both color modes.
const editorTheme = EditorView.theme({
  "&": {
    color: "var(--color-editor-text)",
    backgroundColor: "var(--color-editor-bg)",
    border: "1px solid var(--color-editor-border)",
    borderRadius: "10px",
    fontSize: "14px",
    overflow: "hidden",
  },
  "&.cm-focused": {
    outline: "3px solid var(--color-accent)",
  },
  ".cm-scroller": {
    minHeight: "240px",
    maxHeight: "520px",
    fontFamily: '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
    lineHeight: "1.55",
  },
  ".cm-content": {
    padding: "12px 0",
    caretColor: "var(--color-editor-caret)",
  },
  ".cm-gutters": {
    color: "var(--color-editor-gutter-text)",
    backgroundColor: "var(--color-editor-gutter-bg)",
    border: "none",
  },
  ".cm-activeLine": {
    backgroundColor: "var(--color-editor-active-line)",
  },
  ".cm-activeLineGutter": {
    color: "var(--color-editor-text)",
    backgroundColor: "var(--color-editor-active-line)",
  },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "var(--color-editor-selection) !important",
  },
  "&.cm-focused .cm-matchingBracket": {
    backgroundColor: "var(--color-editor-bracket)",
    outline: "1px solid var(--color-editor-gutter-text)",
  },
  ".cm-placeholder": {
    color: "var(--color-editor-gutter-text)",
  },
});

interface CodeEditorProps {
  value: string;
  language: ProgrammingLanguage;
  labelId: string;
  describedById?: string;
  invalid?: boolean;
  // Increases each time the parent asks to show a line, so asking for the
  // same line twice still scrolls to it.
  focusLine: { line: number; request: number } | null;
  onChange: (value: string) => void;
}

// Default export for React.lazy.
export default function CodeEditor({
  value,
  language,
  labelId,
  describedById,
  invalid = false,
  focusLine,
  onChange,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const languageSlot = useRef(new Compartment());
  const ariaSlot = useRef(new Compartment());
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const ariaAttributes = (): Record<string, string> => ({
    "aria-labelledby": labelId,
    "aria-multiline": "true",
    "aria-invalid": String(invalid),
    ...(describedById ? { "aria-describedby": describedById } : {}),
    autocapitalize: "off",
    autocorrect: "off",
    spellcheck: "false",
  });

  // Created once; later changes are sent as transactions below.
  useEffect(() => {
    if (!hostRef.current) return;
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          drawSelection(),
          history(),
          indentOnInput(),
          bracketMatching(),
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          syntaxHighlighting(classHighlighter),
          // Tab indents. Escape, then Tab, moves focus out of the editor
          // (CodeMirror's built-in escape hatch for keyboard users).
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          placeholderText("Write your solution here..."),
          EditorState.transactionFilter.of((transaction) =>
            transaction.docChanged &&
            transaction.newDoc.length > MAX_CODE_LENGTH
              ? []
              : transaction,
          ),
          // Plain text until the language parser has loaded.
          languageSlot.current.of([]),
          ariaSlot.current.of(
            EditorView.contentAttributes.of(ariaAttributes()),
          ),
          flashLineField,
          editorTheme,
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The editor is built once; value, language and ARIA sync below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Code replaced from outside, for example "Put this code in the editor".
  useEffect(() => {
    const view = viewRef.current;
    if (!view || view.state.doc.toString() === value) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
    });
  }, [value]);

  useEffect(() => {
    let isCurrent = true;
    languageLoaders[language]()
      .then((support) => {
        if (!isCurrent) return;
        viewRef.current?.dispatch({
          effects: languageSlot.current.reconfigure(support),
        });
      })
      // Without highlighting the editor still works as plain text.
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [language]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: ariaSlot.current.reconfigure(
        EditorView.contentAttributes.of(ariaAttributes()),
      ),
    });
    // ariaAttributes only reads these three props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelId, describedById, invalid]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || !focusLine) return;
    const lineNumber = Math.min(
      Math.max(focusLine.line, 1),
      view.state.doc.lines,
    );
    const line = view.state.doc.line(lineNumber);
    view.dispatch({
      selection: { anchor: line.from },
      effects: [
        setFlashLine.of(lineNumber),
        EditorView.scrollIntoView(line.from, { y: "center" }),
      ],
    });
    view.focus();
    hostRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [focusLine]);

  return <div ref={hostRef} className="code-editor" />;
}
