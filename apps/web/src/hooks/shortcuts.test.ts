import { describe, expect, it } from 'vitest';

import {
  findShortcut,
  groupShortcutsByContext,
  SHORTCUT_CONTEXTS,
  SHORTCUTS,
  type ShortcutBinding,
  type ShortcutContext,
} from './shortcuts';

describe('SHORTCUTS data', () => {
  it('every binding has a label, key tokens, and a known context', () => {
    const known = new Set<ShortcutContext>(SHORTCUT_CONTEXTS.map((c) => c.id));
    for (const s of SHORTCUTS) {
      expect(s.label.length, `${s.id} label`).toBeGreaterThan(0);
      expect(s.keys.length, `${s.id} keys`).toBeGreaterThan(0);
      expect(known.has(s.context), `${s.id} context`).toBe(true);
    }
  });

  it('includes a display-only toggle-sidebar binding', () => {
    const toggle = SHORTCUTS.find((s) => s.id === 'toggle-sidebar');
    expect(toggle).toBeDefined();
    expect(toggle?.displayOnly).toBe(true);
    expect(toggle?.context).toBe('global');
    expect(toggle?.keys).toEqual(['⌘', 'B']);
  });
});

describe('groupShortcutsByContext', () => {
  it('returns one group per context in fixed order, including empty ones', () => {
    const groups = groupShortcutsByContext();
    expect(groups.map((g) => g.context.id)).toEqual([
      'global',
      'tool-switch',
      'select',
      'pen',
      'add-point',
    ]);
  });

  it('places each binding under its declared context', () => {
    const groups = groupShortcutsByContext();
    const toolSwitch = groups.find((g) => g.context.id === 'tool-switch');
    expect(toolSwitch?.bindings.map((b) => b.id).sort()).toEqual([
      'tool-add-point',
      'tool-pen',
      'tool-select',
    ]);
  });

  it('keeps per-tool contexts empty for now', () => {
    const groups = groupShortcutsByContext();
    for (const id of ['select', 'pen', 'add-point'] as const) {
      expect(groups.find((g) => g.context.id === id)?.bindings).toEqual([]);
    }
  });
});

describe('findShortcut', () => {
  const display: ShortcutBinding = {
    id: 'display',
    matches: () => true,
    action: { kind: 'toggle-sidebar' },
    label: 'Display only',
    keys: ['⌘', 'B'],
    context: 'global',
    displayOnly: true,
  };
  const real: ShortcutBinding = {
    id: 'real',
    matches: () => true,
    action: { kind: 'undo' },
    label: 'Real',
    keys: ['⌘', 'Z'],
    context: 'global',
  };
  const ev = new KeyboardEvent('keydown', { key: 'b' });

  it('skips display-only bindings even when they match', () => {
    expect(findShortcut(ev, true, [display, real])?.id).toBe('real');
  });

  it('returns undefined when only display-only bindings match', () => {
    expect(findShortcut(ev, true, [display])).toBeUndefined();
  });
});
