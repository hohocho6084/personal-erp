import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { mobileFromDesktop, resolveDesktop } from '../../../domain/dashboardLayout';
import { SIZE_NAME, WIDGETS, footprintOf, type DesktopSize, type MobileSize, type WidgetId } from '../../../domain/widgetRegistry';
import {

  desktopSizesOf,
  drawerSections,
  footprintLabel,
  initialPreviewSize,
  isExcludedFromDefault,
  sizesLabel,
} from '../../../domain/widgetDrawer';
import { useBreakpoint } from '../../../platform/breakpoint';
import { useDashboardLayout } from '../../../platform/storage/dashboardLayoutStore';
import { Button } from '../../../ui/Button';
import { Drawer, Sheet } from '../../../ui/Layers';
import { WidgetBody } from '../WidgetBody';
import { addDesktopClick, addMobileClick } from './addActions';
import { useDrawerStore } from './drawerStore';
import { PreviewCard } from './PreviewCard';


/** 지금 Device 의 Layout 에 올라가 있는 위젯 ID (한 대시보드에 같은 위젯 1개) */
function useAddedIds(mobile: boolean): Set<WidgetId> {
  const stored = useDashboardLayout((s) => s.stored);
  const desktop = resolveDesktop(stored);
  const ids = mobile ? (stored.mobile?.items ?? mobileFromDesktop(desktop)).map((i) => i.id) : desktop.map((i) => i.id);
  return new Set(ids);
}

/** 작은 미리보기: 4열 Grid 에서 가장 흔한 Size 가 차지하는 칸 */
function Glyph({ id, dim }: { id: WidgetId; dim?: boolean }) {
  const fp = footprintOf(id, initialPreviewSize(id))!;
  return (
    <div aria-hidden="true" data-testid="drawer-thumb" className={`grid h-12 w-16 shrink-0 grid-cols-4 grid-rows-3 gap-0.5 rounded-control bg-surface-1 p-1 ${dim ? 'opacity-60' : ''}`}>
      <div className="rounded-sm bg-ink/60" style={{ gridColumn: `1 / span ${fp.w}`, gridRow: `1 / span ${Math.min(3, fp.h)}` }} />
    </div>
  );
}

function SizeTabs<T extends string>({ sizes, value, onChange, label }: { sizes: T[]; value: T; onChange(v: T): void; label: (v: T) => string }) {
  return (
    <div role="tablist" aria-label="크기" className="flex gap-1">
      {sizes.map((s) => (
        <button
          key={s}
          type="button"
          role="tab"
          aria-selected={s === value}
          onClick={() => onChange(s)}
          className={`min-h-8 rounded-control px-3 text-xs ${s === value ? 'bg-surface-3 font-semibold text-ink' : 'border border-ink/30 text-ink hover:bg-surface-1'}`}
        >
          {label(s)}
        </button>
      ))}
    </div>
  );
}

/** 1-3-2 Size Preview Panel (Desktop/Tablet): 목록 왼쪽에 뜨는 실제 크기 팝오버 */
function PreviewPanel({
  id,
  top,
  added,
  pinned,
  onAdd,
  onClose,
  onEnter,
  onLeave,
}: {
  id: WidgetId;
  top: number;
  added: boolean;
  pinned: boolean;
  onAdd(size: DesktopSize): void;
  onClose(): void;
  onEnter(): void;
  onLeave(): void;
}) {
  const [size, setSize] = useState<DesktopSize>(() => initialPreviewSize(id));
  const dragging = useDrawerStore((s) => s.addDrag !== null);
  const card = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (pinned && !added) card.current?.focus();
  }, [pinned, added, size]);
  return (
    <div
      role="group"
      aria-label={`${WIDGETS[id].name} 크기 미리보기`}
      data-testid="size-preview"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`fixed z-40 flex max-h-[calc(100vh-88px)] max-w-[calc(100vw-min(var(--drawer-w),80vw)-24px)] flex-col gap-2 overflow-auto rounded-card border border-border bg-paper p-3 shadow-xl ${dragging ? 'invisible' : ''}`}
      style={{ top, right: 'calc(min(var(--drawer-w), 80vw) + 8px)' }}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{WIDGETS[id].name}</p>
        <button type="button" aria-label="미리보기 닫기" onClick={onClose} className="size-7 rounded-control text-ink hover:bg-surface-1">
          ✕
        </button>
      </div>
      <SizeTabs<DesktopSize> sizes={desktopSizesOf(id)} value={size} onChange={setSize} label={(s) => SIZE_NAME[s]} />
      <p data-testid="preview-footprint" className="font-mono text-xs text-slate">
        {footprintLabel(id, size)}
      </p>
      {added ? (
        <p className="text-xs text-slate">이미 올려둔 위젯이라 다른 크기 모습만 확인합니다</p>
      ) : (
        <p className="text-xs text-slate">끌어서 원하는 위치에 놓거나, 눌러서 자동 배치합니다</p>
      )}
      <PreviewCard key={size} id={id} size={size} added={added} onClickAdd={onAdd} onDragged={onClose} cardRef={(el) => (card.current = el)} />
    </div>
  );
}

