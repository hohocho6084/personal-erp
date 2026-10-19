import { useState } from 'react';
import { Button } from '../../../ui/Button';
import { useBreakpoint } from '../../../platform/breakpoint';
import { closeOverlay, openOverlay } from '../../../platform/overlay/store';
import { MAX_BACKUP_BYTES, backupFileName, buildBackup, restoreBackup, validateBackupText, type BackupFile } from '../../../domain/backup';

type ExportState = 'idle' | 'working' | 'done' | 'error';
type ImportState =
  | { phase: 'idle' }
  | { phase: 'pick'; file?: File } // State A
  | { phase: 'validating'; name: string } // B
  | { phase: 'valid'; name: string; backup: BackupFile; summary: string[] } // C
  | { phase: 'restoring' } // E
  | { phase: 'done' } // F
  | { phase: 'invalid' } // G
  | { phase: 'failed' }; // 복원 쓰기 실패(Rollback 됨)

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
};

/** D. 기존 데이터 대체 확인. >=768 Modal / <=767 Bottom Sheet(OverlayHost). Merge 선택지 없음. */
function openReplaceConfirm(onConfirm: () => void, returnTo?: HTMLElement | null) {
  let id = '';
  id = openOverlay({
    kind: 'modal',
    title: '현재 데이터를 대체할까요?',
    returnTo,
    render: ({ close }) => (
      <div data-testid="replace-confirm">
        <p className="text-sm">
          현재 MY.ERP 데이터가 모두 파일 내용으로 바뀝니다. 되돌릴 수 없습니다. 필요하면 먼저 [데이터 내보내기]로 현재 데이터를 저장하세요.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={close}>
            취소
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              closeOverlay(id);
              onConfirm();
            }}
          >
            대체하고 복원
          </Button>
        </div>
      </div>
    ),
  });
}

