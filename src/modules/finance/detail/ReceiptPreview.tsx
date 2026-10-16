import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { openOverlay } from '../../../platform/overlay/store';
import { db } from '../../../platform/storage/db';

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/** receiptId 의 Blob 을 이미지 src(data URL)로 돌려준다. undefined = 조회 중, null = 없음. */
export function useReceiptUrl(receiptId: string | undefined): string | null | undefined {
  const rec = useLiveQuery(async () => (receiptId ? ((await db.receipts.get(receiptId)) ?? null) : null), [receiptId]);
  const [loaded, setLoaded] = useState<{ rec: unknown; url: string } | null>(null);
  useEffect(() => {
    if (!rec) return;
    let live = true;
    toDataUrl(rec.blob).then(
      (url) => live && setLoaded({ rec, url }),
      () => live && setLoaded(null),
    );
    return () => {
      live = false;
    };
  }, [rec]);
  if (rec === undefined) return undefined;
  if (rec === null) return null;
  return loaded?.rec === rec ? loaded.url : undefined;
}

function Preview({ receiptId }: { receiptId: string }) {
  const url = useReceiptUrl(receiptId);
  if (!url) return <p className="text-sm">영수증을 불러오는 중입니다.</p>;
  return <img src={url} alt="영수증 이미지" data-testid="receipt-image" className="mx-auto max-h-[70vh] max-w-full object-contain" />;
}

/** 4-1-2: 이미지 확대 Modal. Close 만 제공(원본 열기 · Zoom 없음). 열려 있던 상세는 그대로 유지된다. */
export function openReceiptPreview(receiptId: string): string {
  return openOverlay({
    kind: 'modal',
    title: '영수증 미리보기',
    render: () => <Preview receiptId={receiptId} />,
  });
}
