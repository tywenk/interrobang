import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useEditorStore } from '../stores/editor-store';
import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog';

describe('KeyboardShortcutsDialog', () => {
  beforeEach(() => {
    useEditorStore.setState({ shortcutsDialogOpen: false });
  });
  afterEach(() => {
    cleanup();
    useEditorStore.setState({ shortcutsDialogOpen: false });
  });

  it('renders nothing when the store flag is closed', () => {
    render(<KeyboardShortcutsDialog />);
    expect(screen.queryByText('Keyboard shortcuts')).toBeNull();
  });

  it('shows every context group header when open', () => {
    useEditorStore.setState({ shortcutsDialogOpen: true });
    render(<KeyboardShortcutsDialog />);
    for (const label of ['Global', 'Tool switching', 'Select tool', 'Pen tool', 'Add-point tool']) {
      expect(screen.getByText(label)).toBeDefined();
    }
  });

  it('lists shortcuts from the default-open Global group', () => {
    useEditorStore.setState({ shortcutsDialogOpen: true });
    render(<KeyboardShortcutsDialog />);
    expect(screen.getByText('Toggle sidebar')).toBeDefined();
    expect(screen.getByText('Undo')).toBeDefined();
  });

  it('shows "No shortcuts yet" when an empty per-tool group is expanded', () => {
    useEditorStore.setState({ shortcutsDialogOpen: true });
    render(<KeyboardShortcutsDialog />);
    fireEvent.click(screen.getByText('Select tool'));
    expect(screen.getByText('No shortcuts yet')).toBeDefined();
  });

  it('opens when the store action fires (the path the menu item triggers)', () => {
    render(<KeyboardShortcutsDialog />);
    expect(screen.queryByText('Keyboard shortcuts')).toBeNull();
    act(() => {
      useEditorStore.getState().openShortcutsDialog();
    });
    expect(screen.getByText('Keyboard shortcuts')).toBeDefined();
  });

  it('clears the store flag when dismissed', () => {
    useEditorStore.setState({ shortcutsDialogOpen: true });
    render(<KeyboardShortcutsDialog />);
    useEditorStore.getState().closeShortcutsDialog();
    expect(useEditorStore.getState().shortcutsDialogOpen).toBe(false);
  });
});
