import type { Tool } from '../stores/editor-store';

export type ShortcutAction =
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'export-otf' }
  | { kind: 'close-project' }
  | { kind: 'fit-to-view' }
  | { kind: 'add-glyph' }
  | { kind: 'toggle-sidebar' }
  | { kind: 'set-tool'; tool: Tool };

// The modality a shortcut is active in. Per-tool contexts have no bindings yet;
// they exist so future tool-specific shortcuts have a home and the shortcuts
// dialog can show the structure.
export type ShortcutContext = 'global' | 'tool-switch' | 'select' | 'pen' | 'add-point';

export interface ShortcutBinding {
  id: string;
  matches: (e: KeyboardEvent, mod: boolean) => boolean;
  action: ShortcutAction;
  preventDefault?: boolean;
  // Display/grouping metadata — this file is the single source of truth for
  // both the keyboard handler and the UI (menu bar hints + shortcuts dialog).
  label: string;
  keys: readonly string[];
  context: ShortcutContext;
  // Shown in the UI but not dispatched by the editor keydown hook. Used for the
  // toggle-sidebar shortcut, whose handler lives in the sidebar provider.
  displayOnly?: boolean;
}

export interface ShortcutContextMeta {
  id: ShortcutContext;
  label: string;
  defaultOpen: boolean;
}

// Fixed display order for the shortcuts dialog accordions.
export const SHORTCUT_CONTEXTS: readonly ShortcutContextMeta[] = [
  { id: 'global', label: 'Global', defaultOpen: true },
  { id: 'tool-switch', label: 'Tool switching', defaultOpen: true },
  { id: 'select', label: 'Select tool', defaultOpen: false },
  { id: 'pen', label: 'Pen tool', defaultOpen: false },
  { id: 'add-point', label: 'Add-point tool', defaultOpen: false },
];

export const SHORTCUTS: readonly ShortcutBinding[] = [
  {
    id: 'undo',
    matches: (e, mod) => mod && !e.shiftKey && (e.key === 'z' || e.key === 'Z'),
    action: { kind: 'undo' },
    preventDefault: true,
    label: 'Undo',
    keys: ['⌘', 'Z'],
    context: 'global',
  },
  {
    id: 'redo',
    matches: (e, mod) => mod && e.shiftKey && (e.key === 'z' || e.key === 'Z'),
    action: { kind: 'redo' },
    preventDefault: true,
    label: 'Redo',
    keys: ['⌘', '⇧', 'Z'],
    context: 'global',
  },
  {
    id: 'export-otf',
    matches: (e, mod) => mod && !e.shiftKey && (e.key === 'e' || e.key === 'E'),
    action: { kind: 'export-otf' },
    preventDefault: true,
    label: 'Export OTF',
    keys: ['⌘', 'E'],
    context: 'global',
  },
  {
    id: 'close-project',
    matches: (e, mod) => mod && e.shiftKey && (e.key === 'w' || e.key === 'W'),
    action: { kind: 'close-project' },
    preventDefault: true,
    label: 'Close tab',
    keys: ['⌘', '⇧', 'W'],
    context: 'global',
  },
  {
    id: 'fit-to-view',
    matches: (e, mod) => mod && !e.shiftKey && e.key === '0',
    action: { kind: 'fit-to-view' },
    preventDefault: true,
    label: 'Fit to view',
    keys: ['⌘', '0'],
    context: 'global',
  },
  {
    id: 'add-glyph',
    matches: (e, mod) => mod && e.shiftKey && (e.key === 'n' || e.key === 'N'),
    action: { kind: 'add-glyph' },
    preventDefault: true,
    label: 'Add glyph…',
    keys: ['⌘', '⇧', 'N'],
    context: 'global',
  },
  {
    // Display-only: the actual handler lives in the sidebar provider (ui/sidebar.tsx).
    id: 'toggle-sidebar',
    matches: () => false,
    action: { kind: 'toggle-sidebar' },
    label: 'Toggle sidebar',
    keys: ['⌘', 'B'],
    context: 'global',
    displayOnly: true,
  },
  {
    id: 'tool-select',
    matches: (e, mod) => !mod && (e.key === 'v' || e.key === 'V'),
    action: { kind: 'set-tool', tool: 'select' },
    label: 'Select',
    keys: ['V'],
    context: 'tool-switch',
  },
  {
    id: 'tool-pen',
    matches: (e, mod) => !mod && (e.key === 'p' || e.key === 'P'),
    action: { kind: 'set-tool', tool: 'pen' },
    label: 'Pen',
    keys: ['P'],
    context: 'tool-switch',
  },
  {
    id: 'tool-add-point',
    matches: (e, mod) => !mod && (e.key === 'a' || e.key === 'A'),
    action: { kind: 'set-tool', tool: 'add-point' },
    label: 'Add point',
    keys: ['A'],
    context: 'tool-switch',
  },
];

export interface ShortcutGroup {
  context: ShortcutContextMeta;
  bindings: readonly ShortcutBinding[];
}

// Finds the first dispatchable binding matching the event. Display-only bindings
// (e.g. toggle-sidebar, handled elsewhere) are never returned.
export function findShortcut(
  e: KeyboardEvent,
  mod: boolean,
  shortcuts: readonly ShortcutBinding[] = SHORTCUTS,
): ShortcutBinding | undefined {
  return shortcuts.find((s) => !s.displayOnly && s.matches(e, mod));
}

// Groups shortcuts by context in the fixed SHORTCUT_CONTEXTS order, including
// contexts that currently have no bindings.
export function groupShortcutsByContext(
  shortcuts: readonly ShortcutBinding[] = SHORTCUTS,
): ShortcutGroup[] {
  return SHORTCUT_CONTEXTS.map((context) => ({
    context,
    bindings: shortcuts.filter((s) => s.context === context.id),
  }));
}
