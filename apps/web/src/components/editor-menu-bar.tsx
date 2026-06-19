import { Kbd, KbdGroup } from '@/components/ui/kbd';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import type { EditorCanvasHandle } from '@interrobang/editor';
import { useNavigate } from '@tanstack/react-router';
import type { RefObject } from 'react';

import { useAppServices } from '../app-context';
import { SHORTCUTS } from '../hooks/shortcuts';
import { exportOTF } from '../services/export-otf';
import { importFontFile } from '../services/import-font-file';
import type { Tool } from '../stores/editor-store';
import { useEditorStore } from '../stores/editor-store';
import { useProjectStore } from '../stores/project-store';

interface Props {
  projectId: string;
  canvasRef: RefObject<EditorCanvasHandle | null>;
}

// Key labels come from the single source of truth in hooks/shortcuts.ts so the
// menu hints can't drift from the actual bindings.
const SHORTCUT_KEYS = new Map(SHORTCUTS.map((s) => [s.id, s.keys] as const));

function ShortcutHint({ id }: { id: string }) {
  const keys = SHORTCUT_KEYS.get(id);
  if (!keys) return null;
  return (
    <MenubarShortcut>
      <KbdGroup>
        {keys.map((k, i) => (
          <Kbd key={`${k}-${i}`}>{k}</Kbd>
        ))}
      </KbdGroup>
    </MenubarShortcut>
  );
}

export function EditorMenuBar({ projectId, canvasRef }: Props) {
  const nav = useNavigate();
  const { toggleSidebar } = useSidebar();
  const { fontIo, storage } = useAppServices();

  const proj = useProjectStore((s) => s.openProjects[projectId]);
  const openOrder = useProjectStore((s) => s.openOrder);
  const tool = useEditorStore((s) => s.tool);

  const hasProj = proj !== undefined;

  function onUndo() {
    useProjectStore.getState().undo(projectId);
  }
  function onRedo() {
    useProjectStore.getState().redo(projectId);
  }
  function onCloseTab() {
    if (!hasProj) return;
    useProjectStore.getState().closeProject(projectId);
    const next = openOrder.filter((x) => x !== projectId).pop();
    if (next) void nav({ to: '/project/$projectId', params: { projectId: next } });
    else void nav({ to: '/' });
  }
  function onExport() {
    if (!proj) return;
    void exportOTF(fontIo, proj.font);
  }
  function onImport() {
    void importFontFile({ fontIo, storage, nav });
  }
  function onAddGlyph() {
    if (!hasProj) return;
    useEditorStore.getState().requestAddGlyph(projectId);
  }
  function onFitToView() {
    canvasRef.current?.fitToView();
  }

  return (
    <Menubar className="rounded-none border-0 border-b h-9 bg-card px-2">
      <SidebarTrigger className="size-7" />

      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={() => void nav({ to: '/' })}>New project…</MenubarItem>
          <MenubarItem onClick={onImport}>Import OTF/TTF/UFO…</MenubarItem>
          <MenubarSeparator />
          <MenubarItem onClick={onCloseTab} disabled={!hasProj}>
            Close tab
            <ShortcutHint id="close-project" />
          </MenubarItem>
          <MenubarItem onClick={onExport} disabled={!hasProj}>
            Export OTF
            <ShortcutHint id="export-otf" />
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={onUndo} disabled={!hasProj}>
            Undo
            <ShortcutHint id="undo" />
          </MenubarItem>
          <MenubarItem onClick={onRedo} disabled={!hasProj}>
            Redo
            <ShortcutHint id="redo" />
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={() => toggleSidebar()}>
            Toggle sidebar
            <ShortcutHint id="toggle-sidebar" />
          </MenubarItem>
          <MenubarItem onClick={onFitToView} disabled={!hasProj}>
            Fit to view
            <ShortcutHint id="fit-to-view" />
          </MenubarItem>
          <MenubarItem onClick={() => useEditorStore.getState().openShortcutsDialog()}>
            Keyboard shortcuts…
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger>Tool</MenubarTrigger>
        <MenubarContent>
          <MenubarRadioGroup
            value={tool}
            onValueChange={(v) => useEditorStore.getState().setTool(v as Tool)}
          >
            <MenubarRadioItem value="select">
              Select
              <ShortcutHint id="tool-select" />
            </MenubarRadioItem>
            <MenubarRadioItem value="pen">
              Pen
              <ShortcutHint id="tool-pen" />
            </MenubarRadioItem>
            <MenubarRadioItem value="add-point">
              Add point
              <ShortcutHint id="tool-add-point" />
            </MenubarRadioItem>
          </MenubarRadioGroup>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger>Glyph</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={onAddGlyph} disabled={!hasProj}>
            Add glyph…
            <ShortcutHint id="add-glyph" />
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