export function DataPage() {
  const mobile = useBreakpoint().presentation === 'mobile';
  const [exp, setExp] = useState<ExportState>('idle');
  const [imp, setImp] = useState<ImportState>({ phase: 'idle' });
  const busy = exp === 'working' || imp.phase === 'validating' || imp.phase === 'restoring';

  const doExport = async () => {
    setExp('working');
    try {
      const backup = await buildBackup();
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExp('done');
    } catch {
      setExp('error');
    }
  };

  const doValidate = async (file: File) => {
    setImp({ phase: 'validating', name: file.name });
    let res: ReturnType<typeof validateBackupText> = { ok: false };
    if (file.size <= MAX_BACKUP_BYTES) {
      try {
        res = validateBackupText(await file.text());
      } catch {
        res = { ok: false };
      }
    }
    setImp(res.ok ? { phase: 'valid', name: file.name, backup: res.backup, summary: res.summary } : { phase: 'invalid' });
  };

  const doRestore = async (backup: BackupFile) => {
    setImp({ phase: 'restoring' });
    try {
      await restoreBackup(backup);
      setImp({ phase: 'done' });
    } catch {
      setImp({ phase: 'failed' });
    }
  };

  const card = 'rounded-card border border-border bg-canvas p-5';
  const row = mobile ? 'flex flex-col gap-3' : 'flex items-start justify-between gap-6';
  const full = mobile ? 'w-full' : '';

  return (
    <div data-testid="data-page" className="flex flex-col gap-4">
      <section aria-label="데이터 내보내기" data-testid="export-card" className={card}>
        <div className={row}>
          <div>
            <h2 className="text-base font-semibold text-ink">데이터 내보내기</h2>
            <p className="mt-1 text-sm">
              {mobile ? 'MY.ERP 데이터와 설정을 JSON 파일로 저장' : 'MY.ERP에서 직접 만든 데이터와 설정을 JSON 파일 하나로 저장합니다.'}
            </p>
          </div>
          <div className={mobile ? 'flex flex-col gap-1' : 'flex flex-col items-end gap-1'}>
            <Button className={full} disabled={busy} onClick={() => void doExport()}>
              데이터 내보내기
            </Button>
            <span className="text-xs" data-testid="export-filename">
              myerp-backup-YYYY-MM-DD.json
            </span>
          </div>
        </div>
        <dl className="mt-4 flex flex-col gap-1 text-sm" data-testid="backup-scope">
          <div>
            <dt className="inline font-semibold text-ink">포함 </dt>
            <dd className="inline">일정 · 거래 · 카테고리(내 카테고리) · 예산 · 반복 결제 · 메모 · 할 일 · 설정(주 시작일) · Dashboard 위젯 Layout</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink">포함하지 않음 </dt>
            <dd className="inline">Gmail 원본 메일 · Google Calendar 외부 일정 · 외부 서비스가 원본인 데이터 · 영수증 이미지</dd>
          </div>
        </dl>
        <div className="mt-3 min-h-5 text-sm" data-testid="export-state" data-state={exp}>
          {exp === 'working' && <p role="status">↻ 백업 파일을 만드는 중입니다…</p>}
          {exp === 'done' && (
            <p role="status">✓ 백업 파일을 저장했습니다. {backupFileName()} · 영수증 이미지는 백업에 포함되지 않습니다.</p>
          )}
          {exp === 'error' && <p role="alert">⚠ 백업 파일을 만들지 못했습니다. 다시 시도해 주세요.</p>}
        </div>
      </section>

      <section aria-label="데이터 가져오기" data-testid="import-card" className={card}>
        <div className={row}>
          <div>
            <h2 className="text-base font-semibold text-ink">데이터 가져오기</h2>
            <p className="mt-1 text-sm">
              {mobile
                ? '현재 데이터가 파일 내용으로 모두 대체됩니다.'
                : '백업한 JSON 파일로 복원합니다. 현재 MY.ERP 데이터는 모두 파일 내용으로 대체됩니다.'}
            </p>
          </div>
          <Button variant="secondary" className={full} disabled={busy} onClick={() => setImp({ phase: 'pick' })}>
            데이터 가져오기
          </Button>
        </div>

        <div className="mt-3 text-sm" data-testid="import-state" data-state={imp.phase}>
          {imp.phase === 'pick' && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span>JSON 파일만 선택 가능</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  data-testid="import-file"
                  onChange={(e) => setImp({ phase: 'pick', file: e.target.files?.[0] })}
                />
              </label>
              {imp.file && <p data-testid="import-filename">{imp.file.name}</p>}
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setImp({ phase: 'idle' })}>
                  취소
                </Button>
                <Button disabled={!imp.file} onClick={() => imp.file && void doValidate(imp.file)}>
                  검증
                </Button>
              </div>
            </div>
          )}
          {imp.phase === 'validating' && (
            <div role="status">
              <p>{imp.name}</p>
              <p>↻ 파일을 확인하는 중입니다…</p>
            </div>
          )}
          {imp.phase === 'valid' && (
            <div className="flex flex-col gap-3">
              <div role="status">
                <p>{imp.name}</p>
                <p className="font-semibold text-ink">✓ 복원할 수 있는 파일입니다.</p>
                <p data-testid="import-summary">
                  백업 일시 {fmtDate(imp.backup.exportedAt)} · {imp.summary.join(' · ')} 포함
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setImp({ phase: 'idle' })}>
                  취소
                </Button>
                <Button
                  onClick={(e) => {
                    const backup = imp.backup;
                    openReplaceConfirm(() => void doRestore(backup), e.currentTarget);
                  }}
                >
                  복원
                </Button>
              </div>
            </div>
          )}
          {imp.phase === 'restoring' && <p role="status">↻ 데이터를 복원하는 중입니다…</p>}
          {imp.phase === 'done' && (
            <div role="status">
              <p className="font-semibold text-ink">✓ 복원이 완료되었습니다.</p>
              <p>영수증 이미지는 백업에 포함되지 않습니다.</p>
            </div>
          )}
          {(imp.phase === 'invalid' || imp.phase === 'failed') && (
            <div className="flex flex-col gap-3">
              <div role="alert">
                {imp.phase === 'invalid' ? (
                  <>
                    <p className="font-semibold text-warning-ink">⚠ 복원할 수 없는 파일입니다.</p>
                    <p>MY.ERP에서 내보낸 JSON 파일을 선택해 주세요.</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-warning-ink">⚠ 데이터를 복원하지 못했습니다.</p>
                    <p>기존 데이터는 그대로입니다. 다시 시도해 주세요.</p>
                  </>
                )}
              </div>
              <div className="flex justify-end">
                <Button variant="secondary" onClick={() => setImp({ phase: 'pick' })}>
                  다른 파일 선택
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      <p className="text-sm" data-testid="data-scope-note">
        JSON 전체 백업 / 복원만 제공합니다. 자동 · 예약 · Cloud 백업은 없습니다.
        {mobile && <> Gmail 원본 메일 · 외부 일정 · 영수증 이미지는 포함되지 않습니다.</>}
      </p>
    </div>
  );
}
