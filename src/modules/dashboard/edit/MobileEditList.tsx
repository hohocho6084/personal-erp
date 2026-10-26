import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { mobileFromDesktop, reorderMobile, resolveDesktop, type MobileItem } from '../../../domain/dashboardLayout';
import { WIDGETS, type WidgetId } from '../../../domain/widgetRegistry';
import { useDashboardLayout } from '../../../platform/storage/dashboardLayoutStore';
import { EmptyState } from '../../../ui/StatePrimitives';
import { useDrawerStore } from '../drawer/drawerStore';
import { WidgetBody } from '../WidgetBody';
import { EditChromeContext } from './EditChrome';
import { EditHeader } from './EditHeader';
import { MOBILE_SIZE_NAME, moveMobileWidget, removeMobileWidget, resizeMobileWidget, setMobileOrder } from './layoutActions';
import type { MenuEntry } from './WidgetMenu';

const sizeText = (s: MobileItem['size']) => (s === 'compact' ? 'Compact' : 'Standard');

function menuEntries(item: MobileItem, index: number, count: number): MenuEntry[] {
  const first = index === 0;
  const last = index === count - 1;
  return [
    { key: 'sizes-h', note: '크기 변경' },
    ...(['compact', 'standard'] as const).map((s) => ({
      key: `size-${s}`,
      label: MOBILE_SIZE_NAME[s],
      current: item.size === s,
      onSelect: () => resizeMobileWidget(item.id, s),
    })),
    { key: 'sep1', separator: true },
    { key: 'up', label: '위로 이동', disabled: first, onSelect: () => moveMobileWidget(item.id, 'up') },
    { key: 'top', label: '맨 위로 이동', disabled: first, onSelect: () => moveMobileWidget(item.id, 'top') },
    { key: 'down', label: '아래로 이동', disabled: last, onSelect: () => moveMobileWidget(item.id, 'down') },
    { key: 'bottom', label: '맨 아래로 이동', disabled: last, onSelect: () => moveMobileWidget(item.id, 'bottom') },
    { key: 'sep2', separator: true },
    { key: 'remove', label: '대시보드에서 제거', onSelect: () => removeMobileWidget(item.id) },
    { key: 'remove-note', note: '데이터는 지워지지 않고 목록에서 다시 추가할 수 있습니다' },
  ];
}

function SortableItem({ item, index, count }: { item: MobileItem; index: number; count: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const highlight = useDrawerStore((s) => s.highlight) === item.id;
  const chrome = {
    header: (title: ReactNode) => (
      <EditHeader
        widgetName={WIDGETS[item.id].name}
        title={title}
        sizeText={sizeText(item.size)}
        bindHandle={setActivatorNodeRef}
        handleAttrs={{ ...attributes, ...listeners } as ButtonHTMLAttributes<HTMLButtonElement>}
        // 헤더(제목 영역)를 길게 눌러도 이동: 같은 listeners 를 쓴다
        onTitleDrag={listeners as HTMLAttributes<HTMLDivElement>}
        entries={menuEntries(item, index, count)}
      />
    ),
  };
  return (
    <div
      ref={setNodeRef}
      data-widget-slot={item.id}
      data-placeholder={isDragging ? 'true' : undefined}
      data-highlight={highlight ? 'true' : undefined}
      className={highlight ? 'relative rounded-card ring-2 ring-primary ring-offset-2' : 'relative'}
      style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition }}
    >
      <div className={isDragging ? 'invisible' : ''}>
        <EditChromeContext.Provider value={chrome}>
          <WidgetBody id={item.id} variant={item.size} />
        </EditChromeContext.Provider>
      </div>
      {isDragging && (
        <div
          data-testid="drop-placeholder"
          className="absolute inset-0 flex items-center justify-center rounded-card border-2 border-dashed border-ink/50 bg-surface-1/60 text-sm text-ink"
        >
          여기로 이동
        </div>
      )}
    </div>
  );
}

/** 1-2 모바일 편집: 세로 재정렬(≡ 드래그 또는 헤더 길게 누르기) + ⋯ 메뉴. ◢ 리사이즈 없음. */
export function MobileEditList() {
  const stored = useDashboardLayout((s) => s.stored);
  const list = stored.mobile?.items ?? mobileFromDesktop(resolveDesktop(stored));
  const [activeId, setActiveId] = useState<WidgetId | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (list.length === 0) return <EmptyState message="표시할 위젯이 없습니다. [+ 위젯 추가]로 위젯을 추가하세요." />;

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    if (!e.over || e.over.id === e.active.id) return;
    const from = list.findIndex((i) => i.id === e.active.id);
    const to = list.findIndex((i) => i.id === e.over!.id);
    setMobileOrder(reorderMobile(list, from, to), e.active.id as WidgetId);
  };
  const active = list.find((i) => i.id === activeId);
  const overlayChrome = active && {
    header: (title: ReactNode) => (
      <EditHeader widgetName={WIDGETS[active.id].name} title={title} sizeText={sizeText(active.size)} entries={[]} />
    ),
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={(e) => setActiveId(e.active.id as WidgetId)}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        screenReaderInstructions: { draggable: '스페이스 키로 위젯을 집고, 위아래 방향키로 옮긴 뒤 스페이스 키로 놓습니다. ESC 로 취소합니다.' },
        announcements: {
          onDragStart: ({ active: a }) => `${WIDGETS[a.id as WidgetId].name} 위젯을 집었습니다.`,
          onDragOver: () => undefined,
          onDragEnd: () => undefined,
          onDragCancel: ({ active: a }) => `${WIDGETS[a.id as WidgetId].name} 위젯 이동을 취소했습니다.`,
        },
      }}
    >
      <SortableContext items={list.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div data-testid="widget-grid" data-mode="mobile" data-editing="true" className="flex flex-col gap-4">
          {list.map((i, idx) => (
            <SortableItem key={i.id} item={i} index={idx} count={list.length} />
          ))}
        </div>
      </SortableContext>
      <DragOverlay>
        {active && overlayChrome ? (
          <div data-testid="drag-overlay" className="rotate-1 rounded-card shadow-2xl">
            <EditChromeContext.Provider value={overlayChrome}>
              <WidgetBody id={active.id} variant={active.size} />
            </EditChromeContext.Provider>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
