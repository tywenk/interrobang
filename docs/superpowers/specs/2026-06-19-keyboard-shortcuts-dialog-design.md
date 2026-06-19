# Keyboard Shortcuts Dialog — Design

**Date:** 2026-06-19
**Status:** Approved (pending implementation plan)

## Goal

Add a **View → Keyboard shortcuts…** menu item that opens a dialog listing every
keyboard shortcut in the editor, grouped by the **modality (context) in which each
shortcut is active**. Groups are rendered as collapsible accordions so the list
scales as future per-tool shortcuts are added.

## Motivation

Keyboard-shortcut information currently lives in **three** places that can drift:

1. `apps/web/src/hooks/shortcuts.ts` — the `SHORTCUTS` array, where each binding
   carries a `matches(e, mod)` *predicate* but **no human-readable label or key
   tokens**.
2. `apps/web/src/components/editor-menu-bar.tsx` — display labels hardcoded inline
   as `<MacShortcut keys={['⌘','Z']} />` literals, independent of `shortcuts.ts`.
3. `apps/web/src/components/ui/sidebar.tsx` — the **⌘B toggle-sidebar** shortcut,
   handled by its own `keydown` listener and absent from `SHORTCUTS` entirely.

This feature uses the dialog as the forcing function to give shortcuts a **single
source of truth** (`shortcuts.ts`), which both the dialog and the menu bar consume.

## Scope

In scope:
- Enrich `ShortcutBinding` with `label`, `keys`, and `context` (+ a `displayOnly`
  flag for ⌘B).
- Make the menu bar's key hints read from `shortcuts.ts` instead of inline literals.
- Add dialog open/close state to the editor store.
- Add the `accordion` UI primitive via the shadcn CLI.
- Build the `keyboard-shortcuts-dialog` component and mount it in the editor page.

Out of scope (YAGNI):
- Auto-generating menu *items* themselves from data (Approach 3). Only the key
  *labels* become data-driven; menu structure stays hand-written.
- Relocating the ⌘B handler out of `sidebar.tsx`.
- User-customizable / re-bindable shortcuts.
- Mouse / trackpad canvas gestures (pan, zoom). Not represented in this iteration.

## Modalities (Contexts)

Group by **when each shortcut is live**. Note: today all shortcuts are registered
in a single global `keydown` listener and none are gated by the active tool, so the
per-tool contexts start empty — the structure is forward-looking.

| Context        | Meaning                                                              |
| -------------- | -------------------------------------------------------------------- |
| `global`       | Works anywhere in the editor (undo, redo, export, close tab, add glyph, fit to view, toggle sidebar) |
| `tool-switch`  | Single-key tool selectors (V / P / A)                                |
| `select`       | Active only while the Select tool is active (empty today)            |
| `pen`          | Active only while the Pen tool is active (empty today)               |
| `add-point`    | Active only while the Add-point tool is active (empty today)         |

A dialog footer note states: *"Shortcuts are disabled while typing in a text field."*
(This reflects the existing guard in `use-keyboard-shortcuts.ts` that ignores key
events when the target is an `INPUT`/`TEXTAREA`/`contentEditable`.)

## Architecture

### 1. Data model — `apps/web/src/hooks/shortcuts.ts` (single source of truth)

Extend `ShortcutBinding`:

```ts
export type ShortcutContext = 'global' | 'tool-switch' | 'select' | 'pen' | 'add-point';

export interface ShortcutBinding {
  id: string;
  matches: (e: KeyboardEvent, mod: boolean) => boolean;
  action: ShortcutAction;
  preventDefault?: boolean;
  // new display/grouping metadata:
  label: string;            // e.g. "Undo", "Toggle sidebar"
  keys: readonly string[];  // display tokens, e.g. ['⌘', 'Z']
  context: ShortcutContext;
  displayOnly?: boolean;    // shown in UI but not dispatched by the editor keydown hook
}
```

- Every existing entry gains `label`, `keys`, `context`.
  - undo/redo/export-otf/close-project/fit-to-view/add-glyph → `context: 'global'`.
  - tool-select/tool-pen/tool-add-point → `context: 'tool-switch'`.
- Add a new **`toggle-sidebar`** entry: `context: 'global'`, `keys: ['⌘','B']`,
  `displayOnly: true`. Its `matches`/`action` are not wired into the editor keydown
  hook; the actual handler remains in `sidebar.tsx`. `displayOnly` exists so the
  dispatcher can skip it while the dialog and menu still render it.
- `ShortcutAction` gains a `{ kind: 'toggle-sidebar' }` variant so the new entry's
  required `action` field is well-typed. Because `ts-pattern`'s `.exhaustive()`
  checks the static union (a runtime `displayOnly` check does not narrow it), the
  keydown hook adds an explicit no-op `.with({ kind: 'toggle-sidebar' }, () => {})`
  case. In practice that case is unreachable since `displayOnly` bindings are skipped
  before the match — it exists solely to keep the match exhaustive at compile time.

### 2. Editor keydown hook — `apps/web/src/hooks/use-keyboard-shortcuts.ts`

- When iterating `SHORTCUTS`, skip any binding with `displayOnly === true` so the
  ⌘B entry never reaches the `match(...).exhaustive()` dispatch.

