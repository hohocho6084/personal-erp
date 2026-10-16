import { useLiveQuery } from 'dexie-react-hooks';
import { categoryOptions } from '../../../domain/categories';
import { db } from '../../../platform/storage/db';
import { TransactionForm, type TransactionFormProps } from './TransactionForm';

/** 내 카테고리를 읽어 둔 뒤 Form 을 그린다(Initial State 가 카테고리 목록에 의존). */
export function TransactionFormLoader(props: Omit<TransactionFormProps, 'options'>) {
  const custom = useLiveQuery(() => db.categories.toArray(), []);
  if (!custom) return null;
  return <TransactionForm {...props} options={categoryOptions(custom)} />;
}
