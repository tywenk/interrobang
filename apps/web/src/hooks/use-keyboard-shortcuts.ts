import type { EditorCanvasHandle } from '@interrobang/editor';
import { useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import type { RefObject } from 'react';
import { match } from 'ts-pattern';

import { useAppServices } from '../app-context';
import { exportOTF } from '../services/export-otf';
import { useEditorStore } from '../stores/editor-store';
import { useProjectStore } from '../stores/project-store';
import { findShortcut } from './shortcuts';

interface Options {
  canvasRef: RefObject<EditorCanvasHandle | null>;
}

export function useEditorKeyboardShortcuts(projectId: string, { canvasRef }: Options): void {
  const nav = useNavigate();
  const { fontIo } = useAppServices();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      )
        return;
      const mod = e.metaKey || e.ctrlKey;
      const hit = findShortcut(e, mod);
      if (!hit) return;
      if (hit.preventDefault) e.preventDefault();
      match(hit.action)
        .with({ kind: 'undo' }, () => useProjectStore.getState().undo(projectId))
        .with({ kind: 'redo' }, () => useProjectStore.getState().redo(projectId))
        .with({ kind: 'export-otf' }, () => {
          const proj = useProjectStore.getState().openProjects[projectId];
          if (proj) void exportOTF(fontIo, proj.font);
        })
        .with({ kind: 'close-project' }, () => {
          const { openOrder } = useProjectStore.getState();
          useProjectStore.getState().closeProject(projectId);
          const next = openOrder.filter((x) => x !== projectId).pop();
          if (next) void nav({ to: '/project/$projectId', params: { projectId: next } });
          else void nav({ to: '/' });
        })
        .with({ kind: 'fit-to-view' }, () => {
          canvasRef.current?.fitToView();
        })
        .with({ kind: 'add-glyph' }, () => {
          useEditorStore.getState().requestAddGlyph(projectId);
        })
        .with({ kind: 'set-tool' }, (a) => useEditorStore.getState().setTool(a.tool))
        // Display-only; handled by the sidebar provider. Skipped by findShortcut,
        // so this case is unreachable — present only to keep the match exhaustive.
        .with({ kind: 'toggle-sidebar' }, () => {})
        .exhaustive();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projectId, canvasRef, fontIo, nav]);
}
