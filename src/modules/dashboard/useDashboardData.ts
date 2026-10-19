import type { MemoRecord } from '../../platform/storage/db';
import type { FinanceSnapshot } from '../../platform/storage/repositories/transactions';
import type { MailConnection, MailSummary } from '../../integrations/mail';
import { useFinanceData } from '../finance/list/useFinanceData';
import { useMemoData } from '../memo/useMemoData';
import { useMailList } from '../mail/useMail';

/**
 * KPI 용 구독 묶음. 메모 · 거래/예산은 liveQuery(Dexie)라 다른 화면에서 바뀌면 새로고침 없이 갱신된다(AC19).
 * 메일은 Provider 구독(useMailList).
 */
export function useDashboardKpiData(): {
  loading: boolean;
  memos: MemoRecord[];
  finance: FinanceSnapshot;
  mail: { connection: MailConnection; list: MailSummary[] | null };
} {
  const memo = useMemoData();
  const fin = useFinanceData();
  const mail = useMailList();
  const loading = (memo.loading || fin.loading) && !memo.error && !fin.error;
  return {
    loading,
    memos: memo.data ?? [],
    finance: fin.data ?? { transactions: [], categories: [], budgets: [] },
    mail: { connection: mail.connection, list: mail.load.status === 'ready' ? mail.load.data : null },
  };
}
