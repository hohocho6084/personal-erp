import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useBreakpoint } from '../../platform/breakpoint';
import { openOverlay } from '../../platform/overlay/store';

const arrow =
  'inline-flex size-11 items-center justify-center rounded-control border border-border bg-paper text-ink hover:bg-surface-1 md:size-9';

/**
 * 월/일 뷰 공통 헤더: ‹ · Date Selector · › · [오늘] · [+ 일정].
 * Picker 는 Desktop = Selector 바로 아래 Popover, Mobile = Sheet(선택 즉시 닫힘).
 */
export function CalendarHeader({
  prevLabel,
  nextLabel,
  selectorLabel,
  selectorShort,
  pickerTitle,
  renderPicker,
  onPrev,
  onNext,
  onToday,
  onAdd,
}: {
  prevLabel: string;
  nextLabel: string;
  selectorLabel: string;
  selectorShort: string;
  pickerTitle: string;
  renderPicker: (close: () => void) => ReactNode;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onAdd: () => void;
}) {
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || mobile) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        root.current?.querySelector<HTMLElement>('[data-date-selector]')?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, mobile]);

  const toggle = () => {
    if (!mobile) return setOpen((v) => !v);
    setOpen(true);
    openOverlay({
      kind: 'sheet',
      title: pickerTitle,
      render: ({ close }) => renderPicker(close),
      onClose: () => setOpen(false),
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-label={prevLabel} className={arrow} onClick={onPrev}>
        ‹
      </button>
      <div ref={root} className="relative">
        <button
          type="button"
          data-date-selector
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
          className={`inline-flex min-h-11 items-center gap-1 rounded-control border px-3 text-base font-semibold text-ink md:min-h-9 ${
            open ? 'border-ink bg-surface-2' : 'border-border bg-surface-1 hover:border-ink/40 hover:bg-surface-2 active:bg-surface-3'
          }`}
        >
          <span className="md:hidden">{selectorShort}</span>
          <span className="hidden md:inline">{selectorLabel}</span>
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
        {open && !mobile && (
          <div
            role="dialog"
            aria-label={pickerTitle}
            className="absolute left-0 top-full z-30 mt-1 rounded-card border border-border bg-paper p-3 shadow-sm"
          >
            {renderPicker(() => setOpen(false))}
          </div>
        )}
      </div>
      <button type="button" aria-label={nextLabel} className={arrow} onClick={onNext}>
        ›
      </button>
      <button
        type="button"
        onClick={onToday}
        className="inline-flex min-h-11 items-center rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1 md:min-h-9"
      >
        오늘
      </button>
      <button
        type="button"
        onClick={onAdd}
        className="ml-auto inline-flex min-h-11 items-center rounded-control bg-primary px-4 text-sm text-paper hover:bg-primary-hover md:min-h-9"
      >
        + 일정
      </button>
    </div>
  );
}
