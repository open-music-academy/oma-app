import React from 'react';
import type { CSSProperties } from 'react';
import { Diff, Hunk } from 'react-diff-view';
import type { DiffType, HunkData, HunkTokens } from 'react-diff-view';

// Two revisions of a text side by side, with react-diff-view; its colors and font are set through the variables its
// stylesheet (imported in src/tailwind.css) reads.

const DIFF_VARIABLES = {
  '--diff-background-color': 'var(--oma-background-light)',
  '--diff-text-color': '#000000',
  '--diff-font-family': 'var(--oma-code-font-family)',
  '--diff-selection-background-color': '#b3d7ff',
  '--diff-selection-text-color': 'var(--diff-text-color)',
  '--diff-gutter-insert-background-color': '#d6fedb',
  '--diff-gutter-insert-text-color': 'var(--diff-text-color)',
  '--diff-gutter-delete-background-color': '#fadde0',
  '--diff-gutter-delete-text-color': 'var(--diff-text-color)',
  '--diff-gutter-selected-background-color': '#fffce0',
  '--diff-gutter-selected-text-color': 'var(--diff-text-color)',
  '--diff-code-insert-background-color': '#eaffee',
  '--diff-code-insert-text-color': 'var(--diff-text-color)',
  '--diff-code-delete-background-color': '#fdeff0',
  '--diff-code-delete-text-color': 'var(--diff-text-color)',
  '--diff-code-insert-edit-background-color': '#c0dc91',
  '--diff-code-insert-edit-text-color': 'var(--diff-text-color)',
  '--diff-code-delete-edit-background-color': '#f39ea2',
  '--diff-code-delete-edit-text-color': 'var(--diff-text-color)',
  '--diff-code-selected-background-color': '#fffce0',
  '--diff-code-selected-text-color': 'var(--diff-text-color)',
  '--diff-omit-gutter-line-color': '#cb2a1d'
} as CSSProperties;

type DiffViewProps = {
  diff: {
    hunks: HunkData[];
    tokens: HunkTokens | null;
    type: DiffType;
  };
};

function DiffView({ diff }: DiffViewProps) {
  return (
    <div className="text-(length:--oma-font-size-sm)" style={DIFF_VARIABLES}>
      <Diff viewType="split" optimizeSelection hunks={diff.hunks} tokens={diff.tokens} diffType={diff.type}>
        {hunks => hunks.map(hunk => <Hunk key={hunk.content} hunk={hunk} />)}
      </Diff>
    </div>
  );
}

export default DiffView;