### 3. Menu bar — `apps/web/src/components/editor-menu-bar.tsx`

- Replace inline `<MacShortcut keys={[...]} />` literals with a lookup by binding
  `id` from `SHORTCUTS` (e.g. a small `ShortcutHint` helper / `MacShortcut` variant
  that takes an `id` and renders that binding's `keys`). Menu items themselves remain
  hand-written.
- Add a new **View → Keyboard shortcuts…** `MenubarItem` that calls
  `openShortcutsDialog()` from the editor store.

### 4. Dialog state — `apps/web/src/stores/editor-store.ts`

- Add `shortcutsDialogOpen: boolean` (default `false`) plus
  `openShortcutsDialog()` and `closeShortcutsDialog()` actions, mirroring the
  existing `addGlyphPromptProjectId` pattern. No prop drilling.

### 5. Accordion primitive — via shadcn CLI

The project's `apps/web/components.json` uses `style: base-nova` (shadcn's **Base UI**
preset, `@base-ui/react`). Generate the primitive with the CLI rather than
hand-writing it:

```bash
cd apps/web && bunx shadcn@latest add accordion
```

This writes `apps/web/src/components/ui/accordion.tsx` in the Base UI flavor and
installs any required dependency. `Dialog` and `Kbd`/`KbdGroup` already exist and are
reused unchanged.

> **Removal note:** the shadcn CLI has **no `remove` command** — removing a generated
> component means deleting its file (e.g. `rm apps/web/src/components/ui/accordion.tsx`).

### 6. Dialog component — `apps/web/src/components/keyboard-shortcuts-dialog.tsx`

- Composes the generated `Accordion` (type `multiple`) inside the existing `Dialog`.
- One accordion item per context, in order:
  **Global → Tool switching → Select tool → Pen tool → Add-point tool.**
- All groups are accordions (uniform behavior). Default-open: **Global** and
  **Tool switching**. Default-closed: the three per-tool groups.
- A group with no bindings renders a muted **"No shortcuts yet"** line.
- Each shortcut row: `label` on the left, `keys` rendered via existing
  `Kbd`/`KbdGroup` on the right.
- Footer note about shortcuts being disabled while typing.
- Open state bound to `editor-store`: `open={shortcutsDialogOpen}`,
  `onOpenChange` → `closeShortcutsDialog()`.

### 7. Mounting — `apps/web/src/pages/editor-page.tsx`

- Render `<KeyboardShortcutsDialog />` once within the editor page so it is available
  regardless of which menu/tool is active.

## Data Flow

```
shortcuts.ts (SHORTCUTS: source of truth)
   ├──> use-keyboard-shortcuts.ts  (dispatch; skips displayOnly)
   ├──> editor-menu-bar.tsx        (key hints by id; "Keyboard shortcuts…" item)
   └──> keyboard-shortcuts-dialog.tsx (group by context -> accordions)

View menu item --click--> editor-store.openShortcutsDialog()
                                   │
editor-store.shortcutsDialogOpen ──┴──> KeyboardShortcutsDialog (open/close)
```

## Grouping logic

A small pure helper groups `SHORTCUTS` by `context` into an ordered structure the
dialog renders. Order of contexts is fixed (Global, Tool switching, Select, Pen,
Add-point). Empty contexts are still rendered (with the "No shortcuts yet" line).

## Error handling

- No I/O, no async, no failure modes. The dialog reads a static in-memory array.
- Type completeness: the `match(...).exhaustive()` in the keydown hook stays
  exhaustive via the explicit no-op `toggle-sidebar` case (see Architecture §1). This
  is enforced at compile time.

## Testing

Project uses Vitest + @testing-library/react + happy-dom.

1. **Data integrity (unit):** every `SHORTCUTS` entry has a non-empty `label`,
   non-empty `keys`, and a valid `context`. Guards against future entries forgetting
   display metadata.
2. **Grouping (unit):** the grouping helper places each binding under the correct
   context and preserves the fixed context order; empty contexts are present in the
   output.
3. **Dispatch guard (unit):** a `displayOnly` binding (⌘B) is not dispatched by the
   keydown hook — simulate the ⌘B event and assert no editor action fires.
4. **Dialog render (component):** opening the dialog shows all five group headers;
   Global and Tool switching are expanded by default; an empty per-tool group shows
   "No shortcuts yet"; rows render the expected key tokens.
5. **Menu integration (component, light):** the View menu contains a "Keyboard
   shortcuts…" item and clicking it flips `shortcutsDialogOpen`.

## Files Touched

New:
- `apps/web/src/components/ui/accordion.tsx` (generated by shadcn CLI)
- `apps/web/src/components/keyboard-shortcuts-dialog.tsx`

Modified:
- `apps/web/src/hooks/shortcuts.ts`
- `apps/web/src/hooks/use-keyboard-shortcuts.ts`
- `apps/web/src/components/editor-menu-bar.tsx`
- `apps/web/src/stores/editor-store.ts`
- `apps/web/src/pages/editor-page.tsx`
- Tests alongside the above (e.g. `shortcuts.test.ts`, `keyboard-shortcuts-dialog.test.tsx`)
