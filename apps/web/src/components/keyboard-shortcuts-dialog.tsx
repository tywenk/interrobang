import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Kbd, KbdGroup } from '@/components/ui/kbd';

import {
  groupShortcutsByContext,
  SHORTCUT_CONTEXTS,
  type ShortcutBinding,
} from '../hooks/shortcuts';
import { useEditorStore } from '../stores/editor-store';

const DEFAULT_OPEN = SHORTCUT_CONTEXTS.filter((c) => c.defaultOpen).map((c) => c.id);

function ShortcutRow({ binding }: { binding: ShortcutBinding }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span>{binding.label}</span>
      <KbdGroup>
        {binding.keys.map((k, i) => (
          <Kbd key={`${k}-${i}`}>{k}</Kbd>
        ))}
      </KbdGroup>
    </div>
  );
}

export function KeyboardShortcutsDialog() {
  const open = useEditorStore((s) => s.shortcutsDialogOpen);
  const close = useEditorStore((s) => s.closeShortcutsDialog);
  const groups = groupShortcutsByContext();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Grouped by the context each shortcut is active in.</DialogDescription>
        </DialogHeader>
        <Accordion multiple defaultValue={DEFAULT_OPEN} className="-mt-1">
          {groups.map((group) => (
            <AccordionItem key={group.context.id} value={group.context.id}>
              <AccordionTrigger>{group.context.label}</AccordionTrigger>
              <AccordionContent>
                {group.bindings.length === 0 ? (
                  <p className="text-muted-foreground">No shortcuts yet</p>
                ) : (
                  group.bindings.map((binding) => (
                    <ShortcutRow key={binding.id} binding={binding} />
                  ))
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="text-xs text-muted-foreground">
          Shortcuts are disabled while typing in a text field.
        </p>
      </DialogContent>
    </Dialog>
  );
}