/** Mobile: Compact / Standard 미리보기 (Click Add 만) */
function MobilePreview({ id }: { id: WidgetId }) {
  const [size, setSize] = useState<MobileSize>('standard');
  return (
    <div data-testid="size-preview" className="mt-2 flex flex-col gap-2 rounded-card border border-border p-2">
      <SizeTabs<MobileSize> sizes={['compact', 'standard']} value={size} onChange={setSize} label={(s) => (s === 'compact' ? 'Compact' : 'Standard')} />
      <div inert className="max-h-80 overflow-hidden rounded-card">
        <WidgetBody id={id} variant={size} />
      </div>
    </div>
  );
}

function Body({ mobile, onClose }: { mobile: boolean; onClose(): void }) {
  const added = useAddedIds(mobile);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<{ id: WidgetId; pinned: boolean; top: number } | null>(null);
  const [expanded, setExpanded] = useState<WidgetId | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement>(null);
  // 열면 검색창으로 Focus (Mobile 은 키보드가 가리므로 제외)
  useEffect(() => {
    if (!mobile) searchRef.current?.focus();
  }, [mobile]);
  const sections = drawerSections(query);
  const rootRef = useRef<HTMLDivElement>(null);
  // Drag Add 중에는 Drawer 를 잠시 숨겨 가려진 Grid 칸에도 놓을 수 있게 한다
  const dragging = useDrawerStore((s) => s.addDrag !== null);
  useEffect(() => {
    const aside = rootRef.current?.closest('aside');
    if (aside) aside.style.visibility = dragging ? 'hidden' : '';
  }, [dragging]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const cancelClose = () => clearTimeout(timer.current);
  const scheduleClose = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPreview((p) => (p && !p.pinned ? null : p)), 250);
  };
  const open = (id: WidgetId, el: Element, pinned: boolean) => {
    cancelClose();
    const top = Math.min(Math.max(72, el.getBoundingClientRect().top - 8), Math.max(72, window.innerHeight * 0.35));
    setPreview((p) => (pinned || !p?.pinned ? { id, pinned, top } : p));
  };
  const focusItem = (id: WidgetId) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-drawer-item="${id}"] button`)?.focus());
  const closePreview = (id?: WidgetId) => {
    setPreview(null);
    if (id) focusItem(id);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    e.preventDefault();
    if (preview) closePreview(preview.id);
    else onClose();
  };

  return (
    <div ref={rootRef} role="presentation" data-testid="widget-drawer" onKeyDown={onKeyDown} className="flex flex-col gap-4">
      <input
        type="search"
        aria-label="위젯 검색"
        placeholder="위젯 검색"
        value={query}
        ref={searchRef}
        onChange={(e) => setQuery(e.target.value)}
        className="min-h-10 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm text-ink"
      />
      {sections.length === 0 && (
        <p data-testid="drawer-empty" className="py-8 text-center text-sm text-slate">
          검색 결과 없음
        </p>
      )}
      {sections.map((s) => (
        <section key={s.group} aria-label={s.group} className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-slate">{s.group}</h3>
          <ul className="flex flex-col gap-2">
            {s.ids.map((id) => {
              const isAdded = added.has(id);
              return (
                <li
                  key={id}
                  data-drawer-item={id}
                  data-added={isAdded || undefined}
                  onMouseEnter={mobile ? undefined : (e) => open(id, e.currentTarget, false)}
                  onMouseLeave={mobile ? undefined : scheduleClose}
                  className="rounded-card border border-border p-2"
                >
                  <div className="flex items-center gap-3">
                    <Glyph id={id} dim={isAdded} />
                    <div className="min-w-0 flex-1">
                      <p className={`flex flex-wrap items-center gap-x-2 text-sm font-semibold ${isAdded ? 'text-slate' : 'text-ink'}`}>
                        {WIDGETS[id].name}
                        {isExcludedFromDefault(id) && <span className="rounded-control bg-surface-1 px-1.5 py-0.5 text-[11px] font-normal text-slate">기본 배치 제외</span>}
                        {isAdded && <span className="rounded-control bg-surface-1 px-1.5 py-0.5 text-[11px] font-normal text-ink">추가됨</span>}
                      </p>
                      <p className="text-xs text-slate">{sizesLabel(id)}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex justify-end gap-2">
                    {mobile ? (
                      <>
                        <Button variant="secondary" aria-expanded={expanded === id} onClick={() => setExpanded(expanded === id ? null : id)} aria-label={`${WIDGETS[id].name} 미리보기`}>
                          미리보기
                        </Button>
                        <Button
                          disabled={isAdded}
                          aria-label={`${WIDGETS[id].name} 선택`}
                          onClick={() => {
                            if (addMobileClick(id)) onClose();
                          }}
                        >
                          {isAdded ? '추가됨' : '선택'}
                        </Button>
                      </>
                    ) : isAdded ? (
                      <Button variant="secondary" aria-label={`${WIDGETS[id].name} 미리보기`} onClick={(e) => open(id, e.currentTarget, true)}>
                        미리보기
                      </Button>
                    ) : (
                      <Button aria-label={`${WIDGETS[id].name} 선택`} onClick={(e) => open(id, e.currentTarget, true)}>
                        선택
                      </Button>
                    )}
                  </div>
                  {mobile && expanded === id && <MobilePreview id={id} />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!mobile && preview && (
        <PreviewPanel
          key={preview.id}
          id={preview.id}
          top={preview.top}
          added={added.has(preview.id)}
          pinned={preview.pinned}
          onAdd={(size) => {
            if (addDesktopClick(preview.id, size)) closePreview(preview.id);
          }}
          onClose={() => closePreview(preview.pinned ? preview.id : undefined)}
          onEnter={cancelClose}
          onLeave={scheduleClose}
        />
      )}
    </div>
  );
}

/** 1-3-1 [+ 위젯 추가] Drawer. Desktop/Tablet = 오른쪽 Non-modal Drawer, Mobile = Full-height Sheet */
export function WidgetDrawer() {
  const open = useDrawerStore((s) => s.open);
  const setOpen = useDrawerStore((s) => s.setOpen);
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const close = () => {
    setOpen(false);
    // 열었던 [+ 위젯 추가] 로 Focus 복귀
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-testid="widget-add-open"]')?.focus());
  };
  // Focus 가 Drawer 밖(본문 등)에 있어도 ESC 로 닫힌다. Modal 이 떠 있으면 그쪽이 먼저다.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      // 다른 Modal(ConfirmDialog 등)이 떠 있으면 그쪽이 먼저. Mobile Sheet 는 Drawer 자신이므로 제외한다.
      const foreign = [...document.querySelectorAll('[aria-modal="true"]')].some((m) => !m.querySelector('[data-testid="widget-drawer"]'));
      if (foreign) return;
      close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  if (!open) return null;
  return mobile ? (
    <Sheet title="위젯 추가" onClose={close} tall>
      <Body mobile onClose={close} />
    </Sheet>
  ) : (
    <Drawer title="위젯 추가" onClose={close}>
      <Body mobile={false} onClose={close} />
    </Drawer>
  );
}
