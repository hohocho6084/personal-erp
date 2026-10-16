import { useEffect } from 'react';
import { useBreakpoint } from '../breakpoint';
import { ConfirmDialog, Drawer, Modal, Sheet } from '../../ui/Layers';
import { useOverlays, type OverlayEntry } from './store';

function Layer({ entry, active, mobile }: { entry: OverlayEntry; active: boolean; mobile: boolean }) {
  const close = () => useOverlays.getState().close(entry.id);
  const body = entry.render({ close });
  if (entry.kind === 'confirm') {
    // confirm은 render가 ConfirmDialog 내용을 직접 그린다
    return <>{body}</>;
  }
  const useSheet = entry.kind === 'sheet' || mobile;
  if (useSheet)
    return (
      <Sheet title={entry.title} onClose={close} active={active} tall={entry.tall}>
        {body}
      </Sheet>
    );
  if (entry.kind === 'drawer')
    return (
      <Drawer title={entry.title} onClose={close} active={active}>
        {body}
      </Drawer>
    );
  return (
    <Modal title={entry.title} onClose={close} active={active}>
      {body}
    </Modal>
  );
}

/** Stack을 그린다. 최상단만 활성; 아래 층은 Dimmed/비활성(inert), hidesBelow면 숨김. */
export function OverlayHost() {
  const stack = useOverlays((s) => s.stack);
  const { presentation } = useBreakpoint();

  useEffect(() => {
    if (stack.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) useOverlays.getState().closeTop();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [stack.length]);

  // Viewport가 Mobile로 바뀌어도 같은 State로 다시 그린다(Layer가 presentation을 매번 읽음).
  return (
    <>
      {stack.map((entry, i) => {
        const active = i === stack.length - 1;
        const hidden = stack.slice(i + 1).some((e) => e.hidesBelow);
        return (
          <div
            key={entry.id}
            data-overlay={entry.kind}
            data-dimmed={!active || undefined}
            hidden={hidden}
            inert={!active}
            style={!active ? { opacity: 0.6 } : undefined}
          >
            <Layer entry={entry} active={active} mobile={presentation === 'mobile'} />
          </div>
        );
      })}
    </>
  );
}

/** ConfirmDialog를 Overlay Stack에 올린다. */
export function openConfirm(opts: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  /** 확정 없이 닫힐 때(취소 · Backdrop · ESC) */
  onDismiss?: () => void;
}): string {
  let confirmed = false;
  return useOverlays.getState().open({
    kind: 'confirm',
    title: opts.title,
    onClose: () => {
      if (!confirmed) opts.onDismiss?.();
    },
    render: ({ close }) => (
      <ConfirmDialog
        title={opts.title}
        message={opts.message}
        confirmLabel={opts.confirmLabel}
        cancelLabel={opts.cancelLabel}
        destructive={opts.destructive}
        onCancel={close}
        onConfirm={() => {
          confirmed = true;
          close();
          opts.onConfirm();
        }}
      />
    ),
  });
}
